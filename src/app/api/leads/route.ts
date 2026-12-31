import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { calculateEligibility, calculateEmi } from "@/lib/calculators";
import { syncLeadToCrm } from "@/lib/crm";
import { prisma } from "@/lib/db";
import { normalizeIndianMobile } from "@/lib/format";
import { extractClientIp, hashIp, isSameOriginRequest } from "@/lib/ip";
import {
  persistLeadToDatabase,
  type NormalizedLeadJobPayload,
} from "@/lib/lead-persistence";
import { logger } from "@/lib/logger";
import { getPublicSiteSettings } from "@/lib/public-data";
import { enqueueLeadWithTimeout } from "@/lib/queue";
import { checkRateLimit, getLeadRateLimitConfig } from "@/lib/rate-limit";
import { getRedisClient } from "@/lib/redis";
import { generateLeadReference } from "@/lib/reference";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { CONSENT_TEXT, leadSubmissionSchema } from "@/lib/validation/leads";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const IDEM_TTL_SECONDS = 24 * 3600;
const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

async function getIdempotencyRefFromRedis(idempotencyKey: string): Promise<string | null> {
  try {
    const redis = getRedisClient();
    if (redis.status === "wait") {
      await Promise.race([
        redis.connect(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Redis timeout")), 400)),
      ]);
    }
    if (redis.status !== "ready") return null;
    return await Promise.race([
      redis.get(`nfb:idem:${idempotencyKey}`),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 400)),
    ]);
  } catch {
    return null;
  }
}

async function setIdempotencyRefInRedis(idempotencyKey: string, ref: string): Promise<void> {
  try {
    const redis = getRedisClient();
    if (redis.status !== "ready") return;
    await redis.set(`nfb:idem:${idempotencyKey}`, ref, "EX", IDEM_TTL_SECONDS);
  } catch {
    // non-fatal
  }
}

export async function POST(request: Request) {
  try {
    // 1. Content type and size (max 16 KB)
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return NextResponse.json(
        { ok: false, error: "Content-Type must be application/json." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const declaredLength = Number.parseInt(request.headers.get("content-length") || "0", 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Request body exceeds maximum size of 16 KB." },
        { status: 413, headers: NO_STORE_HEADERS },
      );
    }

    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Request body exceeds maximum size of 16 KB." },
        { status: 413, headers: NO_STORE_HEADERS },
      );
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON payload." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (!rawJson || typeof rawJson !== "object" || Array.isArray(rawJson)) {
      return NextResponse.json(
        { ok: false, error: "Request body must be a JSON object." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const rawRecord = rawJson as Record<string, unknown>;

    // 2. Same origin check
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { ok: false, error: "Cross-origin requests are not permitted." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    // 3. Rate limit (IP hash + normalized mobile when present)
    const clientIp = extractClientIp(request.headers);
    const ipHash = hashIp(clientIp);
    const rateCfg = getLeadRateLimitConfig();

    const ipRate = await checkRateLimit({
      key: `nfb:rl:lead:ip:${ipHash}`,
      limit: rateCfg.ipMax,
      windowSec: rateCfg.ipWindowSec,
    });
    if (!ipRate.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(ipRate.retryAfterSec),
          },
        },
      );
    }

    if (typeof rawRecord.mobile === "string") {
      const normalized = normalizeIndianMobile(rawRecord.mobile);
      if (/^[6-9]\d{9}$/.test(normalized)) {
        const mobileRate = await checkRateLimit({
          key: `nfb:rl:lead:mobile:${hashIp(normalized)}`,
          limit: rateCfg.mobileMax,
          windowSec: rateCfg.mobileWindowSec,
        });
        if (!mobileRate.allowed) {
          return NextResponse.json(
            { ok: false, error: "You have already submitted recent requests. Please try again later." },
            {
              status: 429,
              headers: {
                ...NO_STORE_HEADERS,
                "Retry-After": String(mobileRate.retryAfterSec),
              },
            },
          );
        }
      }
    }

    // 4. Honeypot: return normal-looking success and save nothing
    if (typeof rawRecord.website === "string" && rawRecord.website.trim().length > 0) {
      logger.info("lead_honeypot_triggered");
      return NextResponse.json(
        { ok: true, referenceNumber: generateLeadReference() },
        { status: 201, headers: NO_STORE_HEADERS },
      );
    }

    // 5. Turnstile verification
    const turnstileToken =
      typeof rawRecord.turnstileToken === "string" ? rawRecord.turnstileToken.trim() : "";
    const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileResult.success) {
      return NextResponse.json(
        { ok: false, error: "Verification failed. Please complete the check and try again." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    // 6. Zod validation
    const parsed = leadSubmissionSchema.safeParse(rawJson);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        {
          ok: false,
          error: "Please check the highlighted fields.",
          fieldErrors,
        },
        { status: 422, headers: NO_STORE_HEADERS },
      );
    }

    const input = parsed.data;

    // 7. Verify product exists & is active + server-side calculator recalculation
    let loanTypeId: string | null = null;
    let loanTypeNameSnapshot: string | null = null;
    let loanAmount: number | null = null;
    let creditCardId: string | null = null;
    let creditCardNameSnapshot: string | null = null;
    let employmentType: string | null = null;
    let monthlyIncome: number | null = null;
    let email: string | null = null;
    let pinCode: string | null = null;
    let calculatorType: "EMI" | "ELIGIBILITY" | null = null;
    let calculatorData: Prisma.InputJsonValue | null = null;
    let sourcePath = "/";

    if (input.leadType === "LOAN") {
      sourcePath = "/";
      const loanType = await prisma.loanType.findFirst({
        where: { id: input.loanTypeId, isActive: true },
        select: { id: true, name: true },
      });
      if (!loanType) {
        return NextResponse.json(
          {
            ok: false,
            error: "Selected loan category is not currently available.",
            fieldErrors: { loanTypeId: "Please select an active loan type" },
          },
          { status: 422, headers: NO_STORE_HEADERS },
        );
      }
      loanTypeId = loanType.id;
      loanTypeNameSnapshot = loanType.name;
      loanAmount = input.loanAmount;
      employmentType = input.employmentType;
      monthlyIncome = input.monthlyIncome;
      email = input.email ?? null;
      pinCode = input.pinCode ?? null;
    } else if (input.leadType === "CREDIT_CARD") {
      sourcePath = "/credit-cards";
      if (input.preferredCardId === "ANY") {
        creditCardId = null;
        creditCardNameSnapshot = "Any card";
      } else {
        const card = await prisma.creditCard.findFirst({
          where: { id: input.preferredCardId, isActive: true },
          select: { id: true, cardName: true, bankName: true },
        });
        if (!card) {
          return NextResponse.json(
            {
              ok: false,
              error: "Selected credit card is not currently available.",
              fieldErrors: { preferredCardId: "Please select an active credit card or Any card" },
            },
            { status: 422, headers: NO_STORE_HEADERS },
          );
        }
        creditCardId = card.id;
        creditCardNameSnapshot = `${card.cardName} (${card.bankName})`;
      }
      employmentType = input.employmentType;
      monthlyIncome = input.monthlyIncome;
      email = input.email;
    } else {
      sourcePath = "/calculators";
      const calc = input.calculatorInput;
      calculatorType = calc.calculatorType;

      if (calc.calculatorType === "EMI") {
        const computed = calculateEmi({
          principal: calc.loanAmount,
          yearlyRate: calc.yearlyRate,
          tenureMonths: calc.tenureMonths,
        });
        calculatorData = {
          calculatorType: "EMI",
          loanAmount: calc.loanAmount,
          yearlyRate: calc.yearlyRate,
          tenureMonths: calc.tenureMonths,
          monthlyEmi: computed.monthlyEmi,
          totalInterest: computed.totalInterest,
          totalPayable: computed.totalPayable,
        };
      } else {
        const settings = await getPublicSiteSettings();
        const computed = calculateEligibility({
          monthlyIncome: calc.monthlyIncome,
          existingEmis: calc.existingEmis,
          yearlyRate: calc.yearlyRate,
          tenureMonths: calc.tenureMonths,
          foirPercent: settings.foirPercent,
        });
        calculatorData = {
          calculatorType: "ELIGIBILITY",
          monthlyIncome: calc.monthlyIncome,
          existingEmis: calc.existingEmis,
          yearlyRate: calc.yearlyRate,
          tenureMonths: calc.tenureMonths,
          foirPercent: computed.foirPercent,
          eligible: computed.eligible,
          maxEmi: computed.maxEmi,
          eligibleAmount: computed.eligibleAmount,
        };
      }
    }

    // 8. Idempotency check (Redis first, then PostgreSQL)
    const cachedRef = await getIdempotencyRefFromRedis(input.idempotencyKey);
    if (cachedRef) {
      return NextResponse.json(
        { ok: true, referenceNumber: cachedRef },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    const existingLead = await prisma.lead.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: { referenceNumber: true },
    });
    if (existingLead) {
      await setIdempotencyRefInRedis(input.idempotencyKey, existingLead.referenceNumber);
      return NextResponse.json(
        { ok: true, referenceNumber: existingLead.referenceNumber },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    // 9. Build server-authoritative payload and enqueue (or direct-DB fallback if Redis > 1s / down)
    const referenceNumber = generateLeadReference();
    const jobPayload: NormalizedLeadJobPayload = {
      referenceNumber,
      idempotencyKey: input.idempotencyKey,
      leadType: input.leadType,
      fullName: input.fullName,
      mobile: input.mobile,
      email,
      city: input.city,
      pinCode,
      employmentType,
      monthlyIncome,
      loanTypeId,
      loanTypeNameSnapshot,
      loanAmount,
      creditCardId,
      creditCardNameSnapshot,
      calculatorType,
      calculatorData,
      consentGiven: true,
      consentText: CONSENT_TEXT,
      consentAt: new Date().toISOString(),
      sourcePath,
      ipHash,
    };

    let queued = false;
    try {
      await enqueueLeadWithTimeout(jobPayload, 1000);
      queued = true;
      await setIdempotencyRefInRedis(input.idempotencyKey, referenceNumber);
      logger.info("lead_enqueued", {
        leadType: input.leadType,
        referenceNumber,
      });
    } catch (queueError) {
      logger.warn("lead_queue_fallback_to_db", {
        leadType: input.leadType,
        referenceNumber,
        message: queueError instanceof Error ? queueError.message : String(queueError),
      });
    }

    if (!queued) {
      const saved = await persistLeadToDatabase(jobPayload);
      if (saved.wasDuplicate) {
        return NextResponse.json(
          { ok: true, referenceNumber: saved.lead.referenceNumber },
          { status: 200, headers: NO_STORE_HEADERS },
        );
      }
      // Best-effort CRM sync in fallback mode; failure never affects lead acceptance
      void syncLeadToCrm(saved.lead);
      return NextResponse.json(
        { ok: true, referenceNumber: saved.lead.referenceNumber },
        { status: 201, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { ok: true, referenceNumber },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    logger.error("lead_api_unexpected_error", {
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { ok: false, error: "Unable to process your request right now. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

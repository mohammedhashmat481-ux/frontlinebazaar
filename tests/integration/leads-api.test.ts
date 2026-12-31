import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/leads/route";
import * as crmModule from "@/lib/crm";
import { prisma } from "@/lib/db";
import * as persistenceModule from "@/lib/lead-persistence";
import * as publicDataModule from "@/lib/public-data";
import * as queueModule from "@/lib/queue";
import * as rateLimitModule from "@/lib/rate-limit";
import * as turnstileModule from "@/lib/turnstile";

const LOAN_TYPE_ID = "11111111-1111-4111-8111-111111111111";
const CARD_ID = "22222222-2222-4222-8222-222222222222";
const IDEM_1 = "33333333-3333-4333-8333-333333333333";

function makeRequest(body: unknown, headers: Record<string, string> = {}): Request {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("https://newfrontlinebazaar.in/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://newfrontlinebazaar.in",
      Host: "newfrontlinebazaar.in",
      ...headers,
    },
    body: raw,
  });
}

describe("POST /api/leads integration", () => {
  beforeEach(() => {
    vi.spyOn(rateLimitModule, "checkRateLimit").mockResolvedValue({
      allowed: true,
      remaining: 29,
      retryAfterSec: 0,
    });
    vi.spyOn(turnstileModule, "verifyTurnstileToken").mockResolvedValue({ success: true });
    vi.spyOn(prisma.lead, "findUnique").mockResolvedValue(null);
    vi.spyOn(queueModule, "enqueueLeadWithTimeout").mockResolvedValue("job-1");
    vi.spyOn(crmModule, "syncLeadToCrm").mockResolvedValue({
      status: "SKIPPED",
      attempts: 0,
      error: null,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("accepts a valid LOAN lead and enqueues it (201)", async () => {
    vi.spyOn(prisma.loanType, "findFirst").mockResolvedValueOnce({
      id: LOAN_TYPE_ID,
      name: "Personal Loan",
    } as never);

    const enqueueSpy = vi
      .spyOn(queueModule, "enqueueLeadWithTimeout")
      .mockResolvedValueOnce("job-loan-1");

    const res = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "Test User",
        mobile: "+91 9000000000",
        city: "Mumbai",
        loanTypeId: LOAN_TYPE_ID,
        loanAmount: 500_000,
        employmentType: "SALARIED",
        monthlyIncome: 50_000,
        consent: true,
        turnstileToken: "valid-token",
        website: "",
      }),
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.referenceNumber).toMatch(/^NFB-\d{8}-[A-F0-9]{6}$/);
    expect(enqueueSpy).toHaveBeenCalledOnce();
    const queuedPayload = enqueueSpy.mock.calls[0][0];
    expect(queuedPayload.mobile).toBe("9000000000");
    expect(queuedPayload.loanTypeNameSnapshot).toBe("Personal Loan");
    expect(queuedPayload.consentText).toContain("New Frontline Bazaar");
  });

  it("accepts a valid CREDIT_CARD lead (active card and ANY) (201)", async () => {
    vi.spyOn(prisma.creditCard, "findFirst").mockResolvedValueOnce({
      id: CARD_ID,
      cardName: "[Sample] Rewards Card A",
      bankName: "Sample Partner Bank A",
    } as never);

    const res = await POST(
      makeRequest({
        leadType: "CREDIT_CARD",
        idempotencyKey: IDEM_1,
        fullName: "Test User",
        mobile: "9876543210",
        email: "user@example.com",
        city: "Delhi",
        preferredCardId: CARD_ID,
        employmentType: "SELF_EMPLOYED",
        monthlyIncome: 80_000,
        consent: true,
      }),
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });

  it("accepts a CALCULATOR lead and recalculates EMI on the server", async () => {
    vi.spyOn(publicDataModule, "getPublicSiteSettings").mockResolvedValueOnce({
      ...publicDataModule.DEFAULT_SITE_SETTINGS,
      foirPercent: 50,
    });
    const enqueueSpy = vi
      .spyOn(queueModule, "enqueueLeadWithTimeout")
      .mockResolvedValueOnce("job-calc-1");

    const res = await POST(
      makeRequest({
        leadType: "CALCULATOR",
        idempotencyKey: IDEM_1,
        fullName: "Test User",
        mobile: "9876543210",
        city: "Pune",
        consent: true,
        calculatorInput: {
          calculatorType: "EMI",
          loanAmount: 500_000,
          yearlyRate: 10,
          tenureMonths: 36,
        },
      }),
    );

    expect(res.status).toBe(201);
    const payload = enqueueSpy.mock.calls[0][0];
    expect(payload.calculatorType).toBe("EMI");
    expect(payload.calculatorData).toMatchObject({
      monthlyEmi: 16_134,
      totalInterest: 80_809,
      totalPayable: 580_809,
    });
  });

  it("returns 200 with existing referenceNumber on duplicate idempotency key", async () => {
    vi.spyOn(prisma.loanType, "findFirst").mockResolvedValueOnce({
      id: LOAN_TYPE_ID,
      name: "Personal Loan",
    } as never);
    vi.spyOn(prisma.lead, "findUnique").mockResolvedValueOnce({
      referenceNumber: "NFB-20261228-DUP123",
    } as never);

    const enqueueSpy = vi.spyOn(queueModule, "enqueueLeadWithTimeout");

    const res = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "Test User",
        mobile: "9000000000",
        city: "Mumbai",
        loanTypeId: LOAN_TYPE_ID,
        loanAmount: 500_000,
        employmentType: "SALARIED",
        monthlyIncome: 50_000,
        consent: true,
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ ok: true, referenceNumber: "NFB-20261228-DUP123" });
    expect(enqueueSpy).not.toHaveBeenCalled();
  });

  it("returns 201 and saves nothing when honeypot is filled", async () => {
    const enqueueSpy = vi.spyOn(queueModule, "enqueueLeadWithTimeout");
    const persistSpy = vi.spyOn(persistenceModule, "persistLeadToDatabase");

    const res = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "Bot User",
        mobile: "9000000000",
        city: "Spam",
        loanTypeId: LOAN_TYPE_ID,
        loanAmount: 500_000,
        employmentType: "SALARIED",
        monthlyIncome: 50_000,
        consent: true,
        website: "https://spam.example",
      }),
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.referenceNumber).toMatch(/^NFB-/);
    expect(enqueueSpy).not.toHaveBeenCalled();
    expect(persistSpy).not.toHaveBeenCalled();
  });

  it("returns 429 with Retry-After when rate limited", async () => {
    vi.spyOn(rateLimitModule, "checkRateLimit").mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfterSec: 420,
    });

    const res = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "Test User",
        mobile: "9000000000",
        city: "Mumbai",
        loanTypeId: LOAN_TYPE_ID,
        loanAmount: 500_000,
        employmentType: "SALARIED",
        monthlyIncome: 50_000,
        consent: true,
      }),
    );

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("420");
  });

  it("returns 403 when Turnstile fails or Origin mismatches", async () => {
    const crossOriginRes = await POST(
      makeRequest({ leadType: "LOAN" }, { Origin: "https://evil.example.com" }),
    );
    expect(crossOriginRes.status).toBe(403);

    vi.spyOn(turnstileModule, "verifyTurnstileToken").mockResolvedValueOnce({
      success: false,
      reason: "Verification failed",
    });

    const badTurnstileRes = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "Test User",
        mobile: "9000000000",
        city: "Mumbai",
        loanTypeId: LOAN_TYPE_ID,
        loanAmount: 500_000,
        employmentType: "SALARIED",
        monthlyIncome: 50_000,
        consent: true,
      }),
    );
    expect(badTurnstileRes.status).toBe(403);
  });

  it("returns 413 for payloads over 16 KB and 422 for invalid fields", async () => {
    const huge = JSON.stringify({ pad: "x".repeat(17_000) });
    const tooLargeRes = await POST(makeRequest(huge));
    expect(tooLargeRes.status).toBe(413);

    const invalidRes = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "A",
        mobile: "12345",
        city: "X",
        loanTypeId: "not-a-uuid",
        loanAmount: 100,
        employmentType: "INVALID",
        monthlyIncome: -10,
        consent: false,
      }),
    );
    expect(invalidRes.status).toBe(422);
    const invalidJson = await invalidRes.json();
    expect(invalidJson.fieldErrors.mobile).toBeDefined();
    expect(invalidJson.fieldErrors.consent).toBeDefined();
  });

  it("writes straight to PostgreSQL when Redis queue is down or times out", async () => {
    vi.spyOn(prisma.loanType, "findFirst").mockResolvedValueOnce({
      id: LOAN_TYPE_ID,
      name: "Home Loan",
    } as never);
    vi.spyOn(queueModule, "enqueueLeadWithTimeout").mockRejectedValueOnce(
      new Error("Redis enqueue timeout"),
    );

    const persistSpy = vi
      .spyOn(persistenceModule, "persistLeadToDatabase")
      .mockResolvedValueOnce({
        wasDuplicate: false,
        lead: {
          id: "lead-uuid-1",
          referenceNumber: "NFB-20261228-DBFALL",
        } as never,
      });

    const res = await POST(
      makeRequest({
        leadType: "LOAN",
        idempotencyKey: IDEM_1,
        fullName: "Fallback User",
        mobile: "9123456789",
        city: "Hyderabad",
        loanTypeId: LOAN_TYPE_ID,
        loanAmount: 1_500_000,
        employmentType: "SALARIED",
        monthlyIncome: 90_000,
        consent: true,
      }),
    );

    expect(res.status).toBe(201);
    expect(persistSpy).toHaveBeenCalledOnce();
    const json = await res.json();
    expect(json.referenceNumber).toBe("NFB-20261228-DBFALL");
  });
});

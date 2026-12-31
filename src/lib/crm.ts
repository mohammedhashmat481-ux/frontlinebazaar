import crypto from "node:crypto";
import type { Lead } from "@prisma/client";
import { prisma } from "./db";
import { logger, redactPii } from "./logger";

export interface CrmWebhookPayload {
  referenceNumber: string;
  leadType: string;
  fullName: string;
  mobile: string;
  email: string | null;
  city: string;
  pinCode: string | null;
  productName: string | null;
  loanAmount: number | null;
  employmentType: string | null;
  monthlyIncome: number | null;
  calculatorData: unknown;
  createdAt: string;
  source: "newfrontlinebazaar.in";
}

export interface CrmDispatchResult {
  status: "SKIPPED" | "SENT" | "FAILED";
  attempts: number;
  error: string | null;
}

export function isCrmWebhookConfigured(): boolean {
  return Boolean(
    process.env.CRM_WEBHOOK_URL?.trim() && process.env.CRM_WEBHOOK_SECRET?.trim(),
  );
}

export function signCrmPayload(secret: string, timestamp: string, rawBody: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
}

export function buildCrmPayloadFromLead(lead: Lead): CrmWebhookPayload {
  let productName: string | null = null;
  if (lead.leadType === "LOAN") {
    productName = lead.loanTypeNameSnapshot;
  } else if (lead.leadType === "CREDIT_CARD") {
    productName = lead.creditCardNameSnapshot;
  } else if (lead.leadType === "CALCULATOR") {
    productName = lead.calculatorType ? `${lead.calculatorType} Calculator` : "Calculator";
  }

  return {
    referenceNumber: lead.referenceNumber,
    leadType: lead.leadType,
    fullName: lead.fullName,
    mobile: lead.mobile,
    email: lead.email,
    city: lead.city,
    pinCode: lead.pinCode,
    productName,
    loanAmount: lead.loanAmount !== null ? Number(lead.loanAmount) : null,
    employmentType: lead.employmentType,
    monthlyIncome: lead.monthlyIncome !== null ? Number(lead.monthlyIncome) : null,
    calculatorData: lead.calculatorData,
    createdAt: lead.createdAt.toISOString(),
    source: "newfrontlinebazaar.in",
  };
}

function sanitizeCrmError(message: string): string {
  const redacted = String(redactPii(message));
  return redacted.slice(0, 300);
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function dispatchCrmWebhook(
  payload: CrmWebhookPayload,
  options?: {
    maxAttempts?: number;
    baseDelayMs?: number;
    timeoutMs?: number;
    url?: string;
    secret?: string;
  },
): Promise<CrmDispatchResult> {
  const url = (options?.url ?? process.env.CRM_WEBHOOK_URL ?? "").trim();
  const secret = (options?.secret ?? process.env.CRM_WEBHOOK_SECRET ?? "").trim();

  if (!url || !secret) {
    return { status: "SKIPPED", attempts: 0, error: null };
  }

  const maxAttempts = options?.maxAttempts ?? 3;
  const baseDelayMs = options?.baseDelayMs ?? 1000;
  const timeoutMs = options?.timeoutMs ?? 10_000;
  const rawBody = JSON.stringify(payload);

  let attempts = 0;
  let lastError: string | null = null;

  while (attempts < maxAttempts) {
    attempts += 1;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = signCrmPayload(secret, timestamp, rawBody);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-NFB-Timestamp": timestamp,
          "X-NFB-Signature": signature,
          "Idempotency-Key": payload.referenceNumber,
        },
        body: rawBody,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.status >= 200 && res.status < 300) {
        return { status: "SENT", attempts, error: null };
      }

      lastError = `CRM HTTP ${res.status}`;
      const shouldRetry = res.status === 429 || res.status >= 500;
      if (!shouldRetry) {
        return { status: "FAILED", attempts, error: sanitizeCrmError(lastError) };
      }
    } catch (error) {
      lastError =
        error instanceof Error ? `CRM network error: ${error.name}` : "CRM network error";
    }

    if (attempts < maxAttempts) {
      await delay(baseDelayMs * Math.pow(2, attempts - 1));
    }
  }

  return {
    status: "FAILED",
    attempts,
    error: sanitizeCrmError(lastError || "CRM webhook failed"),
  };
}

/**
 * Syncs a saved lead to the optional CRM webhook and records the outcome on the Lead row.
 * Never throws; CRM errors never affect lead persistence.
 */
export async function syncLeadToCrm(lead: Lead): Promise<CrmDispatchResult> {
  if (!isCrmWebhookConfigured()) {
    return { status: "SKIPPED", attempts: 0, error: null };
  }

  const payload = buildCrmPayloadFromLead(lead);
  const result = await dispatchCrmWebhook(payload);

  try {
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        crmSyncStatus: result.status,
        crmSyncAttempts: { increment: result.attempts },
        crmSyncedAt: result.status === "SENT" ? new Date() : lead.crmSyncedAt,
        crmSyncError: result.error,
      },
    });
  } catch (error) {
    logger.error("crm_sync_status_update_failed", {
      referenceNumber: lead.referenceNumber,
      message: error instanceof Error ? error.message : String(error),
    });
  }

  logger.info("crm_sync_completed", {
    referenceNumber: lead.referenceNumber,
    status: result.status,
    attempts: result.attempts,
  });

  return result;
}

export async function resendLeadToCrm(leadId: string): Promise<CrmDispatchResult | null> {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return null;
  return syncLeadToCrm(lead);
}

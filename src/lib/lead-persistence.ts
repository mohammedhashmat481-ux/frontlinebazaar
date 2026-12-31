import { Prisma, type CalculatorType, type Lead, type LeadType } from "@prisma/client";
import { prisma } from "./db";
import { isCrmWebhookConfigured } from "./crm";

export interface NormalizedLeadJobPayload {
  referenceNumber: string;
  idempotencyKey: string;
  leadType: LeadType;
  fullName: string;
  mobile: string;
  email: string | null;
  city: string;
  pinCode: string | null;
  employmentType: string | null;
  monthlyIncome: number | null;
  loanTypeId: string | null;
  loanTypeNameSnapshot: string | null;
  loanAmount: number | null;
  creditCardId: string | null;
  creditCardNameSnapshot: string | null;
  calculatorType: CalculatorType | null;
  calculatorData: Prisma.InputJsonValue | null;
  consentGiven: true;
  consentText: string;
  consentAt: string;
  sourcePath: string | null;
  ipHash: string | null;
}

export interface PersistLeadResult {
  lead: Lead;
  wasDuplicate: boolean;
}

/**
 * Idempotently persists a lead to PostgreSQL using idempotencyKey uniqueness.
 * Safe to call from both the BullMQ worker and the direct-DB fallback.
 */
export async function persistLeadToDatabase(
  payload: NormalizedLeadJobPayload,
): Promise<PersistLeadResult> {
  try {
    const lead = await prisma.lead.create({
      data: {
        referenceNumber: payload.referenceNumber,
        idempotencyKey: payload.idempotencyKey,
        leadType: payload.leadType,
        fullName: payload.fullName,
        mobile: payload.mobile,
        email: payload.email,
        city: payload.city,
        pinCode: payload.pinCode,
        employmentType: payload.employmentType,
        monthlyIncome: payload.monthlyIncome,
        loanTypeId: payload.loanTypeId,
        loanTypeNameSnapshot: payload.loanTypeNameSnapshot,
        loanAmount: payload.loanAmount,
        creditCardId: payload.creditCardId,
        creditCardNameSnapshot: payload.creditCardNameSnapshot,
        calculatorType: payload.calculatorType,
        calculatorData:
          payload.calculatorData !== null ? payload.calculatorData : Prisma.DbNull,
        consentGiven: payload.consentGiven,
        consentText: payload.consentText,
        consentAt: new Date(payload.consentAt),
        sourcePath: payload.sourcePath,
        ipHash: payload.ipHash,
        crmSyncStatus: isCrmWebhookConfigured() ? "PENDING" : "SKIPPED",
      },
    });
    return { lead, wasDuplicate: false };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await prisma.lead.findUnique({
        where: { idempotencyKey: payload.idempotencyKey },
      });
      if (existing) {
        return { lead: existing, wasDuplicate: true };
      }
    }
    throw error;
  }
}

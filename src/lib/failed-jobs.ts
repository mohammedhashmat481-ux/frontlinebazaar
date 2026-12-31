import { Prisma } from "@prisma/client";
import { prisma } from "./db";

export interface RecordFailedLeadJobInput {
  jobId: string;
  referenceNumber: string;
  idempotencyKey: string;
  payload: Prisma.InputJsonValue;
  errorMessage: string;
  attemptsMade: number;
}

export async function recordFailedLeadJob(input: RecordFailedLeadJobInput) {
  return prisma.failedLeadJob.create({
    data: {
      jobId: input.jobId,
      referenceNumber: input.referenceNumber,
      idempotencyKey: input.idempotencyKey,
      payload: input.payload,
      errorMessage: input.errorMessage,
      attemptsMade: input.attemptsMade,
    },
  });
}

/**
 * Marks a failed lead job as resolved and permanently deletes personal data
 * from the stored payload field.
 */
export async function resolveFailedLeadJob(id: string) {
  return prisma.failedLeadJob.update({
    where: { id },
    data: {
      payload: Prisma.DbNull,
      resolvedAt: new Date(),
    },
  });
}

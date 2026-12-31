import { Prisma } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { recordFailedLeadJob, resolveFailedLeadJob } from "@/lib/failed-jobs";

describe("FailedLeadJob personal data deletion", () => {
  it("records a failed lead job and deletes personal data payload once resolved", async () => {
    const createSpy = vi.spyOn(prisma.failedLeadJob, "create").mockResolvedValueOnce({
      id: "00000000-0000-0000-0000-000000000001",
      jobId: "job-42",
      referenceNumber: "NFB-20261228-TEST01",
      idempotencyKey: "idem-42",
      payload: { fullName: "Test User", mobile: "9876543210" },
      errorMessage: "DB timeout",
      attemptsMade: 3,
      failedAt: new Date(),
      resolvedAt: null,
    });

    const recorded = await recordFailedLeadJob({
      jobId: "job-42",
      referenceNumber: "NFB-20261228-TEST01",
      idempotencyKey: "idem-42",
      payload: { fullName: "Test User", mobile: "9876543210" },
      errorMessage: "DB timeout",
      attemptsMade: 3,
    });

    expect(createSpy).toHaveBeenCalledOnce();
    expect(recorded.id).toBe("00000000-0000-0000-0000-000000000001");

    const updateSpy = vi.spyOn(prisma.failedLeadJob, "update").mockResolvedValueOnce({
      id: recorded.id,
      jobId: "job-42",
      referenceNumber: "NFB-20261228-TEST01",
      idempotencyKey: "idem-42",
      payload: null,
      errorMessage: "DB timeout",
      attemptsMade: 3,
      failedAt: recorded.failedAt,
      resolvedAt: new Date(),
    });

    const resolved = await resolveFailedLeadJob(recorded.id);

    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: recorded.id },
      data: {
        payload: Prisma.DbNull,
        resolvedAt: expect.any(Date),
      },
    });
    expect(resolved.payload).toBeNull();
    expect(resolved.resolvedAt).toBeInstanceOf(Date);
  });
});

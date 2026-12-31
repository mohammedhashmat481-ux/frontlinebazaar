import { Worker, type Job } from "bullmq";
import type { Prisma } from "@prisma/client";
import { syncLeadToCrm } from "@/lib/crm";
import { checkDatabaseHealth, prisma } from "@/lib/db";
import { recordFailedLeadJob } from "@/lib/failed-jobs";
import {
  persistLeadToDatabase,
  type NormalizedLeadJobPayload,
} from "@/lib/lead-persistence";
import { logger } from "@/lib/logger";
import { LEADS_QUEUE_NAME, parseBullMqConnection } from "@/lib/queue";
import { checkRedisHealth, getRedisClient } from "@/lib/redis";

export async function processLeadJob(job: Job<NormalizedLeadJobPayload>): Promise<void> {
  const { lead, wasDuplicate } = await persistLeadToDatabase(job.data);

  logger.info("worker_lead_persisted", {
    jobId: String(job.id ?? ""),
    referenceNumber: lead.referenceNumber,
    leadType: lead.leadType,
    wasDuplicate,
  });

  if (!wasDuplicate) {
    // CRM sync never throws and never fails the lead save job
    await syncLeadToCrm(lead);
  }
}

async function startWorker() {
  logger.info("worker_starting", { queue: LEADS_QUEUE_NAME });

  const [dbHealth, redisHealth] = await Promise.all([
    checkDatabaseHealth(),
    checkRedisHealth(),
  ]);

  logger.info("worker_health_check", {
    database: dbHealth.ok ? "up" : "down",
    redis: redisHealth.ok ? "up" : "down",
  });

  if (process.env.WORKER_RUN_ONCE === "true") {
    await shutdown("RUN_ONCE_COMPLETE", null);
    return;
  }

  const worker = new Worker<NormalizedLeadJobPayload>(LEADS_QUEUE_NAME, processLeadJob, {
    connection: parseBullMqConnection(),
    concurrency: 10,
  });

  worker.on("failed", async (job, error) => {
    const attemptsAllowed = job?.opts.attempts ?? 5;
    const attemptsMade = job?.attemptsMade ?? 0;

    logger.error("worker_job_failed", {
      jobId: String(job?.id ?? ""),
      referenceNumber: job?.data?.referenceNumber ?? "",
      attemptsMade,
      attemptsAllowed,
      message: error.message,
    });

    if (job && attemptsMade >= attemptsAllowed) {
      try {
        await recordFailedLeadJob({
          jobId: String(job.id ?? job.data.idempotencyKey),
          referenceNumber: job.data.referenceNumber,
          idempotencyKey: job.data.idempotencyKey,
          payload: job.data as unknown as Prisma.InputJsonValue,
          errorMessage: error.message.slice(0, 1000),
          attemptsMade,
        });
      } catch (recordErr) {
        logger.error("worker_failed_job_record_error", {
          referenceNumber: job.data.referenceNumber,
          message: recordErr instanceof Error ? recordErr.message : String(recordErr),
        });
      }
    }
  });

  worker.on("error", (error) => {
    logger.error("worker_runtime_error", { message: error.message });
  });

  const handleSignal = async (signal: string) => {
    await shutdown(signal, worker);
  };

  process.on("SIGINT", () => void handleSignal("SIGINT"));
  process.on("SIGTERM", () => void handleSignal("SIGTERM"));
}

async function shutdown(
  reason: string,
  worker: Worker<NormalizedLeadJobPayload> | null,
) {
  logger.info("worker_shutting_down", { reason });

  if (worker) {
    try {
      await worker.close();
    } catch {
      // ignore close errors during shutdown
    }
  }

  try {
    await prisma.$disconnect();
  } catch {
    // ignore disconnect errors
  }

  try {
    const redis = getRedisClient();
    if (redis.status !== "wait") {
      await redis.quit();
    }
  } catch {
    // ignore quit errors
  }

  process.exit(0);
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  process.argv[1].replace(/\\/g, "/").endsWith("src/worker/index.ts");

if (isDirectExecution) {
  startWorker().catch((error) => {
    logger.error("worker_fatal_error", {
      message: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  });
}

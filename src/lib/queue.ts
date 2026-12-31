import { Queue, type ConnectionOptions } from "bullmq";
import type { NormalizedLeadJobPayload } from "./lead-persistence";

export const LEADS_QUEUE_NAME = "nfb-leads";

export function parseBullMqConnection(): ConnectionOptions {
  const rawUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
  try {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname || "127.0.0.1",
      port: parsed.port ? Number.parseInt(parsed.port, 10) : 6379,
      password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
      username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      maxRetriesPerRequest: null,
      connectTimeout: 900,
    };
  } catch {
    return {
      host: "127.0.0.1",
      port: 6379,
      maxRetriesPerRequest: null,
      connectTimeout: 900,
    };
  }
}

const globalForQueue = globalThis as unknown as {
  leadsQueue: Queue<NormalizedLeadJobPayload> | undefined;
};

export function getLeadsQueue(): Queue<NormalizedLeadJobPayload> {
  if (!globalForQueue.leadsQueue) {
    globalForQueue.leadsQueue = new Queue<NormalizedLeadJobPayload>(LEADS_QUEUE_NAME, {
      connection: parseBullMqConnection(),
      defaultJobOptions: {
        attempts: 5,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: {
          age: 24 * 3600,
          count: 1000,
        },
        removeOnFail: false,
      },
    });
  }
  return globalForQueue.leadsQueue;
}

/**
 * Attempts to enqueue a lead job within 1,000 ms.
 * Throws if Redis is unavailable or slower than 1 second so the caller
 * falls back immediately to writing directly to PostgreSQL.
 */
export async function enqueueLeadWithTimeout(
  payload: NormalizedLeadJobPayload,
  timeoutMs = 1000,
): Promise<string> {
  const queue = getLeadsQueue();
  const job = await Promise.race([
    queue.add("process-lead", payload, {
      jobId: payload.idempotencyKey,
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Redis enqueue timeout")), timeoutMs),
    ),
  ]);

  return String(job.id ?? payload.idempotencyKey);
}

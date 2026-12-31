import Redis from "ioredis";
import { logger } from "./logger";

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
  redisCooldownUntil: number | undefined;
};

const REDIS_COOLDOWN_MS = 30_000;

export function isRedisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL?.trim());
}

function createRedisClient(): Redis {
  const url = process.env.REDIS_URL || "redis://127.0.0.1:6379";
  const client = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 800,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 1) {
        return null;
      }
      return 150;
    },
  });

  client.on("error", (err) => {
    globalForRedis.redisCooldownUntil = Date.now() + REDIS_COOLDOWN_MS;
    logger.warn("redis_connection_error", { message: err.message });
  });

  client.on("ready", () => {
    globalForRedis.redisCooldownUntil = 0;
  });

  return client;
}

export function getRedisClient(): Redis {
  if (!globalForRedis.redis) {
    globalForRedis.redis = createRedisClient();
  }
  return globalForRedis.redis;
}

/**
 * Fast-path Redis accessor for public cache reads/writes.
 * Returns null in 0ms when REDIS_URL is unset or during a 30s outage cooldown,
 * preventing page renders from ever stalling on offline Redis.
 */
export async function getOptionalReadyRedis(): Promise<Redis | null> {
  if (!isRedisConfigured()) {
    return null;
  }
  if (globalForRedis.redisCooldownUntil && Date.now() < globalForRedis.redisCooldownUntil) {
    return null;
  }

  const client = getRedisClient();
  if (client.status === "ready") {
    return client;
  }

  try {
    if (client.status === "wait" || client.status === "end") {
      await Promise.race([
        client.connect(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Redis connect timeout")), 400),
        ),
      ]);
    }
    return (client.status as string) === "ready" ? client : null;
  } catch {
    globalForRedis.redisCooldownUntil = Date.now() + REDIS_COOLDOWN_MS;
    return null;
  }
}

export async function checkRedisHealth(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const start = Date.now();
  const client = getRedisClient();
  try {
    if (client.status === "wait" || client.status === "end") {
      await client.connect();
    }
    const pong = await client.ping();
    if (pong !== "PONG") {
      return { ok: false, latencyMs: Date.now() - start, error: "Unexpected Redis PING response" };
    }
    globalForRedis.redisCooldownUntil = 0;
    return { ok: true, latencyMs: Date.now() - start };
  } catch (error) {
    globalForRedis.redisCooldownUntil = Date.now() + REDIS_COOLDOWN_MS;
    return {
      ok: false,
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : "Redis check failed",
    };
  }
}

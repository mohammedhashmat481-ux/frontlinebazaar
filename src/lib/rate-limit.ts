import { logger } from "./logger";
import { getRedisClient } from "./redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(raw || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getLeadRateLimitConfig() {
  return {
    ipMax: parsePositiveInt(process.env.RATE_LIMIT_IP_MAX, 30),
    ipWindowSec: parsePositiveInt(process.env.RATE_LIMIT_IP_WINDOW_SEC, 900),
    mobileMax: parsePositiveInt(process.env.RATE_LIMIT_MOBILE_MAX, 3),
    mobileWindowSec: parsePositiveInt(process.env.RATE_LIMIT_MOBILE_WINDOW_SEC, 3600),
    adminLoginMax: parsePositiveInt(process.env.RATE_LIMIT_ADMIN_LOGIN_MAX, 5),
    adminLoginWindowSec: parsePositiveInt(process.env.RATE_LIMIT_ADMIN_LOGIN_WINDOW_SEC, 900),
  };
}

/**
 * Redis-backed fixed-window counter rate limiter.
 * Fails open with a warning if Redis is unavailable (except when failClosed=true, e.g. admin login).
 */
export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSec: number;
  failClosed?: boolean;
}): Promise<RateLimitResult> {
  const { key, limit, windowSec, failClosed = false } = params;

  try {
    const redis = getRedisClient();
    if (redis.status === "wait") {
      await Promise.race([
        redis.connect(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Redis connect timeout")), 600)),
      ]);
    }
    if (redis.status !== "ready") {
      throw new Error("Redis not ready");
    }

    const count = await Promise.race([
      redis.incr(key),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Redis incr timeout")), 600)),
    ]);

    if (count === 1) {
      await redis.expire(key, windowSec);
    }

    if (count > limit) {
      const ttl = await redis.ttl(key);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: ttl > 0 ? ttl : windowSec,
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - count),
      retryAfterSec: 0,
    };
  } catch (error) {
    logger.warn("rate_limit_redis_unavailable", {
      failClosed,
      message: error instanceof Error ? error.message : String(error),
    });
    if (failClosed) {
      return { allowed: false, remaining: 0, retryAfterSec: 60 };
    }
    return { allowed: true, remaining: limit, retryAfterSec: 0 };
  }
}

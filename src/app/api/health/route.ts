import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";
import { checkRedisHealth } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const [database, redis] = await Promise.all([
    checkDatabaseHealth(),
    checkRedisHealth(),
  ]);

  const healthy = database.ok && redis.ok;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      services: {
        database: {
          status: database.ok ? "up" : "down",
          latencyMs: database.latencyMs,
        },
        redis: {
          status: redis.ok ? "up" : "down",
          latencyMs: redis.latencyMs,
        },
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, private",
      },
    },
  );
}

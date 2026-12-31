import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "./ip";
import { logger } from "./logger";
import { getRedisClient } from "./redis";

export const ADMIN_SESSION_COOKIE = "nfb_admin_session";
export const ADMIN_SESSION_TTL_SEC = 8 * 60 * 60; // 8 hours

export interface AdminSession {
  adminId: string;
  email: string;
  name: string;
  csrfToken: string;
  createdAt: string;
}

function hashSessionToken(token: string): string {
  const secret = process.env.SESSION_SECRET || "nfb-dev-session-secret";
  return crypto.createHmac("sha256", secret).update(token).digest("hex");
}

function sessionRedisKey(token: string): string {
  return `nfb:admin:sess:${hashSessionToken(token)}`;
}

async function ensureRedisReady() {
  const redis = getRedisClient();
  if (redis.status === "wait") {
    await Promise.race([
      redis.connect(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Redis timeout")), 1500)),
    ]);
  }
  if (redis.status !== "ready") {
    throw new Error("Redis unavailable for admin session");
  }
  return redis;
}

export async function createAdminSession(admin: {
  id: string;
  email: string;
  name: string;
}): Promise<{ token: string; session: AdminSession }> {
  const redis = await ensureRedisReady();
  const token = crypto.randomBytes(32).toString("hex");
  const csrfToken = crypto.randomBytes(32).toString("hex");
  const session: AdminSession = {
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    csrfToken,
    createdAt: new Date().toISOString(),
  };

  await redis.set(sessionRedisKey(token), JSON.stringify(session), "EX", ADMIN_SESSION_TTL_SEC);
  return { token, session };
}

export async function getAdminSessionByToken(token: string): Promise<AdminSession | null> {
  if (!token || token.length < 32) return null;
  try {
    const redis = await ensureRedisReady();
    const raw = await redis.get(sessionRedisKey(token));
    if (!raw) return null;
    return JSON.parse(raw) as AdminSession;
  } catch (error) {
    logger.warn("admin_session_lookup_failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export async function destroyAdminSession(token: string): Promise<void> {
  if (!token) return;
  try {
    const redis = await ensureRedisReady();
    await redis.del(sessionRedisKey(token));
  } catch {
    // ignore cleanup failures
  }
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SEC,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export function verifyCsrfToken(expected: string, provided: string | null): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function extractSessionTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name === ADMIN_SESSION_COOKIE) {
      return decodeURIComponent(part.slice(eqIndex + 1).trim());
    }
  }
  return null;
}

export async function getRequestSessionToken(request?: Request): Promise<string | null> {
  if (request) {
    const fromHeader = extractSessionTokenFromRequest(request);
    if (fromHeader) return fromHeader;
  }
  try {
    const cookieStore = await cookies();
    return cookieStore.get(ADMIN_SESSION_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

export const ADMIN_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private",
} as const;

export async function requireAdminAuth(
  request: Request,
  options?: { requireCsrf?: boolean },
): Promise<
  | { ok: true; session: AdminSession; token: string }
  | { ok: false; response: NextResponse }
> {
  const token = await getRequestSessionToken(request);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401, headers: ADMIN_NO_STORE_HEADERS },
      ),
    };
  }

  const session = await getAdminSessionByToken(token);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Session expired. Please sign in again." },
        { status: 401, headers: ADMIN_NO_STORE_HEADERS },
      ),
    };
  }

  const needCsrf =
    options?.requireCsrf ?? !["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase());

  if (needCsrf) {
    if (!isSameOriginRequest(request)) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "Cross-origin request blocked." },
          { status: 403, headers: ADMIN_NO_STORE_HEADERS },
        ),
      };
    }

    const providedCsrf = request.headers.get("x-csrf-token");
    if (!verifyCsrfToken(session.csrfToken, providedCsrf)) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "Invalid CSRF token." },
          { status: 403, headers: ADMIN_NO_STORE_HEADERS },
        ),
      };
    }
  }

  return { ok: true, session, token };
}

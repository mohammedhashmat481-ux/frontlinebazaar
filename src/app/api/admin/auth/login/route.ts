import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  ADMIN_NO_STORE_HEADERS,
  attachSessionCookie,
  createAdminSession,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { extractClientIp, hashIp, isSameOriginRequest } from "@/lib/ip";
import { logger } from "@/lib/logger";
import { checkRateLimit, getLeadRateLimitConfig } from "@/lib/rate-limit";
import { adminLoginSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { ok: false, error: "Cross-origin request blocked." },
        { status: 403, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    const clientIp = extractClientIp(request.headers);
    const ipHash = hashIp(clientIp);
    const cfg = getLeadRateLimitConfig();

    const rate = await checkRateLimit({
      key: `nfb:rl:admin-login:${ipHash}`,
      limit: cfg.adminLoginMax,
      windowSec: cfg.adminLoginWindowSec,
      failClosed: true,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: {
            ...ADMIN_NO_STORE_HEADERS,
            "Retry-After": String(rate.retryAfterSec),
          },
        },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const admin = await prisma.adminUser.findUnique({ where: { email } });

    if (!admin || !admin.isActive) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    const passwordValid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    const { token, session } = await createAdminSession({
      id: admin.id,
      email: admin.email,
      name: admin.name,
    });

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    logger.info("admin_login_success", { adminId: admin.id });

    const response = NextResponse.json(
      {
        ok: true,
        admin: {
          id: session.adminId,
          email: session.email,
          name: session.name,
        },
        csrfToken: session.csrfToken,
      },
      { status: 200, headers: ADMIN_NO_STORE_HEADERS },
    );

    attachSessionCookie(response, token);
    return response;
  } catch (error) {
    logger.error("admin_login_error", {
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { ok: false, error: "Unable to sign in right now. Please try again." },
      { status: 500, headers: ADMIN_NO_STORE_HEADERS },
    );
  }
}

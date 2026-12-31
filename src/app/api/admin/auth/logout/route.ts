import { NextResponse } from "next/server";
import {
  ADMIN_NO_STORE_HEADERS,
  clearSessionCookie,
  destroyAdminSession,
  requireAdminAuth,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  await destroyAdminSession(auth.token);

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
  clearSessionCookie(response);
  return response;
}

import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  return NextResponse.json(
    {
      ok: true,
      admin: {
        id: auth.session.adminId,
        email: auth.session.email,
        name: auth.session.name,
      },
      csrfToken: auth.session.csrfToken,
    },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

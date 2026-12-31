import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { isCrmWebhookConfigured, resendLeadToCrm } from "@/lib/crm";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  if (!isCrmWebhookConfigured()) {
    return NextResponse.json(
      { ok: false, error: "CRM webhook is not configured in environment variables." },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const { id } = await context.params;
  const result = await resendLeadToCrm(id);
  if (!result) {
    return NextResponse.json(
      { ok: false, error: "Lead not found." },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: result.status === "SENT",
      result,
    },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

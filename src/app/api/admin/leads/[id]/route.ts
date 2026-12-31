import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { adminLeadUpdateSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const rawBody = await request.json().catch(() => null);
  const parsed = adminLeadUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Lead not found." },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const updated = await prisma.lead.update({
    where: { id },
    data: {
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
    },
  });

  return NextResponse.json(
    {
      ok: true,
      lead: {
        ...updated,
        loanAmount: updated.loanAmount !== null ? Number(updated.loanAmount) : null,
        monthlyIncome: updated.monthlyIncome !== null ? Number(updated.monthlyIncome) : null,
        consentAt: updated.consentAt.toISOString(),
        crmSyncedAt: updated.crmSyncedAt ? updated.crmSyncedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

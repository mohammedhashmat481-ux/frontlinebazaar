import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEFAULT_SITE_SETTINGS } from "@/lib/public-data";
import { refreshPublicPages } from "@/lib/revalidate";
import { adminSettingsSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  const row = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  const settings = row
    ? {
        contactPhone: row.contactPhone,
        contactEmail: row.contactEmail,
        contactAddress: row.contactAddress,
        foirPercent: Number(row.foirPercent),
        defaultEmiRate: Number(row.defaultEmiRate),
        defaultEligibilityRate: Number(row.defaultEligibilityRate),
        footerDisclaimer: row.footerDisclaimer,
      }
    : DEFAULT_SITE_SETTINGS;

  return NextResponse.json(
    { ok: true, settings },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

export async function PUT(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  const parsed = adminSettingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid settings values." },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const updated = await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: parsed.data,
    create: {
      id: 1,
      ...parsed.data,
    },
  });

  await refreshPublicPages();

  return NextResponse.json(
    {
      ok: true,
      settings: {
        contactPhone: updated.contactPhone,
        contactEmail: updated.contactEmail,
        contactAddress: updated.contactAddress,
        foirPercent: Number(updated.foirPercent),
        defaultEmiRate: Number(updated.defaultEmiRate),
        defaultEligibilityRate: Number(updated.defaultEligibilityRate),
        footerDisclaimer: updated.footerDisclaimer,
      },
    },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

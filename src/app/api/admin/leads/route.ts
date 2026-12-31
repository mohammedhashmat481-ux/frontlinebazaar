import { NextResponse } from "next/server";
import { buildLeadsWhereClause } from "@/lib/admin-leads-query";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_PAGE_SIZES = new Set([25, 50, 100]);

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const rawPageSize = Number.parseInt(searchParams.get("pageSize") || "25", 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize = ALLOWED_PAGE_SIZES.has(rawPageSize) ? rawPageSize : 25;
  const where = buildLeadsWhereClause(searchParams);

  const [total, items] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json(
    {
      ok: true,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      items: items.map((l) => ({
        ...l,
        loanAmount: l.loanAmount !== null ? Number(l.loanAmount) : null,
        monthlyIncome: l.monthlyIncome !== null ? Number(l.monthlyIncome) : null,
        consentAt: l.consentAt.toISOString(),
        crmSyncedAt: l.crmSyncedAt ? l.crmSyncedAt.toISOString() : null,
        createdAt: l.createdAt.toISOString(),
        updatedAt: l.updatedAt.toISOString(),
      })),
    },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

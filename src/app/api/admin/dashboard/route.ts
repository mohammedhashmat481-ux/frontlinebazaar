import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function getIstBoundaries(now = new Date()) {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const day = istNow.getUTCDate();

  const startOfTodayUtc = new Date(Date.UTC(year, month, day) - IST_OFFSET_MS);

  // Monday as start of week in IST
  const dayOfWeek = istNow.getUTCDay(); // 0=Sun..6=Sat
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const startOfWeekUtc = new Date(startOfTodayUtc.getTime() - daysSinceMonday * 86_400_000);

  const startOfMonthUtc = new Date(Date.UTC(year, month, 1) - IST_OFFSET_MS);
  const startOf30DaysUtc = new Date(startOfTodayUtc.getTime() - 29 * 86_400_000);

  return {
    startOfTodayUtc,
    startOfWeekUtc,
    startOfMonthUtc,
    startOf30DaysUtc,
  };
}

function toIstDateKey(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  const { startOfTodayUtc, startOfWeekUtc, startOfMonthUtc, startOf30DaysUtc } =
    getIstBoundaries();

  const [
    todayCount,
    weekCount,
    monthCount,
    totalCount,
    failedCrmCount,
    typeGroups,
    recent30DaysLeads,
    latestLeads,
  ] = await Promise.all([
    prisma.lead.count({ where: { createdAt: { gte: startOfTodayUtc } } }),
    prisma.lead.count({ where: { createdAt: { gte: startOfWeekUtc } } }),
    prisma.lead.count({ where: { createdAt: { gte: startOfMonthUtc } } }),
    prisma.lead.count(),
    prisma.lead.count({ where: { crmSyncStatus: "FAILED" } }),
    prisma.lead.groupBy({
      by: ["leadType"],
      _count: { _all: true },
    }),
    prisma.lead.findMany({
      where: { createdAt: { gte: startOf30DaysUtc } },
      select: { createdAt: true },
    }),
    prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        referenceNumber: true,
        leadType: true,
        status: true,
        fullName: true,
        mobile: true,
        city: true,
        loanTypeNameSnapshot: true,
        creditCardNameSnapshot: true,
        calculatorType: true,
        crmSyncStatus: true,
        createdAt: true,
      },
    }),
  ]);

  const byType = { LOAN: 0, CREDIT_CARD: 0, CALCULATOR: 0 };
  for (const row of typeGroups) {
    byType[row.leadType] = row._count._all;
  }

  // Build continuous 30-day IST series
  const dayCounts = new Map<string, number>();
  for (let i = 0; i < 30; i += 1) {
    const dayDate = new Date(startOf30DaysUtc.getTime() + i * 86_400_000);
    dayCounts.set(toIstDateKey(dayDate), 0);
  }
  for (const row of recent30DaysLeads) {
    const key = toIstDateKey(row.createdAt);
    if (dayCounts.has(key)) {
      dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
    }
  }

  const trend30Days = Array.from(dayCounts.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  return NextResponse.json(
    {
      ok: true,
      counts: {
        today: todayCount,
        thisWeek: weekCount,
        thisMonth: monthCount,
        total: totalCount,
        failedCrmSyncs: failedCrmCount,
      },
      byType,
      trend30Days,
      latestLeads: latestLeads.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Badge, Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { formatIndianNumber } from "@/lib/format";
import type { AdminDashboardData } from "./types";

export interface DashboardTabProps {
  onJumpToFailedCrm: () => void;
  onUnauthorized: () => void;
}

function formatIstDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DashboardTab({
  onJumpToFailedCrm,
  onUnauthorized,
}: DashboardTabProps) {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = (await res.json()) as AdminDashboardData & { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error || "Failed to load dashboard.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Could not load dashboard"
        description={error || "Unexpected error."}
        action={<Button onClick={() => void load()}>Retry</Button>}
      />
    );
  }

  const maxDaily = Math.max(1, ...data.trend30Days.map((d) => d.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">Overview (IST)</h2>
          <p className="text-sm text-[#475569]">
            Lead metrics calculated in Asia/Kolkata timezone.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {/* Failed CRM alert */}
      {data.counts.failedCrmSyncs > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                {data.counts.failedCrmSyncs} failed CRM sync
                {data.counts.failedCrmSyncs === 1 ? "" : "s"}
              </p>
              <p className="text-xs text-[#475569]">
                Leads are safely saved in PostgreSQL. You can resend them from the Leads tab.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={onJumpToFailedCrm}>
            View Failed Leads
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: "Today", value: data.counts.today },
          { label: "This Week", value: data.counts.thisWeek },
          { label: "This Month", value: data.counts.thisMonth },
          { label: "Total Leads", value: data.counts.total },
          { label: "Failed CRM Syncs", value: data.counts.failedCrmSyncs, danger: data.counts.failedCrmSyncs > 0 },
        ].map((kpi) => (
          <Card key={kpi.label} padding="sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
              {kpi.label}
            </p>
            <p
              className={`mt-2 text-3xl font-extrabold ${
                kpi.danger ? "text-[#DC2626]" : "text-[#0F172A]"
              }`}
            >
              {formatIndianNumber(kpi.value)}
            </p>
          </Card>
        ))}
      </div>

      {/* Split by Type + 30-Day Trend */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <h3 className="text-base font-bold text-[#0F172A]">Leads by Category</h3>
          <dl className="mt-4 space-y-3">
            {[
              { label: "Loans", count: data.byType.LOAN, color: "bg-[#1D4ED8]" },
              { label: "Credit Cards", count: data.byType.CREDIT_CARD, color: "bg-[#059669]" },
              { label: "Calculators", count: data.byType.CALCULATOR, color: "bg-slate-600" },
            ].map((row) => {
              const pct =
                data.counts.total > 0
                  ? Math.round((row.count / data.counts.total) * 100)
                  : 0;
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-sm">
                    <dt className="font-medium text-[#475569]">{row.label}</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {formatIndianNumber(row.count)} ({pct}%)
                    </dd>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </dl>
        </Card>

        <Card className="lg:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0F172A]">30-Day Lead Trend</h3>
            <span className="text-xs text-[#475569]">Daily totals (IST)</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox="0 0 600 160"
              role="img"
              aria-label="30-day lead submission trend chart"
              className="h-44 w-full min-w-[420px]"
            >
              {data.trend30Days.map((point, idx) => {
                const barWidth = 14;
                const gap = 6;
                const x = idx * (barWidth + gap) + 4;
                const height = Math.max(4, Math.round((point.count / maxDaily) * 120));
                const y = 135 - height;
                return (
                  <g key={point.date}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      rx="4"
                      fill={point.count > 0 ? "#1D4ED8" : "#E2E8F0"}
                    >
                      <title>{`${point.date}: ${point.count} lead(s)`}</title>
                    </rect>
                    {idx % 5 === 0 && (
                      <text
                        x={x + barWidth / 2}
                        y="154"
                        textAnchor="middle"
                        className="fill-[#475569] text-[10px]"
                      >
                        {point.date.slice(5)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </Card>
      </div>

      {/* Latest 10 Leads */}
      <Card>
        <h3 className="text-base font-bold text-[#0F172A]">Latest 10 Leads</h3>
        {data.latestLeads.length === 0 ? (
          <p className="mt-3 text-sm text-[#475569]">No leads received yet.</p>
        ) : (
          <>
            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                    <th className="py-2.5 pr-3">Reference</th>
                    <th className="py-2.5 pr-3">Name</th>
                    <th className="py-2.5 pr-3">Mobile</th>
                    <th className="py-2.5 pr-3">Type</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">CRM</th>
                    <th className="py-2.5">Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {data.latestLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#0F172A]">
                        {lead.referenceNumber}
                      </td>
                      <td className="py-3 pr-3 font-medium text-[#0F172A]">{lead.fullName}</td>
                      <td className="py-3 pr-3 text-[#475569]">{lead.mobile}</td>
                      <td className="py-3 pr-3">
                        <Badge variant="primary">{lead.leadType.replace("_", " ")}</Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge>{lead.status}</Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge
                          variant={
                            lead.crmSyncStatus === "SENT"
                              ? "success"
                              : lead.crmSyncStatus === "FAILED"
                                ? "error"
                                : "neutral"
                          }
                        >
                          {lead.crmSyncStatus}
                        </Badge>
                      </td>
                      <td className="py-3 text-xs text-[#475569]">
                        {formatIstDateTime(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {data.latestLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0F172A]">
                      {lead.referenceNumber}
                    </span>
                    <Badge>{lead.status}</Badge>
                  </div>
                  <p className="mt-1 font-semibold text-[#0F172A]">{lead.fullName}</p>
                  <p className="text-xs text-[#475569]">
                    {lead.mobile} · {lead.city}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="primary">{lead.leadType.replace("_", " ")}</Badge>
                    <Badge
                      variant={
                        lead.crmSyncStatus === "SENT"
                          ? "success"
                          : lead.crmSyncStatus === "FAILED"
                            ? "error"
                            : "neutral"
                      }
                    >
                      CRM: {lead.crmSyncStatus}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

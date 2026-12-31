"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, RefreshCw, Send } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
} from "@/components/ui";
import { formatINR } from "@/lib/format";
import type { AdminLeadRecord, CrmSyncStatusValue, LeadStatusValue } from "./types";

export interface LeadsTabProps {
  csrfToken: string;
  initialCrmFilter?: string;
  onToast: (message: string, type?: "success" | "error") => void;
  onUnauthorized: () => void;
}

const STATUS_OPTIONS = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "CONVERTED", label: "Converted" },
  { value: "REJECTED", label: "Rejected" },
];

function statusVariant(status: LeadStatusValue) {
  if (status === "CONVERTED") return "success";
  if (status === "REJECTED") return "error";
  if (status === "CONTACTED") return "primary";
  return "neutral";
}

function crmVariant(status: CrmSyncStatusValue) {
  if (status === "SENT") return "success";
  if (status === "FAILED") return "error";
  if (status === "PENDING") return "warning";
  return "neutral";
}

export function LeadsTab({
  csrfToken,
  initialCrmFilter = "",
  onToast,
  onUnauthorized,
}: LeadsTabProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [crmFilter, setCrmFilter] = useState(initialCrmFilter);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [items, setItems] = useState<AdminLeadRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedLead, setSelectedLead] = useState<AdminLeadRecord | null>(null);
  const [editStatus, setEditStatus] = useState<LeadStatusValue>("NEW");
  const [editNotes, setEditNotes] = useState("");
  const [savingLead, setSavingLead] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);

  useEffect(() => {
    setCrmFilter(initialCrmFilter);
    setPage(1);
  }, [initialCrmFilter]);

  const buildQueryString = useCallback(
    (includePagination: boolean) => {
      const params = new URLSearchParams();
      if (includePagination) {
        params.set("page", String(page));
        params.set("pageSize", String(pageSize));
      }
      if (search.trim()) params.set("search", search.trim());
      if (typeFilter) params.set("type", typeFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (crmFilter) params.set("crmStatus", crmFilter);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      return params.toString();
    },
    [page, pageSize, search, typeFilter, statusFilter, crmFilter, dateFrom, dateTo],
  );

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildQueryString(true);
      const res = await fetch(`/api/admin/leads?${qs}`, { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        items?: AdminLeadRecord[];
        total?: number;
        totalPages?: number;
      };
      if (res.ok && data.ok) {
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [buildQueryString, onUnauthorized]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const openDetail = (lead: AdminLeadRecord) => {
    setSelectedLead(lead);
    setEditStatus(lead.status);
    setEditNotes(lead.notes || "");
  };

  const handleSaveLead = async () => {
    if (!selectedLead) return;
    setSavingLead(true);
    try {
      const res = await fetch(`/api/admin/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ status: editStatus, notes: editNotes }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; lead?: AdminLeadRecord; error?: string };
      if (!res.ok || !data.ok || !data.lead) {
        onToast(data.error || "Could not update lead.", "error");
        return;
      }
      setSelectedLead(data.lead);
      setItems((prev) => prev.map((l) => (l.id === data.lead!.id ? data.lead! : l)));
      onToast("Lead updated.");
    } finally {
      setSavingLead(false);
    }
  };

  const handleResendCrm = async (leadId: string) => {
    setResendingId(leadId);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}/resend-crm`, {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        result?: { status: CrmSyncStatusValue; error: string | null };
      };
      if (data.ok) {
        onToast("Lead sent to CRM successfully.");
      } else {
        onToast(data.error || data.result?.error || "CRM delivery failed.", "error");
      }
      await loadLeads();
    } finally {
      setResendingId(null);
    }
  };

  const exportUrl = `/api/admin/leads/export?${buildQueryString(false)}`;

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            label="Search"
            placeholder="Name, mobile, ref..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Type"
            placeholder="All types"
            options={[
              { value: "LOAN", label: "Loan" },
              { value: "CREDIT_CARD", label: "Credit Card" },
              { value: "CALCULATOR", label: "Calculator" },
            ]}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="CRM Sync"
            placeholder="All CRM states"
            options={[
              { value: "SENT", label: "Sent" },
              { value: "FAILED", label: "Failed" },
              { value: "PENDING", label: "Pending" },
              { value: "SKIPPED", label: "Skipped" },
            ]}
            value={crmFilter}
            onChange={(e) => {
              setCrmFilter(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="From Date (IST)"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="To Date (IST)"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <p className="text-sm text-[#475569]">
            Showing <strong className="text-[#0F172A]">{items.length}</strong> of{" "}
            <strong className="text-[#0F172A]">{total}</strong> leads
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="min-h-[44px] rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-sm font-medium text-[#0F172A]"
            >
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
            <Button variant="secondary" size="sm" onClick={() => void loadLeads()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </Button>
            <a
              href={exportUrl}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#1D4ED8] px-4 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </a>
          </div>
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching leads"
          description="Try clearing or adjusting your filters."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card padding="none" className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFC]">
                  <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Applicant</th>
                    <th className="px-4 py-3">Type / Product</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">CRM Sync</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {items.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-4 py-3 align-top">
                        <p className="font-mono text-xs font-bold text-[#0F172A]">
                          {lead.referenceNumber}
                        </p>
                        <p className="mt-0.5 text-xs text-[#475569]">
                          {new Date(lead.createdAt).toLocaleDateString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-[#0F172A]">{lead.fullName}</p>
                        <p className="text-xs text-[#475569]">
                          {lead.mobile} · {lead.city}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <Badge variant="primary">{lead.leadType.replace("_", " ")}</Badge>
                        <p className="mt-1 text-xs text-[#475569]">
                          {lead.loanTypeNameSnapshot ||
                            lead.creditCardNameSnapshot ||
                            lead.calculatorType ||
                            "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <Badge variant={statusVariant(lead.status)}>{lead.status}</Badge>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <Badge variant={crmVariant(lead.crmSyncStatus)}>
                          {lead.crmSyncStatus}
                        </Badge>
                        {lead.crmSyncError && (
                          <p className="mt-1 max-w-[180px] truncate text-xs text-[#DC2626]">
                            {lead.crmSyncError}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top text-right">
                        <div className="inline-flex items-center gap-2">
                          {lead.crmSyncStatus === "FAILED" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={resendingId === lead.id}
                              onClick={() => void handleResendCrm(lead.id)}
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              Resend to CRM
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openDetail(lead)}
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {items.map((lead) => (
              <Card key={lead.id} padding="sm" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#0F172A]">
                    {lead.referenceNumber}
                  </span>
                  <Badge variant={statusVariant(lead.status)}>{lead.status}</Badge>
                </div>
                <div>
                  <p className="font-semibold text-[#0F172A]">{lead.fullName}</p>
                  <p className="text-xs text-[#475569]">
                    {lead.mobile} · {lead.city}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary">{lead.leadType.replace("_", " ")}</Badge>
                  <Badge variant={crmVariant(lead.crmSyncStatus)}>
                    CRM: {lead.crmSyncStatus}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="secondary" onClick={() => openDetail(lead)}>
                    View &amp; Edit
                  </Button>
                  {lead.crmSyncStatus === "FAILED" && (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={resendingId === lead.id}
                      onClick={() => void handleResendCrm(lead.id)}
                    >
                      Resend to CRM
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-sm font-medium text-[#475569]">
              Page {page} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </>
      )}

      {/* Detail & Notes Modal */}
      <Modal
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        title={selectedLead ? `Lead ${selectedLead.referenceNumber}` : "Lead Details"}
        maxWidthClass="max-w-2xl"
      >
        {selectedLead && (
          <div className="space-y-5 text-sm">
            <dl className="grid grid-cols-1 gap-3 rounded-xl bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#475569]">Full Name</dt>
                <dd className="font-semibold text-[#0F172A]">{selectedLead.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Mobile</dt>
                <dd className="font-semibold text-[#0F172A]">{selectedLead.mobile}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Email</dt>
                <dd className="font-semibold text-[#0F172A]">{selectedLead.email || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">City / PIN</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {selectedLead.city}
                  {selectedLead.pinCode ? ` (${selectedLead.pinCode})` : ""}
                </dd>
              </div>
              {selectedLead.loanTypeNameSnapshot && (
                <div>
                  <dt className="text-xs text-[#475569]">Loan Type</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {selectedLead.loanTypeNameSnapshot}
                  </dd>
                </div>
              )}
              {selectedLead.loanAmount !== null && (
                <div>
                  <dt className="text-xs text-[#475569]">Loan Amount</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {formatINR(selectedLead.loanAmount)}
                  </dd>
                </div>
              )}
              {selectedLead.creditCardNameSnapshot && (
                <div>
                  <dt className="text-xs text-[#475569]">Preferred Card</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {selectedLead.creditCardNameSnapshot}
                  </dd>
                </div>
              )}
              {selectedLead.employmentType && (
                <div>
                  <dt className="text-xs text-[#475569]">Employment / Monthly Income</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {selectedLead.employmentType}
                    {selectedLead.monthlyIncome !== null
                      ? ` · ${formatINR(selectedLead.monthlyIncome)}`
                      : ""}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-[#475569]">CRM Sync</dt>
                <dd className="mt-0.5 flex items-center gap-2">
                  <Badge variant={crmVariant(selectedLead.crmSyncStatus)}>
                    {selectedLead.crmSyncStatus}
                  </Badge>
                  <span className="text-xs text-[#475569]">
                    ({selectedLead.crmSyncAttempts} attempt{selectedLead.crmSyncAttempts === 1 ? "" : "s"})
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#475569]">Consent Timestamp</dt>
                <dd className="text-xs font-medium text-[#0F172A]">
                  {new Date(selectedLead.consentAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </dd>
              </div>
            </dl>

            {selectedLead.calculatorData && (
              <div className="rounded-xl border border-[#E2E8F0] p-3">
                <p className="text-xs font-bold uppercase text-[#475569]">
                  Calculator Values ({selectedLead.calculatorType})
                </p>
                <pre className="mt-2 overflow-x-auto text-xs text-[#0F172A]">
                  {JSON.stringify(selectedLead.calculatorData, null, 2)}
                </pre>
              </div>
            )}

            <Select
              label="Lead Status"
              options={STATUS_OPTIONS}
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as LeadStatusValue)}
            />

            <div>
              <label
                htmlFor="lead-notes-input"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Internal Notes
              </label>
              <textarea
                id="lead-notes-input"
                rows={4}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add call notes or follow-up details..."
                className="w-full rounded-[10px] border border-[#E2E8F0] p-3 text-base text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {selectedLead.crmSyncStatus === "FAILED" && (
                <Button
                  variant="secondary"
                  loading={resendingId === selectedLead.id}
                  onClick={() => void handleResendCrm(selectedLead.id)}
                >
                  Resend to CRM
                </Button>
              )}
              <Button variant="secondary" onClick={() => setSelectedLead(null)}>
                Close
              </Button>
              <Button loading={savingLead} onClick={() => void handleSaveLead()}>
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

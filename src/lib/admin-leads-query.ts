import type { CrmSyncStatus, LeadStatus, LeadType, Prisma } from "@prisma/client";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function buildLeadsWhereClause(searchParams: URLSearchParams): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = {};

  const search = (searchParams.get("search") || "").trim();
  if (search) {
    where.OR = [
      { fullName: { contains: search, mode: "insensitive" } },
      { mobile: { contains: search } },
      { referenceNumber: { contains: search, mode: "insensitive" } },
      { city: { contains: search, mode: "insensitive" } },
    ];
  }

  const type = searchParams.get("type");
  if (type === "LOAN" || type === "CREDIT_CARD" || type === "CALCULATOR") {
    where.leadType = type as LeadType;
  }

  const status = searchParams.get("status");
  if (
    status === "NEW" ||
    status === "CONTACTED" ||
    status === "CONVERTED" ||
    status === "REJECTED"
  ) {
    where.status = status as LeadStatus;
  }

  const crmStatus = searchParams.get("crmStatus");
  if (
    crmStatus === "SKIPPED" ||
    crmStatus === "PENDING" ||
    crmStatus === "SENT" ||
    crmStatus === "FAILED"
  ) {
    where.crmSyncStatus = crmStatus as CrmSyncStatus;
  }

  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const createdAtFilter: Prisma.DateTimeFilter = {};

  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    const [y, m, d] = dateFrom.split("-").map(Number);
    createdAtFilter.gte = new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS);
  }
  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    const [y, m, d] = dateTo.split("-").map(Number);
    createdAtFilter.lt = new Date(Date.UTC(y, m - 1, d + 1) - IST_OFFSET_MS);
  }

  if (createdAtFilter.gte || createdAtFilter.lt) {
    where.createdAt = createdAtFilter;
  }

  return where;
}

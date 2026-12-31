import { NextResponse } from "next/server";
import { buildLeadsWhereClause } from "@/lib/admin-leads-query";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { escapeCsvCell } from "@/lib/format";

export const dynamic = "force-dynamic";

const MAX_EXPORT_ROWS = 10_000;

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const where = buildLeadsWhereClause(searchParams);

  const leads = await prisma.lead.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: MAX_EXPORT_ROWS,
  });

  const headers = [
    "Reference Number",
    "Date (UTC)",
    "Lead Type",
    "Status",
    "Full Name",
    "Mobile",
    "Email",
    "City",
    "PIN Code",
    "Product",
    "Loan Amount",
    "Employment Type",
    "Monthly Income",
    "Calculator Data",
    "CRM Sync Status",
    "Consent At",
    "Notes",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...leads.map((l) => {
      const product =
        l.leadType === "LOAN"
          ? l.loanTypeNameSnapshot
          : l.leadType === "CREDIT_CARD"
            ? l.creditCardNameSnapshot
            : l.calculatorType
              ? `${l.calculatorType} Calculator`
              : "";

      return [
        l.referenceNumber,
        l.createdAt.toISOString(),
        l.leadType,
        l.status,
        l.fullName,
        l.mobile,
        l.email ?? "",
        l.city,
        l.pinCode ?? "",
        product ?? "",
        l.loanAmount !== null ? Number(l.loanAmount) : "",
        l.employmentType ?? "",
        l.monthlyIncome !== null ? Number(l.monthlyIncome) : "",
        l.calculatorData ? JSON.stringify(l.calculatorData) : "",
        l.crmSyncStatus,
        l.consentAt.toISOString(),
        l.notes ?? "",
      ]
        .map(escapeCsvCell)
        .join(",");
    }),
  ];

  const csvBody = "\uFEFF" + lines.join("\r\n");
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      ...ADMIN_NO_STORE_HEADERS,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nfb-leads-${dateStamp}.csv"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

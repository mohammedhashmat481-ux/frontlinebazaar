import type { Metadata } from "next";
import { LoansPageClient } from "@/components/loans/LoansPageClient";
import { DEV_PREVIEW_LOAN_TYPES } from "@/lib/loan-explorer";
import { getPublicLoanTypes } from "@/lib/public-data";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Loans — Filter All Categories & Apply Online",
  description:
    "Filter Personal, Home, Business, Car, Two Wheeler, Property, Gold, and Education loans by amount, profile, and purpose on one page at New Frontline Bazaar.",
  alternates: { canonical: "/" },
};

export default async function LoansPage() {
  const dbLoanTypes = await getPublicLoanTypes();
  const useDevPreview =
    process.env.NODE_ENV !== "production" && dbLoanTypes.length === 0;

  return (
    <LoansPageClient
      loanTypes={useDevPreview ? DEV_PREVIEW_LOAN_TYPES : dbLoanTypes}
      isDevPreview={useDevPreview}
    />
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { CalculatorsPageClient } from "@/components/calculators/CalculatorsPageClient";
import { Skeleton } from "@/components/ui";
import { getPublicSiteSettings } from "@/lib/public-data";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "EMI & Loan Eligibility Calculators",
  description:
    "Calculate your monthly EMI, total interest, and estimated loan eligibility instantly in your browser with New Frontline Bazaar.",
  alternates: { canonical: "/calculators" },
};

export default async function CalculatorsPage() {
  const settings = await getPublicSiteSettings();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <CalculatorsPageClient settings={settings} />
    </Suspense>
  );
}

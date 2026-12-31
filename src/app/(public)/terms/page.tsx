import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms of Use for New Frontline Bazaar (newfrontlinebazaar.in).",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <section className="py-12 md:py-20">
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
        <Badge variant="warning" className="mb-4">
          Placeholder — Pending Legal Review
        </Badge>
        <h1 className="text-[32px] font-extrabold leading-tight tracking-tight text-[#0F172A] md:text-[48px]">
          Terms of Use
        </h1>
        <p className="mt-4 text-base text-[#475569]">
          This page contains draft placeholders for New Frontline Bazaar
          (newfrontlinebazaar.in). Replace the sections below with counsel-approved
          terms before launch.
        </p>

        <div className="mt-8 space-y-6">
          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">1. Role of New Frontline Bazaar</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Confirm that New Frontline Bazaar is a financial
              lead-generation and facilitation platform and is not a bank, NBFC, or direct
              lender. Final credit decisions, interest rates, fees, and sanctions are made
              solely by the lending partner.]
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">2. Calculator Estimates</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: State that EMI and loan eligibility figures shown on the
              Calculators page are mathematical estimates for illustration only and do not
              represent a loan offer or approval guarantee.]
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">3. User Responsibilities</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Specify accuracy of submitted inquiry details, lawful use
              of the site, and prohibition on automated scraping or abusive submissions.]
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">4. Limitation of Liability &amp; Jurisdiction</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Insert limitation of liability, intellectual property
              terms, governing law of India, and designated court jurisdiction.]
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}

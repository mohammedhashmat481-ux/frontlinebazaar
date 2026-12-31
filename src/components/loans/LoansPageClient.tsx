"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Landmark,
  PhoneCall,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { calculateEmi } from "@/lib/calculators";
import { formatINR } from "@/lib/format";
import { getLoanIcon } from "@/lib/icons";
import {
  LOAN_EXPLORER_CATEGORIES,
  matchLoanTypeId,
  type LoanCategoryTabId,
  type LoanFilterGroupId,
  type LoanFilterOption,
} from "@/lib/loan-explorer";
import type { PublicLoanType } from "@/lib/public-data";
import { LoanLeadForm } from "@/components/forms/LoanLeadForm";
import { Badge, Button, EmptyState } from "@/components/ui";
import { LoanExplorer } from "./LoanExplorer";

export interface LoansPageClientProps {
  loanTypes: PublicLoanType[];
  isDevPreview?: boolean;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Filter & fill one form",
    description:
      "Pick your loan category, amount, or purpose above — everything prefills cleanly into one short inquiry.",
    icon: ClipboardList,
  },
  {
    step: "02",
    title: "Personal callback",
    description:
      "A New Frontline Bazaar specialist reviews your inquiry and walks you through available partner paths.",
    icon: PhoneCall,
  },
  {
    step: "03",
    title: "Lender decides",
    description:
      "The lending partner evaluates eligibility, interest rate, fees, and final sanction.",
    icon: Landmark,
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Is New Frontline Bazaar a bank or direct lender?",
    a: "No. New Frontline Bazaar is an independent lead-generation and financial facilitation platform. All loan approvals, interest rates, fees, and final terms are decided solely by the respective lending partner.",
  },
  {
    q: "Why are all loan types and options on one page?",
    a: "So you can compare categories, target amounts, applicant profiles, and purposes side by side with filters and send a single inquiry—without bouncing through dozens of separate pages.",
  },
  {
    q: "What information do I need to submit an inquiry?",
    a: "Only your name, mobile number, city, loan category, approximate loan amount, employment type, and monthly income. We never ask for PAN, Aadhaar, OTPs, or banking passwords on this website.",
  },
  {
    q: "Does submitting this form affect my credit score?",
    a: "Submitting an inquiry on New Frontline Bazaar does not run a credit bureau check. Any formal credit check happens only if you choose to proceed directly with a lending partner.",
  },
  {
    q: "Can I estimate my monthly EMI before applying?",
    a: "Yes. Visit our Calculators page to test different loan amounts, interest rates, and tenures, or estimate your loan eligibility before sending an inquiry.",
  },
] as const;

const EMPTY_SELECTIONS: Record<LoanFilterGroupId, string | undefined> = {
  overview: undefined,
  amount: undefined,
  type: undefined,
  need: undefined,
};

const CATEGORY_TAGS: Record<string, string> = {
  "personal-loan": "Unsecured",
  "home-loan": "Property",
  "business-loan": "Business",
  "car-loan": "Vehicle",
  "two-wheeler-loan": "Vehicle",
  "loan-against-property": "Secured",
  "gold-loan": "Secured",
  "education-loan": "Education",
};

function formatCompactAmount(amount: number): string {
  if (amount >= 10_000_000) {
    const cr = amount / 10_000_000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(1)} Cr`;
  }
  const lakhs = amount / 100_000;
  return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
}

export function LoansPageClient({
  loanTypes,
  isDevPreview = false,
}: LoansPageClientProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<LoanCategoryTabId>("personal");
  const [selectedOptionIds, setSelectedOptionIds] =
    useState<Record<LoanFilterGroupId, string | undefined>>(EMPTY_SELECTIONS);
  const [selectedOptionLabels, setSelectedOptionLabels] =
    useState<Record<LoanFilterGroupId, string | undefined>>(EMPTY_SELECTIONS);

  const [selectedLoanTypeId, setSelectedLoanTypeId] = useState("");
  const [loanAmount, setLoanAmount] = useState("500000");
  const [employmentType, setEmploymentType] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeCategory = useMemo(
    () =>
      LOAN_EXPLORER_CATEGORIES.find((c) => c.id === activeCategoryId) ??
      LOAN_EXPLORER_CATEGORIES[0],
    [activeCategoryId],
  );

  const numericAmount = useMemo(() => {
    const parsed = Number(loanAmount);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 500_000;
  }, [loanAmount]);

  const illustrativeEmi = useMemo(
    () =>
      calculateEmi({
        principal: numericAmount,
        yearlyRate: 10,
        tenureMonths: 36,
      }),
    [numericAmount],
  );

  const selectionSummary = useMemo(() => {
    const labels: string[] = [];
    const seen = new Set<string>();
    for (const key of ["overview", "amount", "type", "need"] as const) {
      const val = selectedOptionLabels[key];
      if (val && !seen.has(val)) {
        seen.add(val);
        labels.push(val);
      }
    }
    return labels;
  }, [selectedOptionLabels]);

  const scrollToForm = () => {
    const formSection = document.getElementById("apply-form");
    formSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCategoryChange = (nextCategoryId: LoanCategoryTabId) => {
    setActiveCategoryId(nextCategoryId);
    setSelectedOptionIds(EMPTY_SELECTIONS);
    setSelectedOptionLabels(EMPTY_SELECTIONS);

    const cfg = LOAN_EXPLORER_CATEGORIES.find((c) => c.id === nextCategoryId);
    if (cfg) {
      const matchedId = matchLoanTypeId(loanTypes, cfg.primaryMatch);
      if (matchedId) setSelectedLoanTypeId(matchedId);
      if (!cfg.quickAmounts.includes(Number(loanAmount))) {
        setLoanAmount(String(cfg.quickAmounts[0]));
      }
    }
  };

  const handleSelectOption = (option: LoanFilterOption) => {
    const isTogglingOff = selectedOptionIds[option.group] === option.id;

    setSelectedOptionIds((prev) => ({
      ...prev,
      [option.group]: isTogglingOff ? undefined : option.id,
    }));
    setSelectedOptionLabels((prev) => ({
      ...prev,
      [option.group]: isTogglingOff ? undefined : option.label,
    }));

    if (!isTogglingOff) {
      const matchedId = matchLoanTypeId(loanTypes, option.loanTypeMatch);
      if (matchedId) setSelectedLoanTypeId(matchedId);
      if (option.presetAmount !== undefined) {
        setLoanAmount(String(option.presetAmount));
      }
      if (option.presetEmployment !== undefined) {
        setEmploymentType(option.presetEmployment);
      }
    }
  };

  const handleSelectQuickAmount = (amount: number) => {
    setLoanAmount(String(amount));
    const matchedOption = activeCategory.groups.amount.find(
      (opt) => opt.presetAmount === amount,
    );
    setSelectedOptionIds((prev) => ({
      ...prev,
      amount: matchedOption?.id,
    }));
    setSelectedOptionLabels((prev) => ({
      ...prev,
      amount: matchedOption?.label ?? formatINR(amount),
    }));
    const matchedId = matchLoanTypeId(loanTypes, activeCategory.primaryMatch);
    if (matchedId) setSelectedLoanTypeId(matchedId);
  };

  const handleClearSelections = () => {
    setSelectedOptionIds(EMPTY_SELECTIONS);
    setSelectedOptionLabels(EMPTY_SELECTIONS);
  };

  const handleApplyForLoanType = (loan: PublicLoanType) => {
    setSelectedLoanTypeId(loan.id);
    setSelectedOptionLabels((prev) => ({ ...prev, overview: loan.name }));
    scrollToForm();
  };

  const matchingActiveRate = useMemo(() => {
    const matchedId =
      selectedLoanTypeId || matchLoanTypeId(loanTypes, activeCategory.primaryMatch);
    return loanTypes.find((lt) => lt.id === matchedId)?.startingRate ?? null;
  }, [loanTypes, selectedLoanTypeId, activeCategory]);

  return (
    <>
      {/* 5-Star Compact Editorial Hero */}
      <section className="border-b border-[#E7E5E4] bg-gradient-to-b from-[#FFF9F2] via-white to-white py-7 md:py-10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-7 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left: Editorial Copy + Bespoke Hero Photography */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#C2410C]">
              <span className="h-2 w-2 rounded-full bg-[#059669]" aria-hidden="true" />
              Loans · Credit Cards · EMI Calculators
            </div>

            <h1 className="mt-3.5 text-[30px] font-extrabold leading-[1.1] tracking-tight text-[#18181B] sm:text-[38px] lg:text-[44px]">
              Compare loans in one place,{" "}
              <span className="text-[#C2410C]">apply in minutes</span>
            </h1>

            <p className="mt-2.5 max-w-xl text-[15px] leading-6 text-[#52525B] md:text-base">
              Filter Personal, Business, Home, and Vehicle loans by amount, profile, and
              purpose—then send one clean inquiry without paperwork upfront.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href="#explore-loans"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#C2410C] px-5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(194,65,12,0.25)] transition-all hover:-translate-y-0.5 hover:bg-[#9A3412] sm:text-base"
              >
                Explore All Loans
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/calculators?tab=emi"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#E7E5E4] bg-white px-5 text-sm font-semibold text-[#18181B] shadow-soft transition-colors hover:bg-[#FAF9F6] sm:text-base"
              >
                <Calculator className="h-4 w-4 text-[#C2410C]" aria-hidden="true" />
                EMI Calculator
              </Link>
            </div>

            {/* Bespoke Editorial Lifestyle Image with Subtle Frosted Trust Pills */}
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#E7E5E4] shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-finance.jpg"
                alt="Couple planning personal and home loan options together at home"
                className="h-[170px] w-full object-cover object-[50%_26%] sm:h-[200px]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-4 pb-3 pt-10">
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-white sm:text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[#18181B] shadow-sm">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                    No login required
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[#18181B] shadow-sm">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                    No PAN, Aadhaar, or OTP
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[#18181B] shadow-sm">
                    <Sparkles className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                    No credit score pull
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Compact Elevated Quick Start Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft-hover">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#18181B]" />
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                      Quick Start
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#18181B]">
                      Choose your loan &amp; amount
                    </h2>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                    <Landmark className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                {/* 4 Category Switcher */}
                <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF9F6] p-1">
                  {LOAN_EXPLORER_CATEGORIES.map((cat) => {
                    const Icon = getLoanIcon(cat.iconKey);
                    const active = cat.id === activeCategoryId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleCategoryChange(cat.id)}
                        className={[
                          "flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-all cursor-pointer",
                          active
                            ? "bg-white text-[#C2410C] shadow-soft"
                            : "text-[#52525B] hover:text-[#18181B]",
                        ].join(" ")}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{cat.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Target Amount Chips */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#52525B]">Target Amount</span>
                    <span className="font-bold tabular-nums text-[#18181B]">
                      {formatINR(numericAmount)}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {activeCategory.quickAmounts.map((amt) => {
                      const active = numericAmount === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelectQuickAmount(amt)}
                          className={[
                            "min-h-[36px] rounded-[10px] border text-xs font-semibold transition-colors cursor-pointer",
                            active
                              ? "border-[#18181B] bg-[#18181B] text-white"
                              : "border-[#E7E5E4] bg-white text-[#3F3F46] hover:border-[#C2410C] hover:text-[#C2410C]",
                          ].join(" ")}
                        >
                          {formatCompactAmount(amt)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Illustrative EMI Preview */}
                <div className="mt-4 rounded-xl border border-[#FED7AA]/70 bg-[#FFF7ED]/60 px-4 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-[#52525B]">
                      Illustrative EMI (10% · 36m)
                    </span>
                    <span className="text-lg font-extrabold tabular-nums text-[#18181B]">
                      {formatINR(illustrativeEmi.monthlyEmi)}
                      <span className="text-xs font-medium text-[#52525B]">/mo</span>
                    </span>
                  </div>
                  {matchingActiveRate && (
                    <div className="mt-2 flex items-center justify-between border-t border-[#FED7AA]/60 pt-2 text-xs">
                      <span className="text-[#52525B]">Starting from</span>
                      <Badge variant="success">{matchingActiveRate}</Badge>
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-1.5">
                  <Button
                    fullWidth
                    size="lg"
                    className="shadow-[0_6px_18px_rgba(194,65,12,0.22)]"
                    onClick={scrollToForm}
                  >
                    Continue to Form
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <a
                    href="#explore-loans"
                    className="inline-flex min-h-[36px] w-full items-center justify-center rounded-[10px] text-xs font-semibold text-[#C2410C] hover:bg-[#FFF7ED] sm:text-sm"
                  >
                    Filter by purpose &amp; profile below
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* All-in-One Clean Loan Directory & Filter Hub */}
      <section id="explore-loans" className="scroll-mt-20 bg-[#FAF9F6] py-8 md:py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-col gap-1.5 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-[22px] font-extrabold tracking-tight text-[#18181B] md:text-[28px]">
                Explore &amp; Filter All Loans
              </h2>
              <p className="text-sm text-[#52525B] md:text-base">
                Switch categories or select your amount, profile, and purpose on one page.
              </p>
            </div>
            <Link
              href="/calculators?tab=eligibility"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#C2410C] hover:underline"
            >
              Check Loan Eligibility
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <LoanExplorer
            activeCategoryId={activeCategoryId}
            onCategoryChange={handleCategoryChange}
            selectedOptionIds={selectedOptionIds}
            selectedAmount={numericAmount}
            selectionSummary={selectionSummary}
            onSelectOption={handleSelectOption}
            onSelectQuickAmount={handleSelectQuickAmount}
            onClearSelections={handleClearSelections}
            onContinueToForm={scrollToForm}
          />
        </div>
      </section>

      {/* 5-Star Compact All Loan Categories Grid */}
      <section className="bg-white py-8 md:py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-[22px] font-extrabold tracking-tight text-[#18181B] md:text-[28px]">
                All Loan Categories
              </h2>
              <p className="text-sm text-[#52525B] md:text-base">
                Select any category to prefill the application form directly.
              </p>
            </div>
            {isDevPreview && (
              <Badge variant="warning">Local Preview — Manage Real Rates in Admin</Badge>
            )}
          </div>

          <div className="mt-6">
            {loanTypes.length === 0 ? (
              <EmptyState
                title="Loan categories coming soon"
                description="Our team is finalizing active loan categories. Use our Calculators page in the meantime."
                action={
                  <Link
                    href="/calculators"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#C2410C] px-5 text-base font-semibold text-white hover:bg-[#9A3412]"
                  >
                    Open Calculators
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {loanTypes.map((loan) => {
                  const Icon = getLoanIcon(loan.iconKey);
                  const isSelected = selectedLoanTypeId === loan.id;
                  const tag = CATEGORY_TAGS[loan.slug] ?? "Loan";
                  return (
                    <div
                      key={loan.id}
                      className={`group flex h-full flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-hover ${
                        isSelected
                          ? "border-[#C2410C] ring-1 ring-[#C2410C]"
                          : "border-[#E7E5E4] hover:border-[#FED7AA]"
                      }`}
                    >
                      {/* Warm top accent strip */}
                      <div className="bg-gradient-to-r from-[#FFF7ED] via-[#FFFBF7] to-white px-5 pt-4 pb-3 border-b border-[#F5F5F4]">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#C2410C] shadow-sm border border-[#FED7AA]/70 transition-colors group-hover:bg-[#C2410C] group-hover:text-white">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </div>
                          {loan.startingRate ? (
                            <Badge variant="success">From {loan.startingRate}</Badge>
                          ) : (
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#52525B] border border-[#E7E5E4]">
                              {tag}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-base font-bold text-[#18181B]">
                          {loan.name}
                        </h3>
                      </div>

                      <div className="flex flex-1 flex-col justify-between px-5 py-4">
                        <p className="text-sm leading-5 text-[#52525B]">
                          {loan.shortDescription}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleApplyForLoanType(loan)}
                          className={[
                            "mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] px-4 text-sm font-semibold transition-colors cursor-pointer",
                            isSelected
                              ? "bg-[#C2410C] text-white"
                              : "bg-[#18181B] text-white hover:bg-[#C2410C]",
                          ].join(" ")}
                        >
                          {isSelected ? "Selected — Apply" : "Apply Now"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Editorial How It Works + Advisory Photo */}
      <section className="border-y border-[#E7E5E4] bg-[#FAF9F6] py-8 md:py-12">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-7 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/trust-advisory.jpg"
                alt="Financial specialist speaking warmly on a consultation call"
                className="aspect-[4/3] w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-orange-200">
                  Human Guidance
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  Direct specialist callback with transparent next steps
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-[22px] font-extrabold tracking-tight text-[#18181B] md:text-[28px]">
              How New Frontline Bazaar Works
            </h2>
            <p className="mt-1 text-sm text-[#52525B] md:text-base">
              Three straightforward steps from inquiry to lender decision.
            </p>

            <div className="mt-5 space-y-3">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const StepIcon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="flex items-start gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-4 shadow-soft"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                      <StepIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#18181B]">{item.title}</h3>
                        <span className="rounded-full bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-bold text-[#71717A]">
                          Step {item.step}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-5 text-[#52525B]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Application Form */}
      <section id="apply-form" className="scroll-mt-20 bg-white py-10 md:py-14">
        <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8">
          <LoanLeadForm
            loanTypes={loanTypes}
            selectedLoanTypeId={selectedLoanTypeId}
            onSelectLoanTypeId={setSelectedLoanTypeId}
            loanAmount={loanAmount}
            onChangeLoanAmount={setLoanAmount}
            employmentType={employmentType}
            onChangeEmploymentType={setEmploymentType}
            selectedPreferenceLabels={selectionSummary}
            onClearPreferences={handleClearSelections}
            isDevPreview={isDevPreview}
          />
        </div>
      </section>

      {/* Compact Cross-Navigation + FAQ */}
      <section className="border-t border-[#E7E5E4] bg-[#FAF9F6] py-8 md:py-12">
        <div className="mx-auto max-w-[1200px] space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Link
              href="/credit-cards"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-soft transition-all hover:border-[#FED7AA] hover:shadow-soft-hover"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#18181B] group-hover:text-[#C2410C]">
                    Partner Credit Cards
                  </h3>
                  <p className="text-sm text-[#52525B]">
                    Filter cards by bank, fees, and everyday perks.
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-1 group-hover:text-[#C2410C]"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/calculators?tab=emi"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-5 shadow-soft transition-all hover:border-[#FED7AA] hover:shadow-soft-hover"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                  <Calculator className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#18181B] group-hover:text-[#C2410C]">
                    EMI &amp; Eligibility Calculators
                  </h3>
                  <p className="text-sm text-[#52525B]">
                    8 loan presets with donut chart &amp; yearly schedule.
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-1 group-hover:text-[#C2410C]"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="mx-auto max-w-[920px]">
            <h2 className="text-[22px] font-extrabold tracking-tight text-[#18181B] md:text-[28px]">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-[#E7E5E4] rounded-2xl border border-[#E7E5E4] bg-white shadow-soft">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `faq-panel-${idx}`;
                const buttonId = `faq-button-${idx}`;
                return (
                  <div key={item.q}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-[15px] font-semibold text-[#18181B] hover:bg-[#FAF9F6] cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-[#52525B] transition-transform duration-150 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="px-5 pb-4 text-sm leading-6 text-[#52525B]"
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

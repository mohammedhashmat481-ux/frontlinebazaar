"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronRight,
  Percent,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CALCULATOR_LIMITS,
  CALCULATOR_LOAN_PRESETS,
  calculateEligibility,
  calculateEmi,
  calculateYearlyAmortization,
  type CalculatorLoanPreset,
} from "@/lib/calculators";
import { formatINR } from "@/lib/format";
import type { PublicSiteSettings } from "@/lib/public-data";
import { CalculatorLeadForm } from "@/components/forms/CalculatorLeadForm";
import { Badge, Button, SliderInput, Tabs } from "@/components/ui";
import { PrincipalInterestDonut } from "./PrincipalInterestDonut";

export interface CalculatorsPageClientProps {
  settings: PublicSiteSettings;
}

type CalcTab = "emi" | "eligibility";
type TenureUnit = "months" | "years";

const TAB_ITEMS: { id: CalcTab; label: string }[] = [
  { id: "emi", label: "EMI Calculator" },
  { id: "eligibility", label: "Loan Eligibility Calculator" },
];

const QUICK_AMOUNT_CHIPS = [
  { label: "₹2L", value: 200_000 },
  { label: "₹5L", value: 500_000 },
  { label: "₹10L", value: 1_000_000 },
  { label: "₹25L", value: 2_500_000 },
  { label: "₹50L", value: 5_000_000 },
  { label: "₹1 Cr", value: 10_000_000 },
] as const;

export function CalculatorsPageClient({ settings }: CalculatorsPageClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialTab: CalcTab =
    searchParams.get("tab") === "eligibility" ? "eligibility" : "emi";
  const [activeTab, setActiveTab] = useState<CalcTab>(initialTab);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("personal");
  const [showSchedule, setShowSchedule] = useState<boolean>(false);

  // EMI state
  const [loanAmount, setLoanAmount] = useState<number>(CALCULATOR_LIMITS.loanAmount.default);
  const [emiRate, setEmiRate] = useState<number>(settings.defaultEmiRate);
  const [emiTenureMonths, setEmiTenureMonths] = useState<number>(
    CALCULATOR_LIMITS.tenureMonths.default,
  );
  const [emiTenureUnit, setEmiTenureUnit] = useState<TenureUnit>("months");

  // Eligibility state
  const [monthlyIncome, setMonthlyIncome] = useState<number>(
    CALCULATOR_LIMITS.monthlyIncome.default,
  );
  const [existingEmis, setExistingEmis] = useState<number>(
    CALCULATOR_LIMITS.existingEmis.default,
  );
  const [eligRate, setEligRate] = useState<number>(settings.defaultEligibilityRate);
  const [eligTenureMonths, setEligTenureMonths] = useState<number>(
    CALCULATOR_LIMITS.tenureMonths.default,
  );
  const [eligTenureUnit, setEligTenureUnit] = useState<TenureUnit>("months");

  const activePreset = useMemo(
    () =>
      CALCULATOR_LOAN_PRESETS.find((p) => p.id === selectedPresetId) ??
      CALCULATOR_LOAN_PRESETS[0],
    [selectedPresetId],
  );

  const handleTabChange = (nextTab: CalcTab) => {
    setActiveTab(nextTab);
    router.replace(`/calculators?tab=${nextTab}`, { scroll: false });
  };

  const handleSelectPreset = (preset: CalculatorLoanPreset) => {
    setSelectedPresetId(preset.id);
    setLoanAmount(preset.defaultAmount);
    setEmiTenureMonths(preset.defaultTenureMonths);
    setEmiTenureUnit(preset.defaultUnit);
    setEligTenureMonths(preset.defaultTenureMonths);
    setEligTenureUnit(preset.defaultUnit);
  };

  const handleResetDefaults = () => {
    setLoanAmount(activePreset.defaultAmount);
    setEmiRate(settings.defaultEmiRate);
    setEmiTenureMonths(activePreset.defaultTenureMonths);
    setEmiTenureUnit(activePreset.defaultUnit);
    setMonthlyIncome(CALCULATOR_LIMITS.monthlyIncome.default);
    setExistingEmis(CALCULATOR_LIMITS.existingEmis.default);
    setEligRate(settings.defaultEligibilityRate);
    setEligTenureMonths(activePreset.defaultTenureMonths);
    setEligTenureUnit(activePreset.defaultUnit);
  };

  const emiResult = useMemo(
    () =>
      calculateEmi({
        principal: loanAmount,
        yearlyRate: emiRate,
        tenureMonths: emiTenureMonths,
      }),
    [loanAmount, emiRate, emiTenureMonths],
  );

  const yearlySchedule = useMemo(
    () =>
      showSchedule
        ? calculateYearlyAmortization({
            principal: loanAmount,
            yearlyRate: emiRate,
            tenureMonths: emiTenureMonths,
          })
        : [],
    [showSchedule, loanAmount, emiRate, emiTenureMonths],
  );

  const eligibilityResult = useMemo(
    () =>
      calculateEligibility({
        monthlyIncome,
        existingEmis,
        yearlyRate: eligRate,
        tenureMonths: eligTenureMonths,
        foirPercent: settings.foirPercent,
      }),
    [monthlyIncome, existingEmis, eligRate, eligTenureMonths, settings.foirPercent],
  );

  // Tenure unit helpers
  const emiDisplayTenure =
    emiTenureUnit === "years" ? Math.max(1, Math.round(emiTenureMonths / 12)) : emiTenureMonths;
  const handleEmiTenureValue = (val: number) => {
    const months = emiTenureUnit === "years" ? Math.round(val * 12) : Math.round(val);
    setEmiTenureMonths(
      Math.min(
        CALCULATOR_LIMITS.tenureMonths.max,
        Math.max(CALCULATOR_LIMITS.tenureMonths.min, months),
      ),
    );
  };
  const toggleEmiUnit = (unit: TenureUnit) => {
    setEmiTenureUnit(unit);
    if (unit === "years") {
      const years = Math.min(30, Math.max(1, Math.round(emiTenureMonths / 12)));
      setEmiTenureMonths(years * 12);
    }
  };

  const eligDisplayTenure =
    eligTenureUnit === "years"
      ? Math.max(1, Math.round(eligTenureMonths / 12))
      : eligTenureMonths;
  const handleEligTenureValue = (val: number) => {
    const months = eligTenureUnit === "years" ? Math.round(val * 12) : Math.round(val);
    setEligTenureMonths(
      Math.min(
        CALCULATOR_LIMITS.tenureMonths.max,
        Math.max(CALCULATOR_LIMITS.tenureMonths.min, months),
      ),
    );
  };
  const toggleEligUnit = (unit: TenureUnit) => {
    setEligTenureUnit(unit);
    if (unit === "years") {
      const years = Math.min(30, Math.max(1, Math.round(eligTenureMonths / 12)));
      setEligTenureMonths(years * 12);
    }
  };

  const scrollToForm = () => {
    document.getElementById("apply-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const leadCalculatorInput =
    activeTab === "emi"
      ? {
          calculatorType: "EMI" as const,
          loanAmount,
          yearlyRate: emiRate,
          tenureMonths: emiTenureMonths,
        }
      : {
          calculatorType: "ELIGIBILITY" as const,
          monthlyIncome,
          existingEmis,
          yearlyRate: eligRate,
          tenureMonths: eligTenureMonths,
        };

  const summaryText =
    activeTab === "emi"
      ? `${activePreset.shortLabel} EMI: ${formatINR(loanAmount)} at ${emiRate}% for ${emiTenureMonths} months — Est. EMI ${formatINR(emiResult.monthlyEmi)}/month`
      : eligibilityResult.eligible
        ? `${activePreset.shortLabel} Eligibility: Income ${formatINR(monthlyIncome)}/mo, Existing EMIs ${formatINR(existingEmis)}/mo — Est. Eligible Amount ${formatINR(eligibilityResult.eligibleAmount)}`
        : `${activePreset.shortLabel} Eligibility: Income ${formatINR(monthlyIncome)}/mo, Existing EMIs ${formatINR(existingEmis)}/mo — Not eligible on these numbers`;

  return (
    <>
      {/* 5-Star Compact Luxury Studio Hero Header */}
      <section className="border-b border-[#E7E5E4] bg-gradient-to-b from-[#FFF9F2] via-white to-white py-7 md:py-10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-7 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#C2410C]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Instant Browser Calculations · 8 Loan Presets
            </div>
            <h1 className="mt-3.5 text-[30px] font-extrabold leading-[1.1] tracking-tight text-[#18181B] sm:text-[38px] lg:text-[44px]">
              Loan EMI &amp;{" "}
              <span className="text-[#C2410C]">Eligibility Calculators</span>
            </h1>
            <p className="mt-2.5 max-w-xl text-[15px] leading-6 text-[#52525B] md:text-base">
              Pick a loan preset, tune amount, rate, and tenure, and inspect your full
              repayment schedule immediately.
            </p>
            <div className="mt-5 max-w-md">
              <Tabs
                items={TAB_ITEMS}
                activeId={activeTab}
                onChange={handleTabChange}
                ariaLabel="Calculator type"
              />
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/calculators-hero.jpg"
                alt="Minimalist financial planning sculpture with ascending chart and home model"
                className="h-[195px] w-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Calculator Studio */}
      <section className="bg-[#FAF9F6] py-8 md:py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Filter Rail: Loan EMI Calculators (exact 8 items from reference) */}
              <aside
                aria-label="Loan EMI Calculators filter"
                className="border-b border-[#E7E5E4] bg-[#FAF9F6] p-4 lg:col-span-3 lg:border-b-0 lg:border-r lg:p-5"
              >
                <div className="mb-3 flex items-center gap-2.5 px-1">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]">
                    <Percent className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="text-sm font-bold text-[#18181B]">
                    Loan EMI Calculators
                  </h2>
                </div>

                {/* 2-col clean grid on mobile, airy single-column editorial list on desktop */}
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
                  {CALCULATOR_LOAN_PRESETS.map((preset) => {
                    const isSelected = preset.id === selectedPresetId;
                    return (
                      <li key={preset.id}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectPreset(preset)}
                          className={[
                            "group flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[14px] transition-all cursor-pointer",
                            isSelected
                              ? "border border-[#FED7AA] border-l-[3px] border-l-[#C2410C] bg-white font-semibold text-[#C2410C] shadow-soft"
                              : "border border-transparent font-normal text-[#3F3F46] hover:bg-white/80 hover:text-[#18181B]",
                          ].join(" ")}
                        >
                          <span className="leading-snug">{preset.label}</span>
                          {isSelected ? (
                            <Check
                              className="h-4 w-4 shrink-0 text-[#059669]"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronRight
                              className="h-3.5 w-3.5 shrink-0 text-stone-300 opacity-0 transition-opacity group-hover:opacity-100"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-5 hidden rounded-xl border border-[#E7E5E4] bg-white p-3.5 text-xs text-[#52525B] lg:block">
                  <div className="flex items-center gap-1.5 font-semibold text-[#18181B]">
                    <ShieldCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                    Transparent Math
                  </div>
                  <p className="mt-1 leading-5">
                    Presets adjust typical amount &amp; tenure only. Always enter your
                    lender&apos;s quoted interest rate.
                  </p>
                </div>
              </aside>

              {/* Right Workspace */}
              <div className="p-5 sm:p-7 lg:col-span-9">
                {/* Active Calculator Context Bar */}
                <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-[#F5F5F4] pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">
                        {activeTab === "emi" ? "EMI Estimator" : "Eligibility Estimator"}
                      </Badge>
                      <span className="text-xs font-medium text-[#71717A]">
                        Updates instantaneously
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#18181B]">
                      {activeTab === "emi"
                        ? activePreset.label
                        : `${activePreset.shortLabel} Eligibility Calculator`}
                    </h2>
                    <p className="mt-1 text-sm text-[#52525B]">{activePreset.description}</p>
                  </div>

                  <Button variant="ghost" size="sm" onClick={handleResetDefaults}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset
                  </Button>
                </div>

                {activeTab === "emi" ? (
                  <div
                    role="tabpanel"
                    id="tabpanel-emi"
                    aria-labelledby="tab-emi"
                    className="space-y-8"
                  >
                    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                      {/* Controls */}
                      <div className="space-y-6 xl:col-span-6">
                        {/* Quick Amount Chips */}
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                            Quick Amount
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {QUICK_AMOUNT_CHIPS.map((chip) => {
                              const active = loanAmount === chip.value;
                              return (
                                <button
                                  key={chip.value}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setLoanAmount(chip.value)}
                                  className={[
                                    "min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                                    active
                                      ? "bg-[#18181B] text-white"
                                      : "bg-[#FAF9F6] text-[#3F3F46] hover:bg-[#FFF7ED] hover:text-[#C2410C]",
                                  ].join(" ")}
                                >
                                  {chip.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <SliderInput
                          label="Loan Amount"
                          value={loanAmount}
                          min={CALCULATOR_LIMITS.loanAmount.min}
                          max={CALCULATOR_LIMITS.loanAmount.max}
                          step={10_000}
                          prefix="₹"
                          minLabel="₹10,000"
                          maxLabel="₹10,00,00,000"
                          onChange={setLoanAmount}
                        />

                        <SliderInput
                          label="Yearly Interest Rate"
                          value={emiRate}
                          min={CALCULATOR_LIMITS.yearlyRate.min}
                          max={CALCULATOR_LIMITS.yearlyRate.max}
                          step={0.1}
                          suffix="%"
                          minLabel="0%"
                          maxLabel="40%"
                          onChange={setEmiRate}
                        />

                        <SliderInput
                          label="Loan Tenure"
                          value={emiDisplayTenure}
                          min={emiTenureUnit === "years" ? 1 : CALCULATOR_LIMITS.tenureMonths.min}
                          max={emiTenureUnit === "years" ? 30 : CALCULATOR_LIMITS.tenureMonths.max}
                          step={1}
                          suffix={emiTenureUnit === "years" ? "yrs" : "mo"}
                          minLabel={emiTenureUnit === "years" ? "1 yr" : "3 months"}
                          maxLabel={emiTenureUnit === "years" ? "30 yrs" : "360 months"}
                          onChange={handleEmiTenureValue}
                          rightSlot={
                            <div
                              role="group"
                              aria-label="EMI tenure unit"
                              className="inline-flex rounded-[10px] border border-[#E7E5E4] bg-[#FAF9F6] p-0.5"
                            >
                              <button
                                type="button"
                                onClick={() => toggleEmiUnit("months")}
                                aria-pressed={emiTenureUnit === "months"}
                                className={`min-h-[38px] rounded-[8px] px-3 text-xs font-semibold cursor-pointer ${
                                  emiTenureUnit === "months"
                                    ? "bg-white text-[#C2410C] shadow-soft"
                                    : "text-[#52525B]"
                                }`}
                              >
                                Months
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleEmiUnit("years")}
                                aria-pressed={emiTenureUnit === "years"}
                                className={`min-h-[38px] rounded-[8px] px-3 text-xs font-semibold cursor-pointer ${
                                  emiTenureUnit === "years"
                                    ? "bg-white text-[#C2410C] shadow-soft"
                                    : "text-[#52525B]"
                                }`}
                              >
                                Years
                              </button>
                            </div>
                          }
                        />
                      </div>

                      {/* Premium Result Summary */}
                      <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-soft xl:col-span-6">
                        <div className="rounded-xl bg-gradient-to-br from-[#FFF7ED] via-[#FFFBF7] to-white border border-[#FED7AA]/70 p-5">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
                            Monthly EMI
                          </p>
                          <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums text-[#18181B]">
                            {formatINR(emiResult.monthlyEmi)}
                            <span className="ml-1 text-base font-semibold text-[#52525B]">
                              /month
                            </span>
                          </p>
                          <p className="mt-2 text-xs text-[#52525B]">
                            Total payable across{" "}
                            <strong className="text-[#18181B]">{emiTenureMonths}</strong>{" "}
                            months:{" "}
                            <strong className="tabular-nums text-[#18181B]">
                              {formatINR(emiResult.totalPayable)}
                            </strong>
                          </p>
                        </div>

                        <PrincipalInterestDonut
                          principal={loanAmount}
                          totalInterest={emiResult.totalInterest}
                          principalSharePercent={emiResult.principalSharePercent}
                          interestSharePercent={emiResult.interestSharePercent}
                        />

                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Button fullWidth onClick={scrollToForm}>
                            Apply With These Numbers
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Advanced Collapsible Year-by-Year Amortization Breakdown */}
                    <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAF9F6]">
                      <button
                        type="button"
                        aria-expanded={showSchedule}
                        onClick={() => setShowSchedule((prev) => !prev)}
                        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <CalendarRange
                            className="h-5 w-5 text-[#C2410C]"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="block text-sm font-bold text-[#18181B]">
                              Year-by-Year Repayment Schedule
                            </span>
                            <span className="block text-xs text-[#52525B]">
                              Inspect annual principal, interest, and remaining balance
                            </span>
                          </span>
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-[#52525B] transition-transform ${
                            showSchedule ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {showSchedule && (
                        <div className="border-t border-[#E7E5E4] bg-white p-4 sm:p-5 rounded-b-2xl">
                          {/* Desktop Table */}
                          <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left text-sm">
                              <thead>
                                <tr className="border-b border-[#E7E5E4] text-xs uppercase text-[#71717A]">
                                  <th className="py-2.5 pr-4">Year</th>
                                  <th className="py-2.5 pr-4">Principal Paid</th>
                                  <th className="py-2.5 pr-4">Interest Paid</th>
                                  <th className="py-2.5 pr-4">Total Payment</th>
                                  <th className="py-2.5 pr-4">Ending Balance</th>
                                  <th className="py-2.5">Loan Paid</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#F5F5F4] tabular-nums">
                                {yearlySchedule.map((row) => (
                                  <tr key={row.year}>
                                    <td className="py-3 pr-4 font-bold text-[#18181B]">
                                      Year {row.year}
                                    </td>
                                    <td className="py-3 pr-4 font-medium text-[#18181B]">
                                      {formatINR(row.principalPaid)}
                                    </td>
                                    <td className="py-3 pr-4 text-[#52525B]">
                                      {formatINR(row.interestPaid)}
                                    </td>
                                    <td className="py-3 pr-4 font-semibold text-[#18181B]">
                                      {formatINR(row.totalPaid)}
                                    </td>
                                    <td className="py-3 pr-4 text-[#52525B]">
                                      {formatINR(row.endingBalance)}
                                    </td>
                                    <td className="py-3">
                                      <div className="flex items-center gap-2">
                                        <div className="h-2 w-20 overflow-hidden rounded-full bg-stone-100">
                                          <div
                                            className="h-full rounded-full bg-[#059669]"
                                            style={{ width: `${row.paidOffPercent}%` }}
                                          />
                                        </div>
                                        <span className="text-xs font-semibold text-[#18181B]">
                                          {row.paidOffPercent}%
                                        </span>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Mobile Stacked Schedule */}
                          <div className="space-y-2.5 md:hidden">
                            {yearlySchedule.map((row) => (
                              <div
                                key={row.year}
                                className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] p-3.5 text-xs tabular-nums"
                              >
                                <div className="flex items-center justify-between font-bold text-[#18181B]">
                                  <span>Year {row.year}</span>
                                  <span className="text-[#059669]">{row.paidOffPercent}% paid</span>
                                </div>
                                <div className="mt-2 grid grid-cols-2 gap-2 text-[#52525B]">
                                  <div>Principal: <strong className="text-[#18181B]">{formatINR(row.principalPaid)}</strong></div>
                                  <div>Interest: <strong className="text-[#18181B]">{formatINR(row.interestPaid)}</strong></div>
                                  <div>Balance: <strong className="text-[#18181B]">{formatINR(row.endingBalance)}</strong></div>
                                  <div>Total: <strong className="text-[#18181B]">{formatINR(row.totalPaid)}</strong></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    role="tabpanel"
                    id="tabpanel-eligibility"
                    aria-labelledby="tab-eligibility"
                    className="grid grid-cols-1 gap-8 xl:grid-cols-12"
                  >
                    <div className="space-y-6 xl:col-span-6">
                      <SliderInput
                        label="Monthly Income"
                        value={monthlyIncome}
                        min={CALCULATOR_LIMITS.monthlyIncome.min}
                        max={CALCULATOR_LIMITS.monthlyIncome.max}
                        step={5_000}
                        prefix="₹"
                        minLabel="₹0"
                        maxLabel="₹1,00,00,000"
                        onChange={setMonthlyIncome}
                      />
                      <SliderInput
                        label="Existing Monthly EMIs"
                        value={existingEmis}
                        min={CALCULATOR_LIMITS.existingEmis.min}
                        max={CALCULATOR_LIMITS.existingEmis.max}
                        step={1_000}
                        prefix="₹"
                        minLabel="₹0"
                        maxLabel="₹1,00,00,000"
                        onChange={setExistingEmis}
                      />
                      <SliderInput
                        label="Yearly Interest Rate"
                        value={eligRate}
                        min={CALCULATOR_LIMITS.yearlyRate.min}
                        max={CALCULATOR_LIMITS.yearlyRate.max}
                        step={0.1}
                        suffix="%"
                        minLabel="0%"
                        maxLabel="40%"
                        onChange={setEligRate}
                      />
                      <SliderInput
                        label="Loan Tenure"
                        value={eligDisplayTenure}
                        min={
                          eligTenureUnit === "years"
                            ? 1
                            : CALCULATOR_LIMITS.tenureMonths.min
                        }
                        max={
                          eligTenureUnit === "years"
                            ? 30
                            : CALCULATOR_LIMITS.tenureMonths.max
                        }
                        step={1}
                        suffix={eligTenureUnit === "years" ? "yrs" : "mo"}
                        minLabel={eligTenureUnit === "years" ? "1 yr" : "3 months"}
                        maxLabel={eligTenureUnit === "years" ? "30 yrs" : "360 months"}
                        onChange={handleEligTenureValue}
                        rightSlot={
                          <div
                            role="group"
                            aria-label="Eligibility tenure unit"
                            className="inline-flex rounded-[10px] border border-[#E7E5E4] bg-[#FAF9F6] p-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => toggleEligUnit("months")}
                              aria-pressed={eligTenureUnit === "months"}
                              className={`min-h-[38px] rounded-[8px] px-3 text-xs font-semibold cursor-pointer ${
                                eligTenureUnit === "months"
                                  ? "bg-white text-[#C2410C] shadow-soft"
                                  : "text-[#52525B]"
                              }`}
                            >
                              Months
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleEligUnit("years")}
                              aria-pressed={eligTenureUnit === "years"}
                              className={`min-h-[38px] rounded-[8px] px-3 text-xs font-semibold cursor-pointer ${
                                eligTenureUnit === "years"
                                  ? "bg-white text-[#C2410C] shadow-soft"
                                  : "text-[#52525B]"
                              }`}
                            >
                              Years
                            </button>
                          </div>
                        }
                      />
                    </div>

                    <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-soft xl:col-span-6">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                          Estimated Eligible Loan Amount
                        </p>
                        {eligibilityResult.eligible ? (
                          <>
                            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
                              <p className="text-4xl font-extrabold tracking-tight tabular-nums text-[#059669]">
                                {formatINR(eligibilityResult.eligibleAmount)}
                              </p>
                              <p className="mt-1.5 text-xs text-[#52525B]">
                                Based on {eligibilityResult.foirPercent}% FOIR across{" "}
                                {eligTenureMonths} months at {eligRate}% p.a.
                              </p>
                            </div>

                            <dl className="mt-5 grid grid-cols-2 gap-4">
                              <div className="rounded-xl bg-[#FAF9F6] p-4">
                                <dt className="text-xs font-medium text-[#52525B]">
                                  Max Affordable EMI
                                </dt>
                                <dd className="mt-1 text-xl font-extrabold tabular-nums text-[#18181B]">
                                  {formatINR(eligibilityResult.maxEmi)}
                                </dd>
                              </div>
                              <div className="rounded-xl bg-[#FAF9F6] p-4">
                                <dt className="text-xs font-medium text-[#52525B]">
                                  FOIR Applied
                                </dt>
                                <dd className="mt-1 text-xl font-extrabold tabular-nums text-[#18181B]">
                                  {eligibilityResult.foirPercent}%
                                </dd>
                              </div>
                            </dl>
                          </>
                        ) : (
                          <div className="mt-4 rounded-xl border border-red-200 bg-red-50/60 p-5">
                            <p className="text-lg font-bold text-[#DC2626]">
                              Not eligible on these numbers
                            </p>
                            <p className="mt-1.5 text-sm text-[#52525B]">
                              Your existing EMIs meet or exceed the maximum repayment share (
                              {settings.foirPercent}% FOIR) of your monthly income.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        <Button fullWidth onClick={scrollToForm}>
                          Request a Call With This Estimate
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <p className="rounded-xl border border-[#E7E5E4] bg-[#FAF9F6] px-4 py-3 text-xs font-medium text-[#52525B]">
                          Estimate only. The lender makes the final decision.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Calculator Lead Form */}
      <section id="apply-form" className="scroll-mt-20 bg-white py-12 md:py-20">
        <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8">
          <CalculatorLeadForm
            calculatorInput={leadCalculatorInput}
            summaryText={summaryText}
          />
        </div>
      </section>
    </>
  );
}

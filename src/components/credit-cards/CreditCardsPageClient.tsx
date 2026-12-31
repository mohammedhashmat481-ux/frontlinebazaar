"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  CreditCard as CreditCardIcon,
  Gift,
  Landmark,
  Plane,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  CREDIT_CARD_CATEGORIES,
  type CardCategoryTabId,
  type CardFilterGroupId,
  type CardFilterOption,
} from "@/lib/credit-card-explorer";
import type { PublicCreditCard } from "@/lib/public-data";
import { CreditCardLeadForm } from "@/components/forms/CreditCardLeadForm";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { CreditCardExplorer } from "./CreditCardExplorer";

export interface CreditCardsPageClientProps {
  cards: PublicCreditCard[];
  isDevPreview?: boolean;
}

const EMPTY_SELECTIONS: Record<CardFilterGroupId, string | undefined> = {
  benefit: undefined,
  lifestyle: undefined,
  profile: undefined,
  fee: undefined,
};

const QUICK_CAT_ICONS: Record<CardCategoryTabId, typeof Gift> = {
  rewards: Gift,
  travel: Plane,
  cashback: Wallet,
  everyday: CreditCardIcon,
};

export function CreditCardsPageClient({
  cards,
  isDevPreview = false,
}: CreditCardsPageClientProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<CardCategoryTabId>("rewards");
  const [selectedBank, setSelectedBank] = useState<string>("ALL");
  const [selectedCardId, setSelectedCardId] = useState<string>("");
  const [employmentType, setEmploymentType] = useState<string>("");
  const [selectedOptionIds, setSelectedOptionIds] =
    useState<Record<CardFilterGroupId, string | undefined>>(EMPTY_SELECTIONS);
  const [selectedOptionLabels, setSelectedOptionLabels] =
    useState<Record<CardFilterGroupId, string | undefined>>(EMPTY_SELECTIONS);

  const banks = useMemo(() => {
    const unique = Array.from(new Set(cards.map((c) => c.bankName.trim()).filter(Boolean)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [cards]);

  const filteredCards = useMemo(() => {
    if (selectedBank === "ALL") return cards;
    return cards.filter((c) => c.bankName === selectedBank);
  }, [cards, selectedBank]);

  const activeCategory = useMemo(
    () =>
      CREDIT_CARD_CATEGORIES.find((c) => c.id === activeCategoryId) ??
      CREDIT_CARD_CATEGORIES[0],
    [activeCategoryId],
  );

  const selectionSummary = useMemo(() => {
    const labels: string[] = [];
    const seen = new Set<string>();
    for (const key of ["benefit", "lifestyle", "profile", "fee"] as const) {
      const val = selectedOptionLabels[key];
      if (val && !seen.has(val)) {
        seen.add(val);
        labels.push(val);
      }
    }
    return labels;
  }, [selectedOptionLabels]);

  const scrollToForm = () => {
    document.getElementById("apply-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCategoryChange = (nextCategoryId: CardCategoryTabId) => {
    setActiveCategoryId(nextCategoryId);
    setSelectedOptionIds(EMPTY_SELECTIONS);
    setSelectedOptionLabels(EMPTY_SELECTIONS);
  };

  const handleSelectOption = (option: CardFilterOption) => {
    const isTogglingOff = selectedOptionIds[option.group] === option.id;
    setSelectedOptionIds((prev) => ({
      ...prev,
      [option.group]: isTogglingOff ? undefined : option.id,
    }));
    setSelectedOptionLabels((prev) => ({
      ...prev,
      [option.group]: isTogglingOff ? undefined : option.label,
    }));

    if (!isTogglingOff && option.presetEmployment) {
      setEmploymentType(option.presetEmployment);
    }
  };

  const handleClearSelections = () => {
    setSelectedOptionIds(EMPTY_SELECTIONS);
    setSelectedOptionLabels(EMPTY_SELECTIONS);
    setSelectedBank("ALL");
  };

  const handleApplyForCard = (cardId: string) => {
    setSelectedCardId(cardId);
    scrollToForm();
  };

  return (
    <>
      {/* 5-Star Compact Luxury Hero + Quick Card Finder */}
      <section className="border-b border-[#E7E5E4] bg-gradient-to-b from-[#FFF9F2] via-white to-white py-7 md:py-10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-7 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#C2410C]">
              <span className="h-2 w-2 rounded-full bg-[#059669]" aria-hidden="true" />
              Partner Credit Cards · Bank Filter · One Form
            </div>

            <h1 className="mt-3.5 text-[30px] font-extrabold leading-[1.1] tracking-tight text-[#18181B] sm:text-[38px] lg:text-[44px]">
              Find the right credit card,{" "}
              <span className="text-[#C2410C]">filtered on one page</span>
            </h1>

            <p className="mt-2.5 max-w-xl text-[15px] leading-6 text-[#52525B] md:text-base">
              Compare partner credit cards by bank, fees, and everyday perks—then submit one
              clean inquiry without bouncing across pages.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href="#explore-cards"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#C2410C] px-5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(194,65,12,0.25)] transition-all hover:-translate-y-0.5 hover:bg-[#9A3412] sm:text-base"
              >
                Explore Cards
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => handleApplyForCard("ANY")}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#E7E5E4] bg-white px-5 text-sm font-semibold text-[#18181B] shadow-soft transition-colors hover:bg-[#FAF9F6] cursor-pointer sm:text-base"
              >
                Apply for Any Card
              </button>
            </div>

            {/* Luxury Metallic Cards Editorial Visual */}
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#E7E5E4] shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/credit-cards-hero.jpg"
                alt="Minimalist metallic credit cards display"
                className="h-[170px] w-full object-cover object-center sm:h-[200px]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent px-4 pb-3 pt-8">
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold sm:text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[#18181B] shadow-sm">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                    Partner bank cards only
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

          {/* Right: Sleek Quick Card Finder */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft-hover">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#18181B]" />
              <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                    Quick Card Finder
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-[#18181B]">
                    What perks matter most to you?
                  </h2>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                  <CreditCardIcon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF9F6] p-1">
                {CREDIT_CARD_CATEGORIES.map((cat) => {
                  const Icon = QUICK_CAT_ICONS[cat.id];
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

              {banks.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#52525B]">Filter by Partner Bank</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      aria-pressed={selectedBank === "ALL"}
                      onClick={() => setSelectedBank("ALL")}
                      className={[
                        "min-h-[32px] rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer",
                        selectedBank === "ALL"
                          ? "border-[#18181B] bg-[#18181B] text-white"
                          : "border-[#E7E5E4] bg-white text-[#3F3F46] hover:border-[#C2410C]",
                      ].join(" ")}
                    >
                      All ({cards.length})
                    </button>
                    {banks.slice(0, 4).map((bank) => {
                      const active = selectedBank === bank;
                      return (
                        <button
                          key={bank}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedBank(bank)}
                          className={[
                            "min-h-[32px] rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer",
                            active
                              ? "border-[#18181B] bg-[#18181B] text-white"
                              : "border-[#E7E5E4] bg-white text-[#3F3F46] hover:border-[#C2410C]",
                          ].join(" ")}
                        >
                          {bank}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-xl border border-[#FED7AA]/70 bg-[#FFF7ED]/60 px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#52525B]">Focus</span>
                  <span className="font-bold text-[#18181B]">{activeCategory.label}</span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#52525B]">Matching Cards</span>
                  <span className="font-bold text-[#C2410C]">
                    {filteredCards.length} available
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                <Button
                  fullWidth
                  size="lg"
                  className="shadow-[0_6px_18px_rgba(194,65,12,0.22)]"
                  onClick={scrollToForm}
                >
                  Continue to Card Form
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <a
                  href="#card-catalog"
                  className="inline-flex min-h-[36px] w-full items-center justify-center rounded-[10px] text-xs font-semibold text-[#C2410C] hover:bg-[#FFF7ED] sm:text-sm"
                >
                  View partner cards below
                </a>
              </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Credit Card Filter Hub */}
      <section id="explore-cards" className="scroll-mt-20 bg-[#FAF9F6] py-8 md:py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-[24px] font-bold tracking-tight text-[#18181B] md:text-[32px]">
                Explore &amp; Filter Credit Cards
              </h2>
              <p className="mt-1 text-base text-[#52525B]">
                Choose your preferred perks, profile, or bank to narrow down options and
                prefill the form.
              </p>
            </div>
            <Link
              href="/calculators"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#C2410C] hover:underline"
            >
              Open Loan Calculators
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <CreditCardExplorer
            activeCategoryId={activeCategoryId}
            onCategoryChange={handleCategoryChange}
            banks={banks}
            selectedBank={selectedBank}
            onSelectBank={setSelectedBank}
            totalCardCount={cards.length}
            selectedOptionIds={selectedOptionIds}
            selectionSummary={selectionSummary}
            onSelectOption={handleSelectOption}
            onClearSelections={handleClearSelections}
            onContinueToForm={scrollToForm}
          />
        </div>
      </section>

      {/* Partner Credit Cards Showcase Grid */}
      <section id="card-catalog" className="scroll-mt-20 bg-white py-8 md:py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-[24px] font-bold tracking-tight text-[#18181B] md:text-[32px]">
                Partner Credit Cards
              </h2>
              <p className="mt-1 text-base text-[#52525B]">
                {selectedBank === "ALL"
                  ? "Showing all active partner credit cards."
                  : `Filtered by partner bank: ${selectedBank}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isDevPreview && (
                <Badge variant="warning">Local Preview — Replace With Real Cards in Admin</Badge>
              )}
              {selectedBank !== "ALL" && (
                <Button variant="secondary" size="sm" onClick={() => setSelectedBank("ALL")}>
                  Show All Banks
                </Button>
              )}
            </div>
          </div>

          <div className="mt-8">
            {filteredCards.length === 0 ? (
              <EmptyState
                icon={<CreditCardIcon className="h-6 w-6" aria-hidden="true" />}
                title="No active partner credit cards listed yet"
                description='You can still submit your request below by choosing "Any card", and our team will reach out with suitable partner options.'
                action={
                  <Button onClick={() => handleApplyForCard("ANY")}>
                    Apply for Any Card
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCards.map((card) => {
                  const isSelected = selectedCardId === card.id;
                  return (
                    <Card
                      key={card.id}
                      hoverable
                      className={`flex h-full flex-col justify-between transition-all ${
                        isSelected ? "border-[#C2410C] ring-1 ring-[#C2410C]" : ""
                      }`}
                    >
                      <div>
                        {/* Premium Card Visual / Uploaded Image */}
                        <div className="mb-5 flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl border border-[#E7E5E4] bg-gradient-to-br from-[#FAF9F6] to-[#FFF7ED]">
                          {card.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={card.imageUrl}
                              alt={`${card.cardName} by ${card.bankName}`}
                              className="h-full w-full object-contain p-3"
                              loading="lazy"
                            />
                          ) : (
                            <div className="relative flex h-full w-full flex-col justify-between overflow-hidden p-5 text-white">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src="/images/credit-cards-hero.jpg"
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-0 h-full w-full object-cover"
                                loading="lazy"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#18181B]/90 via-[#18181B]/45 to-[#18181B]/25" />
                              <div className="relative flex items-center justify-between">
                                <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#18181B]">
                                  {card.bankName}
                                </span>
                                <span className="h-5 w-8 rounded border border-amber-300/60 bg-amber-200/30 backdrop-blur-sm" />
                              </div>
                              <div className="relative">
                                <p className="text-base font-bold tracking-tight text-white">
                                  {card.cardName}
                                </p>
                                <p className="mt-0.5 text-[11px] text-stone-200">
                                  Upload partner card artwork in Admin
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        <Badge variant="primary">{card.bankName}</Badge>
                        <h3 className="mt-2.5 text-xl font-bold text-[#18181B]">
                          {card.cardName}
                        </h3>

                        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FAF9F6] p-3.5 text-sm">
                          <div>
                            <dt className="text-xs font-medium text-[#52525B]">Joining Fee</dt>
                            <dd className="mt-0.5 font-semibold text-[#18181B]">
                              {card.joiningFee}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs font-medium text-[#52525B]">Annual Fee</dt>
                            <dd className="mt-0.5 font-semibold text-[#18181B]">
                              {card.annualFee}
                            </dd>
                          </div>
                        </dl>

                        <ul className="mt-4 space-y-2.5 text-sm text-[#52525B]">
                          {[card.benefit1, card.benefit2, card.benefit3].map((benefit, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                                aria-hidden="true"
                              />
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 pt-2">
                        <Button
                          fullWidth
                          variant={isSelected ? "primary" : "primary"}
                          onClick={() => handleApplyForCard(card.id)}
                        >
                          {isSelected ? "Selected — Continue" : "Apply Now"}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cross-links to Loans & Calculators */}
      <section className="border-y border-[#E7E5E4] bg-[#FAF9F6] py-10">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <Link
            href="/"
            className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-soft transition-all hover:border-[#FED7AA] hover:shadow-soft-hover"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                <Landmark className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#18181B] group-hover:text-[#C2410C]">
                  Explore All Loans
                </h3>
                <p className="mt-1 text-sm text-[#52525B]">
                  Filter Personal, Business, Home, and Vehicle loans on one page.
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
            className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-soft transition-all hover:border-[#FED7AA] hover:shadow-soft-hover"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                <Calculator className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#18181B] group-hover:text-[#C2410C]">
                  Loan EMI &amp; Eligibility Calculators
                </h3>
                <p className="mt-1 text-sm text-[#52525B]">
                  Plan monthly repayments with 8 loan presets and yearly breakdown.
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-1 group-hover:text-[#C2410C]"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>

      {/* Credit Card Lead Form */}
      <section id="apply-form" className="scroll-mt-20 bg-white py-12 md:py-20">
        <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8">
          <CreditCardLeadForm
            cards={cards}
            selectedCardId={selectedCardId}
            onSelectCardId={setSelectedCardId}
            employmentType={employmentType}
            onChangeEmploymentType={setEmploymentType}
            selectedPreferenceLabels={selectionSummary}
            onClearPreferences={handleClearSelections}
            isDevPreview={isDevPreview}
          />
        </div>
      </section>
    </>
  );
}

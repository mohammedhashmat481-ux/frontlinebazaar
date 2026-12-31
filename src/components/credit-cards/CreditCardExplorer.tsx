"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  ChevronRight,
  CreditCard,
  Gift,
  IndianRupee,
  Plane,
  Search,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  CARD_FILTER_GROUP_META,
  CREDIT_CARD_CATEGORIES,
  filterCardCategoryGroups,
  type CardCategoryTabId,
  type CardFilterGroupId,
  type CardFilterOption,
} from "@/lib/credit-card-explorer";
import { Button } from "@/components/ui";

export interface CreditCardExplorerProps {
  activeCategoryId: CardCategoryTabId;
  onCategoryChange: (categoryId: CardCategoryTabId) => void;
  banks: string[];
  selectedBank: string;
  onSelectBank: (bank: string) => void;
  totalCardCount: number;
  selectedOptionIds: Record<CardFilterGroupId, string | undefined>;
  selectionSummary: string[];
  onSelectOption: (option: CardFilterOption) => void;
  onClearSelections: () => void;
  onContinueToForm: () => void;
}

const CATEGORY_ICONS: Record<CardCategoryTabId, typeof Gift> = {
  rewards: Gift,
  travel: Plane,
  cashback: Wallet,
  everyday: CreditCard,
};

const GROUP_ORDER: CardFilterGroupId[] = ["benefit", "lifestyle", "profile", "fee"];

const GROUP_ICONS: Record<CardFilterGroupId, typeof Award> = {
  benefit: Award,
  lifestyle: Sparkles,
  profile: UserCheck,
  fee: IndianRupee,
};

export function CreditCardExplorer({
  activeCategoryId,
  onCategoryChange,
  banks,
  selectedBank,
  onSelectBank,
  totalCardCount,
  selectedOptionIds,
  selectionSummary,
  onSelectOption,
  onClearSelections,
  onContinueToForm,
}: CreditCardExplorerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const activeCategory = useMemo(
    () =>
      CREDIT_CARD_CATEGORIES.find((c) => c.id === activeCategoryId) ??
      CREDIT_CARD_CATEGORIES[0],
    [activeCategoryId],
  );

  const filteredGroups = useMemo(
    () => filterCardCategoryGroups(activeCategory, searchQuery),
    [activeCategory, searchQuery],
  );

  const totalMatches =
    filteredGroups.benefit.length +
    filteredGroups.lifestyle.length +
    filteredGroups.profile.length +
    filteredGroups.fee.length;

  const ActiveCategoryIcon = CATEGORY_ICONS[activeCategory.id];

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Category Rail (2x2 clean grid on mobile, airy left tab rail on desktop) */}
        <div
          role="tablist"
          aria-label="Credit card categories"
          className="grid grid-cols-2 gap-2 border-b border-[#E7E5E4] bg-[#FAF9F6] p-3 sm:grid-cols-4 lg:col-span-3 lg:flex lg:flex-col lg:gap-1.5 lg:border-b-0 lg:border-r lg:p-4"
        >
          <p className="hidden px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717A] lg:block">
            Card Categories
          </p>
          {CREDIT_CARD_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.id];
            const isActive = category.id === activeCategoryId;
            return (
              <button
                key={category.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  onCategoryChange(category.id);
                  setSearchQuery("");
                }}
                className={[
                  "flex min-h-[48px] items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer sm:text-sm lg:w-full lg:px-3.5",
                  isActive
                    ? "border border-[#FED7AA] border-l-[3px] border-l-[#C2410C] bg-white text-[#C2410C] shadow-soft"
                    : "border border-transparent text-[#3F3F46] hover:bg-white/80 hover:text-[#18181B]",
                ].join(" ")}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={[
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                      isActive
                        ? "bg-[#FFF7ED] text-[#C2410C]"
                        : "bg-stone-200/60 text-[#52525B]",
                    ].join(" ")}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate">
                    <span className="sm:hidden">{category.shortLabel}</span>
                    <span className="hidden sm:inline">{category.label}</span>
                  </span>
                </span>
                <ChevronRight
                  className={`hidden h-4 w-4 shrink-0 lg:block ${
                    isActive ? "text-[#C2410C]" : "text-stone-300"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Right Panel */}
        <div className="flex flex-col lg:col-span-9">
          {/* Header + Search + Bank Filter Pills */}
          <div className="border-b border-[#F5F5F4] bg-white px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                  <ActiveCategoryIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[#18181B]">
                    {activeCategory.label}
                  </h3>
                  <p className="text-xs text-[#52525B] sm:text-sm">
                    {activeCategory.tagline}
                  </p>
                </div>
              </div>

              <div className="relative w-full md:w-64 shrink-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search perks, lounge..."
                  aria-label="Filter credit card options"
                  className="min-h-[42px] w-full rounded-[10px] border border-[#E7E5E4] bg-[#FAF9F6] pl-9 pr-8 text-sm text-[#18181B] placeholder:text-stone-400 focus:border-[#C2410C] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear filter search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#52525B] hover:bg-stone-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Dynamic Partner Bank Filter Pills */}
            {banks.length > 0 && (
              <div
                role="group"
                aria-label="Filter credit cards by partner bank"
                className="mt-4 flex flex-wrap items-center gap-2"
              >
                <span className="text-xs font-semibold text-[#71717A]">
                  Partner bank:
                </span>
                <button
                  type="button"
                  aria-pressed={selectedBank === "ALL"}
                  onClick={() => onSelectBank("ALL")}
                  className={[
                    "min-h-[34px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                    selectedBank === "ALL"
                      ? "bg-[#18181B] text-white"
                      : "bg-[#FAF9F6] text-[#3F3F46] hover:bg-[#FFF7ED] hover:text-[#C2410C]",
                  ].join(" ")}
                >
                  All Banks ({totalCardCount})
                </button>
                {banks.map((bank) => {
                  const active = selectedBank === bank;
                  return (
                    <button
                      key={bank}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectBank(bank)}
                      className={[
                        "min-h-[34px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                        active
                          ? "bg-[#18181B] text-white"
                          : "bg-[#FAF9F6] text-[#3F3F46] hover:bg-[#FFF7ED] hover:text-[#C2410C]",
                      ].join(" ")}
                    >
                      {bank}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Clean Borderless 2x2 Directory Columns */}
          <div className="flex-1 px-5 py-4 sm:px-6 sm:py-5">
            {totalMatches === 0 ? (
              <div className="rounded-xl bg-[#FAF9F6] p-6 text-center">
                <p className="text-sm font-semibold text-[#18181B]">
                  No options matched &ldquo;{searchQuery}&rdquo;
                </p>
                <div className="mt-3">
                  <Button variant="secondary" size="sm" onClick={() => setSearchQuery("")}>
                    Clear Search
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                {GROUP_ORDER.map((groupId) => {
                  const options = filteredGroups[groupId];
                  if (options.length === 0) return null;
                  const meta = CARD_FILTER_GROUP_META[groupId];
                  const GroupIcon = GROUP_ICONS[groupId];

                  return (
                    <div key={groupId}>
                      <div className="mb-2 flex items-center gap-2 border-b border-[#F5F5F4] pb-1.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FFF7ED] text-[#C2410C]">
                          <GroupIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
                          {meta.title}
                        </h4>
                      </div>

                      <ul className="space-y-0.5">
                        {options.map((opt) => {
                          const isSelected = selectedOptionIds[groupId] === opt.id;
                          return (
                            <li key={opt.id}>
                              <button
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => onSelectOption(opt)}
                                className={[
                                  "group flex min-h-[34px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1 text-left text-[14px] transition-colors cursor-pointer",
                                  isSelected
                                    ? "bg-[#FFF7ED] font-semibold text-[#C2410C]"
                                    : "font-normal text-[#3F3F46] hover:bg-[#FAF9F6] hover:text-[#C2410C]",
                                ].join(" ")}
                              >
                                <span>{opt.label}</span>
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
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Selection Bar */}
          <div className="flex flex-col gap-2.5 border-t border-[#E7E5E4] bg-[#FAF9F6] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                Your Card Preference
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-[#18181B]">
                {selectionSummary.length > 0
                  ? selectionSummary.join(" · ")
                  : `${activeCategory.label}${selectedBank !== "ALL" ? ` · ${selectedBank}` : ""}`}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {(selectionSummary.length > 0 || selectedBank !== "ALL") && (
                <Button variant="ghost" size="sm" onClick={onClearSelections}>
                  Reset
                </Button>
              )}
              <Button size="sm" onClick={onContinueToForm}>
                Apply With Preference
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

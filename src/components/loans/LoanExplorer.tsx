"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  IndianRupee,
  LayoutGrid,
  Search,
  Target,
  UserCheck,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { getLoanIcon } from "@/lib/icons";
import {
  filterCategoryGroups,
  LOAN_EXPLORER_CATEGORIES,
  LOAN_FILTER_GROUP_META,
  type LoanCategoryTabId,
  type LoanFilterGroupId,
  type LoanFilterOption,
} from "@/lib/loan-explorer";
import { Button } from "@/components/ui";

export interface LoanExplorerProps {
  activeCategoryId: LoanCategoryTabId;
  onCategoryChange: (categoryId: LoanCategoryTabId) => void;
  selectedOptionIds: Record<LoanFilterGroupId, string | undefined>;
  selectedAmount: number | null;
  selectionSummary: string[];
  onSelectOption: (option: LoanFilterOption) => void;
  onSelectQuickAmount: (amount: number) => void;
  onClearSelections: () => void;
  onContinueToForm: () => void;
}

const GROUP_ORDER: LoanFilterGroupId[] = ["overview", "amount", "type", "need"];

const GROUP_ICONS: Record<LoanFilterGroupId, typeof LayoutGrid> = {
  overview: LayoutGrid,
  amount: IndianRupee,
  type: UserCheck,
  need: Target,
};

function formatLakhsChip(amount: number): string {
  if (amount >= 10_000_000) {
    const cr = amount / 10_000_000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(1)} Cr`;
  }
  const lakhs = amount / 100_000;
  return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
}

export function LoanExplorer({
  activeCategoryId,
  onCategoryChange,
  selectedOptionIds,
  selectedAmount,
  selectionSummary,
  onSelectOption,
  onSelectQuickAmount,
  onClearSelections,
  onContinueToForm,
}: LoanExplorerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const activeCategory = useMemo(
    () =>
      LOAN_EXPLORER_CATEGORIES.find((c) => c.id === activeCategoryId) ??
      LOAN_EXPLORER_CATEGORIES[0],
    [activeCategoryId],
  );

  const filteredGroups = useMemo(
    () => filterCategoryGroups(activeCategory, searchQuery),
    [activeCategory, searchQuery],
  );

  const totalMatches =
    filteredGroups.overview.length +
    filteredGroups.amount.length +
    filteredGroups.type.length +
    filteredGroups.need.length;

  const ActiveCategoryIcon = getLoanIcon(activeCategory.iconKey);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-soft">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Category Rail */}
        <div
          role="tablist"
          aria-label="Loan categories"
          className="grid grid-cols-2 gap-1.5 border-b border-[#E7E5E4] bg-[#FAF9F6] p-2.5 sm:grid-cols-4 lg:col-span-3 lg:flex lg:flex-col lg:gap-1 lg:border-b-0 lg:border-r lg:p-3.5"
        >
          <p className="hidden px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#71717A] lg:block">
            Loan Categories
          </p>
          {LOAN_EXPLORER_CATEGORIES.map((category) => {
            const Icon = getLoanIcon(category.iconKey);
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
                  "flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer sm:text-sm lg:w-full",
                  isActive
                    ? "border border-[#FED7AA] border-l-[3px] border-l-[#C2410C] bg-white text-[#C2410C] shadow-soft"
                    : "border border-transparent text-[#3F3F46] hover:bg-white/80 hover:text-[#18181B]",
                ].join(" ")}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={[
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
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
          {/* Compact Top Bar */}
          <div className="border-b border-[#F5F5F4] bg-white px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                  <ActiveCategoryIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#18181B] sm:text-lg">
                    {activeCategory.label}
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    Select any amount, profile, or purpose to prefill one form.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  {activeCategory.quickAmounts.map((amt) => {
                    const isSelected = selectedAmount === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectQuickAmount(amt)}
                        className={[
                          "min-h-[32px] rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer",
                          isSelected
                            ? "bg-[#18181B] text-white"
                            : "bg-[#FAF9F6] text-[#3F3F46] hover:bg-[#FFF7ED] hover:text-[#C2410C]",
                        ].join(" ")}
                      >
                        {formatLakhsChip(amt)}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-52 shrink-0">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search loans..."
                    aria-label="Filter loan options"
                    className="min-h-[38px] w-full rounded-[10px] border border-[#E7E5E4] bg-[#FAF9F6] pl-8 pr-7 text-xs text-[#18181B] placeholder:text-stone-400 focus:border-[#C2410C] focus:bg-white focus:outline-none sm:text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear filter search"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#52525B] hover:bg-stone-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tight Clean Borderless 2x2 Directory */}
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
                  const meta = LOAN_FILTER_GROUP_META[groupId];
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

          {/* Compact Selection Action Bar */}
          <div className="flex flex-col gap-2.5 border-t border-[#E7E5E4] bg-[#FAF9F6] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                Your Selection
              </p>
              <p className="truncate text-sm font-bold text-[#18181B]">
                {selectionSummary.length > 0
                  ? selectionSummary.join(" · ")
                  : `${activeCategory.label}${selectedAmount ? ` · ${formatINR(selectedAmount)}` : ""}`}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {selectionSummary.length > 0 && (
                <Button variant="ghost" size="sm" onClick={onClearSelections}>
                  Reset
                </Button>
              )}
              <Button size="sm" onClick={onContinueToForm}>
                Apply With Selection
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

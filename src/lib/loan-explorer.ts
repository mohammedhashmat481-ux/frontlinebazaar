import type { PublicLoanType } from "./public-data";
import type { EmploymentType } from "./validation/leads";

export type LoanCategoryTabId = "personal" | "business" | "home" | "other";

export type LoanFilterGroupId = "overview" | "amount" | "type" | "need";

export interface LoanFilterOption {
  id: string;
  label: string;
  group: LoanFilterGroupId;
  /** Keywords matched against active admin-managed LoanType slug/name */
  loanTypeMatch: string[];
  /** Optional loan amount (INR) to prefill in the form */
  presetAmount?: number;
  /** Optional employment type to prefill in the form */
  presetEmployment?: EmploymentType;
}

export interface LoanCategoryConfig {
  id: LoanCategoryTabId;
  label: string;
  shortLabel: string;
  iconKey: string;
  tagline: string;
  /** Primary LoanType match keywords for this category tab */
  primaryMatch: string[];
  /** Optional quick amount chips shown in the Hero / Explorer */
  quickAmounts: number[];
  groups: {
    overview: LoanFilterOption[];
    amount: LoanFilterOption[];
    type: LoanFilterOption[];
    need: LoanFilterOption[];
  };
}

export const LOAN_FILTER_GROUP_META: Record<
  LoanFilterGroupId,
  { title: string; subtitle: string }
> = {
  overview: { title: "Overview", subtitle: "Common options & structures" },
  amount: { title: "By Amount", subtitle: "Prefill your target amount" },
  type: { title: "By Profile", subtitle: "Match your applicant profile" },
  need: { title: "By Purpose", subtitle: "Choose how you plan to use it" },
};

export const LOAN_EXPLORER_CATEGORIES: readonly LoanCategoryConfig[] = [
  {
    id: "personal",
    label: "Personal Loan",
    shortLabel: "Personal",
    iconKey: "wallet",
    tagline:
      "Unsecured funding options for planned expenses, emergencies, or consolidating balances — filter below and apply once.",
    primaryMatch: ["personal-loan", "personal"],
    quickAmounts: [500_000, 1_000_000, 2_000_000, 5_000_000],
    groups: {
      overview: [
        { id: "pl-general", label: "Personal Loan", group: "overview", loanTypeMatch: ["personal"] },
        { id: "pl-preapproved", label: "Pre-Approved Inquiry", group: "overview", loanTypeMatch: ["personal"] },
        { id: "pl-balance-transfer", label: "Balance Transfer", group: "overview", loanTypeMatch: ["personal"] },
        { id: "pl-low-score", label: "Low Credit Score Options", group: "overview", loanTypeMatch: ["personal"] },
        { id: "pl-on-card", label: "Loan on Credit Card", group: "overview", loanTypeMatch: ["personal"] },
        { id: "pl-rates", label: "Compare Rate Options", group: "overview", loanTypeMatch: ["personal"] },
      ],
      amount: [
        { id: "pl-5l", label: "₹5 Lakh Personal Loan", group: "amount", loanTypeMatch: ["personal"], presetAmount: 500_000 },
        { id: "pl-10l", label: "₹10 Lakh Personal Loan", group: "amount", loanTypeMatch: ["personal"], presetAmount: 1_000_000 },
        { id: "pl-20l", label: "₹20 Lakh Personal Loan", group: "amount", loanTypeMatch: ["personal"], presetAmount: 2_000_000 },
        { id: "pl-30l", label: "₹30 Lakh Personal Loan", group: "amount", loanTypeMatch: ["personal"], presetAmount: 3_000_000 },
        { id: "pl-40l", label: "₹40 Lakh Personal Loan", group: "amount", loanTypeMatch: ["personal"], presetAmount: 4_000_000 },
        { id: "pl-50l", label: "₹50 Lakh Personal Loan", group: "amount", loanTypeMatch: ["personal"], presetAmount: 5_000_000 },
      ],
      type: [
        { id: "pl-salaried", label: "Loan for Salaried Employees", group: "type", loanTypeMatch: ["personal"], presetEmployment: "SALARIED" },
        { id: "pl-self", label: "Loan for Self-Employed", group: "type", loanTypeMatch: ["personal"], presetEmployment: "SELF_EMPLOYED" },
        { id: "pl-senior", label: "Loan for Senior Citizens", group: "type", loanTypeMatch: ["personal"], presetEmployment: "OTHER" },
        { id: "pl-students", label: "Loan for Students", group: "type", loanTypeMatch: ["education", "personal"], presetEmployment: "OTHER" },
        { id: "pl-doctors", label: "Loan for Doctors", group: "type", loanTypeMatch: ["personal"], presetEmployment: "SELF_EMPLOYED" },
        { id: "pl-women", label: "Loan for Women", group: "type", loanTypeMatch: ["personal"] },
      ],
      need: [
        { id: "pl-medical", label: "Medical Loan", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-travel", label: "Travel Loan", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-debt", label: "Debt Consolidation Loan", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-wedding", label: "Wedding Loan", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-overdraft", label: "Overdraft Facility", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-flexi", label: "Flexi Loan", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-short", label: "Short-Term Loan", group: "need", loanTypeMatch: ["personal"] },
        { id: "pl-term", label: "Term Loan", group: "need", loanTypeMatch: ["personal"] },
      ],
    },
  },
  {
    id: "business",
    label: "Business Loan",
    shortLabel: "Business",
    iconKey: "briefcase",
    tagline:
      "Capital options for small businesses, startups, and established enterprises — pick a profile or funding goal without jumping across pages.",
    primaryMatch: ["business-loan", "business"],
    quickAmounts: [500_000, 1_000_000, 2_500_000, 5_000_000],
    groups: {
      overview: [
        { id: "bl-general", label: "Business Loan", group: "overview", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-working", label: "Working Capital Loan", group: "overview", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-msme", label: "MSME / SME Inquiry", group: "overview", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-overdraft", label: "Business Overdraft", group: "overview", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-transfer", label: "Balance Transfer", group: "overview", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
      ],
      amount: [
        { id: "bl-5l", label: "₹5 Lakh Business Loan", group: "amount", loanTypeMatch: ["business"], presetAmount: 500_000, presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-10l", label: "₹10 Lakh Business Loan", group: "amount", loanTypeMatch: ["business"], presetAmount: 1_000_000, presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-25l", label: "₹25 Lakh Business Loan", group: "amount", loanTypeMatch: ["business"], presetAmount: 2_500_000, presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-50l", label: "₹50 Lakh Business Loan", group: "amount", loanTypeMatch: ["business"], presetAmount: 5_000_000, presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-1cr", label: "₹1 Crore Business Loan", group: "amount", loanTypeMatch: ["business"], presetAmount: 10_000_000, presetEmployment: "BUSINESS_OWNER" },
      ],
      type: [
        { id: "bl-owner", label: "For Business Owners", group: "type", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-self", label: "For Self-Employed Professionals", group: "type", loanTypeMatch: ["business"], presetEmployment: "SELF_EMPLOYED" },
        { id: "bl-women", label: "For Women Entrepreneurs", group: "type", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-retail", label: "For Retailers & Traders", group: "type", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
      ],
      need: [
        { id: "bl-expansion", label: "Business Expansion", group: "need", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-equipment", label: "Machinery & Equipment", group: "need", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-inventory", label: "Inventory & Cash Flow", group: "need", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
        { id: "bl-term", label: "Term Loan", group: "need", loanTypeMatch: ["business"], presetEmployment: "BUSINESS_OWNER" },
      ],
    },
  },
  {
    id: "home",
    label: "Home Loan",
    shortLabel: "Home",
    iconKey: "home",
    tagline:
      "Home purchase, construction, renovation, and balance transfer inquiries organized in one filter view.",
    primaryMatch: ["home-loan", "home"],
    quickAmounts: [2_500_000, 5_000_000, 7_500_000, 10_000_000],
    groups: {
      overview: [
        { id: "hl-general", label: "Home Loan", group: "overview", loanTypeMatch: ["home"] },
        { id: "hl-transfer", label: "Home Loan Balance Transfer", group: "overview", loanTypeMatch: ["home"] },
        { id: "hl-topup", label: "Home Loan Top-Up", group: "overview", loanTypeMatch: ["home"] },
        { id: "hl-joint", label: "Joint Home Loan", group: "overview", loanTypeMatch: ["home"] },
      ],
      amount: [
        { id: "hl-25l", label: "₹25 Lakh Home Loan", group: "amount", loanTypeMatch: ["home"], presetAmount: 2_500_000 },
        { id: "hl-50l", label: "₹50 Lakh Home Loan", group: "amount", loanTypeMatch: ["home"], presetAmount: 5_000_000 },
        { id: "hl-75l", label: "₹75 Lakh Home Loan", group: "amount", loanTypeMatch: ["home"], presetAmount: 7_500_000 },
        { id: "hl-1cr", label: "₹1 Crore Home Loan", group: "amount", loanTypeMatch: ["home"], presetAmount: 10_000_000 },
        { id: "hl-2cr", label: "₹2 Crore Home Loan", group: "amount", loanTypeMatch: ["home"], presetAmount: 20_000_000 },
      ],
      type: [
        { id: "hl-salaried", label: "For Salaried Applicants", group: "type", loanTypeMatch: ["home"], presetEmployment: "SALARIED" },
        { id: "hl-self", label: "For Self-Employed", group: "type", loanTypeMatch: ["home"], presetEmployment: "SELF_EMPLOYED" },
        { id: "hl-owner", label: "For Business Owners", group: "type", loanTypeMatch: ["home"], presetEmployment: "BUSINESS_OWNER" },
        { id: "hl-women", label: "For Women Applicants", group: "type", loanTypeMatch: ["home"] },
      ],
      need: [
        { id: "hl-purchase", label: "Ready Property Purchase", group: "need", loanTypeMatch: ["home"] },
        { id: "hl-construction", label: "Home Construction", group: "need", loanTypeMatch: ["home"] },
        { id: "hl-renovation", label: "Home Improvement", group: "need", loanTypeMatch: ["home"] },
        { id: "hl-plot", label: "Plot / Land Purchase", group: "need", loanTypeMatch: ["home", "property"] },
      ],
    },
  },
  {
    id: "other",
    label: "Other Loans",
    shortLabel: "Other",
    iconKey: "landmark",
    tagline:
      "Vehicle finance, property-backed loans, gold loans, and education loans — all selectable from one filter hub.",
    primaryMatch: ["car-loan", "two-wheeler", "loan-against-property", "gold-loan", "education-loan"],
    quickAmounts: [200_000, 500_000, 1_500_000, 3_000_000],
    groups: {
      overview: [
        { id: "ol-car", label: "Car Loan", group: "overview", loanTypeMatch: ["car"] },
        { id: "ol-twowheeler", label: "Two Wheeler Loan", group: "overview", loanTypeMatch: ["two-wheeler", "two wheeler", "bike"] },
        { id: "ol-lap", label: "Loan Against Property", group: "overview", loanTypeMatch: ["property", "lap"] },
        { id: "ol-gold", label: "Gold Loan", group: "overview", loanTypeMatch: ["gold"] },
        { id: "ol-education", label: "Education Loan", group: "overview", loanTypeMatch: ["education"] },
      ],
      amount: [
        { id: "ol-1l", label: "₹1 Lakh Loan", group: "amount", loanTypeMatch: ["two-wheeler", "gold", "car"], presetAmount: 100_000 },
        { id: "ol-3l", label: "₹3 Lakh Loan", group: "amount", loanTypeMatch: ["gold", "car", "education"], presetAmount: 300_000 },
        { id: "ol-5l", label: "₹5 Lakh Loan", group: "amount", loanTypeMatch: ["car", "education", "gold"], presetAmount: 500_000 },
        { id: "ol-10l", label: "₹10 Lakh Loan", group: "amount", loanTypeMatch: ["car", "education", "property"], presetAmount: 1_000_000 },
        { id: "ol-25l", label: "₹25 Lakh Loan", group: "amount", loanTypeMatch: ["property", "education"], presetAmount: 2_500_000 },
      ],
      type: [
        { id: "ol-salaried", label: "For Salaried Employees", group: "type", loanTypeMatch: ["car", "two-wheeler", "property"], presetEmployment: "SALARIED" },
        { id: "ol-self", label: "For Self-Employed", group: "type", loanTypeMatch: ["car", "property", "gold"], presetEmployment: "SELF_EMPLOYED" },
        { id: "ol-students", label: "For Students & Parents", group: "type", loanTypeMatch: ["education"], presetEmployment: "OTHER" },
      ],
      need: [
        { id: "ol-new-car", label: "New / Used Car Purchase", group: "need", loanTypeMatch: ["car"] },
        { id: "ol-commute", label: "Scooter / Bike Purchase", group: "need", loanTypeMatch: ["two-wheeler", "two wheeler", "bike"] },
        { id: "ol-domestic-study", label: "Domestic / Overseas Study", group: "need", loanTypeMatch: ["education"] },
        { id: "ol-secured-prop", label: "Secured Property Liquidity", group: "need", loanTypeMatch: ["property", "lap"] },
      ],
    },
  },
];

/**
 * Matches a filter keyword list against active admin-managed LoanTypes.
 */
export function matchLoanTypeId(
  loanTypes: readonly PublicLoanType[],
  keywords: readonly string[],
): string {
  for (const kw of keywords) {
    const normalized = kw.toLowerCase();
    const match = loanTypes.find(
      (lt) =>
        lt.slug.toLowerCase() === normalized ||
        lt.slug.toLowerCase().includes(normalized) ||
        lt.name.toLowerCase().includes(normalized),
    );
    if (match) return match.id;
  }
  return "";
}

/**
 * Filters a LoanCategoryConfig's option groups by a search query.
 */
export function filterCategoryGroups(
  category: LoanCategoryConfig,
  query: string,
): Record<LoanFilterGroupId, LoanFilterOption[]> {
  const q = query.trim().toLowerCase();
  if (!q) {
    return category.groups;
  }
  const match = (opt: LoanFilterOption) => opt.label.toLowerCase().includes(q);
  return {
    overview: category.groups.overview.filter(match),
    amount: category.groups.amount.filter(match),
    type: category.groups.type.filter(match),
    need: category.groups.need.filter(match),
  };
}

/**
 * Development-only preview loan categories when local Postgres is offline/empty.
 * Never used in production (NODE_ENV === "production").
 */
export const DEV_PREVIEW_LOAN_TYPES: PublicLoanType[] = [
  {
    id: "dev-personal",
    slug: "personal-loan",
    name: "Personal Loan",
    iconKey: "wallet",
    shortDescription: "Flexible personal loan inquiry for planned or urgent expenses.",
    startingRate: null,
    sortOrder: 1,
  },
  {
    id: "dev-home",
    slug: "home-loan",
    name: "Home Loan",
    iconKey: "home",
    shortDescription: "Home purchase, construction, renovation, and balance transfer options.",
    startingRate: null,
    sortOrder: 2,
  },
  {
    id: "dev-business",
    slug: "business-loan",
    name: "Business Loan",
    iconKey: "briefcase",
    shortDescription: "Working capital, expansion, and equipment finance options.",
    startingRate: null,
    sortOrder: 3,
  },
  {
    id: "dev-car",
    slug: "car-loan",
    name: "Car Loan",
    iconKey: "car",
    shortDescription: "New and pre-owned car financing inquiries.",
    startingRate: null,
    sortOrder: 4,
  },
  {
    id: "dev-two-wheeler",
    slug: "two-wheeler-loan",
    name: "Two Wheeler Loan",
    iconKey: "bike",
    shortDescription: "Simple financing options for bikes and scooters.",
    startingRate: null,
    sortOrder: 5,
  },
  {
    id: "dev-lap",
    slug: "loan-against-property",
    name: "Loan Against Property",
    iconKey: "building",
    shortDescription: "Secured financing against residential or commercial property.",
    startingRate: null,
    sortOrder: 6,
  },
  {
    id: "dev-gold",
    slug: "gold-loan",
    name: "Gold Loan",
    iconKey: "coins",
    shortDescription: "Secured short-term funding against gold ornaments.",
    startingRate: null,
    sortOrder: 7,
  },
  {
    id: "dev-education",
    slug: "education-loan",
    name: "Education Loan",
    iconKey: "graduation-cap",
    shortDescription: "Higher-education finance inquiries for India and abroad.",
    startingRate: null,
    sortOrder: 8,
  },
];

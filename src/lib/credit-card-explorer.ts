import type { PublicCreditCard } from "./public-data";
import type { EmploymentType } from "./validation/leads";

export type CardCategoryTabId = "rewards" | "travel" | "cashback" | "everyday";
export type CardFilterGroupId = "benefit" | "lifestyle" | "profile" | "fee";

export interface CardFilterOption {
  id: string;
  label: string;
  group: CardFilterGroupId;
  /** Keywords to optionally highlight/filter matching active partner cards */
  matchKeywords: string[];
  presetEmployment?: EmploymentType;
}

export interface CardCategoryConfig {
  id: CardCategoryTabId;
  label: string;
  shortLabel: string;
  tagline: string;
  groups: Record<CardFilterGroupId, CardFilterOption[]>;
}

export const CARD_FILTER_GROUP_META: Record<
  CardFilterGroupId,
  { title: string; subtitle: string }
> = {
  benefit: { title: "By Benefit", subtitle: "Key card perks" },
  lifestyle: { title: "By Spending Focus", subtitle: "Where you spend most" },
  profile: { title: "By Profile", subtitle: "Applicant category" },
  fee: { title: "By Fee Preference", subtitle: "Annual fee range" },
};

export const CREDIT_CARD_CATEGORIES: readonly CardCategoryConfig[] = [
  {
    id: "rewards",
    label: "Rewards & Shopping",
    shortLabel: "Rewards",
    tagline: "Cards focused on reward points, online shopping, and retail redemptions.",
    groups: {
      benefit: [
        { id: "cc-rw-points", label: "Accelerated Reward Points", group: "benefit", matchKeywords: ["reward", "point"] },
        { id: "cc-rw-online", label: "Online Shopping Benefits", group: "benefit", matchKeywords: ["shop", "online", "ecommerce"] },
        { id: "cc-rw-milestone", label: "Milestone Bonus Perks", group: "benefit", matchKeywords: ["milestone", "bonus", "voucher"] },
        { id: "cc-rw-voucher", label: "Gift Voucher Redemptions", group: "benefit", matchKeywords: ["voucher", "gift", "reward"] },
      ],
      lifestyle: [
        { id: "cc-rw-dining", label: "Dining & Food Delivery", group: "lifestyle", matchKeywords: ["dining", "food", "restaurant"] },
        { id: "cc-rw-movies", label: "Movies & Entertainment", group: "lifestyle", matchKeywords: ["movie", "entertainment", "ott"] },
        { id: "cc-rw-groceries", label: "Departmental & Groceries", group: "lifestyle", matchKeywords: ["grocery", "supermarket", "retail"] },
      ],
      profile: [
        { id: "cc-rw-salaried", label: "For Salaried Employees", group: "profile", matchKeywords: [], presetEmployment: "SALARIED" },
        { id: "cc-rw-self", label: "For Self-Employed", group: "profile", matchKeywords: [], presetEmployment: "SELF_EMPLOYED" },
        { id: "cc-rw-owner", label: "For Business Owners", group: "profile", matchKeywords: [], presetEmployment: "BUSINESS_OWNER" },
      ],
      fee: [
        { id: "cc-rw-ltf", label: "Lifetime Free / Zero Fee", group: "fee", matchKeywords: ["free", "nil", "0", "zero"] },
        { id: "cc-rw-waiver", label: "Spend-Based Fee Waiver", group: "fee", matchKeywords: ["waiv", "annual"] },
        { id: "cc-rw-anyfee", label: "Open to Any Fee Tier", group: "fee", matchKeywords: [] },
      ],
    },
  },
  {
    id: "travel",
    label: "Travel & Lounge",
    shortLabel: "Travel",
    tagline: "Cards designed for frequent flyers, airport lounge visits, and hotel stays.",
    groups: {
      benefit: [
        { id: "cc-tr-domlounge", label: "Domestic Airport Lounge", group: "benefit", matchKeywords: ["lounge", "airport", "domestic"] },
        { id: "cc-tr-intlounge", label: "International Lounge Access", group: "benefit", matchKeywords: ["international", "lounge"] },
        { id: "cc-tr-miles", label: "Air Miles & Flight Bookings", group: "benefit", matchKeywords: ["mile", "flight", "travel", "air"] },
        { id: "cc-tr-forex", label: "Low Forex Markup Inquiry", group: "benefit", matchKeywords: ["forex", "foreign", "international"] },
      ],
      lifestyle: [
        { id: "cc-tr-hotels", label: "Hotel & Holiday Stays", group: "lifestyle", matchKeywords: ["hotel", "stay", "travel"] },
        { id: "cc-tr-frequent", label: "Frequent Business Travel", group: "lifestyle", matchKeywords: ["travel", "lounge", "flight"] },
        { id: "cc-tr-rail", label: "Railway Lounge & Commute", group: "lifestyle", matchKeywords: ["rail", "train", "commute"] },
      ],
      profile: [
        { id: "cc-tr-salaried", label: "For Salaried Professionals", group: "profile", matchKeywords: [], presetEmployment: "SALARIED" },
        { id: "cc-tr-owner", label: "For Business Travellers", group: "profile", matchKeywords: [], presetEmployment: "BUSINESS_OWNER" },
        { id: "cc-tr-self", label: "For Self-Employed", group: "profile", matchKeywords: [], presetEmployment: "SELF_EMPLOYED" },
      ],
      fee: [
        { id: "cc-tr-mid", label: "Mid-Tier Annual Fee", group: "fee", matchKeywords: [] },
        { id: "cc-tr-prem", label: "Premium Travel Tier", group: "fee", matchKeywords: ["premium", "lounge"] },
        { id: "cc-tr-waiver", label: "Fee Waiver on Spend", group: "fee", matchKeywords: ["waiv"] },
      ],
    },
  },
  {
    id: "cashback",
    label: "Cashback & Fuel",
    shortLabel: "Cashback",
    tagline: "Straightforward cashback and fuel-surcharge benefits for recurring monthly spends.",
    groups: {
      benefit: [
        { id: "cc-cb-direct", label: "Statement Cashback", group: "benefit", matchKeywords: ["cashback", "statement", "cash"] },
        { id: "cc-cb-fuel", label: "Fuel Surcharge Waiver", group: "benefit", matchKeywords: ["fuel", "petrol", "surcharge"] },
        { id: "cc-cb-utility", label: "Utility & Bill Payments", group: "benefit", matchKeywords: ["bill", "utility", "recharge"] },
      ],
      lifestyle: [
        { id: "cc-cb-commute", label: "Daily Fuel & Commute", group: "lifestyle", matchKeywords: ["fuel", "commute", "auto"] },
        { id: "cc-cb-household", label: "Monthly Household Bills", group: "lifestyle", matchKeywords: ["bill", "grocery", "utility"] },
        { id: "cc-cb-online", label: "Online Subscriptions & Orders", group: "lifestyle", matchKeywords: ["online", "cashback", "shop"] },
      ],
      profile: [
        { id: "cc-cb-salaried", label: "For Salaried Employees", group: "profile", matchKeywords: [], presetEmployment: "SALARIED" },
        { id: "cc-cb-self", label: "For Self-Employed", group: "profile", matchKeywords: [], presetEmployment: "SELF_EMPLOYED" },
        { id: "cc-cb-owner", label: "For Business Owners", group: "profile", matchKeywords: [], presetEmployment: "BUSINESS_OWNER" },
      ],
      fee: [
        { id: "cc-cb-ltf", label: "Lifetime Free / Zero Fee", group: "fee", matchKeywords: ["free", "nil", "0", "zero"] },
        { id: "cc-cb-low", label: "Low Annual Fee", group: "fee", matchKeywords: [] },
      ],
    },
  },
  {
    id: "everyday",
    label: "Everyday & First Card",
    shortLabel: "Everyday",
    tagline: "Simple entry-level and everyday cards for UPI, bills, and building credit history.",
    groups: {
      benefit: [
        { id: "cc-ev-upi", label: "UPI-Linked Card Inquiry", group: "benefit", matchKeywords: ["upi", "rupay", "scan"] },
        { id: "cc-ev-emi", label: "Easy EMI Conversion", group: "benefit", matchKeywords: ["emi", "installment"] },
        { id: "cc-ev-secured", label: "Secured / FD-Backed Option", group: "benefit", matchKeywords: ["fd", "secured", "deposit"] },
      ],
      lifestyle: [
        { id: "cc-ev-daily", label: "Daily Spends & Groceries", group: "lifestyle", matchKeywords: ["everyday", "daily", "grocery"] },
        { id: "cc-ev-starter", label: "First-Time Credit Card", group: "lifestyle", matchKeywords: ["starter", "beginner", "everyday"] },
      ],
      profile: [
        { id: "cc-ev-salaried", label: "For New Salaried Earners", group: "profile", matchKeywords: [], presetEmployment: "SALARIED" },
        { id: "cc-ev-self", label: "For Self-Employed", group: "profile", matchKeywords: [], presetEmployment: "SELF_EMPLOYED" },
        { id: "cc-ev-other", label: "Students / Other Profiles", group: "profile", matchKeywords: [], presetEmployment: "OTHER" },
      ],
      fee: [
        { id: "cc-ev-ltf", label: "Lifetime Free Inquiry", group: "fee", matchKeywords: ["free", "nil", "0", "zero"] },
        { id: "cc-ev-any", label: "Any Affordable Fee", group: "fee", matchKeywords: [] },
      ],
    },
  },
];

export function filterCardCategoryGroups(
  category: CardCategoryConfig,
  query: string,
): Record<CardFilterGroupId, CardFilterOption[]> {
  const q = query.trim().toLowerCase();
  if (!q) return category.groups;
  const match = (opt: CardFilterOption) => opt.label.toLowerCase().includes(q);
  return {
    benefit: category.groups.benefit.filter(match),
    lifestyle: category.groups.lifestyle.filter(match),
    profile: category.groups.profile.filter(match),
    fee: category.groups.fee.filter(match),
  };
}

/**
 * Clearly marked local development-only sample cards so UI layout and bank filters
 * can be previewed when PostgreSQL is offline. NEVER shown in production.
 */
export const DEV_PREVIEW_CREDIT_CARDS: PublicCreditCard[] = [
  {
    id: "dev-card-1",
    slug: "sample-rewards-card-a",
    cardName: "[Sample] Rewards Card A",
    bankName: "Sample Partner Bank A",
    joiningFee: "Sample fee (edit in Admin)",
    annualFee: "Sample fee (edit in Admin)",
    benefit1: "[Sample] Accelerated reward points on everyday online shopping",
    benefit2: "[Sample] Spend-based annual fee waiver details added in Admin",
    benefit3: "[Sample] Flexible redemption options managed via Admin panel",
    imageUrl: null,
    sortOrder: 1,
  },
  {
    id: "dev-card-2",
    slug: "sample-travel-card-b",
    cardName: "[Sample] Travel & Lounge Card B",
    bankName: "Sample Partner Bank B",
    joiningFee: "Sample fee (edit in Admin)",
    annualFee: "Sample fee (edit in Admin)",
    benefit1: "[Sample] Complimentary domestic airport lounge benefits (edit in Admin)",
    benefit2: "[Sample] Air miles & hotel booking privileges",
    benefit3: "[Sample] Reduced foreign currency markup details managed in Admin",
    imageUrl: null,
    sortOrder: 2,
  },
  {
    id: "dev-card-3",
    slug: "sample-cashback-card-c",
    cardName: "[Sample] Everyday Cashback Card C",
    bankName: "Sample Partner Bank C",
    joiningFee: "Sample fee (edit in Admin)",
    annualFee: "Sample fee (edit in Admin)",
    benefit1: "[Sample] Direct statement cashback on recurring bills & orders",
    benefit2: "[Sample] Fuel surcharge waiver at partner outlets",
    benefit3: "[Sample] Simple everyday card — replace with real partner details in Admin",
    imageUrl: null,
    sortOrder: 3,
  },
];

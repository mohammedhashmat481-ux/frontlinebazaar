export interface AdminProfile {
  id: string;
  email: string;
  name: string;
}

export type LeadTypeValue = "LOAN" | "CREDIT_CARD" | "CALCULATOR";
export type LeadStatusValue = "NEW" | "CONTACTED" | "CONVERTED" | "REJECTED";
export type CrmSyncStatusValue = "SKIPPED" | "PENDING" | "SENT" | "FAILED";

export interface AdminLeadRecord {
  id: string;
  referenceNumber: string;
  leadType: LeadTypeValue;
  status: LeadStatusValue;
  fullName: string;
  mobile: string;
  email: string | null;
  city: string;
  pinCode: string | null;
  employmentType: string | null;
  monthlyIncome: number | null;
  loanTypeNameSnapshot: string | null;
  loanAmount: number | null;
  creditCardNameSnapshot: string | null;
  calculatorType: "EMI" | "ELIGIBILITY" | null;
  calculatorData: Record<string, unknown> | null;
  consentText: string;
  consentAt: string;
  notes: string | null;
  crmSyncStatus: CrmSyncStatusValue;
  crmSyncedAt: string | null;
  crmSyncError: string | null;
  crmSyncAttempts: number;
  createdAt: string;
}

export interface AdminLoanTypeRecord {
  id: string;
  slug: string;
  name: string;
  iconKey: string;
  shortDescription: string;
  startingRate: string | null;
  isSample: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminCreditCardRecord {
  id: string;
  slug: string;
  cardName: string;
  bankName: string;
  joiningFee: string;
  annualFee: string;
  benefit1: string;
  benefit2: string;
  benefit3: string;
  imageUrl: string | null;
  imageKey: string | null;
  isSample: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminSettingsRecord {
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  foirPercent: number;
  defaultEmiRate: number;
  defaultEligibilityRate: number;
  footerDisclaimer: string;
}

export interface AdminDashboardData {
  counts: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    total: number;
    failedCrmSyncs: number;
  };
  byType: {
    LOAN: number;
    CREDIT_CARD: number;
    CALCULATOR: number;
  };
  trend30Days: { date: string; count: number }[];
  latestLeads: {
    id: string;
    referenceNumber: string;
    leadType: LeadTypeValue;
    status: LeadStatusValue;
    fullName: string;
    mobile: string;
    city: string;
    loanTypeNameSnapshot: string | null;
    creditCardNameSnapshot: string | null;
    calculatorType: "EMI" | "ELIGIBILITY" | null;
    crmSyncStatus: CrmSyncStatusValue;
    createdAt: string;
  }[];
}

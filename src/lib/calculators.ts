export const CALCULATOR_LIMITS = {
  loanAmount: { min: 10_000, max: 100_000_000, default: 500_000 },
  yearlyRate: { min: 0, max: 40, default: 10 },
  tenureMonths: { min: 3, max: 360, default: 36 },
  monthlyIncome: { min: 0, max: 10_000_000, default: 50_000 },
  existingEmis: { min: 0, max: 10_000_000, default: 0 },
  foirPercent: { min: 10, max: 80, default: 50 },
} as const;

export interface EmiInput {
  principal: number;
  yearlyRate: number;
  tenureMonths: number;
}

export interface EmiResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayable: number;
  monthlyEmiExact: number;
  totalInterestExact: number;
  totalPayableExact: number;
  principalSharePercent: number;
  interestSharePercent: number;
}

export interface EligibilityInput {
  monthlyIncome: number;
  existingEmis: number;
  yearlyRate: number;
  tenureMonths: number;
  foirPercent: number;
}

export interface EligibilityResult {
  eligible: boolean;
  maxEmi: number;
  eligibleAmount: number;
  foirPercent: number;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateEmi(input: EmiInput): EmiResult {
  const principal = clamp(
    input.principal,
    CALCULATOR_LIMITS.loanAmount.min,
    CALCULATOR_LIMITS.loanAmount.max,
  );
  const yearlyRate = clamp(
    input.yearlyRate,
    CALCULATOR_LIMITS.yearlyRate.min,
    CALCULATOR_LIMITS.yearlyRate.max,
  );
  const n = Math.round(
    clamp(
      input.tenureMonths,
      CALCULATOR_LIMITS.tenureMonths.min,
      CALCULATOR_LIMITS.tenureMonths.max,
    ),
  );

  const r = yearlyRate / 1200;
  let monthlyEmiExact: number;

  if (r === 0) {
    monthlyEmiExact = principal / n;
  } else {
    const factor = Math.pow(1 + r, n);
    monthlyEmiExact = (principal * r * factor) / (factor - 1);
  }

  if (!Number.isFinite(monthlyEmiExact) || monthlyEmiExact < 0) {
    monthlyEmiExact = 0;
  }

  const totalPayableExact = monthlyEmiExact * n;
  const totalInterestExact = Math.max(0, totalPayableExact - principal);

  const principalSharePercent =
    totalPayableExact > 0 ? Math.min(100, Math.max(0, (principal / totalPayableExact) * 100)) : 100;
  const interestSharePercent = Math.max(0, 100 - principalSharePercent);

  return {
    monthlyEmi: Math.round(monthlyEmiExact),
    totalInterest: Math.round(totalInterestExact),
    totalPayable: Math.round(totalPayableExact),
    monthlyEmiExact,
    totalInterestExact,
    totalPayableExact,
    principalSharePercent,
    interestSharePercent,
  };
}

export interface YearlyAmortizationRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  endingBalance: number;
  paidOffPercent: number;
}

export interface CalculatorLoanPreset {
  id: string;
  label: string;
  shortLabel: string;
  defaultAmount: number;
  defaultTenureMonths: number;
  defaultUnit: "months" | "years";
  description: string;
}

/**
 * 8 Loan EMI Calculator presets matching the Loan EMI Calculators filter menu.
 * Interest rates are NEVER invented here — they always inherit the admin-configured default rate.
 */
export const CALCULATOR_LOAN_PRESETS: readonly CalculatorLoanPreset[] = [
  {
    id: "personal",
    label: "Personal Loan EMI Calculator",
    shortLabel: "Personal Loan",
    defaultAmount: 500_000,
    defaultTenureMonths: 36,
    defaultUnit: "months",
    description: "Estimate monthly EMI and interest outgo for unsecured personal loans.",
  },
  {
    id: "home",
    label: "Home Loan EMI Calculator",
    shortLabel: "Home Loan",
    defaultAmount: 5_000_000,
    defaultTenureMonths: 240,
    defaultUnit: "years",
    description: "Plan long-tenure home purchase or balance transfer monthly repayments.",
  },
  {
    id: "business",
    label: "Business Loan EMI Calculator",
    shortLabel: "Business Loan",
    defaultAmount: 1_500_000,
    defaultTenureMonths: 48,
    defaultUnit: "years",
    description: "Forecast cash-flow impact for working capital and business expansion.",
  },
  {
    id: "lap",
    label: "Loan Against Property EMI Calculator",
    shortLabel: "Loan Against Property",
    defaultAmount: 3_500_000,
    defaultTenureMonths: 120,
    defaultUnit: "years",
    description: "Calculate monthly installments for secured loans backed by property.",
  },
  {
    id: "gold",
    label: "Gold Loan EMI Calculator",
    shortLabel: "Gold Loan",
    defaultAmount: 200_000,
    defaultTenureMonths: 12,
    defaultUnit: "months",
    description: "Estimate short-tenure repayment schedules for gold-backed financing.",
  },
  {
    id: "term",
    label: "Term Loan EMI Calculator",
    shortLabel: "Term Loan",
    defaultAmount: 2_000_000,
    defaultTenureMonths: 60,
    defaultUnit: "years",
    description: "Evaluate fixed-tenure term loan repayments across multi-year periods.",
  },
  {
    id: "tractor",
    label: "Tractor Loan EMI Calculator",
    shortLabel: "Tractor Loan",
    defaultAmount: 600_000,
    defaultTenureMonths: 60,
    defaultUnit: "years",
    description: "Plan agricultural equipment and tractor financing monthly budgets.",
  },
  {
    id: "mudra",
    label: "Mudra Loan EMI Calculator",
    shortLabel: "Mudra Loan",
    defaultAmount: 500_000,
    defaultTenureMonths: 36,
    defaultUnit: "months",
    description: "Estimate repayments for micro and small enterprise Mudra inquiries.",
  },
];

/**
 * Generates a pure browser-side year-by-year amortization breakdown.
 * Never returns NaN or negative balances.
 */
export function calculateYearlyAmortization(input: EmiInput): YearlyAmortizationRow[] {
  const principal = clamp(
    input.principal,
    CALCULATOR_LIMITS.loanAmount.min,
    CALCULATOR_LIMITS.loanAmount.max,
  );
  const yearlyRate = clamp(
    input.yearlyRate,
    CALCULATOR_LIMITS.yearlyRate.min,
    CALCULATOR_LIMITS.yearlyRate.max,
  );
  const n = Math.round(
    clamp(
      input.tenureMonths,
      CALCULATOR_LIMITS.tenureMonths.min,
      CALCULATOR_LIMITS.tenureMonths.max,
    ),
  );

  const { monthlyEmiExact } = calculateEmi({ principal, yearlyRate, tenureMonths: n });
  const r = yearlyRate / 1200;

  let balance = principal;
  const rows: YearlyAmortizationRow[] = [];
  const totalYears = Math.ceil(n / 12);

  for (let yr = 1; yr <= totalYears; yr += 1) {
    const startMonth = (yr - 1) * 12 + 1;
    const endMonth = Math.min(yr * 12, n);
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let m = startMonth; m <= endMonth; m += 1) {
      const interest = r === 0 ? 0 : balance * r;
      const principalPart =
        m === n ? balance : Math.min(balance, Math.max(0, monthlyEmiExact - interest));
      yearInterest += interest;
      yearPrincipal += principalPart;
      balance = Math.max(0, balance - principalPart);
    }

    const endingBalance = balance < 1 ? 0 : balance;
    const paidOffPercent =
      principal > 0
        ? Math.min(100, Math.max(0, ((principal - endingBalance) / principal) * 100))
        : 100;

    rows.push({
      year: yr,
      principalPaid: Math.round(yearPrincipal),
      interestPaid: Math.round(yearInterest),
      totalPaid: Math.round(yearPrincipal + yearInterest),
      endingBalance: Math.round(endingBalance),
      paidOffPercent: Math.round(paidOffPercent),
    });
  }

  return rows;
}

export function calculateEligibility(input: EligibilityInput): EligibilityResult {
  const monthlyIncome = clamp(
    input.monthlyIncome,
    CALCULATOR_LIMITS.monthlyIncome.min,
    CALCULATOR_LIMITS.monthlyIncome.max,
  );
  const existingEmis = clamp(
    input.existingEmis,
    CALCULATOR_LIMITS.existingEmis.min,
    CALCULATOR_LIMITS.existingEmis.max,
  );
  const yearlyRate = clamp(
    input.yearlyRate,
    CALCULATOR_LIMITS.yearlyRate.min,
    CALCULATOR_LIMITS.yearlyRate.max,
  );
  const n = Math.round(
    clamp(
      input.tenureMonths,
      CALCULATOR_LIMITS.tenureMonths.min,
      CALCULATOR_LIMITS.tenureMonths.max,
    ),
  );
  const foirPercent = clamp(
    input.foirPercent,
    CALCULATOR_LIMITS.foirPercent.min,
    CALCULATOR_LIMITS.foirPercent.max,
  );

  const maxEmiExact = (monthlyIncome * foirPercent) / 100 - existingEmis;
  if (!Number.isFinite(maxEmiExact) || maxEmiExact <= 0) {
    return {
      eligible: false,
      maxEmi: 0,
      eligibleAmount: 0,
      foirPercent,
    };
  }

  const r = yearlyRate / 1200;
  let eligibleAmountExact: number;

  if (r === 0) {
    eligibleAmountExact = maxEmiExact * n;
  } else {
    const factor = Math.pow(1 + r, n);
    eligibleAmountExact = (maxEmiExact * (factor - 1)) / (r * factor);
  }

  if (!Number.isFinite(eligibleAmountExact) || eligibleAmountExact <= 0) {
    return {
      eligible: false,
      maxEmi: 0,
      eligibleAmount: 0,
      foirPercent,
    };
  }

  return {
    eligible: true,
    maxEmi: Math.round(maxEmiExact),
    eligibleAmount: Math.round(eligibleAmountExact),
    foirPercent,
  };
}

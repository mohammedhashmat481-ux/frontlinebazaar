import { describe, expect, it } from "vitest";
import {
  CALCULATOR_LOAN_PRESETS,
  calculateEligibility,
  calculateEmi,
  calculateYearlyAmortization,
} from "@/lib/calculators";
import { escapeCsvCell, formatINR, normalizeIndianMobile } from "@/lib/format";

describe("EMI Calculator", () => {
  it("matches the exact benchmark: ₹5,00,000 at 10% for 36 months", () => {
    const res = calculateEmi({
      principal: 500_000,
      yearlyRate: 10,
      tenureMonths: 36,
    });

    expect(res.monthlyEmi).toBe(16_134);
    expect(res.totalInterest).toBe(80_809);
    expect(res.totalPayable).toBe(580_809);
    expect(formatINR(res.monthlyEmi)).toBe("₹16,134");
    expect(formatINR(res.totalInterest)).toBe("₹80,809");
    expect(formatINR(res.totalPayable)).toBe("₹5,80,809");
  });

  it("handles 0% interest rate with P / n", () => {
    const res = calculateEmi({
      principal: 120_000,
      yearlyRate: 0,
      tenureMonths: 12,
    });

    expect(res.monthlyEmi).toBe(10_000);
    expect(res.totalInterest).toBe(0);
    expect(res.totalPayable).toBe(120_000);
    expect(res.principalSharePercent).toBe(100);
  });

  it("never produces NaN or Infinity for extreme or invalid numbers", () => {
    const res = calculateEmi({
      principal: Number.NaN,
      yearlyRate: Number.POSITIVE_INFINITY,
      tenureMonths: -5,
    });

    expect(Number.isFinite(res.monthlyEmi)).toBe(true);
    expect(Number.isFinite(res.totalInterest)).toBe(true);
    expect(Number.isFinite(res.totalPayable)).toBe(true);
  });

  it("produces 8 loan EMI presets and accurate yearly amortization ending at ₹0", () => {
    expect(CALCULATOR_LOAN_PRESETS).toHaveLength(8);
    expect(CALCULATOR_LOAN_PRESETS.map((p) => p.label)).toEqual([
      "Personal Loan EMI Calculator",
      "Home Loan EMI Calculator",
      "Business Loan EMI Calculator",
      "Loan Against Property EMI Calculator",
      "Gold Loan EMI Calculator",
      "Term Loan EMI Calculator",
      "Tractor Loan EMI Calculator",
      "Mudra Loan EMI Calculator",
    ]);

    const schedule = calculateYearlyAmortization({
      principal: 500_000,
      yearlyRate: 10,
      tenureMonths: 36,
    });
    expect(schedule).toHaveLength(3);
    expect(schedule[2].endingBalance).toBe(0);
    expect(schedule[2].paidOffPercent).toBe(100);
    const totalPrincipal = schedule.reduce((s, row) => s + row.principalPaid, 0);
    expect(Math.abs(totalPrincipal - 500_000)).toBeLessThanOrEqual(3);
  });
});

describe("Loan Eligibility Calculator", () => {
  it("calculates eligible loan amount with FOIR and existing EMIs", () => {
    const res = calculateEligibility({
      monthlyIncome: 100_000,
      existingEmis: 10_000,
      yearlyRate: 10,
      tenureMonths: 36,
      foirPercent: 50,
    });

    // maxEMI = 100000 * 0.50 - 10000 = 40000
    expect(res.eligible).toBe(true);
    expect(res.maxEmi).toBe(40_000);
    expect(res.eligibleAmount).toBeGreaterThan(1_200_000);
    expect(res.eligibleAmount).toBeLessThan(1_260_000);
  });

  it("handles 0% rate as maxEMI * n", () => {
    const res = calculateEligibility({
      monthlyIncome: 60_000,
      existingEmis: 10_000,
      yearlyRate: 0,
      tenureMonths: 24,
      foirPercent: 50,
    });

    // maxEMI = 20000 => 20000 * 24 = 480000
    expect(res.eligible).toBe(true);
    expect(res.maxEmi).toBe(20_000);
    expect(res.eligibleAmount).toBe(480_000);
  });

  it("marks applicant not eligible when maxEMI is zero or negative", () => {
    const res = calculateEligibility({
      monthlyIncome: 50_000,
      existingEmis: 25_000,
      yearlyRate: 10,
      tenureMonths: 36,
      foirPercent: 50,
    });

    expect(res.eligible).toBe(false);
    expect(res.maxEmi).toBe(0);
    expect(res.eligibleAmount).toBe(0);
  });
});

describe("Indian formatting & CSV safety", () => {
  it("formats Indian rupee amounts using en-IN grouping", () => {
    expect(formatINR(500_000)).toBe("₹5,00,000");
    expect(formatINR(100_000_000)).toBe("₹10,00,00,000");
  });

  it("normalizes +91 and spaces from Indian mobile numbers", () => {
    expect(normalizeIndianMobile("+91 98765-43210")).toBe("9876543210");
    expect(normalizeIndianMobile("919876543210")).toBe("9876543210");
    expect(normalizeIndianMobile("9876543210")).toBe("9876543210");
  });

  it("neutralizes spreadsheet formula injection characters in CSV cells", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+919876543210")).toBe("'+919876543210");
    expect(escapeCsvCell("-100")).toBe("'-100");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell("Mumbai, MH")).toBe('"Mumbai, MH"');
  });
});

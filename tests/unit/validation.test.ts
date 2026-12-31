import { describe, expect, it } from "vitest";
import { leadSubmissionSchema } from "@/lib/validation/leads";

const SAMPLE_UUID = "11111111-1111-4111-8111-111111111111";
const SAMPLE_IDEM = "22222222-2222-4222-8222-222222222222";

describe("Shared lead validation schemas", () => {
  it("accepts a valid LOAN lead and strips +91 from mobile", () => {
    const parsed = leadSubmissionSchema.safeParse({
      leadType: "LOAN",
      idempotencyKey: SAMPLE_IDEM,
      fullName: "Aarav O'Connor-Sharma",
      mobile: "+91 98765 43210",
      email: "",
      city: "Bengaluru",
      pinCode: "560001",
      loanTypeId: SAMPLE_UUID,
      loanAmount: 500_000,
      employmentType: "SALARIED",
      monthlyIncome: 75_000,
      consent: true,
      turnstileToken: "",
      website: "",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success && parsed.data.leadType === "LOAN") {
      expect(parsed.data.mobile).toBe("9876543210");
      expect(parsed.data.email).toBeUndefined();
      expect(parsed.data.pinCode).toBe("560001");
    }
  });

  it("accepts non-Latin letters in fullName", () => {
    const parsed = leadSubmissionSchema.safeParse({
      leadType: "CALCULATOR",
      idempotencyKey: SAMPLE_IDEM,
      fullName: "प्रिया शर्मा",
      mobile: "8888888888",
      city: "Jaipur",
      consent: true,
      calculatorInput: {
        calculatorType: "EMI",
        loanAmount: 500_000,
        yearlyRate: 10,
        tenureMonths: 36,
      },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects mobile starting with 5, missing consent, and invalid PIN code", () => {
    const parsed = leadSubmissionSchema.safeParse({
      leadType: "LOAN",
      idempotencyKey: SAMPLE_IDEM,
      fullName: "Test User",
      mobile: "5876543210",
      city: "Pune",
      pinCode: "12345",
      loanTypeId: SAMPLE_UUID,
      loanAmount: 500_000,
      employmentType: "SALARIED",
      monthlyIncome: 50_000,
      consent: false,
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path[0]);
      expect(fields).toContain("mobile");
      expect(fields).toContain("pinCode");
      expect(fields).toContain("consent");
    }
  });

  it("requires email on CREDIT_CARD and allows ANY preferredCardId", () => {
    const missingEmail = leadSubmissionSchema.safeParse({
      leadType: "CREDIT_CARD",
      idempotencyKey: SAMPLE_IDEM,
      fullName: "Test User",
      mobile: "9000000000",
      email: "",
      city: "Mumbai",
      preferredCardId: "ANY",
      employmentType: "BUSINESS_OWNER",
      monthlyIncome: 120_000,
      consent: true,
    });
    expect(missingEmail.success).toBe(false);

    const validCard = leadSubmissionSchema.safeParse({
      leadType: "CREDIT_CARD",
      idempotencyKey: SAMPLE_IDEM,
      fullName: "Test User",
      mobile: "9000000000",
      email: "test@example.com",
      city: "Mumbai",
      preferredCardId: "ANY",
      employmentType: "BUSINESS_OWNER",
      monthlyIncome: 120_000,
      consent: true,
    });
    expect(validCard.success).toBe(true);
  });
});

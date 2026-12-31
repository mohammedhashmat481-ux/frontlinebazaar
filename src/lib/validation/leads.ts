import { z } from "zod";
import { CALCULATOR_LIMITS } from "../calculators";
import { normalizeIndianMobile } from "../format";

export const CONSENT_TEXT =
  "I agree that New Frontline Bazaar and its partners may contact me by call, SMS, WhatsApp or email about my request, and I accept the Privacy Policy.";

export const EMPLOYMENT_OPTIONS = [
  { value: "SALARIED", label: "Salaried" },
  { value: "SELF_EMPLOYED", label: "Self-employed" },
  { value: "BUSINESS_OWNER", label: "Business owner" },
  { value: "OTHER", label: "Other" },
] as const;

export type EmploymentType = (typeof EMPLOYMENT_OPTIONS)[number]["value"];

const employmentEnum = z.enum(["SALARIED", "SELF_EMPLOYED", "BUSINESS_OWNER", "OTHER"], {
  message: "Please select your employment type",
});

const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Full name must be at least 2 characters")
  .max(80, "Full name must be at most 80 characters")
  .regex(
    /^[\p{L}\p{M}\s.'-]+$/u,
    "Full name can only contain letters, spaces, dots, apostrophes, and hyphens",
  );

const mobileSchema = z
  .string()
  .transform((val) => normalizeIndianMobile(val))
  .refine(
    (val) => /^[6-9]\d{9}$/.test(val),
    "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9",
  );

const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined))
  .refine(
    (val) => val === undefined || z.string().email().safeParse(val).success,
    "Enter a valid email address",
  );

const requiredEmailSchema = z
  .string()
  .trim()
  .min(1, "Email address is required")
  .email("Enter a valid email address")
  .max(120, "Email address is too long");

const citySchema = z
  .string()
  .trim()
  .min(2, "City must be at least 2 characters")
  .max(60, "City must be at most 60 characters");

const optionalPinCodeSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined))
  .refine(
    (val) => val === undefined || /^\d{6}$/.test(val),
    "PIN code must be exactly 6 digits",
  );

const consentSchema = z.literal(true, {
  errorMap: () => ({ message: "Please accept the consent checkbox to continue" }),
});

const baseLeadFields = {
  idempotencyKey: z.string().uuid("Invalid submission token"),
  fullName: fullNameSchema,
  mobile: mobileSchema,
  city: citySchema,
  consent: consentSchema,
  turnstileToken: z.string().trim().max(4096).optional().default(""),
  website: z.string().max(200).optional().default(""),
};

export const loanLeadSchema = z.object({
  ...baseLeadFields,
  leadType: z.literal("LOAN"),
  email: optionalEmailSchema,
  pinCode: optionalPinCodeSchema,
  loanTypeId: z.string().uuid("Please select a loan type"),
  loanAmount: z.coerce
    .number({ invalid_type_error: "Enter a valid loan amount" })
    .min(
      CALCULATOR_LIMITS.loanAmount.min,
      "Loan amount must be at least ₹10,000",
    )
    .max(
      CALCULATOR_LIMITS.loanAmount.max,
      "Loan amount must be at most ₹10,00,00,000",
    ),
  employmentType: employmentEnum,
  monthlyIncome: z.coerce
    .number({ invalid_type_error: "Enter a valid monthly income" })
    .min(
      CALCULATOR_LIMITS.monthlyIncome.min,
      "Monthly income cannot be negative",
    )
    .max(
      CALCULATOR_LIMITS.monthlyIncome.max,
      "Monthly income must be at most ₹1,00,00,000",
    ),
});

export const creditCardLeadSchema = z.object({
  ...baseLeadFields,
  leadType: z.literal("CREDIT_CARD"),
  email: requiredEmailSchema,
  preferredCardId: z
    .string()
    .trim()
    .min(1, "Please select a preferred card")
    .refine(
      (val) => val === "ANY" || z.string().uuid().safeParse(val).success,
      "Please select a valid credit card or Any card",
    ),
  employmentType: employmentEnum,
  monthlyIncome: z.coerce
    .number({ invalid_type_error: "Enter a valid monthly income" })
    .min(
      CALCULATOR_LIMITS.monthlyIncome.min,
      "Monthly income cannot be negative",
    )
    .max(
      CALCULATOR_LIMITS.monthlyIncome.max,
      "Monthly income must be at most ₹1,00,00,000",
    ),
});

export const emiCalculatorPayloadSchema = z.object({
  calculatorType: z.literal("EMI"),
  loanAmount: z.coerce
    .number()
    .min(CALCULATOR_LIMITS.loanAmount.min)
    .max(CALCULATOR_LIMITS.loanAmount.max),
  yearlyRate: z.coerce
    .number()
    .min(CALCULATOR_LIMITS.yearlyRate.min)
    .max(CALCULATOR_LIMITS.yearlyRate.max),
  tenureMonths: z.coerce
    .number()
    .int()
    .min(CALCULATOR_LIMITS.tenureMonths.min)
    .max(CALCULATOR_LIMITS.tenureMonths.max),
});

export const eligibilityCalculatorPayloadSchema = z.object({
  calculatorType: z.literal("ELIGIBILITY"),
  monthlyIncome: z.coerce
    .number()
    .min(CALCULATOR_LIMITS.monthlyIncome.min)
    .max(CALCULATOR_LIMITS.monthlyIncome.max),
  existingEmis: z.coerce
    .number()
    .min(CALCULATOR_LIMITS.existingEmis.min)
    .max(CALCULATOR_LIMITS.existingEmis.max),
  yearlyRate: z.coerce
    .number()
    .min(CALCULATOR_LIMITS.yearlyRate.min)
    .max(CALCULATOR_LIMITS.yearlyRate.max),
  tenureMonths: z.coerce
    .number()
    .int()
    .min(CALCULATOR_LIMITS.tenureMonths.min)
    .max(CALCULATOR_LIMITS.tenureMonths.max),
});

export const calculatorLeadSchema = z.object({
  ...baseLeadFields,
  leadType: z.literal("CALCULATOR"),
  calculatorInput: z.discriminatedUnion("calculatorType", [
    emiCalculatorPayloadSchema,
    eligibilityCalculatorPayloadSchema,
  ]),
});

export const leadSubmissionSchema = z.discriminatedUnion("leadType", [
  loanLeadSchema,
  creditCardLeadSchema,
  calculatorLeadSchema,
]);

export type LeadSubmissionInput = z.infer<typeof leadSubmissionSchema>;
export type LoanLeadInput = z.infer<typeof loanLeadSchema>;
export type CreditCardLeadInput = z.infer<typeof creditCardLeadSchema>;
export type CalculatorLeadInput = z.infer<typeof calculatorLeadSchema>;

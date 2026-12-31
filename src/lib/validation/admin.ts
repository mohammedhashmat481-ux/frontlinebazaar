import { z } from "zod";
import { LOAN_ICON_OPTIONS } from "../icons";

const VALID_ICON_KEYS = LOAN_ICON_OPTIONS.map((o) => o.key) as [string, ...string[]];

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(120),
  password: z.string().min(1, "Password is required").max(200),
});

export const adminChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(200),
  newPassword: z
    .string()
    .min(12, "New password must be at least 12 characters")
    .max(200, "New password is too long"),
});

export const adminLeadUpdateSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CONVERTED", "REJECTED"]).optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export const adminLoanTypeSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens")
    .optional(),
  iconKey: z.enum(VALID_ICON_KEYS),
  shortDescription: z.string().trim().min(5, "Description is required").max(260),
  startingRate: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  isActive: z.boolean().optional(),
  isSample: z.boolean().optional(),
});

export const adminCreditCardSchema = z.object({
  cardName: z.string().trim().min(2, "Card name is required").max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens")
    .optional(),
  bankName: z.string().trim().min(2, "Bank name is required").max(80),
  joiningFee: z.string().trim().min(1, "Joining fee is required").max(60),
  annualFee: z.string().trim().min(1, "Annual fee is required").max(60),
  benefit1: z.string().trim().min(2, "Benefit 1 is required").max(180),
  benefit2: z.string().trim().min(2, "Benefit 2 is required").max(180),
  benefit3: z.string().trim().min(2, "Benefit 3 is required").max(180),
  imageUrl: z.string().trim().max(300).nullable().optional(),
  imageKey: z.string().trim().max(200).nullable().optional(),
  isActive: z.boolean().optional(),
  isSample: z.boolean().optional(),
});

export const adminReorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1).max(200),
});

export const adminSettingsSchema = z.object({
  contactPhone: z.string().trim().max(40),
  contactEmail: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Invalid email address"),
  contactAddress: z.string().trim().max(300),
  foirPercent: z.coerce.number().min(10, "FOIR must be between 10 and 80").max(80, "FOIR must be between 10 and 80"),
  defaultEmiRate: z.coerce.number().min(0).max(40),
  defaultEligibilityRate: z.coerce.number().min(0).max(40),
  footerDisclaimer: z.string().trim().min(10, "Disclaimer is required").max(1000),
});

export function slugifyText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 75);
}

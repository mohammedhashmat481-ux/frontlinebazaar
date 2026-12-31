"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { PublicLoanType } from "@/lib/public-data";
import {
  CONSENT_TEXT,
  EMPLOYMENT_OPTIONS,
  loanLeadSchema,
} from "@/lib/validation/leads";
import { Button, Card, Checkbox, FormError, Input, Select } from "@/components/ui";
import { LeadSuccessPanel } from "./LeadSuccessPanel";
import { TurnstileWidget } from "./TurnstileWidget";

export interface LoanLeadFormProps {
  loanTypes: PublicLoanType[];
  selectedLoanTypeId: string;
  onSelectLoanTypeId: (id: string) => void;
  loanAmount?: string;
  onChangeLoanAmount?: (val: string) => void;
  employmentType?: string;
  onChangeEmploymentType?: (val: string) => void;
  selectedPreferenceLabels?: string[];
  onClearPreferences?: () => void;
  isDevPreview?: boolean;
}

type FieldErrors = Partial<Record<string, string>>;

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000000";
}

export function LoanLeadForm({
  loanTypes,
  selectedLoanTypeId,
  onSelectLoanTypeId,
  loanAmount: controlledLoanAmount,
  onChangeLoanAmount,
  employmentType: controlledEmploymentType,
  onChangeEmploymentType,
  selectedPreferenceLabels = [],
  onClearPreferences,
  isDevPreview = false,
}: LoanLeadFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => newIdempotencyKey());
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [internalLoanAmount, setInternalLoanAmount] = useState("500000");
  const [internalEmploymentType, setInternalEmploymentType] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const loanAmount = controlledLoanAmount ?? internalLoanAmount;
  const setLoanAmount = (val: string) => {
    if (onChangeLoanAmount) onChangeLoanAmount(val);
    else setInternalLoanAmount(val);
  };

  const employmentType = controlledEmploymentType ?? internalEmploymentType;
  const setEmploymentType = (val: string) => {
    if (onChangeEmploymentType) onChangeEmploymentType(val);
    else setInternalEmploymentType(val);
  };

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedLoanTypeId && loanTypes.length === 1) {
      onSelectLoanTypeId(loanTypes[0].id);
    }
  }, [loanTypes, selectedLoanTypeId, onSelectLoanTypeId]);

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const order = [
      "fullName",
      "mobile",
      "email",
      "city",
      "pinCode",
      "loanTypeId",
      "loanAmount",
      "employmentType",
      "monthlyIncome",
      "consent",
    ];
    for (const name of order) {
      if (fieldErrors[name]) {
        const el = formRef.current?.querySelector<HTMLElement>(`[name="${name}"]`);
        el?.focus();
        break;
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const payload = {
      leadType: "LOAN" as const,
      idempotencyKey,
      fullName,
      mobile,
      email,
      city,
      pinCode,
      loanTypeId: selectedLoanTypeId,
      loanAmount: loanAmount === "" ? Number.NaN : Number(loanAmount),
      employmentType,
      monthlyIncome: monthlyIncome === "" ? Number.NaN : Number(monthlyIncome),
      consent,
      turnstileToken,
      website,
    };

    const parsed = loanLeadSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; referenceNumber?: string; error?: string; fieldErrors?: FieldErrors }
        | null;

      if (res.ok && data?.ok && data.referenceNumber) {
        setReferenceNumber(data.referenceNumber);
        setTurnstileReset((n) => n + 1);
        return;
      }

      if (data?.fieldErrors) {
        setErrors(data.fieldErrors);
        focusFirstError(data.fieldErrors);
      }
      setFormError(data?.error || "We could not submit your request. Please check your details and try again.");
      setTurnstileReset((n) => n + 1);
    } catch {
      setFormError("Network error while submitting your request. Your entries are saved—please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setReferenceNumber(null);
    setIdempotencyKey(newIdempotencyKey());
    setFullName("");
    setMobile("");
    setEmail("");
    setCity("");
    setPinCode("");
    setLoanAmount("500000");
    setEmploymentType("");
    setMonthlyIncome("");
    setConsent(false);
    setErrors({});
    setFormError(null);
    setTurnstileReset((n) => n + 1);
  };

  if (referenceNumber) {
    return <LeadSuccessPanel referenceNumber={referenceNumber} onReset={handleReset} />;
  }

  return (
    <Card padding="lg">
      <div className="mb-6">
        <h2 className="text-[24px] font-bold text-[#0F172A] md:text-[32px]">
          Apply for a Loan
        </h2>
        <p className="mt-1.5 text-base text-[#475569]">
          Share your basic requirements below. We never ask for PAN, Aadhaar, OTPs, or
          bank passwords on this form.
        </p>

        {isDevPreview && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs font-medium text-amber-900">
            Local preview mode (PostgreSQL is offline): form options are shown for UI
            review. Start Docker/PostgreSQL to save submissions and manage real loan types
            from /admin.
          </p>
        )}

        {selectedPreferenceLabels.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2.5 text-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#C2410C]">Filtered preference:</span>
              <span className="font-medium text-[#18181B]">
                {selectedPreferenceLabels.join(" · ")}
              </span>
            </div>
            {onClearPreferences && (
              <button
                type="button"
                onClick={onClearPreferences}
                className="text-xs font-semibold text-[#C2410C] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {loanTypes.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm text-[#475569]">
          Loan categories are currently being updated. Please check back shortly or use our{" "}
          <Link href="/calculators" className="font-semibold text-[#1D4ED8] hover:underline">
            Calculators
          </Link>{" "}
          page to submit an inquiry.
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Honeypot */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="loan-website">Website</label>
            <input
              id="loan-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="Full Name"
              name="fullName"
              required
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={errors.fullName}
            />
            <Input
              label="Mobile Number"
              name="mobile"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              placeholder="10-digit mobile (e.g. 9876543210)"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              error={errors.mobile}
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Optional (name@example.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <Input
              label="City"
              name="city"
              required
              autoComplete="address-level2"
              placeholder="Enter your city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              error={errors.city}
            />
            <Input
              label="PIN Code"
              name="pinCode"
              inputMode="numeric"
              maxLength={6}
              autoComplete="postal-code"
              placeholder="Optional (6 digits)"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              error={errors.pinCode}
            />
            <Select
              label="Loan Type"
              name="loanTypeId"
              required
              placeholder="Select loan type"
              options={loanTypes.map((lt) => ({ value: lt.id, label: lt.name }))}
              value={selectedLoanTypeId}
              onChange={(e) => onSelectLoanTypeId(e.target.value)}
              error={errors.loanTypeId}
            />
            <Input
              label="Loan Amount (₹)"
              name="loanAmount"
              type="number"
              min={10000}
              max={100000000}
              required
              placeholder="e.g. 500000"
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
              error={errors.loanAmount}
            />
            <Select
              label="Employment Type"
              name="employmentType"
              required
              placeholder="Select employment type"
              options={[...EMPLOYMENT_OPTIONS]}
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              error={errors.employmentType}
            />
            <Input
              label="Monthly Income (₹)"
              name="monthlyIncome"
              type="number"
              min={0}
              max={10000000}
              required
              placeholder="e.g. 50000"
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
              error={errors.monthlyIncome}
            />
          </div>

          <Checkbox
            name="consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            error={errors.consent}
            label={
              <span>
                {CONSENT_TEXT}{" "}
                <Link
                  href="/privacy-policy"
                  className="font-semibold text-[#C2410C] underline hover:text-[#9A3412]"
                >
                  Read Privacy Policy
                </Link>
              </span>
            }
          />

          <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />

          <FormError message={formError} />

          <div className="pt-1">
            <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
              {submitting ? "Submitting Request..." : "Submit Loan Request"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

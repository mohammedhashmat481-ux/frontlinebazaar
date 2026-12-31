"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { PublicCreditCard } from "@/lib/public-data";
import {
  CONSENT_TEXT,
  creditCardLeadSchema,
  EMPLOYMENT_OPTIONS,
} from "@/lib/validation/leads";
import { Button, Card, Checkbox, FormError, Input, Select } from "@/components/ui";
import { LeadSuccessPanel } from "./LeadSuccessPanel";
import { TurnstileWidget } from "./TurnstileWidget";

export interface CreditCardLeadFormProps {
  cards: PublicCreditCard[];
  selectedCardId: string;
  onSelectCardId: (id: string) => void;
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

export function CreditCardLeadForm({
  cards,
  selectedCardId,
  onSelectCardId,
  employmentType: controlledEmploymentType,
  onChangeEmploymentType,
  selectedPreferenceLabels = [],
  onClearPreferences,
  isDevPreview = false,
}: CreditCardLeadFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => newIdempotencyKey());
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [internalEmploymentType, setInternalEmploymentType] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const employmentType = controlledEmploymentType ?? internalEmploymentType;
  const setEmploymentType = (val: string) => {
    if (onChangeEmploymentType) onChangeEmploymentType(val);
    else setInternalEmploymentType(val);
  };

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);

  const cardOptions = [
    ...cards.map((c) => ({ value: c.id, label: `${c.cardName} (${c.bankName})` })),
    { value: "ANY", label: "Any card" },
  ];

  const effectiveCardId = selectedCardId || (cards.length === 0 ? "ANY" : "");

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const order = [
      "fullName",
      "mobile",
      "email",
      "city",
      "preferredCardId",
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
      leadType: "CREDIT_CARD" as const,
      idempotencyKey,
      fullName,
      mobile,
      email,
      city,
      preferredCardId: effectiveCardId,
      employmentType,
      monthlyIncome: monthlyIncome === "" ? Number.NaN : Number(monthlyIncome),
      consent,
      turnstileToken,
      website,
    };

    const parsed = creditCardLeadSchema.safeParse(payload);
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
      setFormError(data?.error || "We could not submit your request. Please review your details and try again.");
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
        <h2 className="text-[24px] font-bold text-[#18181B] md:text-[32px]">
          Apply for a Credit Card
        </h2>
        <p className="mt-1.5 text-base text-[#52525B]">
          Tell us which card you prefer and our team will guide you through the partner
          application process.
        </p>

        {isDevPreview && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs font-medium text-amber-900">
            Local preview mode (PostgreSQL is offline): sample cards are shown for UI
            review. Replace and activate real partner cards in /admin before going live.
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

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="cc-website">Website</label>
          <input
            id="cc-website"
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
            required
            autoComplete="email"
            placeholder="name@example.com"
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
          <Select
            label="Preferred Credit Card"
            name="preferredCardId"
            required
            placeholder="Select preferred card"
            options={cardOptions}
            value={effectiveCardId}
            onChange={(e) => onSelectCardId(e.target.value)}
            error={errors.preferredCardId}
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
            {submitting ? "Submitting Request..." : "Submit Card Request"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

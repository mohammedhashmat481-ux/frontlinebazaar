"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  calculatorLeadSchema,
  CONSENT_TEXT,
  type CalculatorLeadInput,
} from "@/lib/validation/leads";
import { Button, Card, Checkbox, FormError, Input } from "@/components/ui";
import { LeadSuccessPanel } from "./LeadSuccessPanel";
import { TurnstileWidget } from "./TurnstileWidget";

export interface CalculatorLeadFormProps {
  calculatorInput: CalculatorLeadInput["calculatorInput"];
  summaryText: string;
}

type FieldErrors = Partial<Record<string, string>>;

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000000";
}

export function CalculatorLeadForm({
  calculatorInput,
  summaryText,
}: CalculatorLeadFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => newIdempotencyKey());
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const order = ["fullName", "mobile", "city", "consent"];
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
      leadType: "CALCULATOR" as const,
      idempotencyKey,
      fullName,
      mobile,
      city,
      consent,
      turnstileToken,
      website,
      calculatorInput,
    };

    const parsed = calculatorLeadSchema.safeParse(payload);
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
    setCity("");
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
      <div className="mb-5">
        <h2 className="text-[24px] font-bold text-[#18181B] md:text-[32px]">
          Request a Call With These Numbers
        </h2>
        <p className="mt-1.5 text-base text-[#52525B]">
          Your current calculator values will be saved with your request so our team can
          assist you faster.
        </p>
        <div className="mt-3 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-3 text-sm font-semibold text-[#18181B]">
          {summaryText}
        </div>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="calc-website">Website</label>
          <input
            id="calc-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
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
            placeholder="10-digit mobile"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            error={errors.mobile}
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
            {submitting ? "Submitting Request..." : "Request a Call Back"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

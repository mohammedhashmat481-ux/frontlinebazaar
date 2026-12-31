"use client";

import { CheckCircle2 } from "lucide-react";
import { Button, Card } from "@/components/ui";

export interface LeadSuccessPanelProps {
  referenceNumber: string;
  onReset: () => void;
}

export function LeadSuccessPanel({ referenceNumber, onReset }: LeadSuccessPanelProps) {
  return (
    <Card padding="lg" className="border-emerald-200 bg-emerald-50/40 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#059669]">
        <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-2xl font-bold text-[#0F172A]">Request Received</h3>
      <p className="mx-auto mt-2 max-w-md text-base text-[#475569]">
        Thank you for reaching out to New Frontline Bazaar. Our team will review your
        request and contact you shortly.
      </p>
      <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-xl border border-emerald-200 bg-white px-6 py-3 shadow-soft">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
          Reference Number
        </span>
        <span className="mt-1 font-mono text-lg font-bold text-[#059669]">
          {referenceNumber}
        </span>
      </div>
      <p className="mt-4 text-xs text-[#475569]">
        Please keep this reference number for any follow-up conversation.
      </p>
      <div className="mt-6">
        <Button variant="secondary" onClick={onReset}>
          Submit Another Request
        </Button>
      </div>
    </Card>
  );
}

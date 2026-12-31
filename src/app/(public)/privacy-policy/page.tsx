import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for New Frontline Bazaar (newfrontlinebazaar.in).",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <section className="py-12 md:py-20">
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
        <Badge variant="warning" className="mb-4">
          Placeholder — Pending Legal Review
        </Badge>
        <h1 className="text-[32px] font-extrabold leading-tight tracking-tight text-[#0F172A] md:text-[48px]">
          Privacy Policy
        </h1>
        <p className="mt-4 text-base text-[#475569]">
          This page contains draft placeholders for New Frontline Bazaar
          (newfrontlinebazaar.in). Replace the sections below with counsel-approved
          legal text before launch.
        </p>

        <div className="mt-8 space-y-6">
          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">1. Information We Collect</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Describe contact and inquiry information submitted through
              lead forms — name, mobile number, email address, city, PIN code, employment
              category, monthly income, loan or credit card preference, and calculator
              estimates. State clearly that New Frontline Bazaar does not collect PAN,
              Aadhaar, OTPs, or banking passwords on this website.]
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">2. How We Use Your Information</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Detail how inquiry details are used to contact applicants
              by call, SMS, WhatsApp, or email and to connect requests with relevant
              lending or card partners based on explicit user consent.]
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">3. Sharing &amp; Retention</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Specify data sharing with partner financial institutions,
              retention schedules, security controls, and compliance with applicable Indian
              data protection laws (including the Digital Personal Data Protection Act).]
            </p>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-[#0F172A]">4. Your Rights &amp; Grievance Officer</h2>
            <p className="mt-2 text-base text-[#475569]">
              [Legal placeholder: Insert applicant rights for access, correction, consent
              withdrawal, and deletion, along with Grievance Officer name, contact email,
              and office address.]
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}

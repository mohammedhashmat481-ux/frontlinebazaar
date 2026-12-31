"use client";

import Link from "next/link";
import { Button, Card } from "@/components/ui";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-16">
      <Card className="w-full max-w-md text-center" padding="lg">
        <p className="text-sm font-bold uppercase tracking-wider text-[#DC2626]">
          Something went wrong
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A]">
          We could not load this page
        </h1>
        <p className="mt-2 text-base text-[#475569]">
          Please try again in a moment, or return to the home page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>Try Again</Button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-5 text-base font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Return Home
          </Link>
        </div>
      </Card>
    </main>
  );
}

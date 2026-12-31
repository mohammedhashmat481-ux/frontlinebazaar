import Link from "next/link";
import { Card } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-16">
      <Card className="w-full max-w-md text-center" padding="lg">
        <p className="text-sm font-bold uppercase tracking-wider text-[#1D4ED8]">404</p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A]">Page not found</h1>
        <p className="mt-2 text-base text-[#475569]">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#1D4ED8] px-5 text-base font-semibold text-white hover:bg-[#1E40AF]"
          >
            Go to Loans
          </Link>
          <Link
            href="/calculators"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-5 text-base font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Open Calculators
          </Link>
        </div>
      </Card>
    </main>
  );
}

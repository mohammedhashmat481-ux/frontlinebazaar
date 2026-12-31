import type { Metadata } from "next";
import { CreditCardsPageClient } from "@/components/credit-cards/CreditCardsPageClient";
import { DEV_PREVIEW_CREDIT_CARDS } from "@/lib/credit-card-explorer";
import { getPublicCreditCards } from "@/lib/public-data";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Credit Cards — Filter Partner Cards & Apply Online",
  description:
    "Compare partner credit cards by bank, fees, and everyday perks on one page and submit an inquiry with New Frontline Bazaar.",
  alternates: { canonical: "/credit-cards" },
};

export default async function CreditCardsPage() {
  const dbCards = await getPublicCreditCards();
  const useDevPreview =
    process.env.NODE_ENV !== "production" && dbCards.length === 0;

  return (
    <CreditCardsPageClient
      cards={useDevPreview ? DEV_PREVIEW_CREDIT_CARDS : dbCards}
      isDevPreview={useDevPreview}
    />
  );
}

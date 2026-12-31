import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://newfrontlinebazaar.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "New Frontline Bazaar | Loans, Credit Cards & Calculators",
    template: "%s | New Frontline Bazaar",
  },
  description:
    "Compare loan categories, explore partner credit cards, and calculate your monthly EMI or loan eligibility with New Frontline Bazaar.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "New Frontline Bazaar",
    title: "New Frontline Bazaar | Loans, Credit Cards & Calculators",
    description:
      "Compare loan categories, explore partner credit cards, and calculate your monthly EMI or loan eligibility with New Frontline Bazaar.",
    url: siteUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#0F172A] antialiased">
        {children}
      </body>
    </html>
  );
}

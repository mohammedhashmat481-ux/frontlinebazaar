import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { PublicSiteSettings } from "@/lib/public-data";
import { BrandLogo } from "./BrandLogo";

export interface FooterProps {
  settings: PublicSiteSettings;
}

export function Footer({ settings }: FooterProps) {
  const year = new Date().getFullYear();
  const hasPhone = Boolean(settings.contactPhone.trim());
  const hasEmail = Boolean(settings.contactEmail.trim());
  const hasAddress = Boolean(settings.contactAddress.trim());
  const hasContact = hasPhone || hasEmail || hasAddress;

  return (
    <footer className="border-t border-[#E7E5E4] bg-[#FAF9F6]">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo compact />
            </Link>
            <p className="max-w-sm text-sm leading-6 text-[#52525B]">
              Compare loan options, explore partner credit cards, and plan your
              repayments with simple online calculators.
            </p>
          </div>

          {/* Navigation Links */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
              Explore
            </h2>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#52525B] hover:text-[#C2410C]"
                >
                  Loans
                </Link>
              </li>
              <li>
                <Link
                  href="/credit-cards"
                  className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#52525B] hover:text-[#C2410C]"
                >
                  Credit Cards
                </Link>
              </li>
              <li>
                <Link
                  href="/calculators"
                  className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#52525B] hover:text-[#C2410C]"
                >
                  Calculators
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details (hidden when empty) */}
          <div>
            {hasContact && (
              <>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
                  Contact
                </h2>
                <ul className="mt-3 space-y-2.5 text-sm text-[#52525B]">
                  {hasPhone && (
                    <li className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" aria-hidden="true" />
                      <span>{settings.contactPhone}</span>
                    </li>
                  )}
                  {hasEmail && (
                    <li className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" aria-hidden="true" />
                      <a
                        href={`mailto:${settings.contactEmail}`}
                        className="hover:text-[#C2410C] break-all"
                      >
                        {settings.contactEmail}
                      </a>
                    </li>
                  )}
                  {hasAddress && (
                    <li className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" aria-hidden="true" />
                      <span>{settings.contactAddress}</span>
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-10 border-t border-[#E7E5E4] pt-6">
          <p className="text-xs leading-6 text-[#52525B]">
            <strong className="font-semibold text-[#18181B]">Disclaimer: </strong>
            {settings.footerDisclaimer}
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#52525B]">
              &copy; {year} New Frontline Bazaar. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/privacy-policy"
                className="inline-flex min-h-[44px] items-center text-xs font-medium text-[#52525B] hover:text-[#C2410C]"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="inline-flex min-h-[44px] items-center text-xs font-medium text-[#52525B] hover:text-[#C2410C]"
              >
                Terms of Use
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

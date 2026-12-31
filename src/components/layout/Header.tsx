"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { MobileNavDrawer, type NavItem } from "./MobileNavDrawer";

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Loans" },
  { href: "/credit-cards", label: "Credit Cards" },
  { href: "/calculators", label: "Calculators" },
];

export function Header() {
  const pathname = usePathname() || "/";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isMainPublicPage =
    pathname === "/" ||
    pathname === "/credit-cards" ||
    pathname === "/calculators";
  const applyHref = isMainPublicPage ? "#apply-form" : "/#apply-form";

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-16 lg:h-[72px] w-full bg-white/95 backdrop-blur-md transition-all ${
          scrolled ? "border-b border-[#E7E5E4] shadow-soft" : "border-b border-[#F5F5F4]"
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Hamburger on mobile/tablet + Brand Logo */}
          <div className="flex items-center gap-2">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#18181B] hover:bg-[#FAF9F6] lg:hidden cursor-pointer"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
            <Link
              href="/"
              aria-label="New Frontline Bazaar home"
              className="inline-flex min-h-[44px] items-center rounded-lg"
            >
              <BrandLogo compact />
            </Link>
          </div>

          {/* Center: Desktop horizontal menu (no sidebar anywhere) */}
          <nav aria-label="Main navigation" className="hidden lg:flex lg:items-center lg:gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "inline-flex min-h-[44px] items-center rounded-[10px] px-4 text-[15px] font-semibold transition-colors",
                    isActive
                      ? "bg-[#FFF7ED] text-[#C2410C]"
                      : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#18181B]",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Desktop Apply Now CTA (dark burnt orange) */}
          <div className="hidden lg:block">
            <Link
              href={applyHref}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#C2410C] px-5 text-[15px] font-semibold text-white shadow-soft transition-colors hover:bg-[#9A3412]"
            >
              Apply Now
            </Link>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        navItems={NAV_ITEMS}
        currentPath={pathname}
        applyHref={applyHref}
        triggerRef={menuButtonRef}
      />
    </>
  );
}

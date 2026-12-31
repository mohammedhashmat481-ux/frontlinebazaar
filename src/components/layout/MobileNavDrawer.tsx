"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export interface NavItem {
  href: string;
  label: string;
}

export interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  navItems: readonly NavItem[];
  currentPath: string;
  applyHref: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MobileNavDrawer({
  open,
  onClose,
  navItems,
  currentPath,
  applyHref,
  triggerRef,
}: MobileNavDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const triggerEl = triggerRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const drawerEl = drawerRef.current;
    const focusables = drawerEl?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    focusables?.[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && drawerEl) {
        const list = Array.from(drawerEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerEl?.focus();
    };
  }, [open, onClose, triggerRef]);

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40"
        onClick={onClose}
      />

      {/* Drawer panel sliding from the left */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation menu"
        className={`fixed inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-[#E2E8F0] bg-white shadow-xl transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
          <Link href="/" onClick={onClose} className="rounded-lg py-1">
            <BrandLogo compact />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1 p-4">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? currentPath === "/"
                : currentPath.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "flex min-h-[44px] items-center rounded-[10px] px-3.5 text-base font-semibold transition-colors",
                  isActive
                    ? "bg-[#FFF7ED] text-[#C2410C]"
                    : "text-[#18181B] hover:bg-[#FAF9F6]",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="mt-4 border-t border-[#E7E5E4] pt-4">
            <Link
              href={applyHref}
              onClick={onClose}
              className="flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-[#C2410C] px-4 text-base font-semibold text-white hover:bg-[#9A3412] transition-colors"
            >
              Apply Now
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Button, Skeleton, Tabs, Toast } from "@/components/ui";
import { AdminLogin } from "./AdminLogin";
import { CreditCardsTab } from "./CreditCardsTab";
import { DashboardTab } from "./DashboardTab";
import { LeadsTab } from "./LeadsTab";
import { LoanTypesTab } from "./LoanTypesTab";
import { SettingsTab } from "./SettingsTab";
import type { AdminProfile } from "./types";

type AdminTab = "dashboard" | "leads" | "loan-types" | "credit-cards" | "settings";

const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "leads", label: "Leads" },
  { id: "loan-types", label: "Loan Types" },
  { id: "credit-cards", label: "Credit Cards" },
  { id: "settings", label: "Settings" },
];

export function AdminShell() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [csrfToken, setCsrfToken] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [leadsCrmFilter, setLeadsCrmFilter] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(
    null,
  );

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  const handleUnauthorized = useCallback(() => {
    setAdmin(null);
    setCsrfToken("");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setAdmin(null);
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          admin?: AdminProfile;
          csrfToken?: string;
        };
        if (data.ok && data.admin && data.csrfToken) {
          setAdmin(data.admin);
          setCsrfToken(data.csrfToken);
        }
      })
      .catch(() => {
        if (active) setAdmin(null);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
      });
    } finally {
      setAdmin(null);
      setCsrfToken("");
    }
  };

  if (checkingSession) {
    return (
      <main className="mx-auto max-w-[1200px] space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </main>
    );
  }

  if (!admin) {
    return (
      <AdminLogin
        onSuccess={(profile, csrf) => {
          setAdmin(profile);
          setCsrfToken(csrf);
          setActiveTab("dashboard");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#475569] sm:inline-block">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-[#475569] sm:inline">
              {admin.name}
            </span>
            <Button variant="secondary" size="sm" onClick={() => void handleLogout()}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Tabs
            items={ADMIN_TABS}
            activeId={activeTab}
            onChange={(tab) => {
              if (tab !== "leads") setLeadsCrmFilter("");
              setActiveTab(tab);
            }}
            ariaLabel="Admin sections"
          />
        </div>

        <div role="tabpanel" id={`tabpanel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          {activeTab === "dashboard" && (
            <DashboardTab
              onJumpToFailedCrm={() => {
                setLeadsCrmFilter("FAILED");
                setActiveTab("leads");
              }}
              onUnauthorized={handleUnauthorized}
            />
          )}
          {activeTab === "leads" && (
            <LeadsTab
              csrfToken={csrfToken}
              initialCrmFilter={leadsCrmFilter}
              onToast={showToast}
              onUnauthorized={handleUnauthorized}
            />
          )}
          {activeTab === "loan-types" && (
            <LoanTypesTab
              csrfToken={csrfToken}
              onToast={showToast}
              onUnauthorized={handleUnauthorized}
            />
          )}
          {activeTab === "credit-cards" && (
            <CreditCardsTab
              csrfToken={csrfToken}
              onToast={showToast}
              onUnauthorized={handleUnauthorized}
            />
          )}
          {activeTab === "settings" && (
            <SettingsTab
              csrfToken={csrfToken}
              onToast={showToast}
              onUnauthorized={handleUnauthorized}
            />
          )}
        </div>
      </main>

      <Toast
        message={toast?.message ?? null}
        type={toast?.type}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}

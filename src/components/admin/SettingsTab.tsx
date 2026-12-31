"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button, Card, Input, Skeleton } from "@/components/ui";
import type { AdminSettingsRecord } from "./types";

export interface SettingsTabProps {
  csrfToken: string;
  onToast: (message: string, type?: "success" | "error") => void;
  onUnauthorized: () => void;
}

export function SettingsTab({
  csrfToken,
  onToast,
  onUnauthorized,
}: SettingsTabProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactAddress, setContactAddress] = useState("");
  const [foirPercent, setFoirPercent] = useState("50");
  const [defaultEmiRate, setDefaultEmiRate] = useState("10");
  const [defaultEligibilityRate, setDefaultEligibilityRate] = useState("10");
  const [footerDisclaimer, setFooterDisclaimer] = useState("");

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; settings?: AdminSettingsRecord };
      if (res.ok && data.ok && data.settings) {
        setContactPhone(data.settings.contactPhone);
        setContactEmail(data.settings.contactEmail);
        setContactAddress(data.settings.contactAddress);
        setFoirPercent(String(data.settings.foirPercent));
        setDefaultEmiRate(String(data.settings.defaultEmiRate));
        setDefaultEligibilityRate(String(data.settings.defaultEligibilityRate));
        setFooterDisclaimer(data.settings.footerDisclaimer);
      }
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({
          contactPhone,
          contactEmail,
          contactAddress,
          foirPercent: Number(foirPercent),
          defaultEmiRate: Number(defaultEmiRate),
          defaultEligibilityRate: Number(defaultEligibilityRate),
          footerDisclaimer,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onToast(data.error || "Could not save settings.", "error");
        return;
      }
      onToast("Site settings saved and public pages refreshed.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 12) {
      onToast("New password must be at least 12 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      onToast("New password and confirmation do not match.", "error");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onToast(data.error || "Failed to update password.", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onToast("Password changed successfully.");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return <Skeleton className="h-80 rounded-2xl" />;
  }

  return (
    <div className="space-y-6">
      <Card padding="lg">
        <h2 className="text-xl font-bold text-[#0F172A]">Site &amp; Calculator Settings</h2>
        <p className="mt-1 text-sm text-[#475569]">
          Leave any contact field blank to hide it from the public footer.
        </p>

        <form onSubmit={handleSaveSettings} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Contact Phone"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
            <Input
              label="Contact Email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>

          <Input
            label="Office Address"
            value={contactAddress}
            onChange={(e) => setContactAddress(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Eligibility FOIR (%)"
              type="number"
              min={10}
              max={80}
              step={1}
              required
              hint="Between 10% and 80%"
              value={foirPercent}
              onChange={(e) => setFoirPercent(e.target.value)}
            />
            <Input
              label="Default EMI Rate (%)"
              type="number"
              min={0}
              max={40}
              step={0.1}
              required
              value={defaultEmiRate}
              onChange={(e) => setDefaultEmiRate(e.target.value)}
            />
            <Input
              label="Default Eligibility Rate (%)"
              type="number"
              min={0}
              max={40}
              step={0.1}
              required
              value={defaultEligibilityRate}
              onChange={(e) => setDefaultEligibilityRate(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="footer-disclaimer"
              className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
            >
              Footer Disclaimer
            </label>
            <textarea
              id="footer-disclaimer"
              rows={3}
              required
              value={footerDisclaimer}
              onChange={(e) => setFooterDisclaimer(e.target.value)}
              className="w-full rounded-[10px] border border-[#E2E8F0] p-3 text-base text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <Button type="submit" loading={saving}>
            Save Settings
          </Button>
        </form>
      </Card>

      <Card padding="lg">
        <h2 className="text-xl font-bold text-[#0F172A]">Change Admin Password</h2>
        <p className="mt-1 text-sm text-[#475569]">
          Use at least 12 characters with a strong unique passphrase.
        </p>

        <form onSubmit={handleChangePassword} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Current Password"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            label="New Password (min 12 chars)"
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            label="Confirm New Password"
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <div className="sm:col-span-3">
            <Button type="submit" variant="secondary" loading={changingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Button, Card, FormError, Input } from "@/components/ui";
import type { AdminProfile } from "./types";

export interface AdminLoginProps {
  onSuccess: (admin: AdminProfile, csrfToken: string) => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; admin?: AdminProfile; csrfToken?: string; error?: string }
        | null;

      if (res.ok && data?.ok && data.admin && data.csrfToken) {
        onSuccess(data.admin, data.csrfToken);
        return;
      }

      setError(data?.error || "Invalid email or password.");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <Card padding="lg" className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-[#1D4ED8]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#0F172A]">Admin Sign In</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Sign in with your administrator credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            name="email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FormError message={error} />
          <Button type="submit" fullWidth loading={loading} size="lg">
            {loading ? "Signing In..." : "Sign In"}
          </Button>
        </form>
      </Card>
    </main>
  );
}

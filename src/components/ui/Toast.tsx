"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface ToastProps {
  message: string | null;
  type?: "success" | "error";
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({
  message,
  type = "success",
  onDismiss,
  durationMs = 4000,
}: ToastProps) {
  useEffect(() => {
    if (!message || durationMs <= 0) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs, onDismiss]);

  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      aria-live={isSuccess ? "polite" : "assertive"}
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-lg"
    >
      {isSuccess ? (
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" aria-hidden="true" />
      ) : (
        <AlertCircle className="h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden="true" />
      )}
      <p className="text-sm font-medium text-[#0F172A]">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { FormError } from "./FormError";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | null;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, id, required, className = "", ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className="w-full">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-[#DC2626]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
          undefined
        }
        className={[
          "min-h-[44px] w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-slate-400 transition-colors",
          error
            ? "border-[#DC2626] focus:border-[#DC2626]"
            : "border-[#E7E5E4] hover:border-[#D6D3D1] focus:border-[#C2410C]",
          "disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#475569]",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-sm text-[#475569]">
          {hint}
        </p>
      )}
      <FormError id={errorId} message={error} />
    </div>
  );
});

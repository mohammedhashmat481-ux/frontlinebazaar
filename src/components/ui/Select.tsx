import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { FormError } from "./FormError";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string | null;
  hint?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, placeholder, error, hint, id, required, className = "", ...props },
  ref,
) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;

  return (
    <div className="w-full">
      <label
        htmlFor={selectId}
        className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-[#DC2626]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <select
        ref={ref}
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
          undefined
        }
        className={[
          "min-h-[44px] w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-base text-[#0F172A] transition-colors",
          error
            ? "border-[#DC2626] focus:border-[#DC2626]"
            : "border-[#E7E5E4] hover:border-[#D6D3D1] focus:border-[#C2410C]",
          "disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#475569]",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && !error && (
        <p id={hintId} className="mt-1 text-sm text-[#475569]">
          {hint}
        </p>
      )}
      <FormError id={errorId} message={error} />
    </div>
  );
});

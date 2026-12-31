import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { FormError } from "./FormError";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  error?: string | null;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, error, id, className = "", ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="w-full">
      <label
        htmlFor={inputId}
        className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1.5 text-sm leading-6 text-[#0F172A]"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={[
              "h-5 w-5 rounded border-[#E7E5E4] text-[#C2410C] accent-[#C2410C] cursor-pointer",
              className,
            ]
              .filter(Boolean)
              .join(" ")}
            {...props}
          />
        </span>
        <span className="text-[#475569]">{label}</span>
      </label>
      <FormError id={errorId} message={error} />
    </div>
  );
});

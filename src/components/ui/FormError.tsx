import { AlertCircle } from "lucide-react";

export interface FormErrorProps {
  id?: string;
  message?: string | null;
  className?: string;
}

export function FormError({ id, message, className = "" }: FormErrorProps) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className={`mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#DC2626] ${className}`}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

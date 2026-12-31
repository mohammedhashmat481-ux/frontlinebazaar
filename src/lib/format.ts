const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const IN_NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "₹0";
  }
  return INR_FORMATTER.format(Math.round(amount));
}

export function formatIndianNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return IN_NUMBER_FORMATTER.format(Math.round(value));
}

/**
 * Strips leading +91 / 91 (when 12 digits) and spaces/hyphens from Indian mobile input.
 */
export function normalizeIndianMobile(raw: string): string {
  const cleaned = raw.replace(/[\s()-]/g, "").trim();
  if (cleaned.startsWith("+91")) {
    return cleaned.slice(3);
  }
  if (cleaned.length === 12 && cleaned.startsWith("91")) {
    return cleaned.slice(2);
  }
  return cleaned;
}

/**
 * Protects CSV cells against spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

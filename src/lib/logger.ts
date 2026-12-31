const SENSITIVE_KEYS = new Set([
  "fullname",
  "full_name",
  "name",
  "mobile",
  "phone",
  "email",
  "pincode",
  "pin_code",
  "address",
  "password",
  "passwordhash",
  "password_hash",
  "token",
  "secret",
  "cookie",
  "authorization",
  "ip",
  "ipaddress",
  "x-forwarded-for",
  "pan",
  "aadhaar",
  "otp",
]);

const INDIAN_MOBILE_PATTERN = /\b[6-9]\d{9}\b/g;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

function redactString(value: string): string {
  return value
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]")
    .replace(INDIAN_MOBILE_PATTERN, "[REDACTED_MOBILE]");
}

export function redactPii(input: unknown, depth = 0): unknown {
  if (depth > 6) {
    return "[TRUNCATED]";
  }
  if (input === null || input === undefined) {
    return input;
  }
  if (typeof input === "string") {
    return redactString(input);
  }
  if (typeof input === "number" || typeof input === "boolean") {
    return input;
  }
  if (input instanceof Error) {
    return {
      name: input.name,
      message: redactString(input.message),
    };
  }
  if (Array.isArray(input)) {
    return input.map((item) => redactPii(item, depth + 1));
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      const normalizedKey = key.toLowerCase();
      if (SENSITIVE_KEYS.has(normalizedKey)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactPii(val, depth + 1);
      }
    }
    return out;
  }
  return "[UNSERIALIZABLE]";
}

type LogLevel = "info" | "warn" | "error";

function writeLog(level: LogLevel, event: string, meta?: Record<string, unknown>) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...(meta ? { meta: redactPii(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (event: string, meta?: Record<string, unknown>) => writeLog("info", event, meta),
  warn: (event: string, meta?: Record<string, unknown>) => writeLog("warn", event, meta),
  error: (event: string, meta?: Record<string, unknown>) => writeLog("error", event, meta),
};

import { logger } from "./logger";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const CLOUDFLARE_ALWAYS_PASS_SECRET = "1x0000000000000000000000000000000AA";

export interface TurnstileVerificationResult {
  success: boolean;
  reason?: string;
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string,
): Promise<TurnstileVerificationResult> {
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  const isProduction = process.env.NODE_ENV === "production";
  const devBypass = !isProduction && process.env.TURNSTILE_BYPASS_DEV === "true";

  if (devBypass) {
    return { success: true };
  }

  if (!secretKey) {
    if (isProduction) {
      logger.error("turnstile_secret_missing_in_production");
      return { success: false, reason: "Turnstile not configured" };
    }
    // Non-production without keys configured: require explicit test key or dev bypass
    return { success: true };
  }

  if (!isProduction && secretKey === CLOUDFLARE_ALWAYS_PASS_SECRET) {
    return token.length > 0
      ? { success: true }
      : { success: false, reason: "Missing Turnstile token" };
  }

  if (!token) {
    return { success: false, reason: "Missing Turnstile token" };
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
      ...(remoteIp ? { remoteip: remoteIp } : {}),
    });

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      logger.warn("turnstile_http_error", { status: response.status });
      return { success: false, reason: "Turnstile service error" };
    }

    const data = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
    if (data.success === true) {
      return { success: true };
    }

    logger.warn("turnstile_rejected", { errorCodes: data["error-codes"] ?? [] });
    return { success: false, reason: "Verification failed" };
  } catch (error) {
    logger.warn("turnstile_request_failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return { success: false, reason: "Verification timeout" };
  }
}

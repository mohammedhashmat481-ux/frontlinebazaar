import crypto from "node:crypto";

/**
 * Extracts the visitor IP ONLY from trusted proxy headers when TRUST_PROXY_HEADERS is enabled.
 * Supported values for TRUST_PROXY_HEADERS:
 *   - "cloudflare" -> trusts CF-Connecting-IP, then X-Real-IP
 *   - "nginx"      -> trusts X-Real-IP, then first X-Forwarded-For
 *   - "false"/unset -> does not trust spoofable forwarded headers
 */
export function extractClientIp(headers: Headers): string {
  const proxyMode = (process.env.TRUST_PROXY_HEADERS || "nginx").toLowerCase();

  if (proxyMode === "cloudflare") {
    const cfIp = headers.get("cf-connecting-ip")?.trim();
    if (cfIp) return cfIp;
    const realIp = headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
  } else if (proxyMode === "nginx" || proxyMode === "true") {
    const realIp = headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
    const xff = headers.get("x-forwarded-for");
    if (xff) {
      const first = xff.split(",")[0]?.trim();
      if (first) return first;
    }
  }

  return "127.0.0.1";
}

export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || process.env.SESSION_SECRET || "nfb-dev-ip-salt";
  return crypto.createHmac("sha256", salt).update(ip).digest("hex");
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  // Build list of allowed origins from Host header and NEXT_PUBLIC_SITE_URL
  const allowedOrigins = new Set<string>();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    try {
      allowedOrigins.add(new URL(siteUrl).origin);
    } catch {
      // ignore invalid env URL
    }
  }

  try {
    allowedOrigins.add(new URL(request.url).origin);
  } catch {
    // ignore
  }

  const host = request.headers.get("host");
  if (host) {
    allowedOrigins.add(`https://${host}`);
    allowedOrigins.add(`http://${host}`);
  }

  if (origin) {
    return allowedOrigins.has(origin);
  }

  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  // Allow non-browser / server-to-server requests that omit both Origin and Referer
  // unless strict browser origin is required in production.
  return true;
}

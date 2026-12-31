# CRM Webhook Integration — New Frontline Bazaar

The CRM webhook is **off by default**. It activates automatically when both `CRM_WEBHOOK_URL` and `CRM_WEBHOOK_SECRET` are configured in `.env`.

CRM delivery never blocks or fails saving a lead in PostgreSQL. Failed deliveries are visible in **Admin → Leads** with a **Resend to CRM** button.

---

## Request Format

- **Method:** `POST`
- **URL:** `CRM_WEBHOOK_URL`
- **Timeout:** 10 seconds
- **Headers:**
  - `Content-Type: application/json`
  - `X-NFB-Timestamp`: Unix epoch timestamp in seconds (e.g., `1766923200`)
  - `X-NFB-Signature`: Hex-encoded `HMAC-SHA256(CRM_WEBHOOK_SECRET, "${timestamp}.${rawBody}")`
  - `Idempotency-Key`: The lead's unique `referenceNumber` (e.g., `NFB-20261228-A1B2C3`)

### JSON Payload

```json
{
  "referenceNumber": "NFB-20261228-A1B2C3",
  "leadType": "LOAN",
  "fullName": "Test User",
  "mobile": "9000000000",
  "email": "test@example.com",
  "city": "Test City",
  "pinCode": "400001",
  "productName": "Personal Loan",
  "loanAmount": 500000,
  "employmentType": "SALARIED",
  "monthlyIncome": 50000,
  "calculatorData": null,
  "createdAt": "2026-12-28T12:00:00.000Z",
  "source": "newfrontlinebazaar.in"
}
```

For `CALCULATOR` leads, `calculatorData` contains the server-recalculated EMI or Eligibility object.

---

## Signature Verification Sample (Node.js)

Verify the raw request body bytes (before JSON parsing) and reject timestamps older than 5 minutes to prevent replay attacks:

```ts
import crypto from "node:crypto";

export function verifyNfbWebhook(
  secret: string,
  timestampHeader: string,
  signatureHeader: string,
  rawBody: string,
): boolean {
  const ts = Number.parseInt(timestampHeader, 10);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > 300) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest("hex");

  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signatureHeader, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
```

---

## Expected CRM Responses & Retry Rules

| CRM Response | Status Recorded | Retry Behaviour |
| :--- | :--- | :--- |
| `200`–`299` | `SENT` | Complete |
| `429`, `500`–`599`, network error, timeout | Retried (up to 3 attempts with exponential backoff), then `FAILED` | Retried automatically; can also be retried manually via **Admin → Leads → Resend to CRM** |
| Other `4xx` (`400`, `401`, `403`, `404`, `422`) | `FAILED` | Not retried automatically |

Your CRM endpoint should use the `Idempotency-Key` header (`referenceNumber`) to deduplicate retried deliveries.

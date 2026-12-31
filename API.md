# API Reference — New Frontline Bazaar (`newfrontlinebazaar.in`)

All API responses return JSON with `Cache-Control: no-store, private`.

---

## Public Endpoints

### `GET /api/health`

Checks live connectivity to PostgreSQL (`SELECT 1`) and Redis (`PING`).

- **200 OK** (both services up):
```json
{
  "status": "ok",
  "timestamp": "2026-12-28T12:00:00.000Z",
  "services": {
    "database": { "status": "up", "latencyMs": 4 },
    "redis": { "status": "up", "latencyMs": 2 }
  }
}
```
- **503 Service Unavailable** (database or Redis down): `status: "degraded"`.

---

### `POST /api/leads`

Submits a Loan, Credit Card, or Calculator inquiry.

**Request headers:**
- `Content-Type: application/json`
- Max payload size: **16 KB**

**Validation & security pipeline (in order):**
1. Content-Type (`application/json`) and body size (`<= 16 KB`)
2. Same-origin verification
3. Redis rate limiting by salted IP hash and normalized mobile number (`429` + `Retry-After`)
4. Honeypot check (`website` field must be empty)
5. Cloudflare Turnstile server verification (`403`)
6. Shared Zod validation (`422` with `fieldErrors`)
7. Active product verification & server-side recalculation of calculator outputs; server sets `consentText` and `consentAt`
8. Idempotency check (`200` with original `referenceNumber` on duplicates)
9. Enqueue to BullMQ (`nfb-leads`, 5 retries with exponential backoff); if Redis is down or slower than 1 second, writes directly to PostgreSQL

**Example Loan payload:**
```json
{
  "leadType": "LOAN",
  "idempotencyKey": "22222222-2222-4222-8222-222222222222",
  "fullName": "Test User",
  "mobile": "9000000000",
  "email": "test@example.com",
  "city": "Test City",
  "pinCode": "400001",
  "loanTypeId": "11111111-1111-4111-8111-111111111111",
  "loanAmount": 500000,
  "employmentType": "SALARIED",
  "monthlyIncome": 50000,
  "consent": true,
  "turnstileToken": "...",
  "website": ""
}
```

**Example Credit Card payload:**
```json
{
  "leadType": "CREDIT_CARD",
  "idempotencyKey": "33333333-3333-4333-8333-333333333333",
  "fullName": "Test User",
  "mobile": "+91 9000000000",
  "email": "test@example.com",
  "city": "Test City",
  "preferredCardId": "ANY",
  "employmentType": "SELF_EMPLOYED",
  "monthlyIncome": 75000,
  "consent": true,
  "turnstileToken": "...",
  "website": ""
}
```

**Example Calculator payload:**
```json
{
  "leadType": "CALCULATOR",
  "idempotencyKey": "44444444-4444-4444-8444-444444444444",
  "fullName": "Test User",
  "mobile": "9000000000",
  "city": "Test City",
  "consent": true,
  "turnstileToken": "...",
  "website": "",
  "calculatorInput": {
    "calculatorType": "EMI",
    "loanAmount": 500000,
    "yearlyRate": 10,
    "tenureMonths": 36
  }
}
```

**Responses:**
| Status | Body | Meaning |
| :--- | :--- | :--- |
| `201` | `{ "ok": true, "referenceNumber": "NFB-YYYYMMDD-XXXXXX" }` | Lead accepted |
| `200` | `{ "ok": true, "referenceNumber": "NFB-YYYYMMDD-XXXXXX" }` | Duplicate `idempotencyKey` |
| `400` | `{ "ok": false, "error": "..." }` | Malformed JSON or invalid Content-Type |
| `403` | `{ "ok": false, "error": "..." }` | Cross-origin or Turnstile verification failed |
| `413` | `{ "ok": false, "error": "..." }` | Body exceeds 16 KB |
| `422` | `{ "ok": false, "error": "...", "fieldErrors": { ... } }` | Validation failed or inactive product |
| `429` | `{ "ok": false, "error": "..." }` (+ `Retry-After`) | Rate limit exceeded |
| `500` | `{ "ok": false, "error": "..." }` | Generic internal error |

---

### `GET /api/uploads/[...key]`

Serves uploaded credit card images stored in the persistent Docker volume (`nfb_card_uploads`), with strict path-traversal protection and immutable cache headers.

---

## Admin Endpoints (`/api/admin/*`)

All admin endpoints (except `POST /api/admin/auth/login`) require:
- Valid Redis-backed session cookie (`nfb_admin_session`, `httpOnly`, `Secure` in production, `SameSite=Strict`, 8-hour expiry)
- Matching `X-CSRF-Token` header on all `POST`, `PATCH`, `PUT`, and `DELETE` requests

| Method & Path | Purpose |
| :--- | :--- |
| `POST /api/admin/auth/login` | Authenticate admin (rate-limited: 5 attempts / 15 min) |
| `POST /api/admin/auth/logout` | Revoke Redis session and clear cookie |
| `GET /api/admin/auth/me` | Return current admin profile and CSRF token |
| `POST /api/admin/auth/change-password` | Update admin password (min 12 chars, verifies current password) |
| `GET /api/admin/dashboard` | IST (`Asia/Kolkata`) lead counts, type split, 30-day trend, latest 10 leads, failed CRM sync count |
| `GET /api/admin/leads` | Paginated (`25`/`50`/`100`) leads with search and type/status/date filters |
| `PATCH /api/admin/leads/[id]` | Update lead status (`NEW`, `CONTACTED`, `CONVERTED`, `REJECTED`) and internal notes |
| `POST /api/admin/leads/[id]/resend-crm` | Retry sending a lead to the configured CRM webhook |
| `GET /api/admin/leads/export` | Download filtered leads as formula-injection-safe CSV |
| `GET / POST /api/admin/loan-types` | List all or create a loan type |
| `PATCH / DELETE /api/admin/loan-types/[id]` | Update, toggle active, or delete a loan type (revalidates public pages) |
| `PUT /api/admin/loan-types/reorder` | Persist loan type `sortOrder` (revalidates public pages) |
| `GET / POST /api/admin/credit-cards` | List all or create a credit card |
| `PATCH / DELETE /api/admin/credit-cards/[id]` | Update, toggle active, or delete a credit card (cleans up old image & revalidates) |
| `PUT /api/admin/credit-cards/reorder` | Persist credit card `sortOrder` (revalidates public pages) |
| `POST /api/admin/uploads` | Upload verified JPG/PNG/WebP card image (max 2 MB) to persistent volume |
| `GET / PUT /api/admin/settings` | Read or update contact details, FOIR (10–80%), default rates, and footer disclaimer |

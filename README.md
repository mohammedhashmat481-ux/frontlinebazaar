# New Frontline Bazaar (`newfrontlinebazaar.in`)

Production-ready financial lead-generation website built with Next.js (App Router, TypeScript), Tailwind CSS, PostgreSQL (Prisma), Redis + BullMQ, and a standalone worker process.

## Public Pages & Admin

- `/` — **Loans** (hero, admin-managed loan categories, how it works, FAQ accordion, loan inquiry form)
- `/credit-cards` — **Credit Cards** (bank filter chips, partner credit cards, card inquiry form)
- `/calculators` — **Calculators** (browser-only EMI calculator with donut chart + Loan Eligibility calculator + callback form)
- `/privacy-policy` & `/terms` — Legal pages (lawyer placeholders ready to edit)
- `/admin` — **Single-page Admin Panel** (Dashboard, Leads, Loan Types, Credit Cards, Settings)

## Documentation

- [API.md](API.md) — Public and Admin API endpoints
- [CRM_INTEGRATION.md](CRM_INTEGRATION.md) — Optional signed CRM webhook payload, HMAC verification, and retries
- [SCALING.md](SCALING.md) — Stage 1 → Stage 2 → Stage 3 scaling guide
- [DEPLOY.md](DEPLOY.md) — Safe Ubuntu VPS deployment guide (coexists with an existing CRM)

---

## Quick Start (Docker Compose)

1. Copy `.env.example` to `.env` and fill in database, Redis, session, and admin passwords.
2. Start all services (`postgres`, `redis`, `web`, `worker`, `nginx`):
   ```bash
   docker compose up -d --build
   ```
3. Run database migrations and seed the initial admin account:
   ```bash
   docker compose exec worker npx prisma migrate deploy
   docker compose exec worker npm run db:seed
   ```
4. Check health:
   ```bash
   curl http://127.0.0.1:3810/api/health
   ```

## Local Development (Without Docker)

Requires Node.js 22+, PostgreSQL 16+, and Redis 7+:

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
# In a second terminal, start the BullMQ worker:
npm run worker
```

## Running Tests & Checks

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm run test        # Vitest unit & integration suite
npm run build       # Production Next.js build
```

**Staging load tests (k6 — NEVER run against live production):**
```bash
k6 run -e TARGET_URL=http://staging.example.com tests/load/page-views.js
k6 run -e TARGET_URL=http://staging.example.com tests/load/lead-submission.js
```

---

## Admin Guide (Plain English)

1. **Sign In:** Open `/admin` and sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` you configured during seeding. You can change your password anytime under **Settings → Change Admin Password** (minimum 12 characters).
2. **Add or Replace Loan Types:**
   - Open the **Loan Types** tab.
   - Sample items created by the seed script have a **Sample** badge and are hidden in production.
   - Click **Edit** on a sample item (or click **Add Loan Type**), enter real details, leave **Starting Rate** blank if you do not want a rate shown, check **Visible on public Loans page**, and click **Save**.
   - Use the **Up / Down** arrows to change display order. Public pages update immediately.
3. **Add Partner Credit Cards:**
   - Open the **Credit Cards** tab and click **Add Credit Card** (or edit a sample item).
   - Enter the card name, partner bank name, joining fee, annual fee, and 3 key benefits.
   - Click **Upload Card Image** to attach a JPG, PNG, or WebP image (up to 2 MB).
   - Save and toggle visibility as needed. Bank filter chips on `/credit-cards` update automatically.
4. **Update Contact Info, FOIR & Disclaimer:**
   - Open the **Settings** tab to set phone, email, address (leave any blank to hide it from the footer), Eligibility FOIR (`10`–`80%`), default calculator rates, and the footer disclaimer.
5. **Review Leads, Resend to CRM & Export CSV:**
   - Open the **Leads** tab to search by name, mobile, or reference number, or filter by type, status, CRM sync status, and date range.
   - Click **View** on any lead to inspect full details (including calculator estimates and consent timestamp), update status (`New`, `Contacted`, `Converted`, `Rejected`), and save internal notes.
   - If the optional CRM webhook is enabled and a lead shows **FAILED**, click **Resend to CRM** to retry delivery.
   - Click **Export CSV** to download the currently filtered leads safely (spreadsheet formula characters are neutralized automatically).

---

## Backups & Updates

- Run a manual backup (PostgreSQL + card images → Cloudflare R2): `./scripts/backup-db.sh`
- Restore a backup bundle: `./scripts/restore-db.sh ./backups/daily/<timestamp> --confirm`
- See [DEPLOY.md](DEPLOY.md) for zero-surprise update and rollback commands.

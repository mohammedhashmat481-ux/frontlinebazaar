# Deployment Guide — New Frontline Bazaar (`newfrontlinebazaar.in`)

This guide is designed for an Ubuntu VPS that **may already run an existing CRM**. Nothing in these steps stops, modifies, or shares databases with any existing CRM.

---

## Step 1: Read-Only Pre-Deployment Server Check (Run First!)

Run these read-only commands on your Ubuntu VPS and review the output before installing or starting anything:

```bash
# Check ports 80, 443, 5432, 6379, 3810
sudo ss -tulpn | grep -E ':(80|443|5432|6379|3810)\b' || true

# Check existing web server, database, Redis, and Docker containers
systemctl status nginx --no-pager || true
ls -la /etc/nginx/sites-enabled/ 2>/dev/null || true
systemctl status postgresql redis-server --no-pager || true
docker ps -a 2>/dev/null || true

# Check available RAM and disk space
free -h
df -h
```

- **If host Nginx is already running on ports 80/443:** keep `NGINX_HTTP_BIND=127.0.0.1:3810` in `.env` (the default) and add `nginx/host-proxy-newfrontlinebazaar.conf` as a new separate site file without touching existing CRM or other project configs.
- **If port 3810 is already taken:** change `NGINX_HTTP_BIND=127.0.0.1:3811` (or any free localhost port) in `.env` and match it in the host Nginx `proxy_pass`.
- **If this is a dedicated server with no host Nginx:** install host Nginx for SSL termination with Certbot (recommended), keeping Docker Nginx on `127.0.0.1:3810`.

---

## Step 2: Prepare `.env` and Generate Secrets

Copy `.env.example` to `.env` in the deployment folder (e.g. `/opt/newfrontlinebazaar/.env`) and restrict permissions (`chmod 600 .env`).

Generate strong random secrets on the server:

```bash
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
echo "REDIS_PASSWORD=$(openssl rand -hex 24)"
echo "SESSION_SECRET=$(openssl rand -hex 32)"
echo "IP_HASH_SALT=$(openssl rand -hex 16)"
echo "CRM_WEBHOOK_SECRET=$(openssl rand -hex 32)"
```

**Production `.env` checklist:**
- `NODE_ENV=production`
- `NEXT_PUBLIC_SITE_URL=https://newfrontlinebazaar.in`
- `POSTGRES_DB=newfrontlinebazaar`, `POSTGRES_USER=nfb_user`, strong `POSTGRES_PASSWORD`, matching `DATABASE_URL`
- Strong `REDIS_PASSWORD` and matching `REDIS_URL=redis://:<REDIS_PASSWORD>@redis:6379`
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (minimum 12 characters; remove `ADMIN_PASSWORD` from `.env` after seeding if desired)
- Real Cloudflare Turnstile keys: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, with `TURNSTILE_BYPASS_DEV=false`
- `TRUST_PROXY_HEADERS=cloudflare` (when behind Cloudflare) or `nginx` (when direct)
- Memory limits (`POSTGRES_MEM_LIMIT=512m`, `REDIS_MEM_LIMIT=256m`, `WEB_MEM_LIMIT=512m`, `WORKER_MEM_LIMIT=256m`, `NGINX_MEM_LIMIT=128m`)
- Cloudflare R2 credentials (`BACKUP_R2_ENDPOINT`, `BACKUP_R2_BUCKET`, `BACKUP_R2_ACCESS_KEY_ID`, `BACKUP_R2_SECRET_ACCESS_KEY`)
- Optional CRM webhook: leave `CRM_WEBHOOK_URL` and `CRM_WEBHOOK_SECRET` blank until ready

---

## Step 3: Build, Start, Migrate & Seed

```bash
cd /opt/newfrontlinebazaar
docker compose up -d --build

# Run Prisma migrations against the dedicated PostgreSQL container
docker compose exec worker npx prisma migrate deploy

# Seed initial admin user, default settings, and hidden sample items
docker compose exec worker npm run db:seed

# Verify Redis AOF persistence is enabled
docker compose exec redis redis-cli -a "$REDIS_PASSWORD" CONFIG GET appendonly

# Verify health check returns HTTP 200
curl -i http://127.0.0.1:3810/api/health
```

> **Note:** In production (`NODE_ENV=production`), seeded sample loan types and credit cards are created **hidden (`isActive: false`)** so visitors never see placeholder data until you replace and activate them in `/admin`.

---

## Step 4: Host Nginx & Let's Encrypt SSL

```bash
sudo cp nginx/host-proxy-newfrontlinebazaar.conf /etc/nginx/sites-available/newfrontlinebazaar.in
sudo ln -sf /etc/nginx/sites-available/newfrontlinebazaar.in /etc/nginx/sites-enabled/newfrontlinebazaar.in
sudo nginx -t
sudo systemctl reload nginx

# Issue and auto-renew SSL certificate for newfrontlinebazaar.in only
sudo certbot --nginx -d newfrontlinebazaar.in -d www.newfrontlinebazaar.in
sudo certbot renew --dry-run
```

---

## Step 5: Cloudflare Configuration

1. Point `A` records for `newfrontlinebazaar.in` and `www` to your VPS IP with Cloudflare proxy (**Orange Cloud**) enabled.
2. **SSL/TLS mode:** Set to **Full (strict)**. Enable **Always Use HTTPS**.
3. **Cache Rules (important):**
   - **Bypass Cache** when URI Path starts with `/admin` OR starts with `/api/`.
   - Allow standard caching for `/_next/static/*` and `/api/uploads/*`.
4. **Real Visitor IP:** `nginx/conf.d/newfrontlinebazaar.conf` forwards `CF-Connecting-IP` and the app reads it when `TRUST_PROXY_HEADERS=cloudflare`.

---

## Step 6: Firewall, Log Rotation & Daily Off-Server Backups

- **Firewall (UFW):** Ensure only SSH (`22`), HTTP (`80`), and HTTPS (`443`) are exposed publicly. PostgreSQL, Redis, and Docker Nginx (`127.0.0.1:3810`) are never exposed to the public internet.
- **Log rotation & auto-restart:** Configured directly in `docker-compose.yml` (`restart: unless-stopped`, `json-file` max `10m` × `5` files per container).
- **Daily off-server backups (database + card images → Cloudflare R2):**

```bash
chmod +x /opt/newfrontlinebazaar/scripts/backup-db.sh /opt/newfrontlinebazaar/scripts/restore-db.sh

# Install AWS CLI (used for Cloudflare R2 S3-compatible upload)
sudo apt-get update && sudo apt-get install -y awscli

# Schedule daily at 02:30 UTC (08:00 IST) — keeps 7 daily + 4 weekly backups
(crontab -l 2>/dev/null; echo "30 2 * * * /opt/newfrontlinebazaar/scripts/backup-db.sh >> /var/log/nfb-backup.log 2>&1") | crontab -
```

- **Test Restore Drill (staging or fresh test stack):**
```bash
./scripts/restore-db.sh ./backups/daily/<YYYY-MM-DD_HHMMSS> --confirm
```

- **Uptime Monitoring:** Configure an external uptime monitor (e.g., UptimeRobot / Cloudflare Health Checks) to check `https://newfrontlinebazaar.in/api/health` every 1–5 minutes and alert on non-200 responses.

---

## Step 7: Safe Updates & Rollback

**Deploying an update:**
```bash
cd /opt/newfrontlinebazaar
git tag "pre-deploy-$(date -u +%Y%m%d-%H%M%S)"
./scripts/backup-db.sh
git pull origin main
docker compose up -d --build
docker compose exec worker npx prisma migrate deploy
curl -sf http://127.0.0.1:3810/api/health
```

**Rolling back if a release has an issue:**
```bash
cd /opt/newfrontlinebazaar
git checkout <previous-known-good-tag>
docker compose up -d --build
# Only if a migration also needs rollback, restore the pre-deploy backup bundle:
# ./scripts/restore-db.sh ./backups/daily/<pre-deploy-bundle> --confirm
```

# Scaling Guide — New Frontline Bazaar (`newfrontlinebazaar.in`)

This application is designed to be stateless at the web tier so you can grow capacity by adding infrastructure without rewriting business logic. Actual traffic capacity always depends on real staging benchmarks on your hardware—do not assume untested numbers.

---

## Stage 1: Single Server + Cloudflare CDN (Starting Setup)

**Topology:**
- Cloudflare CDN in front of `newfrontlinebazaar.in`
- Single Ubuntu VPS (working target: 2 vCPU, 8 GB RAM) running Docker Compose (`web`, `worker`, `postgres`, `redis`, `nginx`) with explicit container memory limits
- Public pages (`/`, `/credit-cards`, `/calculators`) statically prerendered and revalidated on demand when admin saves changes
- Redis caches public catalog/settings, stores admin sessions and rate limits, and buffers lead writes through BullMQ with AOF persistence
- Card images stored on the persistent Docker volume `nfb_card_uploads` and included in daily off-server backups to Cloudflare R2

**What to monitor before scaling out:**
- CPU load and container memory pressure (`docker stats`)
- PostgreSQL active connections and slow queries
- Redis memory utilization (keep well under `maxmemory` because `noeviction` is required for BullMQ)
- BullMQ queue depth and worker lag

---

## Stage 2: Separate Managed Database & Multiple App Servers

**When to move here:** Sustained CPU saturation on the single VPS, or you want zero-downtime rolling deploys across multiple web instances.

**Changes required (zero business-logic rewrite):**
1. **Managed PostgreSQL:** Move PostgreSQL off the app VPS onto a managed database with connection pooling (PgBouncer / pooled connection string in `DATABASE_URL`).
2. **Managed Redis:** Move Redis to a dedicated managed Redis instance with AOF persistence enabled.
3. **Switch Card Image Storage to S3/R2:** Implement an S3/R2 `StorageProvider` behind `getStorageProvider()` in `src/lib/storage.ts` and point `STORAGE_DRIVER=s3` so all web replicas read/write the same object bucket instead of a single host Docker volume.
4. **Horizontal Web & Worker Replicas:** Run 2+ stateless `web` containers behind a load balancer (or Cloudflare Load Balancing) and scale `worker` containers independently to match peak lead submission bursts.

---

## Stage 3: Read Replicas, Partitioning & High Availability

**When to move here:** Large lead table growth (millions of rows), heavy admin reporting queries competing with live lead ingestion, or strict multi-AZ uptime requirements.

**Changes:**
1. **PostgreSQL Read Replicas:** Route heavy Admin Dashboard analytics, search, and CSV export queries to a read replica while keeping lead writes and admin mutations on the primary.
2. **Table Partitioning:** Partition the `leads` table by `created_at` (monthly or quarterly range partitions) so old partitions can be archived cleanly and indexes stay compact in memory.
3. **Redis High Availability:** Use Redis Sentinel or a managed HA Redis cluster with AOF enabled, separating cache Redis (evictable LRU) from BullMQ queue Redis (`noeviction`).
4. **CDN & Edge Controls:** Keep Cloudflare caching immutable static assets (`/_next/static/*`) and public HTML with short edge TTLs while strictly bypassing cache for `/admin` and `/api/*`.

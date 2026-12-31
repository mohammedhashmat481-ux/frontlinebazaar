#!/usr/bin/env bash
set -euo pipefail

# Daily backup script for New Frontline Bazaar (newfrontlinebazaar.in)
# - Dumps dedicated PostgreSQL container (nfb-postgres)
# - Archives persistent card image uploads volume (nfb_card_uploads)
# - Uploads both to an off-server S3-compatible store (e.g. Cloudflare R2)
# - Retention: 7 daily backups + 4 weekly (Sunday) backups

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [[ -f "${PROJECT_DIR}/.env" ]]; then
  # shellcheck disable=SC1091
  set -a
  source "${PROJECT_DIR}/.env"
  set +a
fi

POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-nfb-postgres}"
POSTGRES_DB="${POSTGRES_DB:-newfrontlinebazaar}"
POSTGRES_USER="${POSTGRES_USER:-nfb_user}"
UPLOADS_VOLUME="${UPLOADS_VOLUME:-newfrontlinebazaar_nfb_card_uploads}"
LOCAL_BACKUP_ROOT="${LOCAL_BACKUP_ROOT:-${PROJECT_DIR}/backups}"

DATE_STAMP="$(date -u +%Y-%m-%d_%H%M%S)"
DAY_OF_WEEK="$(date -u +%u)" # 7 = Sunday
TIER="daily"
if [[ "${DAY_OF_WEEK}" == "7" ]]; then
  TIER="weekly"
fi

BUNDLE_DIR="${LOCAL_BACKUP_ROOT}/${TIER}/${DATE_STAMP}"
mkdir -p "${BUNDLE_DIR}"

echo "[nfb-backup] Starting ${TIER} backup at ${DATE_STAMP} UTC"

# 1. PostgreSQL custom-format dump
docker exec "${POSTGRES_CONTAINER}" \
  pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --format=custom --no-owner \
  > "${BUNDLE_DIR}/database.dump"

# 2. Card image uploads archive from persistent Docker volume
docker run --rm \
  -v "${UPLOADS_VOLUME}:/source:ro" \
  -v "${BUNDLE_DIR}:/backup" \
  alpine:3.20 \
  tar -czf /backup/card-uploads.tar.gz -C /source .

# 3. Generate SHA-256 checksums
(cd "${BUNDLE_DIR}" && sha256sum database.dump card-uploads.tar.gz > SHA256SUMS.txt)

# 4. Upload off-server to Cloudflare R2 (or any S3-compatible bucket)
if [[ -n "${BACKUP_R2_ENDPOINT:-}" && -n "${BACKUP_R2_BUCKET:-}" ]]; then
  if ! command -v aws >/dev/null 2>&1; then
    echo "[nfb-backup] ERROR: aws CLI not installed; cannot upload to R2." >&2
    exit 1
  fi

  export AWS_ACCESS_KEY_ID="${BACKUP_R2_ACCESS_KEY_ID:?BACKUP_R2_ACCESS_KEY_ID is required}"
  export AWS_SECRET_ACCESS_KEY="${BACKUP_R2_SECRET_ACCESS_KEY:?BACKUP_R2_SECRET_ACCESS_KEY is required}"
  export AWS_DEFAULT_REGION="auto"

  REMOTE_PREFIX="s3://${BACKUP_R2_BUCKET}/newfrontlinebazaar/${TIER}/${DATE_STAMP}"
  aws s3 cp "${BUNDLE_DIR}/database.dump" "${REMOTE_PREFIX}/database.dump" --endpoint-url "${BACKUP_R2_ENDPOINT}"
  aws s3 cp "${BUNDLE_DIR}/card-uploads.tar.gz" "${REMOTE_PREFIX}/card-uploads.tar.gz" --endpoint-url "${BACKUP_R2_ENDPOINT}"
  aws s3 cp "${BUNDLE_DIR}/SHA256SUMS.txt" "${REMOTE_PREFIX}/SHA256SUMS.txt" --endpoint-url "${BACKUP_R2_ENDPOINT}"
  echo "[nfb-backup] Uploaded off-server bundle to ${REMOTE_PREFIX}"
else
  echo "[nfb-backup] WARNING: BACKUP_R2_ENDPOINT/BACKUP_R2_BUCKET not set; stored locally only."
fi

# 5. Enforce local retention: 7 daily, 4 weekly
find "${LOCAL_BACKUP_ROOT}/daily" -mindepth 1 -maxdepth 1 -type d -mtime +7 -exec rm -rf {} + 2>/dev/null || true
find "${LOCAL_BACKUP_ROOT}/weekly" -mindepth 1 -maxdepth 1 -type d -mtime +28 -exec rm -rf {} + 2>/dev/null || true

echo "[nfb-backup] Backup completed cleanly: ${BUNDLE_DIR}"

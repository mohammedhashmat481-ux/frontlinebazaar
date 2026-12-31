#!/usr/bin/env bash
set -euo pipefail

# Restore script for New Frontline Bazaar (newfrontlinebazaar.in)
# Restores BOTH PostgreSQL database dump and card image uploads volume.
# Usage: ./scripts/restore-db.sh /path/to/backup-bundle-dir --confirm

if [[ $# -lt 2 || "$2" != "--confirm" ]]; then
  echo "Usage: $0 <backup_bundle_dir> --confirm" >&2
  echo "Example: $0 ./backups/daily/2026-12-28_020000 --confirm" >&2
  exit 1
fi

BUNDLE_DIR="$1"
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

if [[ ! -f "${BUNDLE_DIR}/database.dump" || ! -f "${BUNDLE_DIR}/card-uploads.tar.gz" ]]; then
  echo "[nfb-restore] ERROR: Missing database.dump or card-uploads.tar.gz in ${BUNDLE_DIR}" >&2
  exit 1
fi

if [[ -f "${BUNDLE_DIR}/SHA256SUMS.txt" ]]; then
  echo "[nfb-restore] Verifying checksums..."
  (cd "${BUNDLE_DIR}" && sha256sum -c SHA256SUMS.txt)
fi

echo "[nfb-restore] Restoring PostgreSQL database '${POSTGRES_DB}' in '${POSTGRES_CONTAINER}'..."
docker exec -i "${POSTGRES_CONTAINER}" \
  pg_restore -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --clean --if-exists --no-owner \
  < "${BUNDLE_DIR}/database.dump"

echo "[nfb-restore] Restoring card image uploads into volume '${UPLOADS_VOLUME}'..."
docker run --rm \
  -v "${UPLOADS_VOLUME}:/target" \
  -v "${BUNDLE_DIR}:/backup:ro" \
  alpine:3.20 \
  sh -c "rm -rf /target/* && tar -xzf /backup/card-uploads.tar.gz -C /target"

echo "[nfb-restore] Restore completed. Verify /api/health and Admin > Leads."

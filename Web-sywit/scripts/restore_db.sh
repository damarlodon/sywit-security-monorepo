#!/usr/bin/env bash
# ==============================================================================
# Sywit PostgreSQL Verified Restore Script (ISO/IEC 27001:2022 A.8.13)
# Verifies SHA-256 checksum BEFORE restoring into PostgreSQL container
# ==============================================================================
set -euo pipefail

BACKUP_FILE="${1:-}"
if [[ -z "${BACKUP_FILE}" || ! -f "${BACKUP_FILE}" ]]; then
  echo "Usage: $0 /path/to/sywit_db_YYYYMMDD_HHMMSS.sql"
  exit 1
fi

DB_CONTAINER="${DB_CONTAINER:-sywit-db}"
DB_USER="${POSTGRES_USER:-sywit}"
DB_NAME="${POSTGRES_DB:-sywit_db}"
CHECKSUM_FILE="${BACKUP_FILE}.sha256"

if [[ -f "${CHECKSUM_FILE}" ]]; then
  echo "[1/2] Memverifikasi integritas SHA-256..."
  (cd "$(dirname "${BACKUP_FILE}")" && sha256sum -c "$(basename "${CHECKSUM_FILE}")")
else
  echo "[WARN] File checksum .sha256 tidak ditemukan — lanjut tanpa verifikasi hash."
fi

echo "[2/2] Memulihkan database '${DB_NAME}' ke container '${DB_CONTAINER}'..."
docker exec -i "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" < "${BACKUP_FILE}"
echo "RESTORE SELESAI."

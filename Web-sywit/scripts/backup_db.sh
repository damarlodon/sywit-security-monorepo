#!/usr/bin/env bash
# ==============================================================================
# Sywit PostgreSQL Automated Backup Script (ISO/IEC 27001:2022 A.8.13)
# Creates a timestamped SQL dump + SHA-256 integrity checksum + 7-day retention
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-${APP_DIR}/backups}"
DB_CONTAINER="${DB_CONTAINER:-sywit-db}"
DB_USER="${POSTGRES_USER:-sywit}"
DB_NAME="${POSTGRES_DB:-sywit_db}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"

mkdir -p "${BACKUP_DIR}"
TS="$(date -u +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/${DB_NAME}_${TS}.sql"

echo "[1/3] Menjalankan pg_dump dari container '${DB_CONTAINER}'..."
docker exec "${DB_CONTAINER}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists > "${OUT_FILE}"

echo "[2/3] Menghitung checksum integritas SHA-256..."
(cd "${BACKUP_DIR}" && sha256sum "$(basename "${OUT_FILE}")" > "$(basename "${OUT_FILE}").sha256")

echo "[3/3] Membersihkan backup lebih lama dari ${RETENTION_DAYS} hari..."
find "${BACKUP_DIR}" -type f \( -name "*.sql" -o -name "*.sql.sha256" \) -mtime +"${RETENTION_DAYS}" -delete

echo "BACKUP SELESAI:"
ls -lh "${OUT_FILE}" "${OUT_FILE}.sha256"
cat "${OUT_FILE}.sha256"

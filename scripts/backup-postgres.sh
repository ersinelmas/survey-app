#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/home/ubuntu/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"
CONTAINER_NAME="${CONTAINER_NAME:-surveyapp-postgres}"
DB_NAME="${POSTGRES_DB:-surveyapp}"
DB_USER="${POSTGRES_USER:-postgres}"

mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/surveyapp_${TIMESTAMP}.sql.gz"

docker exec "$CONTAINER_NAME" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$OUT_FILE"
chmod 600 "$OUT_FILE"

find "$BACKUP_DIR" -type f -name 'surveyapp_*.sql.gz' -mtime +"$RETENTION_DAYS" -delete
echo "Backup created: $OUT_FILE"

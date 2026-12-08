#!/bin/sh
# Respaldo de Postgres: un archivo .dump (formato custom, restaurable con pg_restore) por ejecución.
# Variables (en el servicio "backup" de Railway):
#   DATABASE_URL           ${{Postgres.DATABASE_URL}}  (red privada)
#   BACKUP_BUCKET          nombre del bucket
#   AWS_ENDPOINT_URL       endpoint S3 del bucket (Railway Buckets o R2)
#   AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY   credenciales con permiso SOLO de escritura en ese bucket
#   AWS_DEFAULT_REGION     "auto" para R2 y Railway Buckets
#   BACKUP_PREFIX          carpeta dentro del bucket (por defecto: nombre del proyecto)
# La retención (p. ej. 30 días) se configura como regla de ciclo de vida en el bucket, no aquí.
set -eu
set -o pipefail

: "${DATABASE_URL:?Falta DATABASE_URL}"
: "${BACKUP_BUCKET:?Falta BACKUP_BUCKET}"
: "${AWS_ENDPOINT_URL:?Falta AWS_ENDPOINT_URL}"
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-auto}"

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
KEY="${BACKUP_PREFIX:-${RAILWAY_PROJECT_NAME:-app}}/${STAMP}.dump"

echo "Respaldando en s3://${BACKUP_BUCKET}/${KEY}"
pg_dump --format=custom --compress=9 --no-owner --no-privileges "$DATABASE_URL" \
  | aws s3 cp - "s3://${BACKUP_BUCKET}/${KEY}" --endpoint-url "$AWS_ENDPOINT_URL" --only-show-errors

SIZE=$(aws s3api head-object --bucket "$BACKUP_BUCKET" --key "$KEY" --endpoint-url "$AWS_ENDPOINT_URL" --query ContentLength --output text)
[ "$SIZE" -gt 1024 ] || { echo "El respaldo pesa ${SIZE} bytes: algo salió mal" >&2; exit 1; }
echo "Listo: ${SIZE} bytes"

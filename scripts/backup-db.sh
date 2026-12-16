#!/bin/sh
# Custom-format PostgreSQL backup. Reads credentials inside the DB container.
set -eu
cd "$(dirname "$0")/.."
DB_CONTAINER="${DB_CONTAINER:-real_estate_postgres_prod}"
umask 077
backup_file="${1:-backups/postgres_$(date -u +%Y%m%dT%H%M%SZ).dump}"
if [ -e "$backup_file" ]; then
  echo "Refusing to overwrite $backup_file" >&2
  exit 1
fi
mkdir -p "$(dirname "$backup_file")"
backup_tmp=$(mktemp "${backup_file}.tmp.XXXXXX")
trap 'rm -f "$backup_tmp"' EXIT HUP INT TERM

docker exec "$DB_CONTAINER" sh -c \
  'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges' > "$backup_tmp"
# A hard link publishes atomically and refuses to replace an existing backup.
ln "$backup_tmp" "$backup_file"
echo "Backup saved: $backup_file (owner-only permissions)"

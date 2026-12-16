#!/bin/sh
# Restore into a NEW database; never overwrites the running application's DB.
set -eu
cd "$(dirname "$0")/.."
DB_CONTAINER="${DB_CONTAINER:-real_estate_postgres_prod}"
if [ "$#" -ne 2 ]; then
  echo 'Usage: bash scripts/restore-db.sh BACKUP.dump NEW_DATABASE_NAME' >&2
  exit 1
fi
backup_file=$1
restore_db=$2
[ -r "$backup_file" ] || { echo 'Backup is not readable' >&2; exit 1; }
case "$restore_db" in
  ''|[!a-z]*|*[!a-z0-9_]*) echo 'Database name must start with a lowercase letter and contain only lowercase letters, digits or underscores' >&2; exit 1 ;;
esac
[ "${#restore_db}" -le 63 ] || { echo 'Database name is too long' >&2; exit 1; }
# createdb fails if the target already exists, including the live database.
docker exec "$DB_CONTAINER" sh -c \
  'exec createdb -U "$POSTGRES_USER" -- "$1"' sh "$restore_db"
docker exec -i "$DB_CONTAINER" sh -c \
  'exec pg_restore -U "$POSTGRES_USER" --dbname="$1" --single-transaction --exit-on-error --no-owner --no-privileges' sh "$restore_db" < "$backup_file"
docker exec "$DB_CONTAINER" sh -c \
  'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$1" -c "SELECT count(*) AS restored_properties FROM properties;"' sh "$restore_db"
echo "Restored into $restore_db. The application still uses its original database."

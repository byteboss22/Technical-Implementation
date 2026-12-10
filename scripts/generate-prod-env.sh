#!/bin/sh
# Writes .env.production with strong random credentials for the production stack.
#
#   scripts/generate-prod-env.sh [FRONTEND_URL] [ENV_FILE]
#   e.g. scripts/generate-prod-env.sh https://homes.example.com
#
# Refuses to overwrite an existing file: rotating the database password on an
# existing volume needs ALTER USER too (see RUNBOOK.md), not just a new file.
set -eu

FRONTEND_URL="${1:-http://localhost:8080}"
ENV_FILE="${2:-.env.production}"

if [ -e "$ENV_FILE" ]; then
  echo "$ENV_FILE already exists; not overwriting it." >&2
  exit 1
fi
command -v openssl >/dev/null || { echo "openssl is required" >&2; exit 1; }

DB_USER=prod_re_admin
DB_NAME=real_estate_prod
DB_PASSWORD=$(openssl rand -hex 16)   # 32 hex characters
ADMIN_TOKEN=$(openssl rand -hex 32)   # 64 hex characters

umask 077 # readable by the owner only
cat > "$ENV_FILE" <<EOF
# Generated $(date -u +%Y-%m-%dT%H:%M:%SZ) by scripts/generate-prod-env.sh. Never commit this file.
NODE_ENV=production
POSTGRES_USER=$DB_USER
POSTGRES_PASSWORD=$DB_PASSWORD
POSTGRES_DB=$DB_NAME
POSTGRES_PORT=5432
DATABASE_URL=postgres://$DB_USER:$DB_PASSWORD@db:5432/$DB_NAME

FRONTEND_URL=$FRONTEND_URL
WEB_PORT=8080
RATE_LIMIT_PUBLIC=100

# Admin API: send as "Authorization: Bearer <token>" or "x-admin-api-key: <token>"
ADMIN_TOKEN=$ADMIN_TOKEN
EOF

echo "Wrote $ENV_FILE (mode 600). Start with:"
echo "  docker compose --env-file $ENV_FILE -f docker-compose.prod.yml up -d --build --wait"

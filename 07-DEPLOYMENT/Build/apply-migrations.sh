#!/usr/bin/env bash
set -Eeuo pipefail

# Applies repository SQL migrations in a deterministic order.
# Usage: DATABASE_URL='postgresql://...' bash 07-DEPLOYMENT/Build/apply-migrations.sh

fail() { echo "MIGRATION FAILED: $*" >&2; exit 1; }
[[ -n "${DATABASE_URL:-}" ]] || fail "DATABASE_URL is required"
command -v psql >/dev/null || fail "psql (PostgreSQL client) is required"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SQL_DIR="$ROOT/02-BACKEND/07-DATABASE"
for migration in \
  001-initial-schema.sql \
  002-auth-users.sql \
  003-auth-version.sql \
  004-store-catalog.sql; do
  file="$SQL_DIR/$migration"
  [[ -f "$file" ]] || fail "Migration file not found: $file"
  echo "Applying $migration"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -X --single-transaction -f "$file"
done
echo "All repository migrations applied successfully."

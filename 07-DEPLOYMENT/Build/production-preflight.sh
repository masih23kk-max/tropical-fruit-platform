#!/usr/bin/env bash
set -Eeuo pipefail

# Run after backend npm dependencies are installed and production env vars are injected.
# This checks configuration and live PostgreSQL connectivity without printing secrets.

fail() { echo "PREFLIGHT FAILED: $*" >&2; exit 1; }
pass() { echo "[OK] $*"; }

command -v node >/dev/null || fail "Node.js is missing"
command -v npm >/dev/null || fail "npm is missing"
NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
(( NODE_MAJOR >= 20 )) || fail "Node.js 20+ required (found $(node --version))"
pass "Node.js $(node --version)"

[[ "${NODE_ENV:-}" == "production" ]] || fail "NODE_ENV must be production"
[[ -n "${DATABASE_URL:-}" ]] || fail "DATABASE_URL is required; in-memory persistence is not production-safe"
[[ "$DATABASE_URL" == postgres://* || "$DATABASE_URL" == postgresql://* ]] || fail "DATABASE_URL must use postgres:// or postgresql://"
[[ -n "${JWT_SECRET:-}" && ${#JWT_SECRET} -ge 32 ]] || fail "JWT_SECRET must be at least 32 characters"
[[ -n "${CORS_ORIGIN:-}" ]] || fail "CORS_ORIGIN must be set to trusted explicit origin(s), not wildcard"
IFS=',' read -r -a CORS_ORIGINS <<< "$CORS_ORIGIN"
for origin in "${CORS_ORIGINS[@]}"; do
  origin="${origin#"${origin%%[![:space:]]*}"}"
  origin="${origin%"${origin##*[![:space:]]}"}"
  [[ -n "$origin" && "$origin" != "*" ]] || fail "CORS_ORIGIN must be set to trusted explicit origin(s), not wildcard"
done
# Keep the CORS allowlist aligned with browser Origin syntax and API startup validation.
node <<'NODE'
const origins = (process.env.CORS_ORIGIN || '').split(',').map(value => value.trim());
const valid = origins.length > 0 && origins.every(origin => {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:')
      && parsed.origin === origin
      && !parsed.username && !parsed.password
      && !parsed.search && !parsed.hash;
  } catch {
    return false;
  }
});
if (!valid) {
  console.error('PREFLIGHT FAILED: CORS_ORIGIN entries must be valid HTTP(S) origins without paths, credentials, query, or fragment');
  process.exit(1);
}
NODE
[[ "${DATABASE_SSL:-false}" == "true" || "${DATABASE_SSL:-false}" == "false" ]] || fail "DATABASE_SSL must be true or false"
if [[ -n "${DATABASE_SSL_CA_FILE:-}" ]]; then
  [[ -r "$DATABASE_SSL_CA_FILE" && -f "$DATABASE_SSL_CA_FILE" ]] || fail "DATABASE_SSL_CA_FILE must point to a readable CA certificate file"
  [[ "${DATABASE_SSL:-false}" == "true" ]] || fail "DATABASE_SSL_CA_FILE requires DATABASE_SSL=true"
fi
pass "Required production environment variables are present (values withheld)"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

node <<'NODE'
const { Client } = require('./02-BACKEND/node_modules/pg');
const fs = require('node:fs');
const ssl = process.env.DATABASE_SSL === 'true'
  ? { rejectUnauthorized: true, ...(process.env.DATABASE_SSL_CA_FILE ? { ca: fs.readFileSync(process.env.DATABASE_SSL_CA_FILE, 'utf8') } : {}) }
  : false;
const client = new Client({ connectionString: process.env.DATABASE_URL, ssl, connectionTimeoutMillis: 10000 });
(async () => {
  try {
    await client.connect();
    await client.query('SELECT 1');
    const result = await client.query("SELECT to_regclass('public.stores') AS stores, to_regclass('public.orders') AS orders, to_regclass('public.users') AS users, to_regclass('public.store_catalogs') AS store_catalogs");
    const schema = result.rows[0];
    const missingTables = Object.entries(schema).filter(([, value]) => value === null).map(([name]) => name);
    if (missingTables.length) throw new Error('Missing migrated tables: ' + missingTables.join(', '));
    const requiredColumns = [
      ['users', 'auth_version'],
      ['orders', 'order_data'],
      ['orders', 'store_id'],
      ['store_catalogs', 'store_id'],
      ['store_catalogs', 'catalog_data'],
    ];
    const missingColumns = [];
    for (const [table, column] of requiredColumns) {
      const found = await client.query(
        'SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3',
        ['public', table, column],
      );
      if (!found.rowCount) missingColumns.push(table + '.' + column);
    }
    if (missingColumns.length) throw new Error('Missing migrated columns: ' + missingColumns.join(', '));
    console.log('[OK] PostgreSQL connectivity and required migrated tables/columns verified');
  } catch (error) {
    console.error('PREFLIGHT FAILED: PostgreSQL connection/schema check failed: ' + error.message);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
})();
NODE

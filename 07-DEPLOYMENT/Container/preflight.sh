#!/usr/bin/env bash
set -Eeuo pipefail

# Deployment-side sanity checks before the first Compose launch.
# Run from repository root on Linux after creating .env.
fail() { printf 'DEPLOYMENT PREFLIGHT FAILED: %s\\n' "$*" >&2; exit 1; }
pass() { printf 'PASS: %s\\n' "$*"; }

[[ -f .env ]] || fail "Missing .env; copy .env.production.example and configure real values"
command -v docker >/dev/null 2>&1 || fail "Docker Engine CLI is not installed"
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 plugin is required"

# Restrict secrets file access to owner only (root/service account).
mode="$(stat -c '%a' .env 2>/dev/null)" || fail "GNU/Linux stat is required"
(( 10#$mode <= 600 )) || fail ".env permissions are too open (current mode $mode); run chmod 600 .env"

# Ensure the template placeholders were not accidentally left in place.
grep -Eq 'REPLACE_WITH|your-domain\\.example' .env && fail "Template placeholders remain in .env"

required=(POSTGRES_DB POSTGRES_ADMIN_USER POSTGRES_PASSWORD APP_DB_USER APP_DB_PASSWORD DATABASE_URL JWT_SECRET CORS_ORIGIN BOOTSTRAP_OWNER_EMAIL BOOTSTRAP_OWNER_PASSWORD)
for key in "${required[@]}"; do
  grep -Eq "^${key}=[^[:space:]]+.*$" .env || fail "$key is missing or empty in .env"
done

get_env_value() {
  awk -F= -v key="$1" '$1 == key { sub(/^[^=]*=/, ""); print; exit }' .env
}
admin_password="$(get_env_value POSTGRES_PASSWORD)"
app_user="$(get_env_value APP_DB_USER)"
app_password="$(get_env_value APP_DB_PASSWORD)"
postgres_db="$(get_env_value POSTGRES_DB)"
db_url="$(get_env_value DATABASE_URL)"
jwt_secret="$(get_env_value JWT_SECRET)"
cors_origin="$(get_env_value CORS_ORIGIN)"
owner_email="$(get_env_value BOOTSTRAP_OWNER_EMAIL)"
owner_password="$(get_env_value BOOTSTRAP_OWNER_PASSWORD)"
(( ${#admin_password} >= 24 )) || fail "POSTGRES_PASSWORD must be at least 24 characters"
(( ${#app_password} >= 24 )) || fail "APP_DB_PASSWORD must be at least 24 characters"
(( ${#jwt_secret} >= 32 )) || fail "JWT_SECRET must be at least 32 characters"
(( ${#owner_password} >= 12 && ${#owner_password} <= 1024 )) || fail "BOOTSTRAP_OWNER_PASSWORD must be 12–1024 characters"
[[ "$owner_email" =~ ^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$ ]] || fail "BOOTSTRAP_OWNER_EMAIL must be a valid email address"
expected_db_url="postgresql://${app_user}:${app_password}@db:5432/${postgres_db}"
[[ "$db_url" == "$expected_db_url" ]] || fail "DATABASE_URL must exactly match the app role, APP_DB_PASSWORD, Compose db host, and POSTGRES_DB (use URL-safe random characters)"
[[ "$cors_origin" =~ ^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$ ]] || fail "CORS_ORIGIN must be a valid HTTPS origin without a path, query, fragment, or trailing slash"

# Compose itself resolves interpolation and validates service configuration.
docker compose config --quiet || fail "docker compose config did not validate"
pass "Compose configuration and required deployment variables are valid"
pass "Secrets file permissions are restricted"
printf 'Next: docker compose build && docker compose up -d\\n'

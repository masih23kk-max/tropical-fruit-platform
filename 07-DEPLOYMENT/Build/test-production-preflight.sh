#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT="../07-DEPLOYMENT/Build/production-preflight.sh"
TEST_SECRET="test-secret-that-must-not-be-printed-0123456789"

expect_failure() {
  local expected="$1"
  shift
  local output status
  set +e
  output="$(env -i PATH="$PATH" "$@" bash "$SCRIPT" 2>&1)"
  status=$?
  set -e
  if [[ "$status" -eq 0 ]]; then
    echo "Expected preflight to fail: $expected" >&2
    exit 1
  fi
  if ! grep -Fq "$expected" <<<"$output"; then
    echo "Expected failure message not found: $expected" >&2
    echo "$output" >&2
    exit 1
  fi
  if grep -Fq "$TEST_SECRET" <<<"$output"; then
    echo "Preflight leaked a test secret" >&2
    exit 1
  fi
  echo "[OK] Preflight rejected invalid configuration: $expected"
}

expect_failure "NODE_ENV must be production" \
  JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://shop.example"

expect_failure "DATABASE_URL is required" \
  NODE_ENV=production JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://shop.example"

expect_failure "DATABASE_URL must use postgres:// or postgresql://" \
  NODE_ENV=production DATABASE_URL="mysql://invalid" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://shop.example"

expect_failure "CORS_ORIGIN must be set to trusted explicit origin(s), not wildcard" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="*"

expect_failure "JWT_SECRET must be at least 32 characters" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="short" CORS_ORIGIN="https://shop.example"

expect_failure "DATABASE_SSL must be true or false" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://shop.example" DATABASE_SSL="maybe"

CA_FILE="$(mktemp)"
printf "test-ca\n" > "$CA_FILE"
trap 'rm -f "$CA_FILE"' EXIT
expect_failure "DATABASE_SSL_CA_FILE requires DATABASE_SSL=true" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://shop.example" DATABASE_SSL_CA_FILE="$CA_FILE"

expect_failure "DATABASE_SSL_CA_FILE must point to a readable CA certificate file" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://shop.example" DATABASE_SSL=true DATABASE_SSL_CA_FILE="/path/that/does/not/exist.pem"

expect_failure "CORS_ORIGIN must be set to trusted explicit origin(s), not wildcard" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://trusted.example, *"

expect_failure "CORS_ORIGIN entries must be valid HTTP(S) origins without paths, credentials, query, or fragment" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://trusted.example/path"

expect_failure "CORS_ORIGIN entries must be valid HTTP(S) origins without paths, credentials, query, or fragment" \
  NODE_ENV=production DATABASE_URL="postgresql://test:test@localhost/test" JWT_SECRET="$TEST_SECRET" CORS_ORIGIN="https://user:password@trusted.example"

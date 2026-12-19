#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
MOCK_BIN="$WORK/bin"
BACKUP_DIR="$WORK/backups"
mkdir -p "$MOCK_BIN" "$BACKUP_DIR"

cat > "$MOCK_BIN/pg_dump" <<'MOCK'
#!/usr/bin/env bash
set -Eeuo pipefail
out=""
for arg in "$@"; do
  case "$arg" in --file=*) out="${arg#--file=}" ;; esac
done
if [[ "${MOCK_PG_DUMP_FAIL:-0}" == "1" ]]; then echo "simulated pg_dump failure" >&2; exit 7; fi
[[ -n "$out" ]] || { echo "missing --file" >&2; exit 2; }
if [[ -n "${MOCK_PG_DUMP_STARTED:-}" && -n "${MOCK_PG_DUMP_RELEASE:-}" ]]; then
  : > "$MOCK_PG_DUMP_STARTED"
  while [[ ! -e "$MOCK_PG_DUMP_RELEASE" ]]; do sleep 0.05; done
fi
printf 'mock PostgreSQL custom archive\ncontents-for-integrity-test\n' > "$out"
MOCK
cat > "$MOCK_BIN/pg_restore" <<'MOCK'
#!/usr/bin/env bash
set -Eeuo pipefail
[[ "${1:-}" == "--list" && -s "${2:-}" ]] || exit 2
MOCK
chmod +x "$MOCK_BIN/pg_dump" "$MOCK_BIN/pg_restore"

PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" \
  bash "$SCRIPT_DIR/pg-backup.sh" "$BACKUP_DIR" 14

mapfile -t dumps < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'tropical-postgres-*.dump' -print)
[[ "${#dumps[@]}" -eq 1 ]] || { echo "Expected exactly one completed dump." >&2; exit 1; }
dump="${dumps[0]}"
[[ -s "$dump" && -s "$dump.sha256" ]] || { echo "Dump or checksum is missing/empty." >&2; exit 1; }
(cd "$BACKUP_DIR" && sha256sum --check "$(basename "$dump").sha256")
if find "$BACKUP_DIR" -maxdepth 1 -type f -name '*.partial' | grep -q .; then
  echo "Unexpected partial artifact remains." >&2
  exit 1
fi
echo "PASS: backup execution, archive check, checksum, and cleanup."

# Retention removes expired archive/checksum pairs while keeping fresh backups.
expired="$BACKUP_DIR/tropical-postgres-expired.dump"
printf 'expired mock archive\\n' > "$expired"
printf '%s  %s\\n' "$(sha256sum "$expired" | cut -d ' ' -f 1)" "$(basename "$expired")" > "$expired.sha256"
touch -d "15 days ago" "$expired" "$expired.sha256"
PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" \
  bash "$SCRIPT_DIR/pg-backup.sh" "$BACKUP_DIR" 14
[[ ! -e "$expired" && ! -e "$expired.sha256" ]] || { echo "Retention failed to remove expired dump/checksum pair." >&2; exit 1; }
[[ -e "$dump" && -e "$dump.sha256" ]] || { echo "Retention removed a fresh backup." >&2; exit 1; }
echo "PASS: retention prunes expired dumps and paired checksums only."

FAIL_DIR="$WORK/failing-backups"
mkdir -p "$FAIL_DIR"
set +e
PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" MOCK_PG_DUMP_FAIL=1 \
  bash "$SCRIPT_DIR/pg-backup.sh" "$FAIL_DIR" 14
failure_status=$?
set -e
[[ "$failure_status" -ne 0 ]] || { echo "Expected simulated pg_dump failure." >&2; exit 1; }
if find "$FAIL_DIR" -maxdepth 1 -type f \( -name '*.dump' -o -name '*.partial' \) | grep -q .; then
  echo "Failed backup left a dump or partial artifact." >&2
  exit 1
fi
echo "PASS: failed dump exits nonzero and leaves no promoted/partial dump."

LOCK_DIR="$WORK/lock-test-backups"
mkdir -p "$LOCK_DIR"
STARTED="$WORK/pg-dump-started"
RELEASE="$WORK/pg-dump-release"
PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" \
  MOCK_PG_DUMP_STARTED="$STARTED" MOCK_PG_DUMP_RELEASE="$RELEASE" \
  bash "$SCRIPT_DIR/pg-backup.sh" "$LOCK_DIR" 14 &
first_backup_pid=$!
for _ in {1..100}; do
  [[ -e "$STARTED" ]] && break
  sleep 0.05
done
[[ -e "$STARTED" ]] || { echo "First backup did not reach pg_dump." >&2; touch "$RELEASE"; wait "$first_backup_pid"; exit 1; }
set +e
second_output="$(PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" \
  bash "$SCRIPT_DIR/pg-backup.sh" "$LOCK_DIR" 14 2>&1)"
second_status=$?
set -e
[[ "$second_status" -eq 4 ]] || { echo "Expected concurrent backup to exit 4, got $second_status." >&2; echo "$second_output" >&2; touch "$RELEASE"; wait "$first_backup_pid"; exit 1; }
grep -Fq "Another backup is already running" <<<"$second_output" || { echo "Concurrent backup lock message missing." >&2; touch "$RELEASE"; wait "$first_backup_pid"; exit 1; }
touch "$RELEASE"
wait "$first_backup_pid"
echo "PASS: concurrent backup is rejected by the exclusive lock."

# Reject invalid retention values and missing database configuration before creating artifacts.
for invalid_retention in 0 -1 1.5 abc; do
  set +e
  invalid_output="$(PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" \\
    bash "$SCRIPT_DIR/pg-backup.sh" "$WORK/invalid-retention" "$invalid_retention" 2>&1)"
  invalid_status=$?
  set -e
  [[ "$invalid_status" -eq 2 ]] || { echo "Expected invalid retention '$invalid_retention' to exit 2, got $invalid_status." >&2; echo "$invalid_output" >&2; exit 1; }
  grep -Fq "retention_days must be a positive integer" <<<"$invalid_output" || { echo "Invalid retention error message missing." >&2; exit 1; }
done
set +e
missing_db_output="$(env -u DATABASE_URL PATH="$MOCK_BIN:$PATH" bash "$SCRIPT_DIR/pg-backup.sh" "$WORK/missing-db" 14 2>&1)"
missing_db_status=$?
set -e
[[ "$missing_db_status" -eq 2 ]] || { echo "Expected missing DATABASE_URL to exit 2, got $missing_db_status." >&2; echo "$missing_db_output" >&2; exit 1; }
grep -Fq "DATABASE_URL must be set" <<<"$missing_db_output" || { echo "Missing DATABASE_URL error message missing." >&2; exit 1; }
echo "PASS: invalid retention and missing database configuration are rejected." 

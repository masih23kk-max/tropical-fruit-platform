#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "\${BASH_SOURCE[0]}")" && pwd)"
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
  case "$arg" in --file=*) out="\${arg#--file=}" ;; esac
done
[[ -n "$out" ]] || { echo "missing --file" >&2; exit 2; }
printf 'mock PostgreSQL custom archive\ncontents-for-integrity-test\n' > "$out"
MOCK
cat > "$MOCK_BIN/pg_restore" <<'MOCK'
#!/usr/bin/env bash
set -Eeuo pipefail
[[ "\${1:-}" == "--list" && -s "\${2:-}" ]] || exit 2
MOCK
chmod +x "$MOCK_BIN/pg_dump" "$MOCK_BIN/pg_restore"

PATH="$MOCK_BIN:$PATH" DATABASE_URL="postgresql://test.invalid/mock" \
  bash "$SCRIPT_DIR/pg-backup.sh" "$BACKUP_DIR" 14

mapfile -t dumps < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'tropical-postgres-*.dump' -print)
[[ "\${#dumps[@]}" -eq 1 ]] || { echo "Expected exactly one completed dump." >&2; exit 1; }
dump="\${dumps[0]}"
[[ -s "$dump" && -s "$dump.sha256" ]] || { echo "Dump or checksum is missing/empty." >&2; exit 1; }
(cd "$BACKUP_DIR" && sha256sum --check "$(basename "$dump").sha256")
if find "$BACKUP_DIR" -maxdepth 1 -type f -name '*.partial' | grep -q .; then
  echo "Unexpected partial artifact remains." >&2
  exit 1
fi
echo "PASS: backup execution, archive check, checksum, and cleanup."

#!/usr/bin/env bash
set -Eeuo pipefail

# Usage: DATABASE_URL='postgres://...' bash pg-backup.sh [backup_dir] [retention_days]
# Creates a PostgreSQL custom-format dump, validates it, and removes expired local dumps.

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL must be set." >&2
  exit 2
fi

BACKUP_DIR="${1:-./backups/postgres}"
RETENTION_DAYS="${2:-14}"
if ! [[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] || (( RETENTION_DAYS < 1 )); then
  echo "ERROR: retention_days must be a positive integer." >&2
  exit 2
fi
umask 077
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)-$$"
DEST="$BACKUP_DIR/tropical-postgres-$STAMP.dump"
TEMP="$DEST.partial"
CHECKSUM_TEMP="$DEST.sha256.partial"
LOCKFILE="$BACKUP_DIR/.pg-backup.lock"
command -v flock >/dev/null || { echo "ERROR: flock is required." >&2; exit 3; }
exec 9>"$LOCKFILE"
if ! flock -n 9; then
  echo "ERROR: Another backup is already running (lock: $LOCKFILE)." >&2
  exit 4
fi
trap 'rm -f "$TEMP" "$CHECKSUM_TEMP"' EXIT

command -v pg_dump >/dev/null || { echo "ERROR: pg_dump is required." >&2; exit 3; }
command -v pg_restore >/dev/null || { echo "ERROR: pg_restore is required." >&2; exit 3; }
command -v sha256sum >/dev/null || { echo "ERROR: sha256sum is required." >&2; exit 3; }

pg_dump --dbname="$DATABASE_URL" --format=custom --no-owner --no-acl --file="$TEMP"
pg_restore --list "$TEMP" >/dev/null
HASH="$(sha256sum "$TEMP" | cut -d ' ' -f 1)"
printf '%s  %s\n' "$HASH" "$(basename "$TEMP")" > "$CHECKSUM_TEMP"
(cd "$BACKUP_DIR" && sha256sum --check "$(basename "$CHECKSUM_TEMP")" >/dev/null) || { echo "ERROR: Backup checksum verification failed." >&2; exit 5; }
printf '%s  %s\n' "$HASH" "$(basename "$DEST")" > "$CHECKSUM_TEMP"
mv "$TEMP" "$DEST"
mv "$CHECKSUM_TEMP" "$DEST.sha256"
(cd "$BACKUP_DIR" && sha256sum --check "$(basename "$DEST.sha256")" >/dev/null)
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'tropical-postgres-*.dump' -mtime "+$RETENTION_DAYS" -print -delete
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'tropical-postgres-*.dump.sha256' -mtime "+$RETENTION_DAYS" -print -delete
echo "Backup created and validated: $DEST"
echo "Checksum: $DEST.sha256"
echo "NOTE: Copy backups off-host for protection against server/disk loss."

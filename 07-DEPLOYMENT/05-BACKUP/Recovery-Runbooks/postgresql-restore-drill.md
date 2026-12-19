# PostgreSQL recovery runbook

This procedure is for a controlled recovery or restore drill. **Never point these commands at production unless a separately approved incident procedure explicitly calls for it.** A restore into an existing database can overwrite or conflict with data.

## 1. Select and verify a backup

Use a backup from a protected location. Set its absolute path and verify its companion checksum file:

```bash
export BACKUP_FILE='/secure/backups/tropical-postgres-YYYYMMDDTHHMMSSZ-PID.dump'
test -s "$BACKUP_FILE"
sha256sum --check "$BACKUP_FILE.sha256"
pg_restore --list "$BACKUP_FILE" >/dev/null
```

If checksum or archive-list verification fails, stop and select another backup. Do not attempt to repair or promote the suspect file.

## 2. Create an isolated restore target

Use an administrative connection string scoped to the intended PostgreSQL instance. Create a uniquely named, empty test database. Confirm the target host/database before continuing.

```bash
export ADMIN_DATABASE_URL='postgresql://ADMIN:SECRET@DB_HOST:5432/postgres'
export RESTORE_DB='tropical_restore_drill'
createdb --maintenance-db="$ADMIN_DATABASE_URL" "$RESTORE_DB"
```

Construct a separate `RESTORE_TEST_DATABASE_URL` with the same host but the newly created database name, supplied securely through environment variables or a protected secret manager. Avoid placing credentials directly in shell history.

## 3. Restore

```bash
pg_restore --exit-on-error --no-owner --no-acl \
  --dbname="$RESTORE_TEST_DATABASE_URL" "$BACKUP_FILE"
```

The command exits on the first restore error. If it fails, preserve logs for investigation and do not treat the target as recovered.

## 4. Verify restored contents

Check that expected core tables exist:

```bash
psql "$RESTORE_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -Atc \
  "SELECT to_regclass('public.stores'),
          to_regclass('public.orders'),
          to_regclass('public.users'),
          to_regclass('public.store_catalogs');"
```

Each expected table should resolve to its table name rather than a null value. Then run the application's approved smoke tests against this isolated target and verify relevant row counts/business data with an authorized operator. A successful `pg_restore` alone is not proof of application-level recovery.

## 5. Cleanup and record the drill

After tests and evidence capture, remove only the explicitly named drill database:

```bash
dropdb --maintenance-db="$ADMIN_DATABASE_URL" "$RESTORE_DB"
```

Record backup timestamp, checksum result, restore duration, verification outcome, and any issues. Retain the evidence according to the organization's operational policy.

## Production incident cautions

- Stop writes or coordinate a maintenance window before an approved production restore.
- Confirm database host, database name, backup timestamp, and checksum with a second authorized person.
- Take a fresh backup of the current production state before destructive recovery when feasible.
- Restore to a new database first where practical; switch application configuration only after validation.
- Never commit connection strings, credentials, backup files, or customer data to Git.

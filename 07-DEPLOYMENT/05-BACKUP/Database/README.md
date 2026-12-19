# PostgreSQL backup and recovery

This repository includes `pg-backup.sh` for creating a validated PostgreSQL custom-format dump. It does not configure a host scheduler by itself; install the schedule in the hosting control panel or cron after deployment.

## Requirements

- PostgreSQL client tools (`pg_dump`, `pg_restore`) compatible with the database server.
- `flock` (provided by util-linux on common Linux VPS distributions) for crash-safe single-run locking.
- `DATABASE_URL` supplied as a secret environment variable (never put credentials in this repository or a world-readable crontab).
- A backup directory writable only by the application/operations account. The script sets a restrictive `umask 077` and enforces directory mode `0700`; existing destination directories are tightened as well.

## Manual backup

```bash
export DATABASE_URL='postgresql://APP_USER:SECRET@DB_HOST:5432/DB_NAME'
bash 07-DEPLOYMENT/05-BACKUP/Database/pg-backup.sh /var/backups/tropical/postgres 14
```

The script creates a timestamped custom-format dump (including a per-run suffix to avoid same-second filename collisions), validates its archive index with `pg_restore --list`, verifies a staged SHA-256 checksum before promoting the dump and checksum files, and retains dumps for the requested number of days (default: 14). A `flock` lock file prevents concurrent runs; the kernel releases the lock automatically when the process exits, including after an abrupt termination. Failed or incomplete dump files are not promoted to final backups.

## systemd timer example (VPS)

Example service and timer units are provided alongside this README:

- `tropical-db-backup.service.example`
- `tropical-db-backup.timer.example`

On a systemd VPS, adapt their absolute paths and the `tropical` service account, then install them as `/etc/systemd/system/tropical-db-backup.service` and `/etc/systemd/system/tropical-db-backup.timer`. Create `/etc/tropical-modern/backup.env` containing only the protected `DATABASE_URL` variable, owned by root and mode `0600`. Ensure the backup directory is writable by the service account. Then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now tropical-db-backup.timer
sudo systemctl start tropical-db-backup.service   # initial manual run
systemctl list-timers tropical-db-backup.timer
journalctl -u tropical-db-backup.service
```

The timer uses persistent scheduling and a randomized delay. Validate the first backup and its checksum, then configure an off-host copy and failure/age alerts separately. The example is not installed automatically by the application deployment.

## Daily schedule example

After confirming the host supports cron and the command paths, schedule the script daily (example: 02:15 server time):

```cron
15 2 * * * /bin/bash /opt/tropical-modern/07-DEPLOYMENT/05-BACKUP/Database/pg-backup.sh /var/backups/tropical/postgres 14 >> /var/log/tropical-db-backup.log 2>&1
```

Use the hosting panel's scheduler if cron access is unavailable. The exact schedule and absolute paths must be adapted to the provider.

## Restore drill

Restore into a separate empty test database—not over production—using a recent backup:

```bash
createdb --maintenance-db="$ADMIN_DATABASE_URL" tropical_restore_test
pg_restore --exit-on-error --no-owner --no-acl --dbname="$RESTORE_TEST_DATABASE_URL" /path/to/tropical-postgres-YYYYMMDDTHHMMSSZ.dump
```

Then verify expected tables and perform a safe application smoke test against the test database. Remove the test database after the drill. Keep production credentials and the restore target in protected environment variables.

## Production safeguards

- A local backup on the same host is not sufficient against host or disk loss. Copy dumps and checksum files to a separate provider/object-storage account or other off-host destination, with encryption and restricted access.
- Configure alerts for scheduler failures, backup age, and low disk space; the shell script itself does not send notifications.
- Perform a restore drill before launch and periodically thereafter.
- This script covers PostgreSQL data only; separately back up uploaded media/assets if the deployed app stores any.
- Backup cadence and retention must meet the business's recovery-point and recovery-time needs; daily/14-day is only a starting example.

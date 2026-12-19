# Database Backup Restore Drill

This runbook verifies that PostgreSQL backups are usable and that the team can recover the shop system. A successful backup job alone is not proof of recoverability.

## Safety rules

- Perform drills against an isolated, disposable PostgreSQL database or a dedicated recovery host.
- Never restore a drill backup over the production database.
- Restrict backup files and restored data to authorized operators; they contain store and customer data.
- Do not paste credentials, connection strings, customer records, or backup contents into tickets or chat.
- Coordinate any production recovery with the incident-response owner and follow the incident runbook.

## Preconditions

- [ ] Operator has authorized access to the backup host and PostgreSQL.
- [ ] A recent backup artifact is available from the configured backup location.
- [ ] The artifact's SHA-256 checksum file is available and verifies successfully.
- [ ] PostgreSQL restore target is isolated, with compatible major version/extensions.
- [ ] Record the drill date, operator, backup timestamp, source commit/release, and recovery target (without secrets).

## Drill procedure

1. Select the most recent completed backup. If testing point-in-time recovery, document the intended recovery point and verify that the required WAL/archive chain is available; the standard pg_dump artifact alone does not provide PITR.
2. Verify the checksum against the artifact before using it.
3. Inspect the archive table of contents with pg_restore --list. Stop if the archive is invalid or unexpectedly empty.
4. Create a fresh isolated database and restore the archive into it using the approved PostgreSQL role and restore procedure. Do not use production connection settings.
5. Run schema and data checks:
   - expected application tables and migrations are present;
   - owner/store/manager relationships can be queried;
   - sample orders and order items have coherent references and totals;
   - timestamps and important configuration values are plausible;
   - no restore errors or unresolved dependencies occurred.
6. Run the application's database smoke/integration checks against the restored database where practical. Do not create real customer communications or external side effects.
7. Measure elapsed restore and validation time. Compare against the recovery time objective (RTO) approved by the business.
8. Securely dispose of the isolated restored database and temporary files according to the data-handling policy.
9. Record results, evidence locations, issues, and corrective actions. Keep evidence free of secrets and customer-identifying data.

## Pass criteria

- Checksum matches and archive listing succeeds.
- Restore completes without errors.
- Required schema and representative integrity checks pass.
- Application DB smoke checks pass, if configured for the drill.
- Measured recovery time meets the approved RTO.
- Temporary restored data is removed securely and the drill record is completed.

A failed criterion is a failed drill. Open a remediation item, fix the backup/restore process, and repeat the drill. Do not claim recoverability until a restore has been demonstrated.

## Drill record

- Date/time (UTC):
- Operator:
- Backup artifact timestamp:
- Checksum result:
- Restore duration:
- Validation results:
- RTO target / actual:
- Temporary data disposal confirmed:
- Issues and remediation owner:
- Overall result (PASS/FAIL):

## Suggested cadence

Run a restore drill before the first production launch, after material database/backup changes, and at least quarterly. The operator should also periodically verify backup storage access, retention, and alerting.
# Production incident response

This is an operator checklist for the Tropical Modern in-store POS. Keep provider credentials and production secrets out of incident notes and chat.

## First response

1. Record the UTC start time, affected URL/store(s), symptoms, and the current release commit.
2. Check the provider's service status, API process/restart logs, reverse-proxy logs, PostgreSQL availability, disk space, and recent deploys.
3. If order creation or totals are uncertain, pause order intake at the affected store and verify persisted orders directly through the authorized application workflow. Do not ask staff to repeatedly submit an uncertain order.
4. Preserve logs and evidence before restarting or changing infrastructure. Avoid including customer phone numbers, passwords, JWTs, or database connection strings.

## API outage or failed release

1. Confirm whether the failure is frontend, API, database, DNS, or TLS-related using public `/health` and provider monitoring.
2. Roll back frontend assets and API code to the last known-good release where compatible.
3. Check whether the failed release applied a database migration. Do not blindly roll back schema changes; prefer a reviewed forward fix if schema compatibility is uncertain.
4. Verify owner and manager sign-in, store scope, catalog loading, order submission, and order status workflow after recovery.

## Suspected credential compromise

1. Restrict affected account or service access immediately.
2. Rotate the compromised secret (JWT signing secret, database password, or owner credentials) through the provider's secret manager; never commit the replacement.
3. Revoke active sessions using the account/session controls or a reviewed operational procedure.
4. Inspect authentication and provider audit logs for suspicious activity, preserve evidence, and document the scope.
5. Restore least-privilege permissions before returning to normal operations.

## Backup failure or data recovery

1. Treat a missing, stale, checksum-invalid, or unvalidated backup as an incident; alert the responsible operator.
2. Do not overwrite the production database during a recovery test.
3. Select a verified backup and restore it into a separate test database first. Confirm the schema and representative order data before authorizing a production restore.
4. For production recovery, obtain explicit owner/operator approval, record the chosen recovery point and expected data loss window, and follow the provider's database recovery process.
5. After recovery, verify persisted orders, manager/store scoping, and application health; then create a fresh backup and confirm off-host copy.

## Closure

- Record start/end times, root cause, impacted stores, recovery actions, and any estimated data loss.
- Confirm alerts have returned to normal and a fresh backup is validated.
- Create follow-up work for prevention; do not include sensitive customer data or secrets in the report.

# Monitoring and alerting runbook

Monitoring must be configured in the hosting provider or an external monitoring service; this repository only documents the expected signals.

## Required signals

| Signal | Suggested alert condition | Operator response |
|---|---|---|
| Public HTTPS readiness endpoint (`/health/ready`) | Consecutive probe failures (for example, 3 checks) | Inspect DNS, TLS, reverse proxy, API process, PostgreSQL connectivity and provider status |
| API process | Unexpected exit/restart loop | Inspect service logs and last deployment; rollback if release-related |
| PostgreSQL connectivity | API cannot connect or health check fails | Check database status, networking, credentials rotation, connection saturation |
| Disk capacity | Usage reaches 80% warning / 90% critical | Inspect logs, backups and database growth; expand capacity or safely prune retention-managed files |
| Backup freshness | No validated backup within the configured RPO | Inspect scheduled job logs, storage quota and off-host transfer; run a controlled backup |
| Backup integrity | Checksum or archive validation failure | Quarantine invalid artifact, alert operator and create a fresh backup |
| TLS certificate | Expiry approaching (30 days warning / 7 days critical) | Verify automated renewal and certificate chain; renew and validate HTTPS |
| Authentication abuse | Elevated rate-limited login attempts | Inspect audit/security logs, assess abuse and rotate credentials if compromise is suspected |

Tune thresholds to the actual provider, service scale, and recovery objectives. Avoid noisy alerts and ensure every critical alert has a named responder.

## Privacy-safe observability

- Never log passwords, authorization headers, JWTs, database URLs, or secret values.
- Avoid logging customer phone numbers or names; use order IDs and correlation IDs where possible.
- Restrict log access to authorized operators and define retention.
- Ensure timestamps are consistent (UTC recommended) and logs include service/release identifiers.
- Test alert delivery before go-live and periodically thereafter.

## Routine checks

- Daily: confirm service and backup freshness dashboards; review critical alerts.
- Weekly: inspect backup integrity and storage capacity trends.
- Monthly: verify TLS renewal, alert routing, access permissions, and restore-drill schedule.
- After releases: inspect errors/restarts and perform release smoke acceptance.


## Health endpoint semantics

- `/health/live` is a process liveness probe; it does not depend on PostgreSQL.
- `/health/ready` checks PostgreSQL connectivity when database persistence is configured and returns HTTP 503 when that dependency is unavailable. Use it for load-balancer readiness and deployment smoke checks.
- `/health` remains a lightweight compatibility endpoint. Production preflight still requires PostgreSQL; an in-memory ready response is only suitable for development/test use.

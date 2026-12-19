# Release checklist

Use this checklist for every release of the in-store POS. A release is not production-approved solely because CI is green.

## Before release

- [ ] Identify release commit and compare changes with the currently deployed commit.
- [ ] Review security-sensitive changes (authentication, authorization/store scope, customer data, orders, payments, secrets, database migrations).
- [ ] Confirm CI checks passed for the exact release commit.
- [ ] Review migration forward-compatibility and rollback implications; ensure a fresh verified backup exists before production migration.
- [ ] Apply migrations with `07-DEPLOYMENT/Build/apply-migrations.sh`; each migration file runs in its own transaction. A failed file is rolled back, but already completed earlier migration files remain applied.
- [ ] Confirm runtime environment variables and provider secrets are set; never store real values in Git.
- [ ] Confirm release notes and rollback target are recorded.

## Deploy

- [ ] Deploy backend and frontend using the hosting provider's controlled deployment mechanism.
- [ ] Apply reviewed migrations using the documented database role.
- [ ] Verify API process and reverse proxy status; check TLS certificate validity.
- [ ] Confirm public health endpoint and frontend route loading.

## Smoke acceptance

- [ ] Manager sign-in succeeds; customer account creation/login is not present.
- [ ] Manager is limited to assigned store(s); cross-store data is not exposed.
- [ ] Catalog and price list load as expected.
- [ ] Create one controlled test order; verify it is persisted once and totals/items are correct.
- [ ] Advance order status through the supported workflow and verify pickup view.
- [ ] Verify customers can place kiosk/QR orders without an account, but a valid phone number is required at checkout and is saved for customer-club membership and pickup-ready contact; do not use real customer data for test orders.
- [ ] Verify reports for the test transaction and remove/void the test data through approved application procedures.
- [ ] Confirm backup job, off-host copy, alerting, and logs have no new errors.
- [ ] Confirm a recent restore drill passed and recovery time is within the business-approved RTO; see [Database Backup Restore Drill](./DATABASE-RESTORE-DRILL.md).
- [ ] Verify sales report totals against a controlled sample that includes more than 100 orders when available, ensuring reports are not constrained by order-list pagination.

## Rollback and sign-off

- [ ] If critical acceptance fails, pause order intake as appropriate and roll back app code to the last known-good commit.
- [ ] Do not reverse database migrations without a reviewed recovery plan.
- [ ] Record outcome, deployed commit, operator, time, test evidence, and any follow-up items.
- [ ] Obtain explicit business owner sign-off before declaring the release live.

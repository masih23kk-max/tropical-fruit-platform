# Security and privacy operations

This application is an in-store order intake system. Customer accounts are not required. Customer name and phone number are collected only when the store needs them for order pickup or its customer club.

## Data handling rules

- Collect only customer contact details that are necessary for the order or explicitly opted-in customer-club use.
- Do not ask staff to enter payment-card numbers, passwords, government identifiers, or sensitive personal information in order notes.
- Treat customer name, phone, order contents, and order history as confidential store data.
- Restrict manager access to the manager's assigned store; owner-level access should be limited to authorized platform operators.
- Use HTTPS for all browser traffic and TLS with certificate verification for remote PostgreSQL connections.
- Keep production secrets out of source control, frontend environment variables, build artifacts, support screenshots, and logs.
- Avoid logging request bodies or customer phone numbers. If an incident requires diagnostic data, redact customer identifiers before sharing.
- Use separate least-privilege database credentials for the API and operations/admin access.

## Retention and customer-club governance

The business owner must establish and document a retention period for order records and customer-club contact details before launch. The period should reflect the store's legal, accounting, and operational obligations in its operating jurisdiction.

- Customer-club enrollment should be transparent and voluntary; staff should explain the purpose of retaining contact details.
- Define a process for correcting inaccurate customer contact details and handling deletion or opt-out requests where applicable.
- Do not use order history for unrelated marketing without an appropriate legal basis and customer notice/consent where required.
- Review inactive customer-club records periodically and remove or anonymize records when retention is no longer justified, while preserving records required for accounting or legal purposes.
- Restrict exports and reports to authorized roles; protect downloaded files and delete them after their approved use.

## Incident response checklist

1. Restrict or disable the affected account/session and preserve relevant security logs.
2. Rotate any potentially exposed application, database, or signing secrets; revoke sessions as appropriate.
3. Identify the affected stores, data types, and time window. Avoid copying unnecessary customer data into incident notes.
4. Preserve a clean backup and verify recovery capability before applying destructive remediation.
5. Notify the responsible business owner and follow applicable legal/regulatory notification requirements and timelines.
6. Record the root cause, corrective actions, and a follow-up review to prevent recurrence.

## Pre-launch owner decisions

- [ ] Define customer-club purpose, enrollment notice, and opt-out process.
- [ ] Approve retention period for order and customer-club data.
- [ ] Identify the responsible privacy/security contact.
- [ ] Define who may access customer reports and export data.
- [ ] Confirm applicable privacy and accounting obligations with qualified local guidance.
- [ ] Verify backups are encrypted at rest and access-controlled, including off-host copies.

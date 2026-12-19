# Customer data privacy and retention

This document is an operational baseline for the in-store ordering system, not legal advice. The business owner must adapt it to applicable local law and publish a customer-facing notice before production use.

## Data minimization

- Customer accounts and customer login are not part of this POS. Authentication is for authorized managers/owners only.
- Collect a customer's name and phone number only when needed for loyalty or order pickup/identification.
- Keep customer details optional for orders where the workflow does not require them.
- Do not collect sensitive personal data, payment-card details, or unrelated profile fields in POS notes.
- Use synthetic customer data for demos, QA, and release smoke tests.

## Access and handling

- Restrict customer information to staff roles with a legitimate operational need and store scope.
- Do not expose customer name/phone in public order displays, URLs, analytics, or verbose application logs.
- Avoid exporting customer lists unless the owner has authorized the task and secured the destination.
- Use TLS in transit and restrict database/backup access to authorized operators.
- Never put real customer data, credentials, or production dumps in GitHub issues, commits, CI artifacts, or chat.

## Retention and deletion

- The business owner must define retention periods for customer contact data, orders, loyalty records, audit logs, and backups based on legal/accounting obligations and business purpose.
- Keep customer contact data only as long as needed for pickup/loyalty purposes; remove or anonymize it when the purpose ends and no retention obligation applies.
- Order records may need separate retention for accounting or operational requirements; deleting contact fields need not mean deleting transaction records.
- Backup retention is governed by the configured backup policy. Explain that deleted data may persist in encrypted/restricted backups until their scheduled expiry.
- Establish a documented process to handle customer requests for access, correction, or deletion where applicable.

## Production readiness review

- [ ] Customer-facing privacy notice is approved and accessible.
- [ ] Required data fields are minimal and optionality is verified in the POS.
- [ ] Role/store access controls have been acceptance-tested.
- [ ] Logging and reports are reviewed for unnecessary personal data.
- [ ] Retention periods and deletion/anonymization workflow are approved by the business owner.
- [ ] Staff are instructed not to share customer data outside authorized channels.

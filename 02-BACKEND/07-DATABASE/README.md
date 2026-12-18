# PostgreSQL persistence

The API uses PostgreSQL when `DATABASE_URL` is set. Otherwise, it deliberately uses in-memory Maps for local integration tests and lightweight development. The in-memory mode is not durable and must not be used for production data.

## Provisioning

1. Create a PostgreSQL database and a dedicated application role with least-privilege access.
2. Configure `DATABASE_URL` in the deployment environment (do not commit credentials).
3. Set `DATABASE_SSL=true` when the provider requires TLS. The adapter verifies the server certificate.
4. Apply `001-initial-schema.sql` once to the database using your migration process or `psql`.
5. Deploy the API and verify `GET /health`, then exercise store creation and order creation with valid JWTs.
6. Back up the database and test restore procedures before production use.

## Tables

- `stores`: store identity, unique slug, active state and creation timestamp.
- `orders`: indexed store/status/date fields plus the order snapshot in JSONB. Prices and totals are integer IRR.

The adapter uses parameterized SQL for values. Schema changes should be added as new numbered migrations; do not edit an already-applied migration in a live environment.

## Environment variables

- `DATABASE_URL`: PostgreSQL connection string; enables durable persistence.
- `DATABASE_SSL`: set to `true` for TLS with certificate verification.
- `DB_POOL_MAX`: pool size (default 10).

# PostgreSQL persistence

The API uses PostgreSQL when `DATABASE_URL` is set. Otherwise, it deliberately uses in-memory Maps for local integration tests and lightweight development. The in-memory mode is not durable and must not be used for production data.

## Provisioning

1. Create a PostgreSQL database and a dedicated application role with least-privilege access.
2. Configure `DATABASE_URL` in the deployment environment (do not commit credentials).
3. Set `DATABASE_SSL=true` when the provider requires TLS. The adapter verifies the server certificate.
4. Apply all four SQL migrations in deterministic order from the repository root with `bash 07-DEPLOYMENT/Build/apply-migrations.sh`; this requires `psql` and uses `ON_ERROR_STOP` to stop on the first SQL error.
5. Deploy the API and verify `GET /health`, then exercise store creation and order creation with valid JWTs.
6. Back up the database and test restore procedures before production use.

## Tables

- `stores`: store identity, unique slug, active state and creation timestamp.
- `orders`: indexed store/status/date fields plus the order snapshot in JSONB. Prices and totals are integer IRR.
- `store_catalogs`: one JSONB catalog per store, with configurable item names, IRR prices, active/inactive state, and an update timestamp.

The adapter uses parameterized SQL for values. Schema changes should be added as new numbered migrations; do not edit an already-applied migration in a live environment.

## Environment variables

- `DATABASE_URL`: PostgreSQL connection string; enables durable persistence.
- `DATABASE_SSL`: set to `true` for TLS with certificate verification.
- `DB_POOL_MAX`: pool size (default 10).

Store managers retrieve their own catalog via `GET /api/v1/stores/:storeId/catalog` and manage names, prices, and availability via `PUT /api/v1/stores/:storeId/catalog/prices`. The API restricts edits to the authenticated manager's own store, validates names and positive integer IRR amounts, and rejects orders that contain inactive items.

## Admin authentication

Migrations `002-auth-users.sql` and `003-auth-version.sql` create admin accounts and the token-version field; `004-store-catalog.sql` enables per-store catalog persistence. Apply in numeric order.

Create the first owner account once, using secrets injected into the environment (do not commit credentials):

```sh
BOOTSTRAP_OWNER_EMAIL=owner@example.com BOOTSTRAP_OWNER_PASSWORD='use-a-long-unique-password' npm run bootstrap:owner
```

Passwords must be at least 12 characters. Passwords are stored as scrypt hashes with random salts. Bootstrap refuses to overwrite an existing account. Admin login is `POST /api/v1/auth/login` with JSON `{ "email": "...", "password": "..." }`; the response contains an 8-hour HS256 bearer token. Login is rate-limited. Store-admin accounts should be created by a controlled administrative provisioning process and must have a valid `store_id`.

Password rotation for an authenticated admin is available through `POST /api/v1/auth/password` with `currentPassword` and `newPassword`. It validates the current password, stores a new scrypt hash and salt, increments the token version to revoke existing sessions, and returns a replacement access token. Owner admins can list store admins via `GET /api/v1/stores/:storeId/admins` and activate/deactivate an account via `PATCH /api/v1/admins/:userId/active`. Deactivation increments token version and immediately invalidates existing tokens.

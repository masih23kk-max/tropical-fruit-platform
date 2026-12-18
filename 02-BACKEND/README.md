# Tropical Modern API

Node.js 20+ REST API for the in-store fruit arrangement POS, store administration, customer club summaries, and order workflow.

## Run locally

```sh
cd 02-BACKEND
npm install
cp .env.example .env
# Edit .env first, then export its values into this shell:
set -a; source .env; set +a
npm run dev
```

Health check: `GET /health`

## PostgreSQL and owner setup

Each store can maintain its own catalog names, IRR prices, and availability flags using migration `004-store-catalog.sql`. New stores inherit the default catalog until their catalog is customized.

The API uses PostgreSQL when `DATABASE_URL` is set. Without it, stores/orders use in-memory storage for local tests and development only (data resets on restart). For persistent setup:

1. Create a PostgreSQL database and application role.
2. Set `DATABASE_URL` and, when needed, `DATABASE_SSL=true` in the environment.
3. From the repository root, apply the migrations in order using `bash 07-DEPLOYMENT/Build/apply-migrations.sh` (requires `psql`; stops on the first SQL error).
4. Set `BOOTSTRAP_OWNER_EMAIL` and `BOOTSTRAP_OWNER_PASSWORD` as environment secrets and run `npm run bootstrap:owner` once. The password must be at least 12 characters. Bootstrap will not overwrite an existing account.
5. Set a random `JWT_SECRET` of at least 32 characters and configure `CORS_ORIGIN` to the trusted frontend origin(s).

Never commit database credentials, bootstrap credentials, or production secrets.

## API endpoints

All API endpoints are under `/api/v1`.

- `GET /catalog` — public default catalog for reference.
- `GET /stores/:storeId/catalog` — authenticated store-scoped catalog and current IRR prices.
- `PUT /stores/:storeId/catalog/prices` — store manager updates names, IRR prices, and active/inactive flags for their own catalog; inactive items are excluded from order intake and totals are recalculated server-side.
- `POST /auth/login` — rate-limited admin login; returns an 8-hour bearer token.
- `POST /auth/password` — authenticated admin password rotation.
- `GET /stores`, `POST /stores` — owner-admin store registry.
- `GET /stores/:storeId/admins`, `POST /stores/:storeId/admins` — owner-only store manager provisioning and listing.
- `PATCH /admins/:userId/active` — owner-only activation/deactivation; revokes active sessions.
- `GET /stores/:storeId/orders` — owner or assigned store-admin order queue.
- `GET /stores/:storeId/customers` — store-scoped customer club summary, grouped by phone.
- `GET /stores/:storeId/reports/sales` — store-scoped sales report; cancelled orders excluded from revenue.
- `POST /orders` — in-store POS order submission; customer name/phone are captured for club and pickup, with no customer login account.
- `PATCH /orders/:orderId/status` — authenticated order workflow transition with store scope.

## Security and operations

Helmet security headers, API rate limiting, login-specific throttling, JWT role/scope checks, server-side pricing, parameterized SQL, and compare-and-set order status persistence are implemented. Configure explicit CORS origins, database TLS, secrets, backups, monitoring and restore verification before production deployment.

## Tests

```sh
npm test
```

The backend test suite runs with Node's built-in test runner.

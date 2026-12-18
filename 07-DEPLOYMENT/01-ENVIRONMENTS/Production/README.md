# Production Deployment Runbook

This runbook deploys the current in-store POS and store-admin application. Customers do not sign in; customer name and phone are collected on orders for the store's customer club and pickup workflow.

## Production prerequisites

- Node.js 20 or newer and npm.
- PostgreSQL with a dedicated application role and database.
- A TLS-terminating reverse proxy or hosting platform.
- A trusted frontend origin and a separate backend origin only if you choose not to proxy the API under the frontend origin.
- Secure secret storage for database credentials, JWT signing key, and one-time owner bootstrap credentials.

## Configure the API

1. Install backend dependencies from the repository root:

   `npm --prefix 02-BACKEND ci`

   If the backend does not have a committed lockfile, use `npm --prefix 02-BACKEND install` instead.

2. Set deployment environment variables in the hosting platform (do not commit them):

   - `NODE_ENV=production`
   - `PORT` to the platform's assigned port (commonly 4000 locally).
   - `DATABASE_URL` to the PostgreSQL connection string.
   - `DATABASE_SSL=true` when the database requires TLS; retain certificate verification.
   - `DB_POOL_MAX` according to the database's connection capacity.
   - `JWT_SECRET` to a cryptographically random secret with at least 32 characters.
   - `CORS_ORIGIN` to the exact browser origin(s), without wildcard access.
   - `BOOTSTRAP_OWNER_EMAIL` and `BOOTSTRAP_OWNER_PASSWORD` only for the one-time initial owner provisioning.

3. Apply SQL migrations in order, from the repository root:

   ```sh
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f 02-BACKEND/07-DATABASE/001-initial-schema.sql
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f 02-BACKEND/07-DATABASE/002-auth-users.sql
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f 02-BACKEND/07-DATABASE/003-auth-version.sql
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f 02-BACKEND/07-DATABASE/004-store-catalog.sql
   ```

4. Provision the first owner exactly once:

   ```sh
   npm --prefix 02-BACKEND run bootstrap:owner
   ```

   The bootstrap script does not overwrite an existing account. Remove the bootstrap password from the deployment environment after provisioning.

5. Run the backend test suite before release:

   ```sh
   npm --prefix 02-BACKEND test
   ```

6. Start the API using the platform's process manager:

   ```sh
   npm --prefix 02-BACKEND start
   ```

   Configure the process manager to restart on failure and forward logs to the platform logging service.

## Build and serve the frontend

1. Install frontend dependencies:

   ```sh
   npm --prefix 01-FRONTEND ci
   ```

   If there is no frontend lockfile, use `npm --prefix 01-FRONTEND install`.

2. Build the production assets:

   ```sh
   npm --prefix 01-FRONTEND run build
   ```

   Publish the generated `01-FRONTEND/dist` directory through the static hosting service or reverse proxy.

3. Preferred topology: serve the frontend and proxy `/api` to the backend under the same public origin. In this setup the production default API base is same-origin.

   If the API is hosted on a different origin, set `VITE_API_BASE_URL` at frontend build time to the public API origin and set backend `CORS_ORIGIN` to the exact frontend origin. Rebuild after changing Vite environment variables.

## Release verification checklist

- [ ] HTTPS works for the frontend and API; HTTP redirects to HTTPS.
- [ ] `GET /health` responds successfully through the public proxy.
- [ ] Owner can sign in; no customer account or customer login is enabled in the POS flow.
- [ ] Owner can create a store and provision its store manager.
- [ ] Store manager can load their store-scoped catalog, edit item names and IRR prices, toggle availability, and submit an in-store order.
- [ ] Orders containing deactivated catalog items are rejected by the API.
- [ ] Order totals match server-calculated IRR prices.
- [ ] Store manager sees only orders and customer club summaries belonging to their store.
- [ ] Order status changes follow the permitted workflow.
- [ ] Database persistence survives an API restart.
- [ ] CORS rejects untrusted origins; secrets are absent from client assets and repository.
- [ ] Backup and restore have been tested, not merely configured.

## Backup, rollback, and operations

- Configure scheduled PostgreSQL backups and retention according to business requirements.
- Perform periodic restore drills into a separate database and verify order records.
- Keep the previous frontend build and backend release available for rollback.
- Before a rollback, assess whether the release applied a database migration; database changes may require a compatible forward fix rather than reverting SQL.
- Monitor API availability, process restarts, database connection saturation, failed authentication rates, and backup completion.
- Configure alerting and operational ownership in the hosting platform; this repository currently does not provide a production container/orchestration stack.

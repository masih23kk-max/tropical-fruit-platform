# Production Deployment Runbook

This runbook deploys the current in-store POS and store-admin application. Customers do not sign in; customer name and phone are collected on orders for the store's customer club and pickup workflow.

## Production prerequisites

- Node.js 20 or newer and npm for the API, or a host that runs Node.js applications.
- PostgreSQL with a dedicated application role and database (a managed PostgreSQL service or host-provided PostgreSQL).
- A TLS-terminating reverse proxy or hosting platform with HTTPS.
- A trusted frontend origin and a separate backend origin only if you choose not to proxy the API under the frontend origin.
- Secure secret storage for database credentials, JWT signing key, and one-time owner bootstrap credentials.
- Persistent storage: the API must not be deployed with in-memory storage as the production database. Without `DATABASE_URL`, orders and stores are ephemeral and manager authentication is unavailable.

## Recommended deployment topology

Preferred: host the Vite frontend as static files and run the Express API as a Node.js service. Route the same domain's `/api` path to the API service and serve `/health` from the API through the reverse proxy. This keeps browser CORS configuration simple. If the hosting package only supports static files/PHP and cannot run Node.js, it cannot host this API by itself; a separate Node-capable service is required.

A starter Nginx configuration is available at `07-DEPLOYMENT/Server/nginx-tropical.example.conf`. Replace the `DOMAIN` and certificate paths, provision the HTTPS certificate first, review the security headers, and verify the configuration with `nginx -t` before enabling it. The example expects the frontend assets at `/var/www/tropical-modern/dist` and the API bound privately at `127.0.0.1:4000`; adapt those paths and addresses to the selected host.

## Configure the API

1. Install backend dependencies from the repository root:

   `npm --prefix 02-BACKEND install`

   (There is currently no committed backend lockfile.)

2. Set deployment environment variables in the hosting platform (do not commit them):

   - `NODE_ENV=production`
   - `PORT` to the platform's assigned port (commonly 4000 locally).
   - `DATABASE_URL` to the PostgreSQL connection string.
   - `DATABASE_SSL=true` when the database requires TLS; retain certificate verification. Set `DATABASE_SSL_CA_FILE` to a readable provider CA bundle path when the database uses a private CA; the application and preflight verify the server certificate.
   - `DB_POOL_MAX` according to the database's connection capacity.
   - `JWT_SECRET` to a cryptographically random secret with at least 32 characters.
   - `CORS_ORIGIN` to the exact browser origin(s), without wildcard access.
   - `BOOTSTRAP_OWNER_EMAIL` and `BOOTSTRAP_OWNER_PASSWORD` only for the one-time initial owner provisioning.

3. Apply SQL migrations in deterministic order from the repository root:

   ```sh
   bash 07-DEPLOYMENT/Build/apply-migrations.sh
   ```

   The script requires `psql`, applies the four numbered migrations, and stops immediately if a SQL statement fails.

4. Provision the first owner exactly once:

   ```sh
   npm --prefix 02-BACKEND run bootstrap:owner
   ```

   The bootstrap script does not overwrite an existing account. Remove the bootstrap password from the deployment environment after provisioning.

5. Run the backend test suite before release:

   ```sh
   npm --prefix 02-BACKEND test
   ```

6. Run the production preflight after dependencies are installed and migrations are applied:

   ```sh
   bash 07-DEPLOYMENT/Build/production-preflight.sh
   ```

   It checks Node.js version, required environment settings, PostgreSQL connectivity, and the expected migrated tables without printing secret values.

7. Start the API using the platform's process manager:

   ```sh
   npm --prefix 02-BACKEND start
   ```

   Configure the process manager to restart on failure and forward logs to the platform logging service.

For a VPS using systemd, adapt `07-DEPLOYMENT/Server/tropical-modern-api.service.example`, place the API environment values in `/etc/tropical-modern/api.env` with restrictive permissions (for example, mode `0600`), then install the unit and use `systemctl daemon-reload`, `systemctl enable --now tropical-modern-api`, and `journalctl -u tropical-modern-api` to operate and inspect it. Adjust the Node executable path to the host's installed Node.js 20+ binary.

## Build and serve the frontend

1. Install frontend dependencies:

   ```sh
   npm --prefix 01-FRONTEND install
   ```

   (There is currently no committed frontend lockfile.)

2. Build the production assets:

   ```sh
   npm --prefix 01-FRONTEND run build
   ```

   Publish the generated `01-FRONTEND/dist` directory through the static hosting service or reverse proxy.

3. For the recommended same-origin proxy setup, no public API URL is needed in the frontend build; the API is routed under `/api`.

   If the API is hosted on a different origin, set `VITE_API_BASE_URL` at frontend build time to the public API origin and set backend `CORS_ORIGIN` to the exact frontend origin. Rebuild after changing Vite environment variables.

## Go-live gate (complete with the hosting provider)

Do not announce production readiness until each item has an owner and evidence:

- [ ] Hosting plan supports Node.js 20+ process execution and PostgreSQL connectivity; verify resource limits and restart behavior.
- [ ] Production database is provisioned with a dedicated least-privilege application role; administrative credentials are not used by the API.
- [ ] DNS records are set and resolved from outside the provider network.
- [ ] TLS certificate chain is valid for the chosen domain; renewal is automated and tested.
- [ ] Production secrets are injected through the provider's secret manager or a root-owned environment file with restrictive permissions.
- [ ] Owner bootstrap has been performed once; the bootstrap password is removed and owner sign-in verified.
- [ ] Backup schedule is installed, an off-host copy is confirmed, and a restore drill passes.
- [ ] Monitoring/alerts cover public health endpoint, API process, database capacity, and backup freshness.
- [ ] End-to-end acceptance checks below pass on the production URL; record the release commit and rollback target.

The repository does not have access to provider credentials, DNS control, or production secrets; these gates require the hosting/domain owner to provision and validate those resources.

## Release verification checklist

- [ ] Domain DNS points to the host and HTTPS certificate is active; HTTP redirects to HTTPS.
- [ ] `GET /health` responds successfully through the public proxy.
- [ ] Owner can sign in; no customer account or customer login is enabled in the POS flow.
- [ ] Owner can create a store and provision its store manager.
- [ ] Store manager can load their store-scoped catalog, edit item names and IRR prices, toggle availability, and submit an in-store order.
- [ ] Orders containing deactivated catalog items are rejected by the API.
- [ ] Order totals match server-calculated IRR prices.
- [ ] Store manager sees only orders and customer club summaries belonging to their store.
- [ ] Scan the store's customer-order QR code from a phone on the public domain/LAN address; verify the customer can submit an anonymous order using phone only and the order appears in that store's manager panel.
- [ ] Open the kiosk QR route on the store device; verify it displays the kiosk mode label and submits orders to the same store-scoped queue.
- [ ] Order status changes follow the permitted workflow.
- [ ] Database persistence survives an API restart.
- [ ] CORS rejects untrusted origins; secrets are absent from client assets and repository.
- [ ] Scheduled backups are configured and a restore has been tested.

## Backup, rollback, and operations

- Use `07-DEPLOYMENT/05-BACKUP/Database/pg-backup.sh` to create and validate PostgreSQL custom-format dumps. Scheduling instructions and a restore drill are documented in the adjacent backup README.
- Configure the host scheduler (cron or provider control panel) to run the backup script at the chosen cadence. The script alone does not install a scheduler.
- Copy backup files and checksums to off-host storage; local-host-only backups do not protect against host or disk loss.
- Configure alerts for backup failures, backup age, and low disk space; the script does not send notifications.
- Set retention according to business requirements (the script's default example is 14 days).
- Perform periodic restore drills into a separate database and verify order records.
- Keep the previous frontend build and backend release available for rollback.
- Before a rollback, assess whether the release applied a database migration; database changes may require a compatible forward fix rather than reverting SQL.
- Monitor API availability, process restarts, database connection saturation, failed authentication rates, and backup completion.
- Configure alerting and operational ownership in the hosting platform.

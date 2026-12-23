# Container deployment (Docker Compose)

This is an optional production deployment path for Tropical Modern. It runs PostgreSQL, the migration job, the Express API, and the static React frontend in containers. The web container proxies `/api/` and `/health` to the API, so the browser uses a same-origin API path.

## Requirements

- A Linux host with Docker Engine and the Docker Compose v2 plugin.
- A domain and an HTTPS reverse proxy/certificate on the host or provider. The Compose stack intentionally binds the web port to loopback by default; do not expose plain HTTP publicly.
- A persistent PostgreSQL volume and a separate/off-host backup destination.

## First-time setup

From the repository root on the server:

```bash
cp .env.production.example .env
chmod 600 .env
```

Edit `.env` and replace every `REPLACE_...` value. Generate two distinct URL-safe hexadecimal passwords (run `openssl rand -hex 32` twice): one for the PostgreSQL bootstrap superuser (`POSTGRES_PASSWORD`) and one for the least-privilege app/migration role (`APP_DB_PASSWORD`). The `DATABASE_URL` password must exactly match `APP_DB_PASSWORD`; the host in this URL must be `db` (the Compose service name). The initialization script creates `APP_DB_USER` and makes it owner of the application database; API and migration connections do not use the bootstrap superuser. Generate `JWT_SECRET` independently with `openssl rand -hex 32`. Set `CORS_ORIGIN` to the exact HTTPS origin, for example `https://shop.example`, with no path or trailing slash. Do not commit the real `.env` file.

**Security isolation:** the Compose API service receives only its declared runtime variables; the full `.env` file is not injected. The PostgreSQL bootstrap superuser password is not available to the API container. The application role credential is necessarily present inside the API's `DATABASE_URL` connection string, but is not separately exposed as `APP_DB_PASSWORD`.

The PostgreSQL initialization script runs only when the named data volume is initialized for the first time. If you reuse an existing volume, provision the application role and database ownership manually before deploying this Compose configuration.

Run the deployment preflight (required keys including the initial owner credentials, owner email/password format and length, placeholders, secrets length and matching, HTTPS origin, Compose syntax, and `.env` permissions):

```bash
bash 07-DEPLOYMENT/Container/preflight.sh
```

Validate configuration and build the images:

```bash
docker compose config
docker compose build
```

Start the stack:

```bash
docker compose up -d
docker compose ps
docker compose logs --tail=100 db migrate api web
```

The migration service waits for PostgreSQL health and applies the four numbered SQL files in order using the app role. The API waits until the migration job succeeds and its health check reports ready. If a migration fails, the migration job exits nonzero and the API is not started.

## Provision the first owner

Set a valid `BOOTSTRAP_OWNER_EMAIL` and a unique `BOOTSTRAP_OWNER_PASSWORD` of 12–1024 characters in the protected `.env` file, then run:

```bash
docker compose run --rm api npm run bootstrap:owner
```

Verify owner login via the site. Then remove both `BOOTSTRAP_OWNER_EMAIL` and `BOOTSTRAP_OWNER_PASSWORD` from `.env` and recreate the API container so the one-time credentials are cleared from its environment:

```bash
# Edit .env and delete the two BOOTSTRAP_OWNER_* lines first
docker compose up -d --force-recreate api
```

The bootstrap utility does not overwrite an existing owner. Rotate the bootstrap password immediately if it was exposed.

## HTTPS reverse proxy

The web container listens internally on port 80 and is bound to `127.0.0.1:8080` on the host by default. Configure the host's TLS reverse proxy to:

- terminate TLS for the domain and redirect HTTP to HTTPS;
- proxy requests to `http://127.0.0.1:8080`;
- preserve the `Host` header and set `X-Forwarded-Proto`;
- allow normal application requests and use `/health` as a readiness probe.

Do not change `FRONTEND_BIND` to `0.0.0.0` unless a firewall and TLS termination arrangement explicitly require it.

## Operations

```bash
docker compose ps
docker compose logs -f api
docker compose restart api
docker compose down
```

`docker compose down` retains the named PostgreSQL volume. **Do not** run `docker compose down -v` on a production server; it deletes the database volume.

For backups, use the PostgreSQL backup and restore runbook at `07-DEPLOYMENT/05-BACKUP/Database/README.md`. Configure a scheduler, off-host encrypted copy, backup-age/failure alerts, and a restore drill separately. Compose does not create these operational controls.

## Go-live checklist

- [ ] Real production secrets are configured in a protected `.env` file with restrictive permissions.
- [ ] API and migration connection strings use the non-superuser application role.
- [ ] Owner bootstrap was completed once and the bootstrap email/password removed from `.env` and the API container environment.
- [ ] Domain DNS and HTTPS certificate are configured and auto-renewal is verified.
- [ ] Host reverse proxy forwards the domain to loopback port 8080.
- [ ] `https://DOMAIN/health` returns success from outside the host.
- [ ] Owner and store manager workflows pass end-to-end acceptance checks.
- [ ] Scheduled encrypted off-host backups and a successful restore drill are evidenced.
- [ ] Monitoring, alerts, release commit, and rollback procedure have an operational owner.

The Compose files provide deployment automation scaffolding; they do not prove the actual provider, DNS, TLS, backups, or production acceptance tests are configured. Dependabot is configured to propose updates for npm dependencies, container base images, and GitHub Actions; review and merge update PRs after CI passes.

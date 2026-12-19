# Tropical Modern

Multi-store POS and order management for fruit arrangements. This repository contains the React web app, Node.js REST API, PostgreSQL migrations, tests, and deployment runbooks.

## Start here

**Requirements:** Node.js 20+, npm. PostgreSQL is required for persistent data and admin login; without `DATABASE_URL`, the API falls back to in-memory development storage (data is lost on restart).

### 1. Configure the API

From the repository root:

```bash
cd 02-BACKEND
npm install
cp .env.example .env
```

Edit `02-BACKEND/.env`. For a quick local start, configure a PostgreSQL database and set `DATABASE_URL`; set `JWT_SECRET` to a random string of at least 32 characters. Keep this file private and never commit real credentials.

Load the environment and start the API:

```bash
set -a
source .env
set +a
npm run dev
```

API health endpoint: http://localhost:4000/health

### 2. Start the frontend

Open another terminal at the repository root:

```bash
cd 01-FRONTEND
npm install
npm run dev
```

Open the Vite URL printed in the terminal (typically http://localhost:5173). For local frontend-to-API communication, the app uses the API's same-origin/proxy configuration; if your setup uses a separate API origin, configure `VITE_API_BASE_URL` in `01-FRONTEND/.env` before building/running.

### 3. Prepare PostgreSQL and create the owner admin

After creating the database and application role, from the repository root run migrations:

```bash
bash 07-DEPLOYMENT/Build/apply-migrations.sh
```

Set `BOOTSTRAP_OWNER_EMAIL` and `BOOTSTRAP_OWNER_PASSWORD` in the backend environment (password minimum 12 characters), then run:

```bash
cd 02-BACKEND
npm run bootstrap:owner
```

Bootstrap is intended to run once and does not overwrite an existing account. Remove the bootstrap password from the environment afterward.

### 4. Run checks and build

From the repository root:

```bash
npm --prefix 02-BACKEND test
npm --prefix 01-FRONTEND run build
```

## Repository layout

| Directory | Purpose |
| --- | --- |
| `01-FRONTEND/` | React 19 + TypeScript + Vite web/POS application |
| `02-BACKEND/` | Express API, auth, database repository, SQL migrations, owner bootstrap and tests |
| `07-DEPLOYMENT/` | Migration/preflight scripts, VPS/service/reverse-proxy examples, backup and recovery runbooks |
| `08-DOCUMENTATION/` | Architecture, API and operational/security documentation |
| `.github/workflows/` | CI workflows for backend tests and frontend build |

Only active source, executable scripts, tests, and relevant documentation are kept in the tracked tree. Secrets, local environment files, dependencies, and build output should remain untracked.

## Production installation

Read the [Production Deployment Runbook](07-DEPLOYMENT/01-ENVIRONMENTS/Production/README.md) before deploying. It covers environment variables, PostgreSQL migrations, owner provisioning, process management, HTTPS/reverse proxy, preflight checks, backup/restore and release verification.

A hosting plan must support Node.js 20+ execution and PostgreSQL connectivity. Static-only hosting alone is not sufficient for the API. Production DNS, SSL, credentials, database, backups and host setup must be provisioned and verified separately.

## Security

- Never commit `.env` files, production credentials, private keys, or customer data.
- Use a strong random `JWT_SECRET`, exact trusted `CORS_ORIGIN`, and TLS for production database connections where supported.
- Use dedicated least-privilege database credentials and configure automated off-host backups plus a restore drill.

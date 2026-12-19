# Tropical Modern

Tropical Modern is a multi-store, in-person POS and order intake system for fruit arrangements. Customers do not create accounts or sign in: staff capture customer name and phone only for pickup and the customer club. Platform accounts are limited to the owner administrator and each store's manager.

## Current application

- **Frontend:** React 19 + TypeScript + Vite admin/POS interface with a dark glassmorphism visual style.
- **API:** Node.js 20+ and Express REST API.
- **Persistence:** PostgreSQL for stores, manager accounts, store catalogs, orders, customer-club aggregates, and sales reports.
- **Security:** Admin-only bearer authentication, role/store scoping, password hashing and rotation, account deactivation/session revocation, server-calculated order totals, rate limiting, Helmet headers, and explicit CORS configuration.
- **Order workflow:** pending → preparing → ready → completed, with permitted cancellation before completion.
- **CI:** frontend TypeScript/build, backend API tests, SQL migration execution against a clean PostgreSQL service, and database-backed API smoke checks.

## Repository paths

- `01-FRONTEND/` — React web app.
- `02-BACKEND/` — Express API, PostgreSQL repository, migrations, tests, and owner bootstrap utility.
- `07-DEPLOYMENT/` — production runbook, migration/preflight scripts, and PostgreSQL backup/restore guidance.
- `08-DOCUMENTATION/` — system documentation.

## Local development

Backend:

```sh
cd 02-BACKEND
npm install
cp .env.example .env
# Edit .env, then load it into the current shell:
set -a; source .env; set +a
npm run dev
```

Frontend, in a separate terminal:

```sh
cd 01-FRONTEND
npm install
npm run dev
```

For a production-like deployment, PostgreSQL is required. Apply SQL migrations from the repository root with:

```sh
bash 07-DEPLOYMENT/Build/apply-migrations.sh
```

See the [Production Deployment Runbook](07-DEPLOYMENT/01-ENVIRONMENTS/Production/README.md) for owner bootstrap, environment configuration, hosting topology, preflight, HTTPS, release verification, backup, and rollback steps. For a containerized production setup, see the [Docker Compose Deployment Guide](07-DEPLOYMENT/Container/README.md); the root `compose.yaml`, backend/frontend Dockerfiles, and container build workflow provide an additional deployment path.

## Important production note

This repository's application code and deployment preparation are maintained on the feature branch `feat/tropical-modern-ui-mvp`. A live host, production database, domain DNS, HTTPS certificate, scheduled off-host backups, and actual production deployment must be provisioned and verified separately; CI success is not a production deployment.

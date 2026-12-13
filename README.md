# Tropical Fruit Platform

A Persian, RTL, multi-tenant SaaS platform for custom fruit arrangement design and online ordering.

## Current starter

- Next.js App Router, React, and TypeScript
- Persian RTL customer landing page and initial design flow
- Tropical Modern visual foundation
- Store dashboard with initial order and catalog workspaces
- PostgreSQL data model defined with Prisma
- Tenant-owned entities include a `storeId` boundary

The current UI still contains demo data. The database schema is a foundation only: authentication, tenant resolution, API routes, migrations, seed data and automated authorization tests are not yet implemented. Do not use the demo screens as a live order-management system.

## Requirements

- Node.js 20.9 or newer
- npm
- PostgreSQL 14 or newer

## Run locally

```bash
npm install
cp .env.example .env
# Set DATABASE_URL in .env to your PostgreSQL database
npm run db:generate
npm run db:migrate -- --name init
npm run dev
```

Open http://localhost:3000.

## Database commands

- `npm run db:generate`: generate Prisma Client
- `npm run db:migrate -- --name init`: create/apply a development migration
- `npm run db:deploy`: apply committed migrations in deployment environments
- `npm run db:studio`: open Prisma Studio

## Multi-tenant security requirements

Every private request must authenticate the user and resolve the active store from a verified `StoreMembership`. All reads and writes to store-owned data must be scoped by that server-resolved `storeId`. Never trust a store ID, price, total or foreign key supplied by the browser. Cross-tenant authorization tests are required before production.

See [docs/database-and-tenancy.md](docs/database-and-tenancy.md) for the initial model and security rules.

## Product direction

Each store has isolated catalog, pricing, design stages, orders, customers and white-label identity. FreshJoy is demo content only; production branding must be configured independently by each subscribing store. This product is focused on fruit-arrangement design and ordering, not full warehouse or accounting management.

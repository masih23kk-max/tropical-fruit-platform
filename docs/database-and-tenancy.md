# Database and tenant isolation

The initial relational model is PostgreSQL + Prisma. Every store-owned record carries a `storeId`; application queries must derive this value from the authenticated user's active store membership, never from an untrusted request body or query parameter.

## Core entities

- `Store`: tenant boundary and white-label identity.
- `User` / `StoreMembership`: a user can belong to one or more stores with a store-scoped role.
- `CatalogCategory` / `CatalogItem`: tenant-specific products, fruit, containers, decorations and ready packs. Availability is intentionally lightweight; this is not a warehouse system.
- `DesignStage`: configurable design steps per store.
- `Customer`: store-scoped customer profile and loyalty points.
- `Order`, `OrderItem`, `DesignSelection`: order totals and immutable item/design snapshots.
- `PriceRule`: store-scoped pricing configuration.

## Database-enforced tenant relationship boundaries

The Prisma schema uses composite unique keys and composite foreign keys that include `storeId` for these relationships:

- `CatalogItem` → `CatalogCategory`
- `Order` → `Customer`
- `OrderItem` → `Order` and optional `CatalogItem`
- `DesignSelection` → `Order` and optional `CatalogItem`

PostgreSQL rejects a relationship that points to a record belonging to another store, even if application code makes a mistake. This is an additional database-level boundary, not a replacement for authorization.

## Automated cross-tenant coverage

The CI pipeline starts a disposable PostgreSQL 16 database, applies the checked-in migrations with `prisma migrate deploy`, builds and starts the Next.js application, then runs `tests/integration/tenant-isolation.mjs`.

The integration test registers two independent store owners and verifies:

- Each owner can access their own store but cannot resolve the other store.
- The store selector, catalog API and orders API return only the authenticated owner's tenant data.
- Guessing another tenant's order or catalog item ID cannot update it.
- A catalog item cannot be attached to another store's category.
- PostgreSQL composite foreign keys reject cross-store order-item and customer relationships.

These tests are a security baseline; every new tenant-owned endpoint and relationship must add corresponding coverage.

## Required security rules before production

1. Authenticate every private API request.
2. Resolve the active store from a verified membership on the server.
3. Include the server-resolved `storeId` in every tenant-owned read, update and delete filter.
4. Never trust a client-supplied foreign key. Use the composite database constraints above where applicable; validate same-store ownership in the same transaction for relationships not covered by those constraints.
5. Keep prices and totals server-calculated; ignore totals sent by the browser.
6. Keep cross-tenant authorization tests in CI as APIs and models expand.
7. Consider PostgreSQL row-level security as defense in depth after the application authorization layer is implemented.

## First setup

1. Create a PostgreSQL database.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Run `npm run db:deploy`.

The schema and initial migration are checked in. This is a tested foundation, not a production-ready authorization system; payment, full ordering flows, rate-limit hardening, operational monitoring and further security review remain necessary.

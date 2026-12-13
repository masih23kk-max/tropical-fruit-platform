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

The Prisma schema now uses composite unique keys and composite foreign keys that include `storeId` for these relationships:

- `CatalogItem` → `CatalogCategory`
- `Order` → `Customer`
- `OrderItem` → `Order` and optional `CatalogItem`
- `DesignSelection` → `Order` and optional `CatalogItem`

For these links, PostgreSQL can reject a relationship that points to a record belonging to another store, even if application code makes a mistake. This is an additional database-level boundary, not a replacement for authorization.

Other tenant-owned relationships still require server-side validation and tenant-scoped query filters. In particular, membership checks and any future relations must not rely on client-provided identifiers.

## Required security rules before production

1. Authenticate every private API request.
2. Resolve the active store from a verified membership on the server.
3. Include the server-resolved `storeId` in every tenant-owned read, update and delete filter.
4. Never trust a client-supplied foreign key. Use the composite database constraints above where applicable; validate same-store ownership in the same transaction for relationships not covered by those constraints.
5. Keep prices and totals server-calculated; ignore totals sent by the browser.
6. Add automated cross-tenant access tests before enabling multiple stores.
7. Consider PostgreSQL row-level security as defense in depth after the application authorization layer is implemented.

## First setup

1. Create a PostgreSQL database.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Run `npm run db:migrate -- --name init`.

This schema is a foundation, not a production-ready authorization system. Authentication, migrations, seed data, tenant resolution, API validation and integration tests remain required.

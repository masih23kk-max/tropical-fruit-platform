# Tropical Fruit Platform — System Overview

## Product architecture

A subscription-based, multi-tenant fruit-arrangement ordering platform with store-branded customer web experiences and touchscreen kiosks. Store identity (logo, theme, display name) is tenant-scoped; platform owner administration remains centrally controlled.

## Applications

- **Owner Admin:** platform-wide tenant/store directory, subscription lifecycle, payments, usage analytics, support, audit logs, feature controls, and white-label oversight.
- **Store Admin:** catalog, enabled features, inventory, pricing, promotions, capacity/pickup scheduling, orders, staff, and store reports.
- **Customer Web:** store discovery, guided arrangement designer, live price summary, cart, checkout, order tracking, profile, and reviews.
- **Kiosk:** touch-first ordering, guided designer, checkout, receipt printing/QR, and idle/attract screen.

## Backend boundaries

API routes validate requests and resolve tenant context. Domain services own business rules for catalog, arrangement design, server-side pricing, order lifecycle, payment, subscriptions, scheduling, notifications, and branding. Infrastructure adapters handle persistence, queues, storage, and external providers.

## Data and tenant isolation

PostgreSQL is the source of truth. Tenant-owned records must carry a tenant/store relation and all queries must scope by resolved tenant. Cross-tenant access is denied by default. Prisma schema and migrations are managed in the database workspace.

## Critical invariants

1. Prices are calculated server-side; client totals are previews only.
2. A store can expose only catalog items and features enabled by its manager.
3. Orders retain immutable snapshots of selected items, quantities, prices, discounts, and brand/store context.
4. Subscription state and entitlement checks are enforced server-side.
5. Store white-label branding never overrides platform-owner administrative identity.
6. Secrets are never committed; configuration is provided through environment variables.

## Development sequence

1. Stabilize the application skeleton and type/lint/build checks.
2. Implement tenant-aware database models and access boundaries.
3. Implement auth, store setup, catalog, and server-side pricing.
4. Implement designer, order workflow, scheduling, and checkout.
5. Implement owner/store administration, kiosk flow, subscriptions, and integrations.
6. Add automated tests, monitoring, deployment, and recovery runbooks.

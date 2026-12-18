# Tropical Modern API (MVP)

Node.js 20+ REST API for catalog, store registry, customer order submission, and order workflow.

## Run
```bash
cd 02-BACKEND
npm install
cp .env.example .env
npm run dev
```

Health check: `GET /health`

## Endpoints
- `GET /api/v1/catalog` — fruits, containers, decorations and currency
- `GET /api/v1/stores` — stores
- `POST /api/v1/stores` — create store (`name`, `slug`)
- `GET /api/v1/stores/:storeId/orders` — store orders
- `POST /api/v1/orders` — submit customer order
- `PATCH /api/v1/orders/:orderId/status` — transition order status

## Important MVP limitations
The current repositories are in-memory and reset on process restart. Authentication, tenant authorization, persistent database, payment gateway, and integration tests must be added before deployment. Never expose this MVP API publicly as a production service.

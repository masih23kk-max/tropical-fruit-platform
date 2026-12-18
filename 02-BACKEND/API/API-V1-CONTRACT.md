# Tropical Modern API — v1 contract

Base path: `/api/v1`  
Health probe: `GET /health`  
Currency: IRR (prices are integer rials).

When `DATABASE_URL` is configured, stores and orders are persisted in PostgreSQL. Without it, the API falls back to in-memory storage for local tests/development. Apply `07-DATABASE/001-initial-schema.sql` before enabling the database adapter. Authentication and authorization are enabled for store administration and order status/listing routes.

## Catalog

### `GET /catalog`
Returns `{ fruits, containers, decorations, currency }`. The server catalog is authoritative for prices; clients must not submit prices.

## Stores

### `GET /stores`
Returns the registered stores.

### `POST /stores`
Request:
```json
{ "name": "Tropical Shop", "slug": "tropical-shop" }
```
Slug must match `^[a-z0-9-]{2,30}$`; duplicate slugs return `409`.

### `GET /stores/:storeId/customers`
Returns customers grouped by phone, with order count, total spend and last order date; cancelled orders are excluded. Requires bearer JWT with owner role or matching store-admin scope. Customer records are derived from store orders; customers do not have login accounts. Supports optional `limit` (1–100, default 100) and `offset` (0+, default 0) query parameters; results remain an array.

### `GET /stores/:storeId/reports/sales`
Returns order counts by status, revenue and average order value (cancelled orders are excluded from revenue), plus daily revenue grouped by order date for the latest seven calendar days (UTC). Requires bearer JWT with owner role or matching store-admin scope.

### `GET /stores/:storeId/orders`
Returns orders for the given store, newest first. Requires bearer JWT. `owner_admin` may list any store orders; `store_admin` is restricted to its own `storeId` claim. Supports optional `limit` (1–100, default 100) and `offset` (0+, default 0) query parameters; results remain an array.

## Orders

### `POST /orders`
Request:
```json
{
  "storeId": "store-uuid",
  "customer": { "name": "Customer", "phone": "09123456789" },
  "items": [{ "fruitId": "mango", "grams": 500 }],
  "containerId": "classic",
  "decorationIds": ["ribbon"],
  "quantity": 1,
  "note": "Optional message"
}
```

Validation:
- Store must exist and be active. Customer name is trimmed (2–120 characters); phone is trimmed (7–30 characters) and accepts Persian/Arabic/Latin digits plus common phone punctuation. Note is a string up to 500 characters; decoration IDs must be an array of up to 10 valid IDs.
- 1–20 fruit line items; each grams value is an integer from 50 to 5000.
- Quantity is an integer from 1 to 10.
- Container and decoration IDs must be selected from the server catalog.
- Price is calculated server-side from catalog prices.

Successful creation returns `201` and an order with `status: "pending"`.

### `PATCH /orders/:orderId/status`
Request: `{ "status": "preparing" }`

Allowed transitions:
- `pending → preparing | cancelled`
- `preparing → ready | cancelled`
- `ready → completed`
- `completed` and `cancelled` are terminal.

Invalid transitions return `409`.

## Common errors

Errors use `{ "error": "Persian message" }`. Typical status codes: `400` invalid input, `404` missing store/order, `409` conflict, `429` rate limit, `500` unexpected server error.

## Production readiness backlog

- Configure and verify PostgreSQL migrations and backups for each production deployment; in-memory storage is only a development/test fallback.
- Add pagination to order listing and customer listing for stores with large datasets. (API v1 now supports bounded limit/offset pagination.)
- Add operational monitoring, structured logs and alerting for API failures.
- Configure CORS with explicit trusted origins and production secrets in deployment.

## Admin login

- `POST /api/v1/auth/login` — public, rate-limited; accepts `email` and `password`.
- Successful response includes `accessToken`, `tokenType: "Bearer"`, `expiresIn: 28800`, and the minimally exposed account profile.
- Invalid credentials return a generic `401`; invalid request shapes return `400`. Database or JWT configuration gaps return `503`.
- Admin-only routes use the bearer JWT; store-admin claims are restricted to their assigned `storeId`.

- `POST /api/v1/auth/password` — authenticated admin; accepts `currentPassword` and a new `newPassword` (12–1024 characters). The current password must be verified before updating its salted scrypt hash.

## Store administrator management (owner only)

- `GET /stores/:storeId/admins`: list active and inactive store-admin accounts for a store.
- `PATCH /admins/:userId/active`: request body `{ "active": true|false }`; changes account status and revokes existing JWT sessions by incrementing `authVersion`.

# Authentication and authorization (API v1)

Protected routes accept `Authorization: Bearer <JWT>`. Tokens must be signed with HS256 using `JWT_SECRET` (minimum 32 characters), include a non-empty `sub`, and have an integer `exp` in the future. Optional `nbf` must be an integer timestamp not later than now. Header must specify `alg: HS256` and `typ: JWT`.

## Roles and required claims

- `owner_admin`: platform-level role. Can create stores and access store order lists and order status operations.
- `store_admin`: must include `storeId`; access is limited to that store's order list and orders belonging to it.

Example payload (sign this payload with the configured secret):
```json
{
  "sub": "admin-user-id",
  "role": "store_admin",
  "storeId": "store-uuid",
  "iat": 1890000000,
  "exp": 1890003600
}
```

## Protected endpoints

- `POST /api/v1/stores`: owner_admin
- `GET /api/v1/stores/:storeId/orders`: owner_admin or store_admin scoped to matching storeId
- `PATCH /api/v1/orders/:orderId/status`: owner_admin or store_admin scoped to the order's store
- `GET /api/v1/stores/:storeId/admins`: owner_admin only
- `PATCH /api/v1/admins/:userId/active`: owner_admin only; status changes revoke tokens

Public endpoints remain catalog browsing, store listing, and order placement for customer checkout. Customer identity verification and payment validation are not implemented.

## Important limitations

Tokens are issued by the admin login flow. When PostgreSQL is enabled, every protected request also checks the current account status, role, store scope, and authVersion against the database. Password changes and account deactivation increment authVersion, revoking existing sessions. There is no refresh-token endpoint yet. Configure `JWT_SECRET` in the deployment environment; never commit a real secret.

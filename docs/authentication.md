# Authentication foundation

## Implemented

- Password hashing and verification using Node.js scrypt with a random per-password salt.
- Opaque random session tokens; only SHA-256 token hashes are persisted.
- HTTP-only, same-site session cookie; secure cookies in production.
- Session expiration after 14 days.
- Owner registration creates the user, store and STORE_OWNER membership in one database transaction.
- Login by email or phone; logout revokes the current persisted session.
- Same-origin checks on state-changing authentication requests.
- Store context is resolved from the store slug and an active database membership.

## API

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

Registration expects storeName, storeSlug, displayName, password and at least one of phone or email. The password must be 12-128 characters. Store slugs are lowercase ASCII letters, digits and hyphens.

Login expects identifier and password.

## Required before production

- Apply and test the Prisma migration against PostgreSQL.
- Add a persistent, distributed rate limiter to registration and login. Do not use a process-local counter in a horizontally scaled deployment.
- Add email/phone verification and a provider-backed recovery flow before allowing high-risk account changes.
- Add automated tests for session expiry/revocation, registration collisions, login failures and cross-tenant access.
- Add an explicit store-selection flow for users who belong to multiple stores. Every private store API must call getStoreContext on the server and use its returned storeId; never accept storeId as authorization from the browser.
- Add audit logging and operational monitoring for authentication events.
- Configure production HTTPS, secrets and cookie domain policy.

This is an authentication foundation, not a production security certification.

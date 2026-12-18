const { test } = require("node:test");
const assert = require("node:assert/strict");
const { normalizeEmail, hashPassword, verifyPassword, issueToken } = require("../06-MIDDLEWARE/credentials");

test("email normalization is consistent", () => {
  assert.equal(normalizeEmail("  OWNER@Example.COM "), "owner@example.com");
  assert.equal(normalizeEmail(null), "");
});

test("passwords use salted scrypt hashes and verify correctly", () => {
  const first = hashPassword("a-unique-strong-password");
  const second = hashPassword("a-unique-strong-password");
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);
  assert.equal(verifyPassword("a-unique-strong-password", first.salt, first.hash), true);
  assert.equal(verifyPassword("wrong-password", first.salt, first.hash), false);
  assert.throws(() => hashPassword("short"), /12/);
});

test("issued JWT contains expiry and scoped role claims", () => {
  const token = issueToken({ id: "account-1", email: "manager@example.com", role: "store_admin", storeId: "store-1" }, "test-secret-that-is-at-least-32-characters-long");
  const [header, payload, signature] = token.split(".");
  assert.ok(signature);
  assert.deepEqual(JSON.parse(Buffer.from(header, "base64url").toString()), { alg: "HS256", typ: "JWT" });
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  assert.equal(claims.sub, "account-1");
  assert.equal(claims.role, "store_admin");
  assert.equal(claims.storeId, "store-1");
  assert.equal(claims.authVersion, 0);
  assert.ok(claims.exp > claims.iat);
});

test("JWT issuer rejects insufficient signing secrets", () => {
  assert.throws(() => issueToken({ id: "x", role: "owner_admin" }, "short"), /32 characters/);
});

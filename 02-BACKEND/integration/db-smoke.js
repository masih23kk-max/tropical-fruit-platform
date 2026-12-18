const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const app = require("../server");
const database = require("../07-DATABASE/repository");

const email = process.env.BOOTSTRAP_OWNER_EMAIL;
const password = process.env.BOOTSTRAP_OWNER_PASSWORD;
if (!process.env.DATABASE_URL || !process.env.JWT_SECRET || !email || !password) {
  throw new Error("Missing required database smoke-test environment variables");
}
let server;
let base;

async function call(path, options = {}) {
  const response = await fetch(base + path, {
    method: options.method || "GET",
    headers: {
      ...(options.body === undefined ? {} : { "content-type": "application/json" }),
      ...(options.token ? { authorization: "Bearer " + options.token } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  return { status: response.status, data: await response.json() };
}

async function run() {
  server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port;

  const ownerLogin = await call("/api/v1/auth/login", { method: "POST", body: { email, password } });
  assert.equal(ownerLogin.status, 200);
  const owner = ownerLogin.data.accessToken;

  const store = await call("/api/v1/stores", {
    method: "POST", token: owner, body: { name: "DB Smoke Store", slug: "db-smoke-store" },
  });
  assert.equal(store.status, 201);
  const storeId = store.data.id;

  const managerEmail = "db-smoke-manager@example.com";
  const managerPassword = randomBytes(18).toString("base64url");
  const managerCreated = await call(`/api/v1/stores/${storeId}/admins`, {
    method: "POST", token: owner, body: { email: managerEmail, password: managerPassword },
  });
  assert.equal(managerCreated.status, 201);

  const managerLogin = await call("/api/v1/auth/login", {
    method: "POST", body: { email: managerEmail, password: managerPassword },
  });
  assert.equal(managerLogin.status, 200);
  const manager = managerLogin.data.accessToken;

  const deactivated = await call(`/api/v1/admins/${managerCreated.data.id}/active`, {
    method: "PATCH", token: owner, body: { active: false },
  });
  assert.equal(deactivated.status, 200, "owner can deactivate manager");
  assert.equal((await call(`/api/v1/stores/${storeId}/orders`, { token: manager })).status, 401,
    "deactivation revokes manager's active token");

  const reactivated = await call(`/api/v1/admins/${managerCreated.data.id}/active`, {
    method: "PATCH", token: owner, body: { active: true },
  });
  assert.equal(reactivated.status, 200);
  const managerRelogin = await call("/api/v1/auth/login", {
    method: "POST", body: { email: managerEmail, password: managerPassword },
  });
  assert.equal(managerRelogin.status, 200, "reactivated manager can sign in");
  const managerToken = managerRelogin.data.accessToken;

  assert.equal((await call("/api/v1/stores/unrelated-store/orders", { token: managerToken })).status, 403);

  const order = await call("/api/v1/orders", {
    method: "POST", token: managerToken,
    body: { storeId, customer: { name: "DB Smoke Customer", phone: "09120000000" },
      items: [{ fruitId: "apple", grams: 200 }], containerId: "classic" },
  });
  assert.equal(order.status, 201);
  assert.equal(order.data.total, 480000);

  for (const status of ["preparing", "ready", "completed"]) {
    const changed = await call(`/api/v1/orders/${order.data.id}/status`, {
      method: "PATCH", token: managerToken, body: { status },
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.data.status, status);
  }

  const list = await call(`/api/v1/stores/${storeId}/orders`, { token: managerRelogin.data.accessToken });
  assert.equal(list.status, 200);
  assert.equal(list.data.length, 1);

  const rotatedPassword = randomBytes(24).toString("base64url");
  const passwordChange = await call("/api/v1/auth/password", {
    method: "POST", token: owner,
    body: { currentPassword: password, newPassword: rotatedPassword },
  });
  assert.equal(passwordChange.status, 200, "owner can rotate password with persistent account");
  assert.equal((await call("/api/v1/stores", { token: owner })).status, 401,
    "password rotation revokes prior owner token");
  assert.equal((await call("/api/v1/auth/login", {
    method: "POST", body: { email, password: rotatedPassword },
  })).status, 200, "owner can log in using rotated password");

  console.log("PostgreSQL-backed API smoke checks passed.");
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await database.close();
});

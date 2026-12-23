const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");

process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
process.env.CORS_ORIGIN = "https://shop.example, https://admin.example";
const app = require("../server");

let server;
let baseUrl;

function token(claims) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: "test-user", exp: Math.floor(Date.now() / 1000) + 3600, ...claims })).toString("base64url");
  const signature = createHmac("sha256", process.env.JWT_SECRET).update(header + "." + payload).digest("base64url");
  return header + "." + payload + "." + signature;
}

function tokenWithRawClaims(claimsValue) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify(claimsValue)).toString("base64url");
  const signature = createHmac("sha256", process.env.JWT_SECRET).update(header + "." + payload).digest("base64url");
  return header + "." + payload + "." + signature;
}

function tokenWithRawHeader(headerValue) {
  const header = Buffer.from(JSON.stringify(headerValue)).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: "test-user", exp: Math.floor(Date.now() / 1000) + 3600, role: "owner_admin" })).toString("base64url");
  const signature = createHmac("sha256", process.env.JWT_SECRET).update(header + "." + payload).digest("base64url");
  return header + "." + payload + "." + signature;
}

async function request(path, { method = "GET", body, jwt, origin } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(jwt ? { authorization: "Bearer " + jwt } : {}),
      ...(origin ? { origin } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  return { response, data };
}

before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  baseUrl = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test("CORS allows configured origins and excludes untrusted origins", async () => {
  const shop = await request("/health", { origin: "https://shop.example" });
  assert.equal(shop.response.status, 200);
  assert.equal(shop.response.headers.get("access-control-allow-origin"), "https://shop.example");

  const admin = await request("/health", { origin: "https://admin.example" });
  assert.equal(admin.response.status, 200);
  assert.equal(admin.response.headers.get("access-control-allow-origin"), "https://admin.example");

  const untrusted = await request("/health", { origin: "https://evil.example" });
  assert.equal(untrusted.response.status, 200);
  assert.equal(untrusted.response.headers.get("access-control-allow-origin"), null);
});

test("catalog endpoint is public and returns configured product groups", async () => {
  const { response, data } = await request("/api/v1/catalog");
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(data.fruits));
  assert.ok(Array.isArray(data.containers));
  assert.ok(Array.isArray(data.decorations));
  assert.equal(data.currency, "IRR");
});

test("authentication rejects null JWT header without crashing", async () => {
  const malformed = await request("/api/v1/stores", { jwt: tokenWithRawHeader(null) });
  assert.equal(malformed.response.status, 401);
  assert.equal(malformed.data.error, "ساختار توکن نامعتبر است");
});

test("authentication rejects null JWT claims without crashing", async () => {
  const malformed = await request("/api/v1/stores", { jwt: tokenWithRawClaims(null) });
  assert.equal(malformed.response.status, 401);
  assert.equal(malformed.data.error, "ساختار توکن نامعتبر است");
});

test("authentication rejects array-shaped JWT header and claims", async () => {
  const malformedHeader = await request("/api/v1/stores", { jwt: tokenWithRawHeader([]) });
  assert.equal(malformedHeader.response.status, 401);
  assert.equal(malformedHeader.data.error, "ساختار توکن نامعتبر است");

  const malformedClaims = await request("/api/v1/stores", { jwt: tokenWithRawClaims([]) });
  assert.equal(malformedClaims.response.status, 401);
  assert.equal(malformedClaims.data.error, "ساختار توکن نامعتبر است");
});

test("store listing requires owner authentication", async () => {
  const anonymous = await request("/api/v1/stores");
  assert.equal(anonymous.response.status, 401);
  const storeAdmin = await request("/api/v1/stores", { jwt: token({ role: "store_admin", storeId: "some-store" }) });
  assert.equal(storeAdmin.response.status, 403);
  const owner = await request("/api/v1/stores", { jwt: token({ role: "owner_admin" }) });
  assert.equal(owner.response.status, 200);
});

test("store creation rejects unauthenticated and non-owner callers", async () => {
  const anonymous = await request("/api/v1/stores", { method: "POST", body: { name: "Test", slug: "test-shop" } });
  assert.equal(anonymous.response.status, 401);

  const storeAdmin = await request("/api/v1/stores", {
    method: "POST", body: { name: "Test", slug: "test-shop" },
    jwt: token({ role: "store_admin", storeId: "some-store" }),
  });
  assert.equal(storeAdmin.response.status, 403);
});

test("owner can create a store; store admin scope protects its orders", async () => {
  const created = await request("/api/v1/stores", {
    method: "POST", body: { name: "Test Store", slug: "test-store" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(created.response.status, 201);
  const storeId = created.data.id;

  const wrongScope = await request("/api/v1/stores/" + storeId + "/orders", {
    jwt: token({ role: "store_admin", storeId: "another-store" }),
  });
  assert.equal(wrongScope.response.status, 403);

  const matchingScope = await request("/api/v1/stores/" + storeId + "/orders", {
    jwt: token({ role: "store_admin", storeId }),
  });
  assert.equal(matchingScope.response.status, 200);
  assert.deepEqual(matchingScope.data, []);
});

test("store order and customer lists support bounded limit/offset pagination", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Pagination Store", slug: "pagination-store" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);
  const storeId = store.data.id;
  const manager = token({ role: "store_admin", storeId });

  for (const phone of ["09120000101", "09120000102", "09120000103"]) {
    const created = await request("/api/v1/orders", {
      method: "POST", jwt: manager, body: {
        storeId, customer: { name: "Pagination Buyer", phone },
        items: [{ fruitId: "banana", grams: 500 }], containerId: "classic",
      },
    });
    assert.equal(created.response.status, 201);
  }

  const orders = await request("/api/v1/stores/" + storeId + "/orders?limit=1&offset=1", { jwt: manager });
  assert.equal(orders.response.status, 200);
  assert.equal(orders.data.length, 1);

  const customers = await request("/api/v1/stores/" + storeId + "/customers?limit=2&offset=1", { jwt: manager });
  assert.equal(customers.response.status, 200);
  assert.equal(customers.data.length, 2);

  for (const query of ["?limit=0", "?limit=101", "?offset=-1", "?offset=1.5", "?limit=NaN"]) {
    const invalid = await request("/api/v1/stores/" + storeId + "/orders" + query, { jwt: manager });
    assert.equal(invalid.response.status, 400, query);
  }
});

test("store catalog prices are isolated by store and used for server-side order totals", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Catalog Store", slug: "catalog-shop" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);
  const storeId = store.data.id;
  const manager = token({ role: "store_admin", storeId });
  const otherStoreManager = token({ role: "store_admin", storeId: "another-store" });

  const initial = await request("/api/v1/stores/" + storeId + "/catalog", { jwt: manager });
  assert.equal(initial.response.status, 200);
  assert.equal(initial.data.currency, "IRR");
  assert.equal(initial.data.fruits.find(item => item.id === "banana").price, 180000);

  const forbiddenRead = await request("/api/v1/stores/" + storeId + "/catalog", { jwt: otherStoreManager });
  assert.equal(forbiddenRead.response.status, 403);
  const forbiddenWrite = await request("/api/v1/stores/" + storeId + "/catalog/prices", {
    method: "PUT", jwt: otherStoreManager, body: { prices: { "fruits.banana": 100000 } },
  });
  assert.equal(forbiddenWrite.response.status, 403);

  const invalidPrice = await request("/api/v1/stores/" + storeId + "/catalog/prices", {
    method: "PUT", jwt: manager, body: { prices: { "fruits.banana": 0 } },
  });
  assert.equal(invalidPrice.response.status, 400);

  const updated = await request("/api/v1/stores/" + storeId + "/catalog/prices", {
    method: "PUT", jwt: manager, body: { prices: { "fruits.banana": 100000 } },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.fruits.find(item => item.id === "banana").price, 100000);

  const order = await request("/api/v1/orders", {
    method: "POST", jwt: manager, body: {
      storeId, customer: { name: "Catalog Customer", phone: "09120000000" },
      items: [{ fruitId: "banana", grams: 500 }], containerId: "classic",
    },
  });
  assert.equal(order.response.status, 201);
  assert.equal(order.data.total, 500000);

  const deactivated = await request("/api/v1/stores/" + storeId + "/catalog/prices", {
    method: "PUT", jwt: manager, body: { prices: { "fruits.banana": { price: 100000, name: "موز", active: false } } },
  });
  assert.equal(deactivated.response.status, 200);
  assert.equal(deactivated.data.fruits.find(item => item.id === "banana").active, false);
  const inactiveOrder = await request("/api/v1/orders", {
    method: "POST", jwt: manager, body: {
      storeId, customer: { name: "Catalog Customer", phone: "09120000000" },
      items: [{ fruitId: "banana", grams: 500 }], containerId: "classic",
    },
  });
  assert.equal(inactiveOrder.response.status, 400);
});

test("order creation requires manager authentication", async () => {
  const anonymous = await request("/api/v1/orders", { method: "POST", body: {} });
  assert.equal(anonymous.response.status, 401);
});

test("order creation validates inputs and calculates server-side total", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Order Store", slug: "order-store" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);

  const outOfScope = await request("/api/v1/orders", { jwt: token({ role: "store_admin", storeId: "another-store" }), method: "POST", body: { storeId: store.data.id, customer: { name: "Customer", phone: "09120000000" }, items: [{ fruitId: "banana", grams: 500 }], containerId: "classic" } });
  assert.equal(outOfScope.response.status, 403);

  const inScope = await request("/api/v1/orders", { jwt: token({ role: "store_admin", storeId: store.data.id }), method: "POST", body: { storeId: store.data.id, customer: { name: "Customer", phone: "09120000000" }, items: [{ fruitId: "banana", grams: 500 }], containerId: "classic" } });
  assert.equal(inScope.response.status, 201);

  const invalid = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: { storeId: store.data.id, customer: { name: "A", phone: "1" }, items: [], containerId: "classic" },
  });
  assert.equal(invalid.response.status, 400);

  const missingStore = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: { customer: { name: "Customer", phone: "09120000000" }, items: [{ fruitId: "banana", grams: 500 }], containerId: "classic" },
  });
  assert.equal(missingStore.response.status, 400);

  const malformedStore = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: { storeId: {}, customer: { name: "Customer", phone: "09120000000" }, items: [{ fruitId: "banana", grams: 500 }], containerId: "classic" },
  });
  assert.equal(malformedStore.response.status, 400);

  const valid = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: {
      storeId: store.data.id, customer: { name: "Customer", phone: "09120000000" },
      items: [{ fruitId: "banana", grams: 500 }], containerId: "classic",
      decorationIds: ["ribbon"], quantity: 2,
    },
  });
  assert.equal(valid.response.status, 201);
  assert.equal(valid.data.total, (450000 + 90000 + 30000) * 2);
  assert.equal(valid.data.status, "pending");

  const duplicateDecoration = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: {
      storeId: store.data.id, customer: { name: "Customer", phone: "09120000000" },
      items: [{ fruitId: "banana", grams: 500 }], containerId: "classic",
      decorationIds: ["ribbon", "ribbon"],
    },
  });
  assert.equal(duplicateDecoration.response.status, 400);

  const malformedItem = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: {
      storeId: store.data.id, customer: { name: "Customer", phone: "09120000000" },
      items: [null], containerId: "classic", decorationIds: [],
    },
  });
  assert.equal(malformedItem.response.status, 400);
});

test("sales report is authenticated, store-scoped, and excludes cancelled revenue", async () => {
 const store=await request("/api/v1/stores",{method:"POST",body:{name:"Report Store",slug:"report-store"},jwt:token({role:"owner_admin"})});
 const created=await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),method:"POST",body:{storeId:store.data.id,customer:{name:"Report Buyer",phone:"09120000000"},items:[{fruitId:"apple",grams:200}],containerId:"classic"}});
 assert.equal(created.response.status,201);
 const anonymous=await request("/api/v1/stores/"+store.data.id+"/reports/sales");assert.equal(anonymous.response.status,401);
 const denied=await request("/api/v1/stores/"+store.data.id+"/reports/sales",{jwt:token({role:"store_admin",storeId:"not-this-store"})});assert.equal(denied.response.status,403);
 const report=await request("/api/v1/stores/"+store.data.id+"/reports/sales",{jwt:token({role:"store_admin",storeId:store.data.id})});
 assert.equal(report.response.status,200);assert.equal(report.data.orderCount,1);assert.equal(report.data.activeOrderCount,1);assert.equal(report.data.revenue,480000);assert.equal(report.data.statusCounts.pending,1);assert.equal(report.data.averageOrderValue,480000);assert.equal(report.data.dailyRevenue.length,1);
 const cancel=await request("/api/v1/orders/"+created.data.id+"/status",{method:"PATCH",body:{status:"cancelled"},jwt:token({role:"owner_admin"})});assert.equal(cancel.response.status,200);
 const afterCancel=await request("/api/v1/stores/"+store.data.id+"/reports/sales",{jwt:token({role:"owner_admin"})});assert.equal(afterCancel.data.revenue,0);assert.equal(afterCancel.data.cancelledOrderCount,1);
});

test("customer club list is scoped and aggregates order data", async () => {
 const store=await request("/api/v1/stores",{method:"POST",body:{name:"Club Store",slug:"club-store"},jwt:token({role:"owner_admin"})});
 const order=await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),method:"POST",body:{storeId:store.data.id,customer:{name:"Club Member",phone:"09120000000"},items:[{fruitId:"apple",grams:200}],containerId:"classic"}});
 assert.equal(order.response.status,201);
 const anonymous=await request("/api/v1/stores/"+store.data.id+"/customers");assert.equal(anonymous.response.status,401);
 const forbidden=await request("/api/v1/stores/"+store.data.id+"/customers",{jwt:token({role:"store_admin",storeId:"other-store"})});assert.equal(forbidden.response.status,403);
 const listed=await request("/api/v1/stores/"+store.data.id+"/customers",{jwt:token({role:"store_admin",storeId:store.data.id})});
 assert.equal(listed.response.status,200);assert.equal(listed.data.length,1);assert.equal(listed.data[0].phone,"09120000000");assert.equal(listed.data[0].orderCount,1);
});

test("order status requires authentication and enforces valid transitions", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Status Store", slug: "status-store" },
    jwt: token({ role: "owner_admin" }),
  });
  const order = await request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: {
      storeId: store.data.id, customer: { name: "Customer", phone: "09120000000" },
      items: [{ fruitId: "apple", grams: 100 }], containerId: "classic",
    },
  });
  assert.equal(order.response.status, 201);

  const anonymous = await request("/api/v1/orders/" + order.data.id + "/status", {
    method: "PATCH", body: { status: "preparing" },
  });
  assert.equal(anonymous.response.status, 401);

  const forbidden = await request("/api/v1/orders/" + order.data.id + "/status", {
    method: "PATCH", body: { status: "preparing" }, jwt: token({ role: "store_admin", storeId: "wrong-store" }),
  });
  assert.equal(forbidden.response.status, 403);

  const preparing = await request("/api/v1/orders/" + order.data.id + "/status", {
    method: "PATCH", body: { status: "preparing" }, jwt: token({ role: "owner_admin" }),
  });
  assert.equal(preparing.response.status, 200);
  assert.equal(preparing.data.status, "preparing");

  const invalidTransition = await request("/api/v1/orders/" + order.data.id + "/status", {
    method: "PATCH", body: { status: "completed" }, jwt: token({ role: "owner_admin" }),
  });
  assert.equal(invalidTransition.response.status, 409);
});

test("login and store-admin provisioning require persistent database configuration", async () => {
  const login = await request("/api/v1/auth/login", { method: "POST", body: { email: "owner@example.com", password: "a-unique-strong-password" } });
  assert.equal(login.response.status, 503);

  const anonymous = await request("/api/v1/stores/some-store/admins", {
    method: "POST", body: { email: "manager@example.com", password: "a-unique-strong-password" },
  });
  assert.equal(anonymous.response.status, 401);

  const storeAdmin = await request("/api/v1/stores/some-store/admins", {
    method: "POST", body: { email: "manager@example.com", password: "a-unique-strong-password" },
    jwt: token({ role: "store_admin", storeId: "some-store" }),
  });
  assert.equal(storeAdmin.response.status, 403);

  const owner = await request("/api/v1/stores/some-store/admins", {
    method: "POST", body: { email: "manager@example.com", password: "a-unique-strong-password" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(owner.response.status, 503);
});

test("password change requires authenticated persistent account", async () => {
  const anonymous = await request("/api/v1/auth/password", {
    method: "POST", body: { currentPassword: "old-password-long", newPassword: "new-password-long" },
  });
  assert.equal(anonymous.response.status, 401);

  const authenticated = await request("/api/v1/auth/password", {
    method: "POST", body: { currentPassword: "old-password-long", newPassword: "new-password-long" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(authenticated.response.status, 503);
});

test("owner-only store-admin management routes enforce authorization", async () => {
  const anonymousList = await request("/api/v1/stores/some-store/admins");
  assert.equal(anonymousList.response.status, 401);

  const storeAdminList = await request("/api/v1/stores/some-store/admins", {
    jwt: token({ role: "store_admin", storeId: "some-store" }),
  });
  assert.equal(storeAdminList.response.status, 403);

  const ownerList = await request("/api/v1/stores/some-store/admins", {
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(ownerList.response.status, 503);

  const anonymousActivation = await request("/api/v1/admins/user-id/active", {
    method: "PATCH", body: { active: false },
  });
  assert.equal(anonymousActivation.response.status, 401);

  const ownerActivation = await request("/api/v1/admins/user-id/active", {
    method: "PATCH", body: { active: false }, jwt: token({ role: "owner_admin" }),
  });
  assert.equal(ownerActivation.response.status, 503);
});


test("pickup order codes remain distinct across rapid order creation", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Code Store", slug: "code-store" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);
  const codes = await Promise.all(Array.from({ length: 12 }, () => request("/api/v1/orders", { jwt: token({ role: "owner_admin" }),
    method: "POST", body: {
      storeId: store.data.id, customer: { name: "Pickup Customer", phone: "09120000000" },
      items: [{ fruitId: "apple", grams: 100 }], containerId: "classic",
    },
  })));
  for (const result of codes) assert.equal(result.response.status, 201);
  const orderCodes = codes.map(result => result.data.code);
  assert.equal(new Set(orderCodes).size, orderCodes.length);
  assert.ok(orderCodes.every(code => /^TM-[A-F0-9]{12}$/.test(code)));
});

test("authentication rejects unsupported JWT algorithm and invalid time claims", async () => {
  const unsupportedAlgorithm = await request("/api/v1/stores", {
    jwt: tokenWithRawHeader({ alg: "HS512", typ: "JWT" }),
  });
  assert.equal(unsupportedAlgorithm.response.status, 401);
  assert.equal(unsupportedAlgorithm.data.error, "الگوریتم توکن معتبر نیست");

  const nonIntegerExpiry = await request("/api/v1/stores", {
    jwt: token({ exp: String(Math.floor(Date.now() / 1000) + 3600) }),
  });
  assert.equal(nonIntegerExpiry.response.status, 401);
  assert.equal(nonIntegerExpiry.data.error, "توکن منقضی یا نامعتبر است");

  const futureNotBefore = await request("/api/v1/stores", {
    jwt: token({ nbf: Math.floor(Date.now() / 1000) + 60 }),
  });
  assert.equal(futureNotBefore.response.status, 401);
  assert.equal(futureNotBefore.data.error, "توکن منقضی یا نامعتبر است");
});

test("JSON parser returns safe client errors for malformed and oversized bodies", async () => {
  const malformedResponse = await fetch(baseUrl + "/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{invalid-json",
  });
  assert.equal(malformedResponse.status, 400);
  assert.deepEqual(await malformedResponse.json(), { error: "بدنه درخواست JSON معتبر نیست" });

  const oversizedResponse = await fetch(baseUrl + "/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ payload: "x".repeat(70 * 1024) }),
  });
  assert.equal(oversizedResponse.status, 413);
  assert.deepEqual(await oversizedResponse.json(), { error: "حجم درخواست بیش از حد مجاز است" });
});

test("authentication rejects invalid role and missing store scope claims", async () => {
  const unknownRole = await request("/api/v1/stores", {
    jwt: token({ role: "superuser" }),
  });
  assert.equal(unknownRole.response.status, 401);
  assert.equal(unknownRole.data.error, "توکن منقضی یا نامعتبر است");

  const unscopedStoreAdmin = await request("/api/v1/stores", {
    jwt: token({ role: "store_admin" }),
  });
  assert.equal(unscopedStoreAdmin.response.status, 401);
  assert.equal(unscopedStoreAdmin.data.error, "توکن منقضی یا نامعتبر است");

  const scopedOwner = await request("/api/v1/stores", {
    jwt: token({ role: "owner_admin", storeId: "unexpected-store" }),
  });
  assert.equal(scopedOwner.response.status, 401);
  assert.equal(scopedOwner.data.error, "توکن منقضی یا نامعتبر است");
});


test("login endpoint enforces its per-window attempt limit", async () => {
  // Earlier API tests make one login request, so nine more reach the ten-request allowance.
  for (let attempt = 0; attempt < 9; attempt += 1) {
    const allowed = await request("/api/v1/auth/login", {
      method: "POST", body: { email: "rate-limit@example.com", password: "incorrect-password" },
    });
    assert.equal(allowed.response.status, 503);
  }
  const limited = await request("/api/v1/auth/login", {
    method: "POST", body: { email: "rate-limit@example.com", password: "incorrect-password" },
  });
  assert.equal(limited.response.status, 429);
  assert.match(limited.data.error, /تلاش‌های ورود/);
});

test("order phone validation accepts Persian and Arabic numerals and rejects invalid characters", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Phone Validation Store", slug: "phone-validation-store" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);
  const manager = token({ role: "store_admin", storeId: store.data.id });
  const validPhones = ["۰۹۱۲۳۴۵۶۷۸", "٠٩١٢٣٤٥٦٧٨", "+98 (912) 345-6789"];
  for (const phone of validPhones) {
    const result = await request("/api/v1/orders", {
      method: "POST", jwt: manager, body: {
        storeId: store.data.id, customer: { name: "Phone Test Customer", phone },
        items: [{ fruitId: "banana", grams: 100 }], containerId: "classic",
      },
    });
    assert.equal(result.response.status, 201, phone);
  }
  const invalidPhones = ["123456", "phone-0912345678", "0912345678!".repeat(4)];
  for (const phone of invalidPhones) {
    const result = await request("/api/v1/orders", {
      method: "POST", jwt: manager, body: {
        storeId: store.data.id, customer: { name: "Phone Test Customer", phone },
        items: [{ fruitId: "banana", grams: 100 }], containerId: "classic",
      },
    });
    assert.equal(result.response.status, 400, phone);
  }
});




test("health endpoints distinguish liveness from readiness", async () => {
  const live = await request("/health/live");
  assert.equal(live.response.status, 200);
  assert.equal(live.data.status, "ok");
  assert.equal(live.data.service, "tropical-modern-api");

  const ready = await request("/health/ready");
  assert.equal(ready.response.status, 200);
  assert.equal(ready.data.status, "ready");
  assert.equal(ready.data.storage, "in-memory");
});

test("production startup configuration rejects unsafe or incomplete environment", () => {
  const valid = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://app:secret@db.example/app",
    JWT_SECRET: "production-secret-that-is-at-least-32-characters",
    CORS_ORIGIN: "https://shop.example, https://admin.example",
    DATABASE_SSL: "true",
  };
  assert.doesNotThrow(() => app.assertProductionConfiguration(valid));
  assert.doesNotThrow(() => app.assertProductionConfiguration({ NODE_ENV: "test" }));

  assert.throws(() => app.assertProductionConfiguration({ ...valid, DATABASE_URL: "" }), /DATABASE_URL/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, JWT_SECRET: "short" }), /JWT_SECRET/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, CORS_ORIGIN: "*" }), /wildcard/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, CORS_ORIGIN: "https://shop.example/path" }), /HTTPS origins/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, CORS_ORIGIN: "https://shop.example/" }), /HTTPS origins/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, CORS_ORIGIN: "http://shop.example" }), /HTTPS origins/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, DATABASE_SSL: "sometimes" }), /DATABASE_SSL must be true or false/);
  assert.throws(() => app.assertProductionConfiguration({ ...valid, DATABASE_SSL: "false", DATABASE_SSL_CA_FILE: "/tmp/ca.pem" }), /requires DATABASE_SSL=true/);
});

test("production startup configuration bounds PostgreSQL pool size", () => {
  const valid = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://app:secret@db.example/app",
    JWT_SECRET: "production-secret-that-is-at-least-32-characters",
    CORS_ORIGIN: "https://shop.example",
    DATABASE_SSL: "true",
  };
  assert.doesNotThrow(() => app.assertProductionConfiguration(valid));
  assert.doesNotThrow(() => app.assertProductionConfiguration({ ...valid, DB_POOL_MAX: "1" }));
  assert.doesNotThrow(() => app.assertProductionConfiguration({ ...valid, DB_POOL_MAX: "50" }));
  for (const DB_POOL_MAX of ["0", "51", "1.5", "NaN", "-2"]) {
    assert.throws(() => app.assertProductionConfiguration({ ...valid, DB_POOL_MAX }), /DB_POOL_MAX must be an integer between 1 and 50/);
  }
});


test("public QR storefront resolves active slug and accepts anonymous customer orders", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "QR Store", slug: "qr-store" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);

  const storefront = await request("/api/v1/public/stores/qr-store/catalog");
  assert.equal(storefront.response.status, 200);
  assert.equal(storefront.data.store.id, store.data.id);
  assert.equal(storefront.data.store.name, "QR Store");
  assert.ok(Array.isArray(storefront.data.catalog.fruits));

  const missing = await request("/api/v1/public/stores/no-such-store/catalog");
  assert.equal(missing.response.status, 404);

  const created = await request("/api/v1/public/orders", {
    method: "POST",
    body: {
      storeSlug: "qr-store",
      customer: { name: "QR Customer", phone: "09120000000" },
      items: [{ fruitId: "banana", grams: 500 }],
      containerId: "classic",
      decorationIds: ["ribbon"],
      quantity: 1,
      note: "QR pickup",
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.data.storeId, store.data.id);
  assert.equal(created.data.total, 450000 + 90000 + 30000);
  assert.equal(created.data.status, "pending");
  assert.match(created.data.code, /^TM-[A-F0-9]{12}$/);

  const managerOrders = await request("/api/v1/stores/" + store.data.id + "/orders", {
    jwt: token({ role: "store_admin", storeId: store.data.id }),
  });
  assert.equal(managerOrders.response.status, 200);
  assert.equal(managerOrders.data.length, 1);
  assert.equal(managerOrders.data[0].id, created.data.id);
});

test("public order endpoint rejects invalid store slug and invalid order details", async () => {
  const invalidSlug = await request("/api/v1/public/orders", {
    method: "POST",
    body: { storeSlug: "../bad", customer: { name: "Customer", phone: "09120000000" }, items: [{ fruitId: "banana", grams: 100 }], containerId: "classic" },
  });
  assert.equal(invalidSlug.response.status, 400);

  const missingStore = await request("/api/v1/public/orders", {
    method: "POST",
    body: { storeSlug: "not-found", customer: { name: "Customer", phone: "09120000000" }, items: [{ fruitId: "banana", grams: 100 }], containerId: "classic" },
  });
  assert.equal(missingStore.response.status, 404);

  const invalidCustomer = await request("/api/v1/public/orders", {
    method: "POST",
    body: { storeSlug: "qr-store", customer: { phone: "phone-invalid" }, items: [{ fruitId: "banana", grams: 100 }], containerId: "classic" },
  });
  assert.equal(invalidCustomer.response.status, 400);
});

test("public customer ordering requires only phone and registers customer in store club", async () => {
  const store = await request("/api/v1/stores", {
    method: "POST", body: { name: "Phone Club Store", slug: "phone-club" },
    jwt: token({ role: "owner_admin" }),
  });
  assert.equal(store.response.status, 201);
  const created = await request("/api/v1/public/orders", {
    method: "POST",
    body: {
      storeSlug: "phone-club",
      customer: { phone: "۰۹۱۲ (۱۱۱) ۲۲۲۲" },
      items: [{ fruitId: "banana", grams: 500 }],
      containerId: "classic",
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.data.customer.phone, "09121112222");
  assert.equal(created.data.customer.name, "عضو باشگاه");
  const secondOrder = await request("/api/v1/public/orders", {
    method: "POST",
    body: {
      storeSlug: "phone-club",
      customer: { phone: "٠٩١٢١١١٢٢٢٢" },
      items: [{ fruitId: "banana", grams: 500 }],
      containerId: "classic",
    },
  });
  assert.equal(secondOrder.response.status, 201);
  assert.equal(secondOrder.data.customer.phone, "09121112222");
  const club = await request("/api/v1/stores/" + store.data.id + "/customers", {
    jwt: token({ role: "store_admin", storeId: store.data.id }),
  });
  assert.equal(club.response.status, 200);
  assert.equal(club.data.length, 1);
  assert.equal(club.data[0].phone, "09121112222");
  assert.equal(club.data[0].orderCount, 2);
});

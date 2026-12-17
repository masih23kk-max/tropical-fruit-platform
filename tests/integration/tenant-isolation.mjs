import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const baseUrl = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const suffix = randomUUID().replaceAll("-", "").slice(0, 10);
const slugA = `tenant-a-${suffix}`;
const slugB = `tenant-b-${suffix}`;
const emailA = `owner-a-${suffix}@example.test`;
const emailB = `owner-b-${suffix}@example.test`;
const password = "Integration-Test-Password-2026!";
const originHeaders = { Origin: baseUrl, "Content-Type": "application/json" };

async function register(storeName, storeSlug, displayName, email) {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: originHeaders,
    body: JSON.stringify({ storeName, storeSlug, displayName, email, password }),
  });
  assert.equal(response.status, 201, `Registration failed: ${await response.text()}`);
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie, "Registration must issue a session cookie");
  return setCookie.split(";")[0];
}

async function api(path, cookie, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.method && options.method !== "GET" ? originHeaders : {}),
      Cookie: cookie,
      ...options.headers,
    },
  });
}

async function main() {
  const cookieA = await register("Tenant A", slugA, "Owner A", emailA);
  const cookieB = await register("Tenant B", slugB, "Owner B", emailB);

  const [storeA, storeB] = await Promise.all([
    prisma.store.findUniqueOrThrow({ where: { slug: slugA } }),
    prisma.store.findUniqueOrThrow({ where: { slug: slugB } }),
  ]);

  const [categoryA, categoryB] = await Promise.all([
    prisma.catalogCategory.create({ data: { storeId: storeA.id, name: "A fruits" } }),
    prisma.catalogCategory.create({ data: { storeId: storeB.id, name: "B fruits" } }),
  ]);
  const [itemA, itemB] = await Promise.all([
    prisma.catalogItem.create({
      data: { storeId: storeA.id, categoryId: categoryA.id, type: "FRUIT", name: "Fruit A", price: new Prisma.Decimal(10), unit: "kg", availableQty: new Prisma.Decimal(5) },
    }),
    prisma.catalogItem.create({
      data: { storeId: storeB.id, categoryId: categoryB.id, type: "FRUIT", name: "Fruit B", price: new Prisma.Decimal(20), unit: "kg", availableQty: new Prisma.Decimal(8) },
    }),
  ]);

  const [orderA, orderB] = await Promise.all([
    prisma.order.create({
      data: { storeId: storeA.id, orderNumber: `A-${suffix}`, deliveryMethod: "STORE_PICKUP", subtotal: 10, total: 10 },
    }),
    prisma.order.create({
      data: { storeId: storeB.id, orderNumber: `B-${suffix}`, deliveryMethod: "STORE_PICKUP", subtotal: 20, total: 20 },
    }),
  ]);

  const [contextA, contextB, storesA, catalogA, ordersA] = await Promise.all([
    api(`/api/stores/${slugA}/admin/context`, cookieA),
    api(`/api/stores/${slugB}/admin/context`, cookieA),
    api("/api/stores", cookieA),
    api(`/api/stores/${slugA}/catalog`, cookieA),
    api(`/api/stores/${slugA}/orders`, cookieA),
  ]);

  assert.equal(contextA.status, 200, "A's owner must access A");
  assert.equal(contextB.status, 404, "A's owner must not discover B's store context");
  const storesPayload = await storesA.json();
  assert.deepEqual(storesPayload.stores.map((store) => store.slug), [slugA], "Store selector must return only A's stores");

  assert.equal(catalogA.status, 200);
  const catalogPayload = await catalogA.json();
  assert.deepEqual(catalogPayload.items.map((item) => item.id), [itemA.id], "Catalog API must not return B's item");

  assert.equal(ordersA.status, 200);
  const ordersPayload = await ordersA.json();
  assert.deepEqual(ordersPayload.orders.map((order) => order.id), [orderA.id], "Orders API must not return B's order");

  const patchOtherOrder = await api(`/api/stores/${slugA}/orders/${orderB.id}`, cookieA, {
    method: "PATCH",
    body: JSON.stringify({ status: "CONFIRMED" }),
  });
  assert.equal(patchOtherOrder.status, 404, "A must not update B's order by guessing its ID");

  const patchOtherItem = await api(`/api/stores/${slugA}/catalog`, cookieA, {
    method: "PATCH",
    body: JSON.stringify({ id: itemB.id, name: "Compromised" }),
  });
  assert.equal(patchOtherItem.status, 404, "A must not update B's catalog item by guessing its ID");

  const foreignCategory = await api(`/api/stores/${slugA}/catalog`, cookieA, {
    method: "POST",
    body: JSON.stringify({ name: "Invalid linked fruit", type: "FRUIT", price: 5, availableQty: 1, categoryId: categoryB.id }),
  });
  assert.equal(foreignCategory.status, 400, "A must not attach B's category to a new catalog item");

  await assert.rejects(
    prisma.orderItem.create({
      data: {
        storeId: storeA.id,
        orderId: orderA.id,
        catalogItemId: itemB.id,
        itemName: "Cross-tenant item",
        itemType: "FRUIT",
        quantity: 1,
        unit: "kg",
        unitPrice: 20,
        lineTotal: 20,
      },
    }),
    (error) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003",
    "PostgreSQL composite foreign key must reject an A order linked to B catalog item",
  );

  const customerB = await prisma.customer.create({
    data: { storeId: storeB.id, phone: `+1555${suffix.slice(0, 7)}03`, fullName: "Customer B" },
  });
  await assert.rejects(
    prisma.order.create({
      data: {
        storeId: storeA.id,
        customerId: customerB.id,
        orderNumber: `CROSS-${suffix}`,
        deliveryMethod: "STORE_PICKUP",
        subtotal: 1,
        total: 1,
      },
    }),
    (error) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003",
    "PostgreSQL composite foreign key must reject an A order linked to B customer",
  );

  const contextBForB = await api(`/api/stores/${slugB}/admin/context`, cookieB);
  assert.equal(contextBForB.status, 200, "B's owner must still access B");

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const failedLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: originHeaders,
      body: JSON.stringify({ identifier: emailA, password: "Incorrect-Password-For-Test!" }),
    });
    assert.equal(failedLogin.status, 401, `Invalid login attempt ${attempt} should be rejected normally`);
  }
  const throttledLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: originHeaders,
    body: JSON.stringify({ identifier: emailA, password: "Incorrect-Password-For-Test!" }),
  });
  assert.equal(throttledLogin.status, 429, "Sixth login attempt must be rate limited");
  assert.equal(throttledLogin.headers.get("retry-after"), "900", "Rate limit must provide a 15-minute Retry-After");

  console.log("Tenant isolation and login rate-limit integration tests passed: session membership, tenant-scoped reads/updates, composite foreign keys, and 5-attempt login throttling.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

const { Pool } = require("pg");
const fs = require("node:fs");

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true"
        ? {
            rejectUnauthorized: true,
            ...(process.env.DATABASE_SSL_CA_FILE
              ? { ca: fs.readFileSync(process.env.DATABASE_SSL_CA_FILE, "utf8") }
              : {}),
          }
        : undefined,
      max: Number(process.env.DB_POOL_MAX || 10),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })
  : null;

// Surface unexpected idle-client failures without logging connection strings or credentials.
if (pool) {
  pool.on("error", () => {
    console.error("PostgreSQL pool reported an unexpected idle-client error");
  });
}

function isEnabled() { return Boolean(pool); }

async function ping() {
  if (!pool) return false;
  await pool.query("SELECT 1");
  return true;
}

async function listStores() {
  if (!pool) return null;
  const { rows } = await pool.query(
    "SELECT id, name, slug, active, created_at AS \"createdAt\" FROM stores ORDER BY created_at DESC"
  );
  return rows;
}

async function insertStore(store) {
  if (!pool) return null;
  const { rows } = await pool.query(
    "INSERT INTO stores (id, name, slug, active, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, slug, active, created_at AS \"createdAt\"",
    [store.id, store.name, store.slug, store.active, store.createdAt]
  );
  return rows[0];
}

async function findStore(id) {
  if (!pool) return null;
  const { rows } = await pool.query("SELECT id FROM stores WHERE id = $1 AND active = TRUE", [id]);
  return rows[0] || null;
}

async function findStoreBySlug(slug) {
  if (!pool) return null;
  const { rows } = await pool.query("SELECT id, name, slug, active FROM stores WHERE slug = $1 AND active = TRUE", [slug]);
  return rows[0] || null;
}

async function listOrders(storeId, limit = 100, offset = 0) {
  if (!pool) return null;
  const { rows } = await pool.query(
    "SELECT order_data FROM orders WHERE store_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
    [storeId, limit, offset]
  );
  return rows.map(row => row.order_data);
}

async function listCustomers(storeId, limit = 100, offset = 0) {
  if (!pool) return null;
  const query = `SELECT (ARRAY_AGG(order_data->'customer'->>'name' ORDER BY created_at DESC))[1] AS name, order_data->'customer'->>'phone' AS phone, COUNT(*)::INTEGER AS "orderCount", SUM(total)::BIGINT AS "totalSpent", MAX(created_at) AS "lastOrderAt" FROM orders WHERE store_id = $1 AND status <> 'cancelled' GROUP BY phone ORDER BY MAX(created_at) DESC LIMIT $2 OFFSET $3`;
  const { rows } = await pool.query(query, [storeId, limit, offset]);
  return rows;}

async function insertOrder(order) {
  if (!pool) return null;
  await pool.query(
    "INSERT INTO orders (id, code, store_id, customer_name, customer_phone, status, quantity, total, order_data, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)",
    [order.id, order.code, order.storeId, order.customer.name, order.customer.phone, order.status, order.quantity, order.total, JSON.stringify(order), order.createdAt]
  );
  return order;
}

async function findOrder(id) {
  if (!pool) return null;
  const { rows } = await pool.query("SELECT order_data FROM orders WHERE id = $1", [id]);
  return rows[0]?.order_data || null;
}

async function updateOrderStatus(order, expectedStatus) {
  if (!pool) return null;
  const { rows } = await pool.query(
    "UPDATE orders SET status = $2, updated_at = $3, order_data = $4::jsonb WHERE id = $1 AND status = $5 RETURNING id",
    [order.id, order.status, order.updatedAt, JSON.stringify(order), expectedStatus]
  );
  return rows.length ? order : null;
}

async function findUserByEmail(email) {
  if (!pool) return null;
  const { rows } = await pool.query(
    'SELECT id, email, password_hash AS "passwordHash", password_salt AS "passwordSalt", role, store_id AS "storeId", active, auth_version AS "authVersion" FROM users WHERE email = $1',
    [email]
  );
  return rows[0] || null;
}

async function findUserById(id) {
  if (!pool) return null;
  const { rows } = await pool.query(
    'SELECT id, email, password_hash AS "passwordHash", password_salt AS "passwordSalt", role, store_id AS "storeId", active, auth_version AS "authVersion" FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function updateUserPassword(id, passwordHash, passwordSalt) {
  if (!pool) return null;
  const { rows } = await pool.query(
    'UPDATE users SET password_hash = $2, password_salt = $3, auth_version = auth_version + 1 WHERE id = $1 AND active = TRUE RETURNING id, auth_version AS "authVersion", email, role, store_id AS "storeId", active',
    [id, passwordHash, passwordSalt]
  );
  return rows[0] || null;
}

async function updateUserActive(id, active) {
  if (!pool) return null;
  const { rows } = await pool.query(
    "UPDATE users SET active = $2, auth_version = auth_version + 1 WHERE id = $1 AND role = 'store_admin' RETURNING id, email, role, store_id AS \"storeId\", active, auth_version AS \"authVersion\"",
    [id, active]
  );
  return rows[0] || null;
}

async function listStoreAdmins(storeId) {
  if (!pool) return null;
  const { rows } = await pool.query(
    "SELECT id, email, role, store_id AS \"storeId\", active, created_at AS \"createdAt\" FROM users WHERE role = 'store_admin' AND store_id = $1 ORDER BY created_at DESC",
    [storeId]
  );
  return rows;
}

async function insertUser(user) {
  if (!pool) return null;
  const { rows } = await pool.query(
    'INSERT INTO users (id, email, password_hash, password_salt, role, store_id, active) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, email, role, store_id AS "storeId", active, auth_version AS "authVersion"',
    [user.id, user.email, user.passwordHash, user.passwordSalt, user.role, user.storeId, user.active]
  );
  return rows[0];
}

async function getStoreCatalog(storeId) {
  if (!pool) return null;
  const { rows } = await pool.query("SELECT catalog_data FROM store_catalogs WHERE store_id = $1", [storeId]);
  return rows[0]?.catalog_data || null;
}

async function saveStoreCatalog(storeId, catalog) {
  if (!pool) return null;
  const { rows } = await pool.query(
    "INSERT INTO store_catalogs (store_id, catalog_data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (store_id) DO UPDATE SET catalog_data = EXCLUDED.catalog_data, updated_at = NOW() RETURNING catalog_data",
    [storeId, JSON.stringify(catalog)]
  );
  return rows[0]?.catalog_data || null;
}


async function getSalesReport(storeId, firstDay) {
  if (!pool) return null;
  const summaryQuery = `SELECT COUNT(*)::INTEGER AS "orderCount", COUNT(*) FILTER (WHERE status <> 'cancelled')::INTEGER AS "activeOrderCount", COUNT(*) FILTER (WHERE status = 'cancelled')::INTEGER AS "cancelledOrderCount", COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'), 0)::BIGINT AS revenue, COUNT(*) FILTER (WHERE status = 'pending')::INTEGER AS pending, COUNT(*) FILTER (WHERE status = 'preparing')::INTEGER AS preparing, COUNT(*) FILTER (WHERE status = 'ready')::INTEGER AS ready, COUNT(*) FILTER (WHERE status = 'completed')::INTEGER AS completed, COUNT(*) FILTER (WHERE status = 'cancelled')::INTEGER AS cancelled FROM orders WHERE store_id = $1`;
  const { rows } = await pool.query(summaryQuery, [storeId]);
  const summary = rows[0];
  const dailyQuery = `SELECT (created_at AT TIME ZONE 'UTC')::DATE::TEXT AS date, COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'), 0)::BIGINT AS total FROM orders WHERE store_id = $1 AND (created_at AT TIME ZONE 'UTC')::DATE >= $2::DATE GROUP BY (created_at AT TIME ZONE 'UTC')::DATE ORDER BY (created_at AT TIME ZONE 'UTC')::DATE ASC`;
  const daily = await pool.query(dailyQuery, [storeId, firstDay]);
  const revenue = Number(summary.revenue);
  const activeOrderCount = Number(summary.activeOrderCount);
  return {
    orderCount: Number(summary.orderCount), activeOrderCount, cancelledOrderCount: Number(summary.cancelledOrderCount), revenue,
    averageOrderValue: activeOrderCount ? Math.round(revenue / activeOrderCount) : 0,
    statusCounts: { pending: Number(summary.pending), preparing: Number(summary.preparing), ready: Number(summary.ready), completed: Number(summary.completed), cancelled: Number(summary.cancelled) },
    dailyRevenue: daily.rows.map(row => ({ date: row.date, total: Number(row.total) })),
  };
}

async function close() {
  if (pool) await pool.end();
}

module.exports = { isEnabled, ping, listStores, insertStore, findStore, findStoreBySlug, listOrders, listCustomers, insertOrder, findOrder, updateOrderStatus, findUserByEmail, findUserById, updateUserPassword, updateUserActive, listStoreAdmins, insertUser, getStoreCatalog, saveStoreCatalog, getSalesReport, close };

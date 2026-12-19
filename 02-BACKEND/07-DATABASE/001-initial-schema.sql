-- Tropical Modern PostgreSQL schema
-- Apply with a migration runner or psql. Prices and totals are integer IRR.

CREATE TABLE IF NOT EXISTS stores (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug VARCHAR(30) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,30}$'),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  store_id UUID NOT NULL REFERENCES stores(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'preparing', 'ready', 'completed', 'cancelled')),
  quantity SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  total BIGINT NOT NULL CHECK (total >= 0),
  order_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS orders_store_created_idx
  ON orders (store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx
  ON orders (status, created_at DESC);

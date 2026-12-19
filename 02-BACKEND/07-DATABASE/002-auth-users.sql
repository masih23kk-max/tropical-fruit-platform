-- Persisted admin accounts for JWT login.
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt VARCHAR(128) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('owner_admin', 'store_admin')),
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((role = 'owner_admin' AND store_id IS NULL) OR (role = 'store_admin' AND store_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS users_store_idx ON users (store_id) WHERE store_id IS NOT NULL;

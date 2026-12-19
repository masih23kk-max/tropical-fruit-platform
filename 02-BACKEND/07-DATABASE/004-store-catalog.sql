-- Store-specific catalog price overrides (all amounts in integer IRR).
CREATE TABLE IF NOT EXISTS store_catalogs (
  store_id UUID PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
  catalog_data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

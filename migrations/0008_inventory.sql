ALTER TABLE products ADD COLUMN minimum_stock REAL NOT NULL DEFAULT 0 CHECK(minimum_stock>=0);
ALTER TABLE products ADD COLUMN storage_location TEXT NOT NULL DEFAULT '';
CREATE TABLE stock_movements (
  id TEXT PRIMARY KEY NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_code TEXT NOT NULL,
  stock_type TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('in','out','count','opening')),
  quantity REAL NOT NULL,
  delta REAL NOT NULL,
  before_quantity REAL NOT NULL,
  after_quantity REAL NOT NULL CHECK(after_quantity>=0),
  reason TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  request_body TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL
);
CREATE INDEX stock_movements_product ON stock_movements(product_id,created DESC);
CREATE INDEX stock_movements_date ON stock_movements(created DESC);

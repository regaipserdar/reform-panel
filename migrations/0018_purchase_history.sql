ALTER TABLE products ADD COLUMN purchase_price_updated_at TEXT NOT NULL DEFAULT '';
CREATE TABLE product_price_history (
 id TEXT PRIMARY KEY NOT NULL, product_id TEXT NOT NULL, product_name TEXT NOT NULL,
 product_code TEXT NOT NULL, supplier_id TEXT NOT NULL DEFAULT '', supplier_name TEXT NOT NULL DEFAULT '',
 stock_type TEXT NOT NULL, currency TEXT NOT NULL, net_price REAL NOT NULL, gross_price REAL NOT NULL,
 vat_rate REAL NOT NULL, source TEXT NOT NULL CHECK(source IN ('baseline','card')),
 actor_id TEXT NOT NULL, actor_name TEXT NOT NULL, created TEXT NOT NULL
);
CREATE INDEX price_history_product ON product_price_history(product_id,created DESC,id);
INSERT INTO product_price_history
 SELECT 'baseline-'||p.id,p.id,p.product_name,p.product_code,p.supplier,coalesce(s.supplier_name,''),p.stock_type,
 CASE p.currency WHEN 'TL' THEN 'TRY' WHEN 'YEN' THEN 'JPY' WHEN '' THEN 'TRY' ELSE p.currency END,
 p.purchase_price_excl_vat,p.purchase_price_incl_vat,p.kdv_vat_rate,'baseline','','Sistem',strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM products p LEFT JOIN supplier s ON s.id=p.supplier;
CREATE TABLE product_purchases (
 id TEXT PRIMARY KEY NOT NULL, product_id TEXT NOT NULL, product_name TEXT NOT NULL, product_code TEXT NOT NULL,
 supplier_id TEXT NOT NULL, supplier_name TEXT NOT NULL, stock_type TEXT NOT NULL,
 purchased_on TEXT NOT NULL, quantity REAL NOT NULL CHECK(quantity>0), unit_price REAL NOT NULL CHECK(unit_price>=0),
 currency TEXT NOT NULL, vat_rate REAL NOT NULL CHECK(vat_rate>=0 AND vat_rate<=100),
 net_total REAL NOT NULL CHECK(net_total>=0), gross_total REAL NOT NULL CHECK(gross_total>=0),
 add_to_stock INTEGER NOT NULL CHECK(add_to_stock IN (0,1)), reference TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
 actor_id TEXT NOT NULL, actor_name TEXT NOT NULL, created TEXT NOT NULL, request_body TEXT NOT NULL,
 voided_at TEXT NOT NULL DEFAULT '', void_reason TEXT NOT NULL DEFAULT '', voided_by TEXT NOT NULL DEFAULT ''
);
CREATE INDEX purchases_product ON product_purchases(product_id,purchased_on DESC,created DESC,id);
CREATE INDEX purchases_compare ON product_purchases(product_id,supplier_id,currency,stock_type,purchased_on,created,id);
CREATE INDEX audit_date ON audit_log(created DESC,id);
CREATE INDEX audit_action_date ON audit_log(action,created DESC);

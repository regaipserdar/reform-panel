CREATE TABLE work_orders (
 id TEXT PRIMARY KEY NOT NULL,
 invoice_root TEXT NOT NULL UNIQUE,
 source_invoice TEXT NOT NULL,
 invoice_number TEXT NOT NULL DEFAULT '',
 customer_id TEXT NOT NULL DEFAULT '', customer_name TEXT NOT NULL DEFAULT '',
 customer_address TEXT NOT NULL DEFAULT '', contact_name TEXT NOT NULL DEFAULT '', contact_phone TEXT NOT NULL DEFAULT '',
 title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
 scope_items TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(scope_items) AND json_type(scope_items)='array'),
 status TEXT NOT NULL DEFAULT 'Planlama bekliyor' CHECK(status IN('Planlama bekliyor','Planlandı','Devam Ediyor','Bekliyor','Tamamlandı','İptal Edildi')),
 priority TEXT NOT NULL DEFAULT 'Normal' CHECK(priority IN('Normal','Yüksek','Acil')),
 start_at TEXT NOT NULL DEFAULT '', end_at TEXT NOT NULL DEFAULT '',
 calendar_color TEXT NOT NULL DEFAULT 'auto', cancellation_reason TEXT NOT NULL DEFAULT '',
 completed_at TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL,
 created TEXT NOT NULL, updated TEXT NOT NULL
);
CREATE INDEX work_orders_customer ON work_orders(customer_id,updated);
CREATE INDEX work_orders_dates ON work_orders(start_at,end_at);
CREATE TABLE work_order_assignments (
 work_order_id TEXT NOT NULL REFERENCES work_orders(id), user_id TEXT NOT NULL REFERENCES users(id),
 PRIMARY KEY(work_order_id,user_id)
);
CREATE INDEX work_order_assigned_user ON work_order_assignments(user_id,work_order_id);
CREATE TABLE work_order_evidence (
 id TEXT PRIMARY KEY NOT NULL,
 work_order_id TEXT NOT NULL REFERENCES work_orders(id),
 uploader_id TEXT NOT NULL REFERENCES users(id), uploader_name TEXT NOT NULL,
 request_id TEXT NOT NULL,
 storage_key TEXT NOT NULL UNIQUE,
 original_name TEXT NOT NULL, content_type TEXT NOT NULL,
 size INTEGER NOT NULL CHECK(size>0 AND size<=15728640),
 caption TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL CHECK(kind IN('photo','document')),
 created TEXT NOT NULL, updated TEXT NOT NULL,
 deleted_at TEXT NOT NULL DEFAULT '', deleted_by TEXT NOT NULL DEFAULT '',
 UNIQUE(work_order_id,uploader_id,request_id)
);
CREATE INDEX work_order_evidence_order ON work_order_evidence(work_order_id,created);
UPDATE roles SET permissions=json_set(permissions,'$.jobs','write'),updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id='operator';

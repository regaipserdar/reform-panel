ALTER TABLE sessions ADD COLUMN id TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN ip TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT '';
UPDATE sessions SET id=lower(hex(randomblob(16))), created_at=expires-28800, last_seen=expires-28800;
CREATE UNIQUE INDEX sessions_id ON sessions(id);
CREATE INDEX sessions_user ON sessions(user_id);
ALTER TABLE invoices ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
ALTER TABLE invoices ADD COLUMN deleted_at TEXT NOT NULL DEFAULT '';
ALTER TABLE vehicles ADD COLUMN odometer REAL NOT NULL DEFAULT 0;
CREATE TABLE vehicle_maintenance (
  id TEXT PRIMARY KEY NOT NULL,
  vehicle TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Planlandı',
  due_date TEXT NOT NULL DEFAULT '',
  due_km REAL NOT NULL DEFAULT 0,
  completed_date TEXT NOT NULL DEFAULT '',
  completed_km REAL NOT NULL DEFAULT 0,
  quantity REAL NOT NULL DEFAULT 1,
  unit_cost REAL NOT NULL DEFAULT 0,
  labor_cost REAL NOT NULL DEFAULT 0,
  vat_rate REAL NOT NULL DEFAULT 20,
  total_cost REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);
CREATE INDEX maintenance_vehicle ON vehicle_maintenance(vehicle, due_date);
CREATE TABLE audit_log (
  id TEXT PRIMARY KEY NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  root_id TEXT NOT NULL,
  details TEXT NOT NULL CHECK(json_valid(details)),
  created TEXT NOT NULL
);
CREATE INDEX audit_entity ON audit_log(root_id, created);

CREATE TABLE accounting_entries (
 id TEXT PRIMARY KEY NOT NULL,
 title TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'Diğer',
 direction TEXT NOT NULL CHECK(direction IN('receivable','payable')),
 amount REAL NOT NULL CHECK(amount>0), paid_amount REAL NOT NULL DEFAULT 0 CHECK(paid_amount>=0 AND paid_amount<=amount),
 currency TEXT NOT NULL CHECK(currency IN('TRY','USD','EUR','GBP','JPY')),
 due_date TEXT NOT NULL DEFAULT '', payment_date TEXT NOT NULL DEFAULT '',
 customer_id TEXT NOT NULL DEFAULT '', invoice_id TEXT NOT NULL DEFAULT '',
 counterparty TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
 is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN(0,1)),
 created_by TEXT NOT NULL, created TEXT NOT NULL, updated TEXT NOT NULL
);
CREATE INDEX accounting_entries_due ON accounting_entries(due_date,is_archived);
CREATE TABLE accounting_sheets (
 id TEXT PRIMARY KEY NOT NULL, invoice_id TEXT NOT NULL UNIQUE,
 invoice_root TEXT NOT NULL, invoice_number TEXT NOT NULL, invoice_version REAL NOT NULL,
 title TEXT NOT NULL, customer_id TEXT NOT NULL DEFAULT '', customer_name TEXT NOT NULL DEFAULT '',
 source_updated TEXT NOT NULL, source_status TEXT NOT NULL,
 base_currency TEXT NOT NULL, basis TEXT NOT NULL DEFAULT 'net' CHECK(basis IN('net','gross')),
 sale_vat_mode TEXT NOT NULL DEFAULT 'unknown' CHECK(sale_vat_mode IN('unknown','included','excluded')),
 fx_rates TEXT NOT NULL DEFAULT '{"TRY":1}' CHECK(json_valid(fx_rates) AND json_type(fx_rates)='object'),
 rate_date TEXT NOT NULL DEFAULT '', lines TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(lines) AND json_type(lines)='array'),
 note TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL, created TEXT NOT NULL, updated TEXT NOT NULL
);
CREATE INDEX accounting_sheets_family ON accounting_sheets(invoice_root);

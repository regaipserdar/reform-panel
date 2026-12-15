ALTER TABLE invoices ADD COLUMN rate_snapshot TEXT CHECK(rate_snapshot IS NULL OR json_valid(rate_snapshot));
CREATE INDEX invoices_root_version ON invoices(original_invoice, version);
CREATE INDEX invoices_number ON invoices(invoice_number COLLATE NOCASE);

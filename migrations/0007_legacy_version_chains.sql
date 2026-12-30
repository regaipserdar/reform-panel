-- A V1 root followed by a uniquely numbered V1,V2,... child chain is shifted together.
-- Materialize the mapping so updates cannot change the selection midway through the repair.
CREATE TABLE _reform_version_repair (
  id TEXT PRIMARY KEY NOT NULL,
  root_id TEXT NOT NULL,
  previous_version REAL NOT NULL,
  next_version REAL NOT NULL,
  invoice_number TEXT NOT NULL
);
INSERT INTO _reform_version_repair
SELECT i.id,i.original_invoice,i.version,i.version+1,i.invoice_number FROM invoices i
JOIN invoices root ON root.id=i.original_invoice
WHERE root.original_invoice='' AND root.version=1
  AND EXISTS (SELECT 1 FROM invoices first WHERE first.original_invoice=root.id AND first.version=1)
  AND NOT EXISTS (SELECT 1 FROM invoices duplicate WHERE duplicate.original_invoice=root.id GROUP BY duplicate.version HAVING count(*)>1)
  AND NOT EXISTS (SELECT 1 FROM invoices invalid WHERE invalid.original_invoice=root.id AND (invalid.version<1 OR invalid.version<>CAST(invalid.version AS INTEGER)));

INSERT INTO audit_log (id,actor_id,action,entity_id,root_id,details,created)
SELECT lower(hex(randomblob(16))),'migration:0007','invoice.data-repair',id,root_id,
  json_object('note','Tekrarlanan V1 düzeltildi. Bağlı sürümler sıraları korunarak bir artırıldı. Teklif numarası korundu.',
    'previousVersion',previous_version,'newVersion',next_version,'invoiceNumber',invoice_number),strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM _reform_version_repair;

UPDATE invoices SET version=(SELECT next_version FROM _reform_version_repair WHERE id=invoices.id),
  updated=strftime('%Y-%m-%dT%H:%M:%fZ','now'),
  version_history=json_insert(CASE WHEN json_type(version_history)='array' THEN version_history ELSE '[]' END,'$[#]',
    json_object('version',version+1,'user','migration:0007','sourceId',id,'timestamp',strftime('%Y-%m-%dT%H:%M:%fZ','now'),
      'changes',json_array(json_object('field','version','previousValue',version,'newValue',version+1))))
WHERE id IN (SELECT id FROM _reform_version_repair);
DROP TABLE _reform_version_repair;

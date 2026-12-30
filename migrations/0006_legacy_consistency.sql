-- Only an unambiguous single child of a V1 root can be renumbered automatically.
INSERT INTO audit_log (id,actor_id,action,entity_id,root_id,details,created)
SELECT lower(hex(randomblob(16))),'migration:0006','invoice.data-repair',i.id,i.original_invoice,
  json_object('note','Eski kayıttaki bağlı V1 sürümü V2 olarak düzeltildi. Teklif numarası korundu.',
    'previousVersion',1,'newVersion',2,'invoiceNumber',i.invoice_number),strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM invoices i
WHERE i.version=1 AND i.original_invoice<>''
  AND EXISTS (SELECT 1 FROM invoices r WHERE r.id=i.original_invoice AND r.original_invoice='' AND r.version=1)
  AND (SELECT count(*) FROM invoices sibling WHERE sibling.original_invoice=i.original_invoice)=1;

UPDATE invoices SET version=2,updated=strftime('%Y-%m-%dT%H:%M:%fZ','now'),
  version_history=json_insert(CASE WHEN json_type(version_history)='array' THEN version_history ELSE '[]' END,'$[#]',
    json_object('version',2,'user','migration:0006','sourceId',id,'timestamp',strftime('%Y-%m-%dT%H:%M:%fZ','now'),
      'changes',json_array(json_object('field','version','previousValue',1,'newValue',2))))
WHERE version=1 AND original_invoice<>''
  AND EXISTS (SELECT 1 FROM invoices r WHERE r.id=invoices.original_invoice AND r.original_invoice='' AND r.version=1)
  AND (SELECT count(*) FROM invoices sibling WHERE sibling.original_invoice=invoices.original_invoice)=1;

-- Old null end dates were serialized as the Unix epoch. Use the approved zero-duration fallback.
INSERT INTO audit_log (id,actor_id,action,entity_id,root_id,details,created)
SELECT lower(hex(randomblob(16))),'migration:0006','event.data-repair',id,id,
  json_object('note','Geçersiz bitiş tarihi başlangıç tarihine eşitlendi.','previousEnd',end_date,'newEnd',start_date),
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM events WHERE julianday(end_date)=julianday('1970-01-01') AND julianday(start_date)>julianday(end_date);

UPDATE events SET end_date=start_date,updated=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE julianday(end_date)=julianday('1970-01-01') AND julianday(start_date)>julianday(end_date);

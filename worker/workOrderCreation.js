import {audit} from './audit.js';
// Called inside the same D1 batch as the successful quote write and its audit.
// A quote family owns one work order; later versions never rewrite its accepted scope.
export function workOrderStatements(db,user,invoiceId,stamp){
 const created=new Date().toISOString();
 const id=crypto.randomUUID().replaceAll('-','').slice(0,15);
 return [db.prepare(`INSERT INTO work_orders(id,invoice_root,source_invoice,invoice_number,customer_id,customer_name,customer_address,contact_name,contact_phone,title,description,scope_items,created_by,created,updated)
 SELECT ?,CASE WHEN q.original_invoice='' THEN q.id ELSE q.original_invoice END,q.id,q.invoice_number,q.customer,coalesce(c.name,''),coalesce(c.customer_address,''),
 coalesce(nullif(trim(coalesce(json_extract(q.contacts_info,'$[0].name'),'')||' '||coalesce(json_extract(q.contacts_info,'$[0].surname'),'')),''),(SELECT trim(p.name||' '||p.surname) FROM personel p WHERE p.id IN (SELECT value FROM json_each(q.selected_contacts)) LIMIT 1),''),
 coalesce(nullif(json_extract(q.contacts_info,'$[0].cellphone'),''),nullif(json_extract(q.contacts_info,'$[0].phone'),''),(SELECT CASE WHEN p.cellphone<>'' THEN p.cellphone ELSE p.phone END FROM personel p WHERE p.id IN (SELECT value FROM json_each(q.selected_contacts)) LIMIT 1),''),
 CASE WHEN trim(q.title)='' THEN q.invoice_number ELSE q.title END,'',
 coalesce((SELECT json_group_array(json_object('name',coalesce(json_extract(value,'$.product_name'),json_extract(value,'$.name'),''),'code',coalesce(json_extract(value,'$.product_code'),''),'quantity',json_extract(value,'$.quantity'),'unit',coalesce(json_extract(value,'$.unit'),json_extract(value,'$.stock_type'),''))) FROM json_each(CASE WHEN json_valid(q.products) THEN q.products ELSE '[]' END) WHERE type='object'),'[]'),?,?,?
 FROM invoices q LEFT JOIN customers c ON c.id=q.customer
 WHERE q.id=? AND q.updated=? AND q.status='Onaylandı' AND q.archived=0 AND q.deleted_at=''
 AND NOT EXISTS(SELECT 1 FROM invoices newer WHERE newer.original_invoice=CASE WHEN q.original_invoice='' THEN q.id ELSE q.original_invoice END AND newer.version>q.version)
 ON CONFLICT(invoice_root) DO NOTHING`).bind(id,user.id,created,created,invoiceId,stamp),
 audit(db,user,'work_order.create',id,id,{actorName:user.name || user.username,invoice_id:invoiceId,message:'Kabul edilen tekliften iş emri oluşturuldu.'},true)];
}

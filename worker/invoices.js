import { check, json, readBody, record } from './common.js';
import { audit } from './audit.js';

export async function invoiceFamily(db, id) {
  const row = await db.prepare('SELECT * FROM invoices WHERE id=?').bind(id).first();
  check(row, 404, 'Teklif bulunamadı.');
  const root = row.original_invoice || row.id;
  const { results } = await db.prepare('SELECT * FROM invoices WHERE id=? OR original_invoice=? ORDER BY version DESC,created DESC')
    .bind(root, root).all();
  check(results.some((item) => item.id === root), 409, 'Ana teklif bulunamadı.');
  return { row, root, rows: results };
}

export async function invoiceLifecycle(req, db, user, id, action) {
  const { root, rows } = await invoiceFamily(db, id);
  const input = await readBody(req);
  const latest = rows[0];
  check(input.expectedUpdated === latest.updated && input.expectedLatestId === latest.id,
    409, 'Teklif değişmiş. Listeyi yenileyin.');
  const isTrash = !!latest.deleted_at;
  check(action === 'restore' ? isTrash : !isTrash, 409, 'Teklifin durumu değişmiş. Listeyi yenileyin.');
  const column = ['trash', 'restore'].includes(action) ? 'deleted_at' : 'archived';
  const stamp = new Date(Math.max(Date.now(), Date.parse(latest.updated || 0) + 1 || 0)).toISOString();
  const value = action === 'trash' ? stamp : action === 'restore' ? '' : action === 'archive' ? 1 : 0;
  const [changed] = await db.batch([
    db.prepare('UPDATE invoices SET ' + column + '=?,updated=? WHERE (id=? OR original_invoice=?) ' +
      'AND EXISTS (SELECT 1 FROM invoices WHERE id=? AND updated=?) ' +
      'AND NOT EXISTS (SELECT 1 FROM invoices WHERE (id=? OR original_invoice=?) AND version>?) RETURNING id')
      .bind(value, stamp, root, root, latest.id, latest.updated, root, root, latest.version),
    audit(db, user, 'invoice.' + action, id, root, { versions: rows.length }, true),
  ]);
  check(changed.results.length, 409, 'Teklif değişmiş. Listeyi yenileyin.');
  return json({ ok: true, affected: changed.results.length });
}

export async function rollbackRequest(req, db, id) {
  const { row, rows, root } = await invoiceFamily(db, id);
  const latest = rows[0];
  const input = await readBody(req);
  check(input.expectedLatestId === latest.id && input.expectedUpdated === latest.updated,
    409, 'Son sürüm değişmiş. Geçmişi yenileyin.');
  check(typeof input.note === 'string' && input.note.trim(), 400, 'Geri dönüş notu girin.');
  check(row.id !== latest.id, 400, 'Bu zaten son sürüm.');
  const data = record('invoices', row);
  // Uploaded reports remain attached to their original historical record.
  delete data.report;
  return new Request(req.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    ...data, original_invoice: root, version: latest.version + 1,
    invoice_number: rows.find((r) => r.id === root).invoice_number + '-V' + (latest.version + 1),
    sourceId: row.id, expectedUpdated: row.updated, expectedLatestId: latest.id,
    version_note: input.note.trim(), restoredFrom: row.id,
  }) });
}

export async function invoiceAudit(db, id) {
  const { root } = await invoiceFamily(db, id);
  const { results } = await db.prepare("SELECT a.id,a.action,a.entity_id,a.details,a.created,coalesce(u.name,'Sistem') AS name,u.username " +
    'FROM audit_log a LEFT JOIN users u ON a.actor_id=u.id WHERE a.root_id=? ORDER BY a.created DESC,a.id DESC')
    .bind(root).all();
  return json({ items: results.map((r) => ({ ...r, details: JSON.parse(r.details) })) });
}

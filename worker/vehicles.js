import { check, json } from './common.js';

export async function maintenanceHistory(db, id, params) {
  check(await db.prepare('SELECT id FROM vehicle_maintenance WHERE id=?').bind(id).first(), 404, 'Bakım kaydı bulunamadı.');
  const page = Number(params.get('page') || 1), perPage = 20;
  check(Number.isSafeInteger(page) && page > 0 && page <= 100000);
  const where = " FROM audit_log WHERE entity_id=? AND action IN ('vehicle_maintenance.create','vehicle_maintenance.update')";
  const [count, rows] = await db.batch([
    db.prepare('SELECT COUNT(*) AS n' + where).bind(id),
    db.prepare('SELECT id,action,details,created' + where + ' ORDER BY created DESC,id DESC LIMIT ? OFFSET ?').bind(id,perPage,(page-1)*perPage),
  ]);
  return json({ items: rows.results.map((row) => ({ ...row, details: JSON.parse(row.details) })), page, totalPages: Math.ceil(count.results[0].n/perPage), totalItems: count.results[0].n });
}

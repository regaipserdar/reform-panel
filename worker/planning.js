import { check, json } from './common.js';
export async function planningHistory(db, table, id, params) {
  check(['events','vehicle_maintenance'].includes(table),404);
  check(await db.prepare('SELECT id FROM '+table+' WHERE id=?').bind(id).first(),404,'Kayıt bulunamadı.');
  const page=Number(params.get('page') || 1), perPage=20;
  check(Number.isSafeInteger(page) && page>0 && page<=100000,400,'Sayfa geçersiz.');
  const where=' FROM audit_log WHERE entity_id=? AND action IN (?,?)';
  const args=[id,table+'.create',table+'.update'];
  const [count,rows]=await db.batch([db.prepare('SELECT COUNT(*) AS n'+where).bind(...args),db.prepare('SELECT id,details,created,action'+where+' ORDER BY created DESC,id DESC LIMIT ? OFFSET ?').bind(...args,perPage,(page-1)*perPage)]);
  return json({items:rows.results.map(row=>({...row,details:JSON.parse(row.details)})),page,totalItems:count.results[0].n,totalPages:Math.ceil(count.results[0].n/perPage)});
}

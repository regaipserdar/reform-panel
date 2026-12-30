import { check, json, readBody, record } from './common.js';
import { stockChange } from '../FrontEnd/src/domain/inventory.mjs';
import {audit} from './audit.js';

export function movementStatement(db, user, product, movement, id = crypto.randomUUID(), requestBody = '') {
  return db.prepare('INSERT INTO stock_movements (id,product_id,product_name,product_code,stock_type,kind,quantity,delta,before_quantity,after_quantity,reason,actor_id,actor_name,request_body,created) ' +
    'SELECT ?,?,?,(SELECT product_code FROM products WHERE id=?),?,?,?,?,?,?,?,?,?,?,? WHERE changes()=1')
    .bind(id, product.id, product.product_name || '', product.id, product.stock_type || '', movement.kind,
      movement.quantity, movement.delta, movement.before, movement.after, movement.reason,
      user.id, user.name || user.username, requestBody, product.updated);
}

export async function listMovements(db, productId, params) {
  const page = Number(params.get('page') || 1), perPage = Math.min(Number(params.get('perPage') || 20), 100);
  check(Number.isSafeInteger(page) && page > 0 && page <= 100000 && Number.isInteger(perPage) && perPage > 0);
  const where = productId ? ' WHERE product_id=?' : '';
  const args = productId ? [productId] : [];
  const [count, rows] = await db.batch([
    db.prepare('SELECT count(*) AS total FROM stock_movements' + where).bind(...args),
    db.prepare('SELECT id,product_id,product_name,product_code,stock_type,kind,quantity,delta,before_quantity,after_quantity,reason,actor_name,created FROM stock_movements' + where + ' ORDER BY created DESC,id DESC LIMIT ? OFFSET ?')
      .bind(...args, perPage, (page - 1) * perPage),
  ]);
  return json({ items: rows.results, totalItems: count.results[0].total, page, totalPages: Math.ceil(count.results[0].total / perPage) });
}

export async function adjustStock(req, db, user, productId) {
  const input = await readBody(req);
  check(typeof input.requestId === 'string' && /^[\da-f-]{36}$/i.test(input.requestId), 400, 'İşlem kimliği geçersiz.');
  check(typeof input.reason === 'string' && input.reason.trim() && input.reason.length <= 500, 400, 'İşlem nedeni girin (en fazla 500 karakter).');
  check(typeof input.expectedUpdated === 'string', 400, 'Ürünü yenileyip tekrar deneyin.');
  const payload = JSON.stringify({ productId, kind: input.kind, quantity: input.quantity, reason: input.reason.trim(), actor: user.id });
  async function existing() {
    const row = await db.prepare('SELECT * FROM stock_movements WHERE id=?').bind(input.requestId).first();
    if (row) check(row.request_body === payload, 409, 'İşlem kimliği başka bir kayıt için kullanılmış.');
    return row;
  }
  const product = await db.prepare('SELECT * FROM products WHERE id=?').bind(productId).first();
  check(product, 404, 'Ürün bulunamadı.');
  if (await existing()) {
    const fresh = await db.prepare('SELECT * FROM products WHERE id=?').bind(productId).first();
    check(fresh, 404, 'Ürün bulunamadı.');
    return json({ product: record('products', fresh), repeated: true });
  }
  check(product.updated === input.expectedUpdated, 409, 'Ürün değişmiş. Listeyi yenileyip işlemi tekrar açın.');
  let movement;
  try { movement = stockChange(product.stock_quantity, input.kind, input.quantity); }
  catch (e) { check(false, 400, e.message); }
  check(movement.delta !== 0, 400, 'Sayım miktarı mevcut stokla aynı.');
  const stamp = new Date(Math.max(Date.now(), Date.parse(product.updated || 0) + 1 || 0)).toISOString();
  const [changed] = await db.batch([
    db.prepare('UPDATE products SET stock_quantity=?,updated=? WHERE id=? AND updated=? AND NOT EXISTS (SELECT 1 FROM stock_movements WHERE id=?) RETURNING *')
      .bind(movement.after, stamp, productId, product.updated, input.requestId),
    movementStatement(db, user, { ...product, updated: stamp }, { ...movement, kind: input.kind, reason: input.reason.trim() }, input.requestId, payload),
    audit(db,user,'stock.'+input.kind,input.requestId,productId,{title:product.product_name,reason:input.reason.trim(),changes:[{field:'stock_quantity',previousValue:movement.before,newValue:movement.after}]},true),
  ]);
  if (!changed.results.length) {
    check(await existing(), 409, 'Stok başka bir işlemle değişmiş. Listeyi yenileyin.');
    const fresh = await db.prepare('SELECT * FROM products WHERE id=?').bind(productId).first();
    check(fresh, 404, 'Ürün bulunamadı.');
    return json({ product: record('products', fresh), repeated: true });
  }
  return json({ product: record('products', changed.results[0]), repeated: false });
}

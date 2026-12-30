import {check,json,readBody,record} from './common.js';
import {audit} from './audit.js';
import {movementStatement} from './inventory.js';
import {stockChange} from '../FrontEnd/src/domain/inventory.mjs';
import {purchaseAmounts,purchaseCurrencies,validPurchaseDay,priceDifference} from '../FrontEnd/src/domain/purchases.mjs';
const priceFields=['purchase_price_excl_vat','purchase_price_incl_vat','supplier','currency','stock_type','kdv_vat_rate'];
const adminGuard="EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin')";
const stampAfter=old=>new Date(Math.max(Date.now(),Date.parse(old || 0)+1 || 0)).toISOString();
export const priceChanged=(fields,old)=>old?priceFields.some(key=>key in fields && fields[key]!==old[key]):['purchase_price_excl_vat','purchase_price_incl_vat'].some(key=>key in fields);
export function priceHistoryStatement(db,user,id,stamp){
 return db.prepare("INSERT INTO product_price_history SELECT ?,p.id,p.product_name,p.product_code,p.supplier,coalesce(s.supplier_name,''),p.stock_type,CASE p.currency WHEN 'TL' THEN 'TRY' WHEN 'YEN' THEN 'JPY' WHEN '' THEN 'TRY' ELSE p.currency END,p.purchase_price_excl_vat,p.purchase_price_incl_vat,p.kdv_vat_rate,'card',?,?,? FROM products p LEFT JOIN supplier s ON s.id=p.supplier WHERE p.id=? AND changes()>0").bind(crypto.randomUUID(),user.id,user.name || user.username,stamp,id);
}
const pageParams=params=>{
 const page=Number(params.get('page') || 1),perPage=Number(params.get('perPage') || 15);
 check(Number.isSafeInteger(page) && page>0 && page<=100000 && Number.isInteger(perPage) && perPage>0 && perPage<=100,400,'Sayfa geçersiz.');return {page,perPage};
};
const publicPurchase=row=>{const {request_body,...data}=row;return {...data,add_to_stock:Boolean(data.add_to_stock),comparison:row.voided_at?null:priceDifference(row.unit_price,row.previous_price)};};
export async function purchaseHistory(db,id,params,prices=false){
 const {page,perPage}=pageParams(params),supplier=params.get('supplier') || '';
 check(supplier.length<=100,400);
 if(prices){const [count,rows]=await db.batch([db.prepare('SELECT count(*) n FROM product_price_history WHERE product_id=?').bind(id),db.prepare('SELECT * FROM product_price_history WHERE product_id=? ORDER BY created DESC,id DESC LIMIT ? OFFSET ?').bind(id,perPage,(page-1)*perPage)]);return json({items:rows.results,page,totalItems:count.results[0].n,totalPages:Math.ceil(count.results[0].n/perPage)});}
 const where='p.product_id=?'+(supplier?' AND p.supplier_id=?':''),args=[id,...(supplier?[supplier]:[])];
 const [count,rows]=await db.batch([
  db.prepare('SELECT count(*) n FROM product_purchases p WHERE '+where).bind(...args),
  db.prepare(`WITH compared AS (SELECT id,lag(unit_price) OVER same AS previous_price,lag(purchased_on) OVER same AS previous_date FROM product_purchases WHERE product_id=? AND voided_at='' WINDOW same AS (PARTITION BY supplier_id,currency,stock_type ORDER BY purchased_on,created,id)) SELECT p.*,c.previous_price,c.previous_date FROM product_purchases p LEFT JOIN compared c ON c.id=p.id WHERE ${where} ORDER BY p.purchased_on DESC,p.created DESC,p.id DESC LIMIT ? OFFSET ?`).bind(id,...args,perPage,(page-1)*perPage),
 ]);
 return json({items:rows.results.map(publicPurchase),page,totalItems:count.results[0].n,totalPages:Math.ceil(count.results[0].n/perPage)});
}
export async function createPurchase(req,db,user,id){
 const input=await readBody(req),today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});
 check(typeof input.requestId==='string' && /^[\da-f-]{36}$/i.test(input.requestId),400,'İşlem kimliği geçersiz.');
 check(validPurchaseDay(input.purchased_on) && input.purchased_on<=today,400,'Geçerli, gelecekte olmayan bir alım tarihi girin.');
 check(typeof input.supplier_id==='string' && input.supplier_id && purchaseCurrencies.includes(input.currency) && typeof input.add_to_stock==='boolean',400,'Tedarikçi, para birimi ve stok seçimi gerekli.');
 for(const key of ['reference','note'])check(typeof input[key]==='string' && input[key].length<=(key==='note'?1000:120),400,'Belge numarası veya not geçersiz.');
 for(const key of ['quantity','unit_price','vat_rate'])check(typeof input[key]==='number',400,'Tutar ve miktarlar sayı olmalı.');
 let amounts;try{amounts=purchaseAmounts(input.quantity,input.unit_price,input.vat_rate);}catch(e){check(false,400,e.message);}
 const payload=JSON.stringify({product:id,supplier_id:input.supplier_id,purchased_on:input.purchased_on,quantity:input.quantity,unit_price:input.unit_price,currency:input.currency,vat_rate:input.vat_rate,add_to_stock:input.add_to_stock,reference:input.reference.trim(),note:input.note.trim(),actor:user.id});
 async function existing(){const row=await db.prepare('SELECT * FROM product_purchases WHERE id=?').bind(input.requestId).first();if(row)check(row.request_body===payload,409,'İşlem kimliği başka bir alımda kullanılmış.');return row;}
 const product=await db.prepare('SELECT * FROM products WHERE id=?').bind(id).first();check(product,404,'Ürün bulunamadı.');
 const duplicate=await existing();if(duplicate)return json({purchase:publicPurchase(duplicate),product:record('products',product),repeated:true});
 check(typeof input.expectedUpdated==='string' && input.expectedUpdated===product.updated,409,'Ürün değişmiş; güncel kaydı yeniden açın.');
 check(product.stock_type?.trim(),400,'Önce ürünün stok birimini belirleyin.');
 const supplier=await db.prepare('SELECT * FROM supplier WHERE id=?').bind(input.supplier_id).first();check(supplier,400,'Tedarikçi bulunamadı.');
 let movement;try{movement=input.add_to_stock?stockChange(product.stock_quantity,'in',input.quantity):null;}catch(e){check(false,400,e.message);}
 const stamp=stampAfter(product.updated);
 const [changed]=await db.batch([
  db.prepare('UPDATE products SET stock_quantity=?,updated=? WHERE id=? AND updated=? AND '+adminGuard+' AND EXISTS(SELECT 1 FROM supplier WHERE id=? AND updated=?) AND NOT EXISTS(SELECT 1 FROM product_purchases WHERE id=?) RETURNING *').bind(movement?movement.after:product.stock_quantity,stamp,id,product.updated,user.id,supplier.id,supplier.updated,input.requestId),
  db.prepare('INSERT INTO product_purchases(id,product_id,product_name,product_code,supplier_id,supplier_name,stock_type,purchased_on,quantity,unit_price,currency,vat_rate,net_total,gross_total,add_to_stock,reference,note,actor_id,actor_name,created,request_body) SELECT '+Array(21).fill('?').join(',')+' WHERE changes()=1').bind(input.requestId,id,product.product_name,product.product_code,supplier.id,supplier.supplier_name,product.stock_type,input.purchased_on,input.quantity,input.unit_price,input.currency,input.vat_rate,amounts.net,amounts.gross,Number(input.add_to_stock),input.reference.trim(),input.note.trim(),user.id,user.name || user.username,stamp,payload),
  ...(movement?[movementStatement(db,user,{...product,updated:stamp},{...movement,kind:'in',reason:'Satın alma: '+supplier.supplier_name+(input.reference?' · '+input.reference.trim():'')},'purchase-'+input.requestId)]:[]),
  audit(db,user,'purchases.create',input.requestId,id,{title:product.product_name,supplier:supplier.supplier_name,purchased_on:input.purchased_on,quantity:input.quantity,unit_price:input.unit_price,currency:input.currency,stockAdded:input.add_to_stock,netTotal:amounts.net,grossTotal:amounts.gross},true),
 ]);
 if(!changed.results.length){check(await existing(),409,'Ürün, tedarikçi veya yetki değişmiş; güncel kaydı yeniden açın.');return json({purchase:publicPurchase(await existing()),product:record('products',await db.prepare('SELECT * FROM products WHERE id=?').bind(id).first()),repeated:true});}
 return json({purchase:publicPurchase(await existing()),product:record('products',changed.results[0]),repeated:false});
}
export async function voidPurchase(req,db,user,id,purchaseId){
 const input=await readBody(req),row=await db.prepare('SELECT * FROM product_purchases WHERE id=? AND product_id=?').bind(purchaseId,id).first();check(row,404,'Alım bulunamadı.');
 check(typeof input.reason==='string' && input.reason.trim() && input.reason.length<=1000,400,'İptal nedeni girin.');
 if(row.voided_at)return json({purchase:publicPurchase(row),repeated:true});
 const product=await db.prepare('SELECT * FROM products WHERE id=?').bind(id).first();check(product,404);
 check(input.expectedUpdated===product.updated,409,'Ürün değişmiş; güncel kaydı yeniden açın.');
 check(!row.add_to_stock || product.stock_type===row.stock_type,409,'Stok birimi değişmiş; alımın stok miktarı doğrudan geri alınamaz.');
 let movement;try{movement=row.add_to_stock?stockChange(product.stock_quantity,'out',row.quantity):null;}catch(e){check(false,409,e.message+' Alım iptal edilemedi.');}
 const stamp=stampAfter(product.updated);
 const [changed]=await db.batch([
  db.prepare("UPDATE products SET stock_quantity=?,updated=? WHERE id=? AND updated=? AND "+adminGuard+" AND EXISTS(SELECT 1 FROM product_purchases WHERE id=? AND voided_at='') RETURNING *").bind(movement?movement.after:product.stock_quantity,stamp,id,product.updated,user.id,purchaseId),
  db.prepare("UPDATE product_purchases SET voided_at=?,void_reason=?,voided_by=? WHERE id=? AND voided_at='' AND changes()=1").bind(stamp,input.reason.trim(),user.id,purchaseId),
  ...(movement?[movementStatement(db,user,{...product,updated:stamp},{...movement,kind:'out',reason:'Satın alma iptali: '+input.reason.trim()},'purchase-void-'+purchaseId)]:[]),
  audit(db,user,'purchases.void',purchaseId,id,{title:product.product_name,reason:input.reason.trim(),stockReversed:Boolean(row.add_to_stock)},true),
 ]);
 if(!changed.results.length){const latest=await db.prepare('SELECT * FROM product_purchases WHERE id=?').bind(purchaseId).first();check(latest?.voided_at,409,'Ürün veya yetki değişmiş; yeniden açın.');}
 return json({purchase:publicPurchase(await db.prepare('SELECT * FROM product_purchases WHERE id=?').bind(purchaseId).first()),product:record('products',await db.prepare('SELECT * FROM products WHERE id=?').bind(id).first())});
}

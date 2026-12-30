import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {fixture} from './fixture.mjs';
import {purchaseAmounts,priceDifference} from '../FrontEnd/src/domain/purchases.mjs';
let app,url,DB,cookie,viewer,supplier;const password=crypto.randomUUID();
async function request(path,method='GET',body,session=cookie){const res=await fetch(new URL(path,url),{method,headers:{'X-Reform-Request':'1','Content-Type':'application/json',...(session?{Cookie:session}:{})},body:body?JSON.stringify(body):undefined});return{res,data:res.status===204?null:await res.json()};}
async function send(path,method='GET',body,status=200,session=cookie){const {res,data}=await request(path,method,body,session);assert.equal(res.status,status,JSON.stringify(data));return data;}
const collection=(table,id='')=>'/api/collections/'+table+'/records'+(id?'/'+id:'');
const purchases=row=>'/api/admin/products/'+row.id+'/purchases';
const product=()=>send(collection('products'),'POST',{product_name:'Dedektör',product_code:'TEST-'+crypto.randomUUID(),supplier:supplier.id,stock_type:'Adet',stock_quantity:0,currency:'TL',purchase_price_excl_vat:100,purchase_price_incl_vat:120,kdv_vat_rate:20});
const draft=(row,overrides={})=>({requestId:crypto.randomUUID(),expectedUpdated:row.updated,supplier_id:supplier.id,purchased_on:'2026-01-01',quantity:2,unit_price:100,currency:'TRY',vat_rate:20,add_to_stock:true,reference:'F-1',note:'Teslim alındı',...overrides});
before(async()=>{({app,url,DB}=await fixture(password));for(const role of ['admin','viewer']){const {res}=await request('/api/collections/users/auth-with-password','POST',{identity:role,password},null);if(role==='admin')cookie=res.headers.get('set-cookie').split(';')[0];else viewer=res.headers.get('set-cookie').split(';')[0];}supplier=await send(collection('supplier'),'POST',{supplier_name:'A tedarikçi'});});
after(async()=>await app?.close());

test('card prices retain timestamped snapshots while unrelated changes do not create a price revision',async()=>{
 let row=await product();assert.equal(row.purchase_price_updated_at,row.updated);
 const first=row.purchase_price_updated_at;
 row=await send(collection('products',row.id),'PATCH',{purchase_price_excl_vat:125,purchase_price_incl_vat:150,expectedUpdated:row.updated});
 assert(row.purchase_price_updated_at>first);
 row=await send(collection('products',row.id),'PATCH',{product_name:'Yeni ad',expectedUpdated:row.updated});
 const history=await send('/api/admin/products/'+row.id+'/prices');assert.equal(history.totalItems,2);assert.deepEqual(history.items.map(r=>r.net_price),[125,100]);assert.equal(history.items[1].product_name,'Dedektör');assert.equal(history.items[1].supplier_name,'A tedarikçi');
 await send(collection('products',row.id),'PATCH',{purchase_price_excl_vat:140,expectedUpdated:first},409);assert.equal((await send('/api/admin/products/'+row.id+'/prices')).totalItems,2);
});
test('two actual purchases compare the same supplier and preserve product card pricing',async()=>{
 let row=await product(),first=await send(purchases(row),'POST',draft(row));row=first.product;
 const second=await send(purchases(row),'POST',draft(row,{unit_price:125,purchased_on:'2026-07-01',quantity:3}));
 assert.equal(second.product.stock_quantity,5);assert.equal(second.product.purchase_price_excl_vat,100);assert.equal(second.purchase.net_total,375);assert.equal(second.purchase.gross_total,450);
 const history=await send(purchases(row));assert.equal(history.totalItems,2);assert.deepEqual(history.items[0].comparison,{difference:25,percent:25});assert.equal(history.items[0].previous_date,'2026-01-01');assert(!('request_body' in history.items[0]));
 assert.equal((await send('/api/admin/products/'+row.id+'/prices')).totalItems,1);
});
test('equal prices, zero baselines, suppliers, currencies and units are compared separately',async()=>{
 let row=await product();const other=await send(collection('supplier'),'POST',{supplier_name:'B tedarikçi'});
 for(const fields of [{unit_price:0},{unit_price:10},{unit_price:10},{supplier_id:other.id,unit_price:30},{currency:'USD',unit_price:40}])row=(await send(purchases(row),'POST',draft(row,{add_to_stock:false,...fields}))).product;
 let history=await send(purchases(row));assert.equal(history.items[0].comparison,null);assert.equal(history.items[1].comparison,null);assert.deepEqual(history.items[2].comparison,{difference:0,percent:0});assert.deepEqual(history.items[3].comparison,{difference:10,percent:null});
 row=await send(collection('products',row.id),'PATCH',{stock_type:'Kutu',expectedUpdated:row.updated});row=(await send(purchases(row),'POST',draft(row,{add_to_stock:false}))).product;
 history=await send(purchases(row));assert.equal(history.items[0].comparison,null);assert.equal(row.stock_quantity,0);
});
test('backdated purchases compare by purchase date across pagination boundaries',async()=>{
 let row=await product();for(const [purchased_on,unit_price] of [['2026-07-01',150],['2026-01-01',100],['2026-04-01',120]])row=(await send(purchases(row),'POST',draft(row,{purchased_on,unit_price,add_to_stock:false}))).product;
 const history=await send(purchases(row)+'?perPage=1');assert.equal(history.items[0].unit_price,150);assert.equal(history.items[0].previous_price,120);assert.equal(history.items[0].comparison.percent,25);assert.equal(history.totalPages,3);
});
test('retries and concurrent identical receipts write stock, purchase and audit once',async()=>{
 const row=await product(),body=draft(row),results=await Promise.all([request(purchases(row),'POST',body),request(purchases(row),'POST',body)]);assert(results.every(r=>r.res.status===200));
 await send(purchases(row),'POST',body);assert.equal((await send(collection('products',row.id))).stock_quantity,2);assert.equal((await send(purchases(row))).totalItems,1);
 const log=await send('/api/admin/activity?group=purchases&entity='+row.id);assert.equal(log.totalItems,1);assert.equal(log.items[0].actor_name,'admin');
 assert.equal((await send('/api/inventory/'+row.id+'/movements')).totalItems,1);
 await send(purchases(row),'POST',{...body,quantity:3},409);
});
test('competing receipts reject stale balances without orphaned history',async()=>{
 const row=await product(),results=await Promise.all([request(purchases(row),'POST',draft(row)),request(purchases(row),'POST',draft(row,{quantity:3}))]);assert.deepEqual(results.map(r=>r.res.status).sort(),[200,409]);assert.equal((await send(purchases(row))).totalItems,1);assert.equal((await send('/api/admin/activity?group=purchases&entity='+row.id)).totalItems,1);
});
test('voiding preserves the receipt, reverses stock once and excludes it from price comparisons',async()=>{
 let row=await product();const first=await send(purchases(row),'POST',draft(row));row=first.product;
 const second=await send(purchases(row),'POST',draft(row,{unit_price:150,purchased_on:'2026-03-01'}));row=second.product;
 const cancelPath=purchases(row)+'/'+second.purchase.id+'/void';await send(cancelPath,'POST',{expectedUpdated:row.updated,reason:'Hatalı tutar'});await send(cancelPath,'POST',{expectedUpdated:row.updated,reason:'Hatalı tutar'});
 row=await send(collection('products',row.id));assert.equal(row.stock_quantity,2);row=(await send(purchases(row),'POST',draft(row,{unit_price:125,purchased_on:'2026-07-01'}))).product;
 const history=await send(purchases(row));assert.equal(history.items[0].previous_price,100);assert.equal(history.items[1].void_reason,'Hatalı tutar');assert.equal(history.items[1].comparison,null);
 assert.equal((await send('/api/admin/activity?group=purchases&entity='+row.id)).totalItems,4);
 await send(collection('products',row.id),'DELETE',null,409);
});
test('used stock cannot be reversed and invalid or unauthorized entries do not write',async()=>{
 let row=await product();for(const patch of [{quantity:0},{unit_price:-1},{quantity:true},{purchased_on:'2099-01-01'},{purchased_on:'2026-02-30'},{currency:'BAD'},{supplier_id:'missing'},{quantity:0.0000001},{unit_price:1e10}])await send(purchases(row),'POST',draft(row,patch),400);
 await send(purchases(row),'POST',draft(row),403,viewer);await send(purchases(row),'GET',null,403,viewer);await send('/api/admin/activity','GET',null,403,viewer);
 const receipt=await send(purchases(row),'POST',draft(row));row=receipt.product;row=await send(collection('products',row.id),'PATCH',{stock_quantity:0,expectedUpdated:row.updated});
 await send(purchases(row)+'/'+receipt.purchase.id+'/void','POST',{expectedUpdated:row.updated,reason:'Düzeltme'},409);assert.equal((await send(purchases(row))).items[0].voided_at,'');
});
test('admin activity shows business field changes and deletes, with pagination and filters',async()=>{
 let client=await send(collection('customers'),'POST',{name:'Log müşteri'});client=await send(collection('customers',client.id),'PATCH',{name:'Güncel müşteri'});await send(collection('customers',client.id),'DELETE',null,204);
 const log=await send('/api/admin/activity?group=customers&entity='+client.id);assert.equal(log.totalItems,3);assert.equal(log.items[0].action,'customers.delete');assert(log.items[1].details.changes.some(c=>c.field==='name' && c.previousValue==='Log müşteri' && c.newValue==='Güncel müşteri'));
 const page=await send('/api/admin/activity?group=customers&entity='+client.id+'&perPage=1&page=2');assert.equal(page.items.length,1);assert.equal(page.totalPages,3);
 await send('/api/admin/activity?from=2026-02-30','GET',null,400);await send('/api/admin/activity','POST',{},405);
});
test('money calculations round totals without accumulating floating point errors',()=>{
 assert.deepEqual(purchaseAmounts(3,0.1,20),{net:0.3,gross:0.36});assert.deepEqual(purchaseAmounts(1.25,100.25,20),{net:125.31,gross:150.37});assert.equal(priceDifference(100,100).difference,0);assert.throws(()=>purchaseAmounts(1e9,1e9,20));
});
test('failed purchase persistence rolls back the product balance and every dependent history entry',async()=>{
 const row=await product();await DB.prepare("CREATE TRIGGER test_receipt_abort BEFORE INSERT ON product_purchases BEGIN SELECT RAISE(ABORT,'test persistence failure'); END").run();
 try{await send(purchases(row),'POST',draft(row),500);}finally{await DB.prepare('DROP TRIGGER test_receipt_abort').run();}
 assert.equal((await send(collection('products',row.id))).stock_quantity,0);assert.equal((await send(purchases(row))).totalItems,0);assert.equal((await send('/api/admin/activity?group=purchases&entity='+row.id)).totalItems,0);
});
test('account creation and profile activity never record password material',async()=>{
 const user=await send(collection('users'),'POST',{name:'Yeni yönetici',username:'new-admin',email:'new@example.test',role:'admin',password,passwordConfirm:password});
 await send(collection('users','admin'),'PATCH',{name:'Yönetici güncel'});
 const logs=await send('/api/admin/activity?group=user');assert(logs.items.some(row=>row.entity_id===user.id && row.action==='user.create'));assert(logs.items.some(row=>row.action==='user.profile'));const text=JSON.stringify(logs);assert(!text.includes(password));assert(!text.includes('$2a$'));assert(!text.includes('passwordConfirm'));
});
test('migration snapshots existing prices without claiming a historical purchase date',()=>{
 const db=new DatabaseSync(':memory:');try{for(const name of readdirSync('migrations').filter(n=>n.endsWith('.sql') && n<'0018').sort())db.exec(readFileSync('migrations/'+name,'utf8'));db.exec("INSERT INTO products(id,product_name,purchase_price_excl_vat,updated) VALUES('legacy','Eski ürün',50,'2025-01-01T00:00:00Z')");db.exec(readFileSync('migrations/0018_purchase_history.sql','utf8'));assert.equal(db.prepare('SELECT purchase_price_updated_at FROM products').get().purchase_price_updated_at,'');const history=db.prepare('SELECT * FROM product_price_history').get();assert.equal(history.net_price,50);assert.equal(history.source,'baseline');assert.equal(db.prepare('SELECT count(*) n FROM product_purchases').get().n,0);}finally{db.close();}
});

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.mjs';
import { stockChange, stockState, filterInventory, inventoryCSV } from '../FrontEnd/src/domain/inventory.mjs';

let app, url, DB, cookie, viewer;
const password = crypto.randomUUID();
async function request(path, method = 'GET', body, session = cookie) {
  const res = await fetch(new URL(path, url), { method, headers: { 'X-Reform-Request':'1', 'Content-Type':'application/json', ...(session ? {Cookie:session} : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { res, data: res.status === 204 ? null : await res.json() };
}
async function send(path, method = 'GET', body, status = 200, session = cookie) {
  const {res,data} = await request(path,method,body,session);
  assert.equal(res.status,status,JSON.stringify(data)); return data;
}
before(async () => {
  ({ app,url,DB } = await fixture(password));
  for (const role of ['admin','viewer']) {
    const {res} = await request('/api/collections/users/auth-with-password','POST',{identity:role,password},null);
    if (role === 'admin') cookie = res.headers.get('set-cookie').split(';')[0];
    else viewer = res.headers.get('set-cookie').split(';')[0];
  }
});
after(async () => await app?.close());
const products='/api/collections/products/records';
const product = (quantity = 10) => send(products,'POST',{product_name:'Yangın hortumu',product_code:'TEST-'+crypto.randomUUID(),stock_quantity:quantity,stock_type:'Metre',minimum_stock:3,storage_location:'Depo A'});
const movementPath = (row) => '/api/inventory/'+row.id+'/movements';
const input = (row, kind, quantity) => ({requestId:crypto.randomUUID(),kind,quantity,expectedUpdated:row.updated,reason:'Test teslimatı'});

test('stock entries, exits and counts persist balances and authors atomically', async () => {
  const row=await product();
  const added=await send(movementPath(row),'POST',input(row,'in',2.5));
  assert.equal(added.product.stock_quantity,12.5);
  const removed=await send(movementPath(row),'POST',input(added.product,'out',10));
  assert.equal(removed.product.stock_quantity,2.5);
  assert.equal(stockState(removed.product),'low');
  const counted=await send(movementPath(row),'POST',input(removed.product,'count',0));
  assert.equal(counted.product.stock_quantity,0);
  const history=await send(movementPath(row));
  assert.equal(history.totalItems,4);
  assert.deepEqual(history.items.map((r)=>r.kind),['count','out','in','opening']);
  assert.equal(history.items[0].before_quantity,2.5);
  assert.equal(history.items[0].after_quantity,0);
  assert.equal(history.items[0].actor_name,'admin');
  assert(!('request_body' in history.items[0]));
});

test('repeated or concurrent deliveries of one operation never apply stock twice', async () => {
  const row=await product(1);
  const draft=input(row,'in',0.1);
  const results=await Promise.all([request(movementPath(row),'POST',draft),request(movementPath(row),'POST',draft)]);
  assert(results.every((r)=>r.res.status===200));
  assert(results.every((r)=>r.data.product.stock_quantity===1.1));
  assert.equal((await send(products+'/'+row.id)).stock_quantity,1.1);
  await send(movementPath(row),'POST',draft);
  assert.equal((await send(movementPath(row))).totalItems,2);
  await send(movementPath(row),'POST',{...draft,quantity:3},409);
});

test('concurrent different operations reject the stale balance without creating a movement', async () => {
  const row=await product(5);
  const results=await Promise.all([request(movementPath(row),'POST',input(row,'out',4)),request(movementPath(row),'POST',input(row,'out',3))]);
  assert.deepEqual(results.map((r)=>r.res.status).sort(),[200,409]);
  assert.equal((await send(movementPath(row))).totalItems,2);
  const current=await send(products+'/'+row.id);
  assert([1,2].includes(current.stock_quantity));
});

test('invalid movements and unauthorized users leave stock unchanged', async () => {
  const row=await product(2);
  for (const [kind,value] of [['out',3],['in',0],['count',-1],['count',2],['in',''],['count',[]],['in',true]]) {
    await send(movementPath(row),'POST',input(row,kind,value),400);
  }
  await send(movementPath(row),'POST',{...input(row,'in',1),reason:' '},400);
  await send(movementPath(row),'POST',input(row,'in',1),403,viewer);
  await send('/api/inventory/movements','GET',null,403,viewer);
  assert.equal((await send(products+'/'+row.id)).stock_quantity,2);
  assert.equal((await send(movementPath(row))).totalItems,1);
});

test('existing product edits also record stock changes; metadata edits preserve stock', async () => {
  const row=await product(0);
  const edited=await send(products+'/'+row.id,'PATCH',{stock_quantity:4.25,expectedUpdated:row.updated});
  assert.equal((await send(movementPath(row))).items[0].kind,'count');
  await send(products+'/'+row.id,'PATCH',{minimum_stock:5,storage_location:'Raf B-02',expectedUpdated:edited.updated});
  assert.equal((await send(movementPath(row))).totalItems,1);
  await send(products+'/'+row.id,'PATCH',{minimum_stock:1,expectedUpdated:row.updated},409);
  await send(products+'/'+row.id,'PATCH',{minimum_stock:-1},400);
  const latest=await send(products+'/'+row.id);
  assert.equal(latest.stock_quantity,4.25); assert.equal(latest.minimum_stock,5);
  const page=await send(movementPath(row)+'?page=1&perPage=1');
  assert.equal(page.items.length,1);
});

test('inventory filtering handles Turkish search, categories, locations and critical sorting', () => {
  const rows=[
    {id:'1',product_name:'Işık',product_code:'L-1',stock_quantity:10,minimum_stock:2,currency:'TL',category_relation:['a'],supplier:'s1',storage_location:'Raf A'},
    {id:'2',product_name:'İkaz',stock_quantity:2,minimum_stock:2,currency:'EUR',category_relation:['b'],supplier:'s2'},
    {id:'3',product_name:'Pompa',stock_quantity:0,minimum_stock:0,currency:'TL',category_relation:['a']},
  ];
  assert.equal(filterInventory(rows,{search:'ışık'})[0].id,'1');
  assert.equal(filterInventory(rows,{search:'raf a'})[0].id,'1');
  assert.equal(filterInventory(rows,{search:'ikaz',supplier:'s2',currency:'EUR'})[0].id,'2');
  assert.deepEqual(filterInventory(rows,{category:'a',sort:'critical'}).map((r)=>r.id),['3','1']);
  assert.deepEqual(filterInventory(rows,{status:'critical',sort:'critical'}).map((r)=>r.id),['3','2']);
  assert.equal(stockState({stock_quantity:1,minimum_stock:0}),'healthy');
  assert.equal(stockChange(0.1,'in',0.2).after,0.3);
});

test('CSV exports filtered rows with quoting, currency and safe spreadsheet text', () => {
  const csv=inventoryCSV([{id:'1',product_name:'=SUM(A1)',product_code:'A;"1',stock_quantity:2,purchase_price_excl_vat:12.5,currency:'YEN',stock_type:'Adet'}]);
  assert(csv.startsWith('\uFEFF')); assert(csv.includes('"\'=SUM(A1)"')); assert(csv.includes('"A;""1"')); assert(csv.includes('"JPY"')); assert(csv.includes('"25"'));
});

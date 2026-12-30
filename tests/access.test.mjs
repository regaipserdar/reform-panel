import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {can,routeAccess,visibleNavigation} from '../FrontEnd/src/domain/access.mjs';
let app,url,DB,cookie,operator,viewer;const password=crypto.randomUUID();
const endpoint=table=>'/api/collections/'+table+'/records';
async function call(path,method='GET',body,session=cookie){const res=await fetch(new URL(path,url),{method,headers:{'X-Reform-Request':'1','Content-Type':'application/json',...(session?{Cookie:session}:{})},body:body?JSON.stringify(body):undefined});return {res,data:res.status===204?null:await res.json()};}
async function send(path,method='GET',body,status=200,session=cookie){const {res,data}=await call(path,method,body,session);assert.equal(res.status,status,JSON.stringify(data));return data;}
async function login(identity){return (await call('/api/collections/users/auth-with-password','POST',{identity,password},null)).res.headers.get('set-cookie').split(';')[0];}
before(async()=>{({app,url,DB}=await fixture(password));await DB.prepare("INSERT INTO users(id,name,username,email,password,role) SELECT 'operation','Operation','operation','operation@example.test',password,'operator' FROM users WHERE id='admin'").run();cookie=await login('admin');operator=await login('operation');viewer=await login('viewer');});
after(async()=>await app?.close());
const getRole=async id=>(await send('/api/admin/roles')).items.find(row=>row.id===id);
const setPolicy=async(id,permissions)=>{const role=await getRole(id);return send('/api/admin/roles/'+id,'PATCH',{permissions,expectedUpdated:role.updated});};

test('three fixed roles preserve existing restricted accounts and keep system administration separate',async()=>{
 assert.deepEqual((await send('/api/admin/roles')).items.map(role=>role.id),['admin','operator','viewer']);
 const current=(await send('/api/session','GET',null,200,viewer)).user;assert.equal(current.roleName,'Salt okunur');assert.deepEqual(current.permissions,{});
 assert.equal(visibleNavigation(current).length,0);
 await send('/api/admin/roles','POST',{name:'Ek rol'},405);await send('/api/admin/roles/admin','PATCH',{permissions:{}},409);
 for(const path of ['/api/admin/roles','/api/admin/sessions',endpoint('users'),endpoint('quote_note_templates')])await send(path,'GET',null,403,operator);
 await send(endpoint('category'),'POST',{brand_name:'Özel'},403,operator);
});
test('read policy permits reads and rejects ordinary mutations; changing the policy affects the existing session',async()=>{
 await setPolicy('viewer',{products:'read'});
 assert.equal((await send('/api/session','GET',null,200,viewer)).user.permissions.products,'read');
 await send(endpoint('products'),'GET',null,200,viewer);await send(endpoint('products'),'POST',{product_name:'Denied'},403,viewer);
 await send(endpoint('customers'),'GET',null,403,viewer);
 await send('/api/inventory/movements','GET',null,200,viewer);
 await send('/api/inventory/unknown/movements','POST',{kind:'in',quantity:1},403,viewer);
 const role=await getRole('viewer');await send('/api/admin/roles/viewer','PATCH',{permissions:{products:'write'},expectedUpdated:role.updated},400);
 await setPolicy('viewer',{});await send(endpoint('products'),'GET',null,403,viewer);
});
test('operational permissions cover writes, while quote lifecycle stays administrator-only',async()=>{
 const product=await send(endpoint('products'),'POST',{product_name:'Operator product',stock_quantity:0},200,operator);
 await send(endpoint('products')+'/'+product.id,'PATCH',{product_name:'Updated',expectedUpdated:product.updated},200,operator);
 const quote=await send(endpoint('invoices'),'POST',{invoice_number:'ACCESS-01',title:'Access',version:1,total_amount:{TRY:0},amount_try:0},200,operator);
 await send('/api/invoices/'+quote.id+'/archive','POST',{expectedLatestId:quote.id,expectedUpdated:quote.updated},403,operator);
 await send(endpoint('invoices')+'?scope=trash','GET',null,403,operator);
 await setPolicy('operator',{products:'read'});
 await send(endpoint('products'),'POST',{product_name:'No write'},403,operator);await send(endpoint('invoices'),'GET',null,403,operator);
});
test('related expansions follow target module access and policy updates have one audit winner',async()=>{
 const supplier=await send(endpoint('supplier'),'POST',{supplier_name:'Restricted supplier'});
 const product=await send(endpoint('products'),'POST',{product_name:'Visible product',supplier:supplier.id});
 const limited=await send(endpoint('products')+'/'+product.id+'?expand=supplier','GET',null,200,operator);assert.equal(limited.expand?.supplier,undefined);
 const role=await getRole('operator');
 const responses=await Promise.all([call('/api/admin/roles/operator','PATCH',{permissions:{products:'read',suppliers:'read'},expectedUpdated:role.updated}),call('/api/admin/roles/operator','PATCH',{permissions:{products:'write'},expectedUpdated:role.updated})]);assert.deepEqual(responses.map(r=>r.res.status).sort(),[200,409]);
 const audit=await DB.prepare("SELECT count(*) n FROM audit_log WHERE entity_id='operator' AND action='role.update'").first();assert.equal(audit.n,2);
});
test('administrator assigns fixed roles with concurrency checks without editing their own role',async()=>{
 const target=(await send(endpoint('users'))).items.find(row=>row.id==='viewer');
 await send('/api/admin/users/admin/role','PATCH',{role:'viewer',expectedUpdated:''},409);
 await send('/api/admin/users/viewer/role','PATCH',{role:'operator',expectedUpdated:target.updated},403,operator);
 const updated=await send('/api/admin/users/viewer/role','PATCH',{role:'operator',expectedUpdated:target.updated});assert.equal(updated.role,'operator');
 await send('/api/admin/users/viewer/role','PATCH',{role:'viewer',expectedUpdated:target.updated},409);
 assert.equal((await send('/api/session','GET',null,200,viewer)).user.role,'operator');
 await send('/api/admin/users/viewer/role','PATCH',{role:'viewer',expectedUpdated:updated.updated});
});
test('route and navigation decisions separate read access from creation and administrator pages',()=>{
 const user={role:'viewer',permissions:{products:'read',calendar:'read'}};
 assert(can(user,'products'));assert(!can(user,'products','write'));assert(!can(user,'admin'));
 assert.deepEqual(routeAccess('/reform-products/add'),{module:'products',action:'write'});
 assert.deepEqual(routeAccess('/reform-products/detail/a'),{module:'products',action:'read'});
 assert.deepEqual(visibleNavigation(user).flatMap(group=>group.items.map(item=>item[0])),['dashboard','calendar','products','inventory']);
});

test('all seven business modules consistently apply configured view access',async()=>{
 const modules={invoices:'invoices',customers:'customers',calendar:'events',vehicles:'vehicles',products:'products',suppliers:'supplier',personnel:'personel'};
 const permissions=Object.fromEntries(Object.keys(modules).map(key=>[key,'read']));
 await setPolicy('viewer',permissions);
 for(const [module,table] of Object.entries(modules)){
  await send(endpoint(table),'GET',null,200,viewer);
  await send(endpoint(table),'POST',{},403,viewer);
  await setPolicy('viewer',{...permissions,[module]:'none'});
  await send(endpoint(table),'GET',null,403,viewer);
  await setPolicy('viewer',permissions);
 }
 await send(endpoint('category'),'GET',null,200,viewer);await send(endpoint('category'),'POST',{},403,viewer);
 await send('/api/quote-notes','GET',null,200,viewer);
 await setPolicy('viewer',{});
});

test('new users can be created with the fixed operational role through the administrator form API',async()=>{
 const initialPassword=crypto.randomUUID();
 const created=await send(endpoint('users'),'POST',{name:'Operasyon testi',username:'newoperation',email:'newoperation@example.test',role:'operator',password:initialPassword,passwordConfirm:initialPassword});
 assert.equal(created.role,'operator');assert.equal(Boolean(created.mustChangePassword),true);assert(created.updated);assert(!('password' in created));
 const listed=(await send(endpoint('users'))).items.find(row=>row.id===created.id);assert.equal(listed.roleName,'Operasyon');
});

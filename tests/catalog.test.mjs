import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {catalog,templates,catalogId,validateSpecs} from '../FrontEnd/src/domain/catalog.mjs';
let app,url,DB,cookie;
const password=crypto.randomUUID();
const endpoint=table=>'/api/collections/'+table+'/records';
async function request(path,method='GET',body){
  const res=await fetch(new URL(path,url),{method,headers:{'X-Reform-Request':'1','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});
  return {res,data:res.status===204?null:await res.json()};
}
async function send(path,method='GET',body,status=200){const {res,data}=await request(path,method,body);assert.equal(res.status,status,JSON.stringify(data));return data;}
before(async()=>{({app,url,DB}=await fixture(password));const {res}=await request('/api/collections/users/auth-with-password','POST',{identity:'admin',password});cookie=res.headers.get('set-cookie').split(';')[0];});
after(async()=>await app?.close());
const products=endpoint('products'),categories=endpoint('category');

test('catalog migration provides distinct prefixes and product templates without seeded stock',async()=>{
  const {items}=await send(categories+'?perPage=100&sort=brand_name');
  assert.equal(items.length,20);assert.equal(new Set(items.map(c=>c.code_prefix)).size,20);
  assert.equal((await send(products)).totalItems,0);
  assert.equal(templates.length,44);
  for(const category of catalog){assert(items.some(c=>c.id===catalogId(category.key)));for(const t of category.templates)assert(t.fields.length && t.unit);}
  for(const value of [null,[],{field:4},{field:'x'.repeat(1001)},JSON.parse('{"__proto__":"x"}')])assert.throws(()=>validateSpecs(value));
});
test('automatic numbering is atomic and opening movements snapshot the generated code',async()=>{
  const draft={product_name:'Dedektör',primary_category:catalogId('alarm'),catalog_template:'alarm-detector',technical_specs:{Marka:'Örnek'},stock_type:'Adet',stock_quantity:2};
  const rows=await Promise.all(Array.from({length:6},()=>send(products,'POST',draft)));
  assert.deepEqual(rows.map(r=>r.product_code).sort(),[1,2,3,4,5,6].map(n=>'YAL-0000'+n));
  for(const row of rows){assert.deepEqual(row.category_relation,[catalogId('alarm')]);assert.equal(row.technical_specs.Marka,'Örnek');const history=await send('/api/inventory/'+row.id+'/movements');assert.equal(history.items[0].product_code,row.product_code);const audit=await DB.prepare("SELECT details FROM audit_log WHERE entity_id=? AND action='products.create'").bind(row.id).first();assert.equal(JSON.parse(audit.details).changes.find(c=>c.field==='product_code').newValue,row.product_code);}
  await send(products+'/'+rows[5].id,'DELETE',null,204);
  assert.equal((await send(products,'POST',draft)).product_code,'YAL-00007');
});
test('manual suffixes are checked, legacy numbers are skipped, concurrent duplicates have one winner',async()=>{
  await DB.prepare("INSERT INTO products(id,product_code) VALUES('legacy-number','PMP-00042')").run();
  const draft={product_name:'Pompa',primary_category:catalogId('pump'),product_code:''};
  assert.equal((await send(products,'POST',draft)).product_code,'PMP-00043');
  await send(products,'POST',{...draft,product_code:'ABC-001'},400);
  const results=await Promise.all([request(products,'POST',{...draft,product_code:'pmp-model-1'}),request(products,'POST',{...draft,product_code:'PMP-MODEL-1'})]);
  assert.deepEqual(results.map(r=>r.res.status).sort(),[200,409]);
  const first=results.find(r=>r.res.status===200).data;
  const other=await send(products,'POST',draft);
  await send(products+'/'+other.id,'PATCH',{product_code:first.product_code.toLowerCase(),expectedUpdated:other.updated},409);
});
test('old codes and relations survive categorization and legacy duplicate codes remain editable',async()=>{
  for(const id of ['legacy-a','legacy-b'])await DB.prepare('INSERT INTO products(id,product_code,product_name) VALUES(?,?,?)').bind(id,'OLD-SAME','Eski ürün').run();
  const row=await send(products+'/legacy-a','PATCH',{primary_category:catalogId('water'),catalog_template:'water-valve',technical_specs:{Çap:'DN50'},expectedUpdated:''});
  assert.equal(row.product_code,'OLD-SAME');
  const renamed=await send(products+'/legacy-a','PATCH',{product_name:'Güncel ad',product_code:'OLD-SAME',expectedUpdated:row.updated});
  assert.equal(renamed.product_code,'OLD-SAME');
  await send(products+'/legacy-a','PATCH',{technical_specs:{Çap:'DN80'},expectedUpdated:row.updated},409);
  assert.equal((await send(products+'/legacy-a')).technical_specs.Çap,'DN50');
});
test('invalid templates/specifications and service categories are rejected without writes',async()=>{
  const before=(await send(products)).totalItems;
  for(const bad of [{primary_category:catalogId('design')},{primary_category:catalogId('water'),catalog_template:'pump-main'},{catalog_template:'unknown'},{technical_specs:[]},{technical_specs:{pressure:100}}])await send(products,'POST',{product_name:'Geçersiz',...bad},400);
  assert.equal((await send(products)).totalItems,before);
});
test('prefix uniqueness and category archive preserve historical products',async()=>{
  const pump=await send(categories+'/'+catalogId('pump'));
  await send(categories,'POST',{brand_name:'Başka',category_type:['Ürün'],code_prefix:'pmp'},409);
  await send(categories+'/'+pump.id,'PATCH',{code_prefix:'YAL'},409);
  await send(categories+'/'+pump.id,'DELETE',null,409);
  await send(categories+'/'+pump.id,'PATCH',{is_archived:true,expectedUpdated:pump.updated});
  await send(products,'POST',{primary_category:pump.id,product_name:'Arşiv'},409);
  const current=(await send(products+'?filter='+encodeURIComponent('primary_category="'+pump.id+'"'))).items[0];
  const renamed=await send(products+'/'+current.id,'PATCH',{product_name:'Mevcut ürün',expectedUpdated:current.updated});
  assert.equal(renamed.product_code,current.product_code);
});


test('a legacy category used as primary cannot lose its product type',async()=>{
  const category=await send(categories,'POST',{brand_name:'Özel ürünler',category_type:['Ürün']});
  await send(products,'POST',{primary_category:category.id,product_name:'Özel ürün',product_code:'SPECIAL-1'});
  await send(categories+'/'+category.id,'PATCH',{category_type:['Hizmet'],expectedUpdated:category.updated},409);
  assert.deepEqual((await send(categories+'/'+category.id)).category_type,['Ürün']);
});


test('prefix edits apply to new products, preserve old codes and reserve historical prefixes',async()=>{
  const category=await send(categories,'POST',{brand_name:'Önek değişim testi',category_type:['Ürün'],code_prefix:'EDT'});
  const old=await send(products,'POST',{primary_category:category.id,product_name:'İlk ürün'});
  assert.equal(old.product_code,'EDT-00001');
  const changed=await send(categories+'/'+category.id,'PATCH',{code_prefix:'REV',expectedUpdated:category.updated});
  assert.equal((await send(products+'/'+old.id)).product_code,'EDT-00001');
  assert.equal((await send(products,'POST',{primary_category:category.id,product_name:'Yeni ürün'})).product_code,'REV-00001');
  await send(categories,'POST',{brand_name:'Önek devralma',category_type:['Ürün'],code_prefix:'EDT'},409);
  await send(categories+'/'+category.id,'PATCH',{code_prefix:'EDT',expectedUpdated:changed.updated});
  assert.equal((await send(products,'POST',{primary_category:category.id,product_name:'Üçüncü ürün'})).product_code,'EDT-00002');
});
test('editable templates persist fields and naming patterns without rewriting existing products',async()=>{
  const path=endpoint('product_templates');
  const original=await send(path+'/alarm-detector');
  const product=await send(products,'POST',{primary_category:catalogId('alarm'),catalog_template:original.id,product_name:'Eski ürün adı',technical_specs:{Marka:'İlk marka'}});
  const edited=await send(path+'/'+original.id,'PATCH',{title:'Yeni dedektör kalıbı',name_pattern:'Dedektör {Marka} {Bağlantı}',spec_fields:['Marka','Bağlantı'],unit:'Set',expectedUpdated:original.updated});
  assert.equal(edited.title,'Yeni dedektör kalıbı');assert.deepEqual(edited.spec_fields,['Marka','Bağlantı']);
  const existing=await send(products+'/'+product.id);assert.equal(existing.product_name,'Eski ürün adı');assert.deepEqual(existing.technical_specs,{Marka:'İlk marka'});
  await send(path+'/'+original.id,'PATCH',{title:'Eski pencere',expectedUpdated:original.updated},409);
  const archived=await send(path+'/'+original.id,'PATCH',{is_archived:true,expectedUpdated:edited.updated});
  await send(products,'POST',{primary_category:catalogId('alarm'),catalog_template:original.id,product_name:'Arşiv'},409);
  await send(products+'/'+product.id,'PATCH',{product_name:'Düzenlenen eski ürün',expectedUpdated:existing.updated});
  await send(path+'/'+original.id,'DELETE',null,409);
  await send(path+'/'+original.id,'PATCH',{is_archived:false,expectedUpdated:archived.updated});
  const audit=await DB.prepare("SELECT count(*) n FROM audit_log WHERE entity_id=? AND action='product_templates.update'").bind(original.id).first();assert.equal(audit.n,3);
});
test('custom templates validate fields, placeholders and concurrent edits',async()=>{
  const path=endpoint('product_templates');
  const draft={category:catalogId('water'),title:'Özel vana',unit:'Adet',name_pattern:'Vana {Çap}',spec_fields:['Çap']};
  for(const bad of [{spec_fields:['Çap','çap']},{name_pattern:'Vana {Eksik}'},{spec_fields:['__proto__']},{unit:'bad'},{spec_fields:'oops'},{title:' '}])await send(path,'POST',{...draft,...bad},400);
  const row=await send(path,'POST',draft);
  const results=await Promise.all([request(path+'/'+row.id,'PATCH',{title:'Bir',expectedUpdated:row.updated}),request(path+'/'+row.id,'PATCH',{title:'İki',expectedUpdated:row.updated})]);
  assert.deepEqual(results.map(r=>r.res.status).sort(),[200,409]);
  const fresh=await send(path+'/'+row.id);
  await send(path+'/'+row.id,'PATCH',{category:catalogId('gas'),expectedUpdated:fresh.updated},409);
  assert.equal((await send(products,'POST',{product_name:'Özel vana',primary_category:catalogId('water'),catalog_template:row.id})).catalog_template,row.id);
});

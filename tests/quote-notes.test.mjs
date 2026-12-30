import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {applyNotePolicy,noteSnapshot} from '../FrontEnd/src/domain/quoteNotes.mjs';
import {writeRecord} from '../worker/write.js';
let app,url,DB,FILES,cookie,viewer;
const password=crypto.randomUUID(),notes='/api/collections/quote_note_templates/records',quotes='/api/collections/invoices/records';
async function call(path,method='GET',body,session=cookie){const res=await fetch(new URL(path,url),{method,headers:{'X-Reform-Request':'1','Content-Type':'application/json',...(session?{Cookie:session}:{})},body:body?JSON.stringify(body):undefined});return {res,data:res.status===204?null:await res.json()};}
async function send(path,method='GET',body,status=200,session=cookie){const {res,data}=await call(path,method,body,session);assert.equal(res.status,status,JSON.stringify(data));return data;}
before(async()=>{({app,url,DB,FILES}=await fixture(password));for(const role of ['admin','viewer']){const {res}=await call('/api/collections/users/auth-with-password','POST',{identity:role,password},null);const session=res.headers.get('set-cookie').split(';')[0];if(role==='admin')cookie=session;else viewer=session;}});
after(async()=>await app?.close());
const createQuote=(extra={})=>({invoice_number:'NOTE-'+crypto.randomUUID(),version:1,title:'Not denemesi',status:'Taslak',total_amount:{TRY:0},amount_try:0,products:[],notes:[],...extra});
const template=(extra={})=>({category:'TEST',content:'Örnek not metni.',sort_order:900,...extra});
const edit=(row,changes)=>send(notes+'/'+row.id,'PATCH',{...changes,expectedUpdated:row.updated});

test('seeded library retains 28 optional notes and only administrators can manage it',async()=>{
  const policy=await send('/api/quote-notes');assert.equal(policy.revision,1);assert.equal(policy.items.length,28);assert(policy.items.every(n=>!n.is_required && !n.is_default));assert.equal(new Set(policy.items.map(n=>n.legacy_key)).size,28);
  await send('/api/quote-notes','GET',null,401,null);
  await send('/api/quote-notes','GET',null,403,viewer);
  await send(notes,'POST',template(),403,viewer);
  await send('/api/quote-notes','POST',template(),405);
});
test('template validation, atomic edit audit, revision increment and reversible deletion',async()=>{
  for(const changes of [{category:' '},{content:' '},{sort_order:-1},{sort_order:1.5},{content:'x'.repeat(8001)}])await send(notes,'POST',template(changes),400);
  const before=await send('/api/quote-notes');
  let row=await send(notes,'POST',template({is_required:true}));assert.equal(row.is_default,true);
  assert.equal((await send('/api/quote-notes')).revision,before.revision+1);
  const results=await Promise.all([call(notes+'/'+row.id,'PATCH',{content:'Bir',expectedUpdated:row.updated}),call(notes+'/'+row.id,'PATCH',{content:'İki',expectedUpdated:row.updated})]);assert.deepEqual(results.map(r=>r.res.status).sort(),[200,409]);
  assert.equal((await send('/api/quote-notes')).revision,before.revision+2);
  const count=await DB.prepare('SELECT count(*) n FROM audit_log WHERE entity_id=?').bind(row.id).first();assert.equal(count.n,2);
  row=results.find(r=>r.res.status===200).data;
  await send(notes+'/'+row.id,'DELETE',null,409);
  row=await edit(row,{is_deleted:true});assert(!(await send('/api/quote-notes')).items.some(n=>n.id===row.id));
  row=await edit(row,{is_deleted:false});assert((await send('/api/quote-notes')).items.some(n=>n.id===row.id));
  await edit(row,{is_deleted:true});
});
test('new quote policy includes required snapshots and rejects stale or incomplete selections',async()=>{
  let row=await send(notes,'POST',template({is_required:true}));
  const policy=await send('/api/quote-notes'),required=noteSnapshot(row);
  await send(quotes,'POST',createQuote(),409);
  await send(quotes,'POST',createQuote({note_policy_revision:policy.revision}),400);
  const created=await send(quotes,'POST',createQuote({note_policy_revision:policy.revision,notes:[{...required,required:false}],required_notes:[]}));
  assert.deepEqual(created.required_notes,[required]);assert.equal(created.notes[0].required,true);
  await send(quotes+'/'+created.id,'PATCH',{notes:[],expectedUpdated:created.updated},400);
  await send(quotes+'/'+created.id,'PATCH',{notes:[{...required,text:'Başka metin'}],expectedUpdated:created.updated},400);
  row=await edit(row,{content:'Yeni teklifler için değişen metin'});
  await send(quotes,'POST',createQuote({note_policy_revision:policy.revision,notes:[required]}),409);
  const saved=await send(quotes+'/'+created.id,'PATCH',{title:'Eski teklif düzenlemesi',notes:[required],expectedUpdated:created.updated});assert.deepEqual(saved.notes,created.notes);
  await edit(row,{is_deleted:true});
});
test('legacy quotes and version/rollback snapshots survive later library changes',async()=>{
  const legacyNotes=[{key:'1-0',category:'ZORUNLU AÇIKLAMALAR',text:'Kayıtlı eski metin'}];
  const legacy=await send(quotes,'POST',createQuote({notes:legacyNotes}));
  let row=await send(notes,'POST',template({is_required:true}));
  const updated=await send(quotes+'/'+legacy.id,'PATCH',{notes:legacyNotes,title:'Yeni başlık',expectedUpdated:legacy.updated});assert.deepEqual(updated.notes,legacyNotes);assert.deepEqual(updated.required_notes,[]);
  const policy=await send('/api/quote-notes');
  const root=await send(quotes,'POST',createQuote({notes:[noteSnapshot(row)],note_policy_revision:policy.revision}));
  row=await edit(row,{content:'Yeni zorunlu metin'});
  const version=await send(quotes,'POST',{...root,invoice_number:root.invoice_number+'-V2',original_invoice:root.id,sourceId:root.id,expectedUpdated:root.updated,version:2,version_note:'Düzenleme',required_notes:[]});
  assert.deepEqual(version.required_notes,root.required_notes);assert.deepEqual(version.notes,root.notes);
  const restored=await send('/api/invoices/'+root.id+'/rollback','POST',{expectedLatestId:version.id,expectedUpdated:version.updated,note:'Eski içeriğe dön'});
  assert.deepEqual(restored.required_notes,root.required_notes);assert.deepEqual(restored.notes,root.notes);
  await edit(row,{is_deleted:true});
});
test('policy changed between reading and writing prevents an inconsistent root quote and audit entry',async()=>{
  let row=await send(notes,'POST',template());const policy=await send('/api/quote-notes');
  const body=createQuote({note_policy_revision:policy.revision});let changed=false;
  const db={prepare:sql=>DB.prepare(sql),batch:async statements=>{const results=await DB.batch(statements);if(!changed){changed=true;row=await edit(row,{is_required:true});}return results;}};
  await assert.rejects(()=>writeRecord(new Request(url+'/api/collections/invoices/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB:db,FILES},'invoices',null,{id:'admin'}),error=>error.code===409);
  assert.equal((await DB.prepare('SELECT count(*) n FROM invoices WHERE invoice_number=?').bind(body.invoice_number).first()).n,0);
  assert.equal((await DB.prepare("SELECT count(*) n FROM audit_log WHERE details LIKE ?").bind('%'+body.invoice_number+'%').first()).n,0);
  await edit(row,{is_deleted:true});
});
test('policy application adds defaults once, updates required text and preserves optional historical selections',()=>{
  const defaultItem={id:'a',category:'A',content:'Varsayılan',legacy_key:'1-0',is_default:true};
  const requiredItem={id:'b',category:'B',content:'Zorunlu',is_required:true};
  const old={key:'1-0',category:'A',text:'Eski varsayılan metin'};
  const policy={items:[defaultItem,requiredItem]};
  assert.deepEqual(applyNotePolicy([old],policy,true).map(n=>n.text),['Zorunlu','Eski varsayılan metin']);
  assert.deepEqual(applyNotePolicy([],policy,false).map(n=>n.text),['Zorunlu']);
  assert.deepEqual(applyNotePolicy([noteSnapshot({...requiredItem,content:'Eski zorunlu'})],policy,false).map(n=>n.text),['Zorunlu']);
});

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.mjs';
import { maintenanceCost, maintenanceDue, inventoryTotals } from '../FrontEnd/src/domain/operations.mjs';
import { eventDates, externalEvent } from '../FrontEnd/src/pages/reform-Calendar/events.mjs';
import { verifyTurnstile, loginConfig } from '../worker/turnstile.js';
import { rateFreshness, quotationRates } from '../worker/rates.js';

let app, url, DB, cookie;
const password = crypto.randomUUID();
const endpoint = (table, id = '') => `/api/collections/${table}/records${id ? '/' + id : ''}`;
async function call(path, method = 'GET', body, session = cookie, status = 200) {
  const headers = { 'X-Reform-Request': '1', 'User-Agent': 'Reform functional tests' };
  if (session) headers.Cookie = session;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(new URL(path, url), { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
  return { data, res };
}
const send = async (...args) => (await call(...args)).data;
async function login(identity, secret = password) {
  return (await call('/api/collections/users/auth-with-password', 'POST', { identity, password: secret }, null)).res.headers.get('set-cookie').split(';')[0];
}
before(async () => { ({ app, url, DB } = await fixture(password)); cookie = await login('admin'); });
after(async () => await app?.close());

test('session management shows safe metadata and closes only the selected session', async () => {
  const other = await login('admin');
  const viewer = await login('viewer');
  await send('/api/admin/sessions', 'GET', null, viewer, 403);
  const list = (await send('/api/admin/sessions')).items;
  assert(list.some((s) => s.current && s.user_agent === 'Reform functional tests' && s.created_at > 0));
  assert(list.every((s) => !('digest' in s) && !('password' in s)));
  const target = list.find((s) => s.user_id === 'admin' && !s.current);
  await send('/api/admin/sessions/' + target.id, 'DELETE');
  assert.equal((await send('/api/session','GET',null,other)).user,null);
  assert.equal((await send('/api/session')).user.id, 'admin');
  await send('/api/admin/users/viewer/sessions', 'DELETE');
  assert.equal((await send('/api/session','GET',null,viewer)).user,null);
});

test('admin temporary passwords close existing sessions and require first-password completion', async () => {
  const viewer = await login('viewer');
  const secret = crypto.randomUUID();
  const reset = '/api/admin/users/viewer/password';
  await send(reset, 'POST', { password: secret, passwordConfirm: secret }, viewer, 403);
  await send(reset, 'POST', { password: 'short', passwordConfirm: 'short' }, cookie, 400);
  const changed = await send(reset, 'POST', { password: secret, passwordConfirm: secret });
  assert.equal(changed.mustChangePassword, 1);
  assert(!('password' in changed));
  assert.equal((await send('/api/session','GET',null,viewer)).user,null);
  const initial = await login('viewer', secret);
  await send('/api/admin/sessions','GET',null,initial,403);
  const next = crypto.randomUUID();
  const { res, data } = await call('/api/first-password','POST',{password:next,passwordConfirm:next},initial);
  assert.equal(data.mustChangePassword,false);
  assert.equal((await send('/api/session','GET',null,res.headers.get('set-cookie').split(';')[0])).user.id,'viewer');
  const audit = await DB.prepare("SELECT details FROM audit_log WHERE action='password.reset'").all();
  assert(audit.results.length > 0);
  assert(!JSON.stringify(audit.results).includes(secret));
});

async function quoteFamily() {
  const root = await send(endpoint('invoices'), 'POST', { title: 'İlk teklif', invoice_number: 'TEST-' + crypto.randomUUID(),
    version: 1, total_amount: { TRY: 150 }, amount_try: 150, status: 'Taslak', payment_status: 'Beklemede', products: [], rate_snapshot: { date: '12/29/2026' } });
  const revision = await send(endpoint('invoices'), 'POST', { ...root, title: 'İkinci teklif', invoice_number: root.invoice_number + '-V2',
    original_invoice: root.id, sourceId: root.id, expectedUpdated: root.updated, version: 2, version_note: 'Düzenleme', total_amount: { TRY: 300 }, amount_try: 300,
    version_history: [{ user: 'incorrect', changes: [] }] });
  return { root, revision };
}
const state = (row) => ({ expectedUpdated: row.updated, expectedLatestId: row.id });
test('quote archive, trash and restore affect the whole family without unlinking records', async () => {
  const { root, revision } = await quoteFamily();
  await send(`/api/invoices/${root.id}/archive`, 'POST', state(revision));
  const rows = (await send(endpoint('invoices') + '?filter=' + encodeURIComponent(`id = "${root.id}" || original_invoice = "${root.id}"`))).items;
  assert.equal(rows.length, 2); assert(rows.every((r) => r.archived));
  await send(endpoint('invoices',revision.id),'PATCH',{ title:'No',expectedUpdated: rows.find((r)=>r.id===revision.id).updated },cookie,409);
  const latest = rows.find((r) => r.id === revision.id);
  await send(`/api/invoices/${revision.id}/unarchive`, 'POST', state(latest));
  const current = await send(endpoint('invoices',revision.id));
  await send(endpoint('invoices',root.id),'DELETE',state(current));
  await send(endpoint('invoices',root.id),'GET',null,cookie,404);
  const normal = (await send(endpoint('invoices'))).items;
  assert(!normal.some((r)=>[root.id,revision.id].includes(r.id)));
  const trashed = (await send(endpoint('invoices')+'?scope=trash')).items;
  assert(trashed.some((r)=>r.id===revision.id && r.original_invoice===root.id));
  await send(`/api/invoices/${root.id}/restore`,'POST',state(trashed.find((r)=>r.id===revision.id)));
  assert.equal((await send(endpoint('invoices',revision.id))).original_invoice,root.id);
  const actions=(await send(`/api/invoices/${root.id}/audit`)).items.map((r)=>r.action);
  for(const name of ['create','version','archive','unarchive','trash','restore']) assert(actions.includes('invoice.'+name));
});

test('historical quotes are immutable; rollback preserves prices, root and real author history', async () => {
  const { root, revision } = await quoteFamily();
  assert.equal(revision.version_history.at(-1).user,'admin');
  assert.equal(revision.version_history.length,1);
  await send(endpoint('invoices',root.id),'PATCH',{title:'Overwrite',expectedUpdated:root.updated},cookie,409);
  const body={...state(revision),note:'Önceki tutara dön'};
  const restored = await send(`/api/invoices/${root.id}/rollback`,'POST',body);
  assert.equal(restored.version,3); assert.equal(restored.original_invoice,root.id);
  assert.equal(restored.title,root.title); assert.equal(restored.amount_try,150);
  assert.deepEqual(restored.rate_snapshot,root.rate_snapshot);
  assert.equal(restored.version_history.at(-1).restoredFrom,root.id);
  assert.equal(restored.version_history.length,2);
  assert.equal((await send(endpoint('invoices',revision.id))).amount_try,300);
  await send(`/api/invoices/${root.id}/rollback`,'POST',body,cookie,409);
  const entries=(await send(`/api/invoices/${restored.id}/audit`)).items;
  assert.equal(entries.filter((r)=>r.action==='invoice.rollback').length,1);
});

test('calendar creates, edits and removes events; rejects reversed dates and stores UTC', async () => {
  const payload=externalEvent({title:'Bakım',start:new Date('2026-12-29T10:00:00+03:00'),end:null,extendedProps:{event_type:'Bakım'}});
  const row=await send(endpoint('events'),'POST',payload);
  assert.equal(row.start_date,'2026-12-29T07:00:00.000Z');
  assert.equal(row.description,'Bakım');
  await send(endpoint('events',row.id),'PATCH',{end_date:'2026-12-28T07:00:00Z'},cookie,400);
  const dates=eventDates([new Date('2027-01-03T10:00:00Z'),new Date('2027-01-03T12:00:00Z')]);
  assert.equal((await send(endpoint('events',row.id),'PATCH',dates)).start_date,dates.start_date);
  const res=await fetch(new URL(endpoint('events',row.id),url),{method:'DELETE',headers:{Cookie:cookie,'X-Reform-Request':'1'}});
  assert.equal(res.status,204);
  await send(endpoint('events',row.id),'GET',null,cookie,404);
  assert.throws(()=>eventDates([new Date()]),/Başlangıç/);
  assert.throws(()=>eventDates(['2027-01-04','2027-01-03']),/Bitiş/);
});

test('vehicle jobs calculate persisted costs, require completion date and retain history', async () => {
  const car=await send(endpoint('vehicles'),'POST',{plate_number:'34 TEST 001',odometer:50000});
  const input={vehicle:car.id,title:'Yağ ve filtre',quantity:2.5,unit_cost:120,labor_cost:200,vat_rate:20,due_km:49000,due_date:'2026-12-29',status:'Planlandı',total_cost:1};
  const job=await send(endpoint('vehicle_maintenance'),'POST',input);
  assert.equal(job.total_cost,600);
  await send(endpoint('vehicle_maintenance',job.id),'PATCH',{quantity:-1},cookie,400);
  await send(endpoint('vehicle_maintenance',job.id),'PATCH',{status:'Tamamlandı'},cookie,400);
  const done=await send(endpoint('vehicle_maintenance',job.id),'PATCH',{status:'Tamamlandı',completed_date:'2026-12-29',completed_km:50000});
  assert.equal(done.total_cost,600);
  assert.equal(maintenanceDue(job,50000,'2026-12-28'),'Bakım zamanı geldi');
  assert.equal(maintenanceDue(done,60000,'2027-01-01'),'Tamamlandı');
  await send(endpoint('vehicles',car.id),'DELETE',null,cookie,409);
  await send(endpoint('products'),'POST',{product_name:'Negative',stock_quantity:-1},cookie,400);
});

test('maintenance totals and stock valuation retain fractions and separate currencies', () => {
  assert.deepEqual(maintenanceCost({quantity:1.5,unit_cost:10.1,labor_cost:5,vat_rate:20}),{subtotal:20.15,tax:4.03,total:24.18});
  assert.throws(()=>maintenanceCost({quantity:0,unit_cost:10,labor_cost:0,vat_rate:20}));
  assert.deepEqual(inventoryTotals([{stock_quantity:2.5,purchase_price_excl_vat:10,currency:'TL'},
    {stock_quantity:3,purchase_price_excl_vat:5,currency:'USD'},{stock_quantity:0,purchase_price_excl_vat:99,currency:'USD'}]),{TRY:25,USD:15});
});

test('Turnstile configuration and server verification support success, expiry and outage', async () => {
  const req=new Request('https://panel.example.test/api/login');
  const env={TURNSTILE_SITE_KEY:'test-site',TURNSTILE_SECRET_KEY:'test-secret'};
  assert.equal(loginConfig(req,{}).ready,false);
  assert.equal(loginConfig(new Request('http://127.0.0.1/api/login'),{}).required,false);
  await assert.rejects(verifyTurnstile(req,{},'sample'),{code:503});
  await assert.rejects(verifyTurnstile(req,env,''),{code:400});
  const mock=(result)=>async()=>Response.json(result);
  await verifyTurnstile(req,env,'sample',mock({success:true,action:'login',hostname:'panel.example.test'}));
  for(const result of [{success:false,'error-codes':['timeout-or-duplicate']},{success:true,action:'other',hostname:'panel.example.test'},{success:true,action:'login',hostname:'elsewhere.test'}])
    await assert.rejects(verifyTurnstile(req,env,'sample',mock(result)),{code:400});
  await assert.rejects(verifyTurnstile(req,env,'sample',async()=>{throw Error('offline');}),{code:503});
});

test('TCMB freshness accepts weekends, flags old bulletins and rejects invalid dates', () => {
  const now=Date.parse('2026-12-29T12:00:00Z');
  assert.equal(rateFreshness('12/25/2026',now).stale,false);
  assert.equal(rateFreshness('12/24/2026',now).stale,true);
  assert.throws(()=>rateFreshness('02/30/2026',now),{code:502});
  assert.throws(()=>rateFreshness('12/31/2026',now),{code:502});
  assert.throws(()=>quotationRates('<invalid/>'),{code:502});
});

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { fixture } from './fixture.mjs';
import { appointmentInput, appointmentISO, filterJobs, isOpenJob, jobTiming, mapHref, phoneHref } from '../FrontEnd/src/domain/vehicles.mjs';
import { maintenanceEvents, loadCalendarEvents, upcomingCalendarEvents } from '../FrontEnd/src/pages/reform-Calendar/maintenanceEvents.mjs';

let app,url,cookie,viewer;
const password = crypto.randomUUID();
const endpoint = (table,id = '') => `/api/collections/${table}/records${id ? '/'+id : ''}`;
async function request(path,method = 'GET',body,session = cookie) {
  const res = await fetch(new URL(path,url),{ method,headers:{ 'Content-Type':'application/json','X-Reform-Request':'1',...(session ? { Cookie:session } : {}) },body:body ? JSON.stringify(body) : undefined });
  return { res,data:res.status === 204 ? null : await res.json() };
}
async function send(path,method = 'GET',body,status = 200,session = cookie) {
  const { res,data } = await request(path,method,body,session); assert.equal(res.status,status,JSON.stringify(data)); return data;
}
before(async () => {
  ({ app,url } = await fixture(password));
  for (const role of ['admin','viewer']) {
    const { res } = await request('/api/collections/users/auth-with-password','POST',{ identity:role,password },null);
    if (role === 'admin') cookie = res.headers.get('set-cookie').split(';')[0]; else viewer = res.headers.get('set-cookie').split(';')[0];
  }
});
after(async () => await app?.close());
const car = (fields = {}) => send(endpoint('vehicles'),'POST',{ plate_number:'34 TEST 14',odometer:50000,...fields });
const createJob = (vehicle,fields = {}) => send(endpoint('vehicle_maintenance'),'POST',{ vehicle:vehicle.id,title:'Periyodik bakım',quantity:2,unit_cost:500,labor_cost:250,vat_rate:20,...fields });
const history = (job) => `/api/vehicle-maintenance/${job.id}/history`;
const edit = (job,fields,status = 200) => send(endpoint('vehicle_maintenance',job.id),'PATCH',{ ...fields,expectedUpdated:job.updated },status);

test('vehicle and work-order contacts persist independently with personnel, appointment and computed cost', async () => {
  const owner = await send(endpoint('personel'),'POST',{ name:'Ayşe',surname:'Yılmaz',cellphone:'+90 555 000 00 01' });
  const vehicle = await car({ responsible_personnel:owner.id,responsible_name:'Ayşe Yılmaz',responsible_phone:owner.cellphone,year:2024 });
  const job = await createJob(vehicle,{ assigned_personnel:owner.id,responsible_name:'Deniz Kaya',responsible_phone:'+90 555 000 00 02',service_name:'Örnek Servis',service_contact:'Mehmet',service_phone:'0212 000 00 03',service_address:'Örnek Mah. Test Cad. No:1 İstanbul',appointment_at:'2026-12-30T10:30:00+03:00',service_reference:'SRV-42',priority:'Yüksek',job_type:'Onarım',total_cost:1 });
  const saved = await send(endpoint('vehicle_maintenance',job.id)+'?expand=assigned_personnel,vehicle');
  assert.equal(saved.total_cost,1500); assert.equal(saved.responsible_name,'Deniz Kaya'); assert.equal(saved.expand.vehicle.responsible_name,'Ayşe Yılmaz');
  assert.equal(saved.expand.assigned_personnel.id,owner.id); assert.equal(saved.appointment_at,'2026-12-30T07:30:00.000Z');
  for (const field of ['service_name','service_contact','service_phone','service_address','service_reference','responsible_phone']) assert.equal(saved[field],job[field]);
  const log = await send(history(job));
  assert.equal(log.totalItems,1); assert.equal(log.items[0].details.actorName,'admin');
  assert(log.items[0].details.changes.some((c) => c.field === 'service_contact' && c.newValue === 'Mehmet'));
});

test('work-order lifecycle records changes, rejects stale saves and retains cancellation history', async () => {
  const vehicle = await car(); let job = await createJob(vehicle);
  const original = job;
  job = await edit(job,{ status:'Serviste' });
  await edit(original,{ status:'Tamamlandı',completed_date:'2026-12-30' },409);
  job = await edit(job,{ status:'Parça bekliyor',notes:'Filtre sipariş edildi.' });
  await edit(job,{ status:'Tamamlandı' },400);
  job = await edit(job,{ status:'Tamamlandı',completed_date:'2026-12-30',completed_km:51000 });
  assert.equal(job.total_cost,1500);
  job = await edit(job,{ status:'Planlandı' });
  assert.equal(job.completed_date,''); assert.equal(job.completed_km,0);
  await edit(job,{ status:'İptal Edildi' },400);
  job = await edit(job,{ status:'İptal Edildi',cancellation_reason:'Mükerrer plan kapatıldı.' });
  await send(endpoint('vehicle_maintenance',job.id),'DELETE',null,409);
  const log = await send(history(job));
  assert.equal(log.totalItems,6);
  assert(log.items.some((r) => r.details.changes.some((c) => c.field === 'status' && c.previousValue === 'Serviste' && c.newValue === 'Parça bekliyor')));
  assert(log.items.some((r) => r.details.changes.some((c) => c.field === 'completed_date' && c.previousValue === '2026-12-30' && c.newValue === '')));
});

test('concurrent work-order edits preserve one winner and exactly one audit update', async () => {
  const job = await createJob(await car());
  const results = await Promise.all(['Serviste','Parça bekliyor'].map((status) => request(endpoint('vehicle_maintenance',job.id),'PATCH',{ expectedUpdated:job.updated,status })));
  assert.deepEqual(results.map((r) => r.res.status).sort(),[200,409]);
  assert.equal((await send(history(job))).totalItems,2);
});

test('invalid contacts, dates and status changes do not write records or history', async () => {
  const vehicle = await car(), other = await car(), job = await createJob(vehicle);
  for (const fields of [{ service_phone:'abc' },{ service_address:'a'.repeat(1001) },{ due_date:'2026-02-30' },{ appointment_at:'2026-12-30T10:30' },{ priority:'Bilinmiyor' },{ title:' ' },{ due_km:1e9 }]) await edit(job,fields,400);
  await edit(job,{ vehicle:other.id },409);
  await send(endpoint('vehicles',vehicle.id),'PATCH',{ responsible_phone:'123' },400);
  await send(endpoint('vehicles',vehicle.id),'PATCH',{ responsible_name:'Test',expectedUpdated:vehicle.updated });
  await send(endpoint('vehicles',vehicle.id),'PATCH',{ responsible_name:'Eski',expectedUpdated:vehicle.updated },409);
  assert.equal((await send(history(job))).totalItems,1);
  await send(history(job),'GET',null,403,viewer);
  await send(endpoint('vehicle_maintenance',job.id),'PATCH',{ status:'Serviste' },403,viewer);
});

test('work-order history pagination is bounded and cannot be changed through its route', async () => {
  let job = await createJob(await car());
  for (let n=0;n<21;n++) job=await edit(job,{ service_reference:'R-'+n });
  const first = await send(history(job)), second = await send(history(job)+'?page=2');
  assert.equal(first.totalItems,22); assert.equal(first.items.length,20); assert.equal(second.items.length,2);
  assert(!first.items.some((a) => second.items.some((b) => a.id === b.id)));
  await send(history(job)+'?page=-1','GET',null,400);
  await send(history(job),'POST',{},405);
});

test('planning handles Turkey time, odometer triggers, closed jobs and Turkish search', () => {
  assert.equal(appointmentISO('2026-12-30T01:15'),'2026-12-29T22:15:00.000Z');
  assert.equal(appointmentInput('2026-12-29T22:15:00.000Z'),'2026-12-30T01:15');
  const job = { id:'j1',vehicle:'v1',title:'Yağ değişimi',priority:'Normal',status:'Serviste',due_date:'2027-01-15',appointment_at:'2026-12-30T07:00:00Z',due_km:60000,responsible_name:'Işık Yılmaz' };
  assert.equal(jobTiming(job,{ odometer:50000 },'2026-12-30').key,'due');
  assert.equal(jobTiming({ ...job,appointment_at:'' },{ odometer:60000 },'2026-12-20').key,'due');
  assert.equal(jobTiming({ ...job,status:'Tamamlandı' },{ odometer:60000 },'2026-12-30').key,'closed');
  assert(!isOpenJob({ status:'İptal Edildi' }));
  assert.equal(filterJobs([job],[{ id:'v1',plate_number:'34 ABC 123' }],{ search:'ışık',status:'open' }).length,1);
  assert.equal(filterJobs([job],[],{ priority:'Acil' }).length,0);
  assert.equal(phoneHref('+90 (212) 000 00 01 x 42'),'tel:+902120000001;ext=42');
  assert(mapHref('İstanbul & Test').includes('%26'));
});

test('work-order migration retains existing vehicle assignments and historical amounts', () => {
  const db = new DatabaseSync(':memory:');
  try {
    for (const name of readdirSync('migrations').filter((n) => n.endsWith('.sql') && n < '0009').sort()) db.exec(readFileSync('migrations/'+name,'utf8'));
    db.exec("INSERT INTO vehicles (id,plate_number,responsible_personnel,odometer) VALUES ('old','34 ESKI','employee',62000)");
    db.exec("INSERT INTO vehicle_maintenance (id,vehicle,title,status,total_cost,completed_date) VALUES ('job','old','Eski bakım','Tamamlandı',3210.5,'2026-12-01')");
    db.exec(readFileSync('migrations/0009_vehicle_work_orders.sql','utf8'));
    const car = db.prepare('SELECT * FROM vehicles').get(), job = db.prepare('SELECT * FROM vehicle_maintenance').get();
    assert.equal(car.responsible_personnel,'employee'); assert.equal(car.odometer,62000); assert.equal(car.responsible_name,'');
    assert.equal(job.total_cost,3210.5); assert.equal(job.completed_date,'2026-12-01'); assert.equal(job.priority,'Normal'); assert.equal(job.service_phone,'');
  } finally { db.close(); }
});

test('calendar derives one immutable entry per dated maintenance, preferring appointment over due date', () => {
  const jobs = [
    { id:'timed',vehicle:'v1',title:'Yağ bakımı',status:'Planlandı',due_date:'2027-01-05',appointment_at:'2027-01-04T06:15:00Z',service_name:'Servis',service_contact:'Can',service_phone:'02120000000',service_address:'Test adresi',responsible_name:'Ayşe' },
    { id:'day',vehicle:'v1',title:'Muayene',status:'Planlandı',due_date:'2027-01-05' },
    { id:'km',vehicle:'v1',title:'Km bakımı',status:'Planlandı',due_km:60000 },
  ];
  const events = maintenanceEvents(jobs,[{ id:'v1',plate_number:'34 TEST' }]);
  assert.equal(events.length,2); assert.equal(events[0].id,'maintenance:timed');
  assert.equal(events[0].start,'2027-01-04T06:15:00Z'); assert.equal(events[0].allDay,false); assert.equal(events[0].editable,false);
  assert.equal(events[0].startEditable,false); assert.equal(events[0].durationEditable,false);
  assert.equal(events[0].extendedProps.location,'Test adresi'); assert(events[0].title.includes('34 TEST'));
  assert.equal(events[1].start,'2027-01-05'); assert.equal(events[1].allDay,true);
  const moved = maintenanceEvents([{ ...jobs[0],appointment_at:'2027-01-06T08:00:00Z' }],[]);
  assert.equal(moved[0].id,events[0].id); assert.equal(moved[0].start,'2027-01-06T08:00:00Z');
});

test('calendar retains completed and cancelled maintenance but excludes it from upcoming work', () => {
  const events = maintenanceEvents(['Planlandı','Tamamlandı','İptal Edildi'].map((status,i) => ({ id:String(i),vehicle:'v',title:'Bakım',status,due_date:'2027-01-05' })),[]);
  assert(events[1].className.includes('maintenance-completed')); assert(events[2].className.includes('maintenance-cancelled'));
  const upcoming = upcomingCalendarEvents(events,new Date(2027,0,5,16));
  assert.equal(upcoming.length,1); assert.equal(upcoming[0].id,'maintenance:0');
});

test('calendar combines existing events with live work orders without creating duplicate records', async () => {
  const requested=[];
  const pb={ send:async()=>({items:[],totalPages:1}),authStore:{model:{role:'admin'}},collection:(table) => ({ getFullList:async()=>{
    requested.push(table);
    if(table==='events')return [{ id:'normal',title:'Müşteri ziyareti',start_date:'2027-01-01T10:00:00Z',event_type:['Bakım'],status:'Planlandı' }];
    if(table==='vehicles')return [{ id:'car',plate_number:'34 TEST' }];
    return [{ id:'job',vehicle:'car',title:'Araç bakımı',status:'Planlandı',due_date:'2027-01-02' }];
  } }) };
  const events=await loadCalendarEvents(pb,()=> 'normal-event');
  assert.deepEqual(requested.sort(),['events','vehicle_maintenance','vehicles']);
  assert.equal(events.length,2); assert.equal(events[0].id,'normal'); assert.equal(events[1].id,'maintenance:job');
  assert.equal(events[1].extendedProps.maintenance_id,'job');
});

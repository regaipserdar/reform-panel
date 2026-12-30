import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {fixture} from './fixture.mjs';
import {boardColumn,boardStatus,eventColor,paymentInfo,paymentTotals,validatePlanning,cents} from '../FrontEnd/src/domain/planning.mjs';
let app,url,cookie,viewer;const password=crypto.randomUUID();
const endpoint=(table,id='')=>'/api/collections/'+table+'/records'+(id?'/'+id:'');
async function request(path,method='GET',body,session=cookie){const res=await fetch(new URL(path,url),{method,headers:{'Content-Type':'application/json','X-Reform-Request':'1',...(session?{Cookie:session}:{})},body:body?JSON.stringify(body):undefined});return{res,data:res.status===204?null:await res.json()};}
async function send(path,method='GET',body,status=200,session=cookie){const {res,data}=await request(path,method,body,session);assert.equal(res.status,status,JSON.stringify(data));return data;}
before(async()=>{({app,url}=await fixture(password));for(const role of ['admin','viewer']){const {res}=await request('/api/collections/users/auth-with-password','POST',{identity:role,password},null);if(role==='admin')cookie=res.headers.get('set-cookie').split(';')[0];else viewer=res.headers.get('set-cookie').split(';')[0];}});
after(async()=>await app?.close());
const createEvent=()=>send(endpoint('events'),'POST',{title:'Proje teslimi',description:'Kontrol',start_date:'2027-01-05T07:00:00Z',end_date:'2027-01-05T08:00:00Z',event_type:['Teklif'],status:'Planlandı'});
const edit=(table,row,fields,status=200)=>send(endpoint(table,row.id),'PATCH',{expectedUpdated:row.updated,...fields},status);
const track={payment_mode:'receivable',payment_amount:100.30,paid_amount:30.10,payment_currency:'TRY',payment_due_date:'2027-01-10',payment_date:'2026-01-01',payment_note:'İlk tahsilat'};
const toEvent=(record,extra={})=>({id:record.id,title:'Test',start:'2027-01-05',extendedProps:{status:record.status || 'Planlandı',record,...extra}});

test('event colors, partial payments and cancellation persist with actor/value history',async()=>{
 let row=await createEvent();row=await edit('events',row,{...track,calendar_color:'rose'});
 assert.equal(eventColor(toEvent(row)),'rose');assert.equal(paymentInfo(toEvent(row),'2027-01-11').key,'overdue');assert.equal(paymentInfo(toEvent(row),'2027-01-01').remaining,70.2);
 const canceled=await edit('events',row,{status:'İptal Edildi',cancellation_reason:'Müşteri erteledi.'});assert.equal(canceled.paid_amount,30.1);assert.equal(canceled.payment_amount,100.3);
 await send(endpoint('events',canceled.id),'DELETE',null,409);
 const log=await send(`/api/calendar/events/${row.id}/history`);assert.equal(log.totalItems,3);assert(log.items.some(item=>item.details.actorName==='admin' && item.details.changes.some(change=>change.field==='paid_amount' && change.newValue===30.1)));
});
test('payment validation rejects inconsistent amounts, missing dates and invalid color without a write',async()=>{
 const row=await createEvent();
 for(const fields of [{...track,paid_amount:101},{...track,payment_amount:-1},{...track,payment_amount:1.001},{...track,payment_date:''},{...track,payment_due_date:''},{...track,payment_due_date:'2027-02-30'},{...track,payment_date:'2200-01-01'},{...track,payment_mode:'none'},{calendar_color:'unknown'},{status:'İptal Edildi',cancellation_reason:''}])await edit('events',row,fields,400);
 assert.equal((await send(`/api/calendar/events/${row.id}/history`)).totalItems,1);
});
test('new planning writes require a current version and preserve one winner under concurrent changes',async()=>{
 const row=await createEvent();await send(endpoint('events',row.id),'PATCH',{calendar_color:'blue'},409);
 const results=await Promise.all(['blue','green'].map(calendar_color=>request(endpoint('events',row.id),'PATCH',{calendar_color,expectedUpdated:row.updated})));
 assert.deepEqual(results.map(result=>result.res.status).sort(),[200,409]);assert.equal((await send(`/api/calendar/events/${row.id}/history`)).totalItems,2);
 await edit('events',row,{...track},409);
});
test('settlement and reopening do not mix business status with payment status or currency',async()=>{
 let row=await edit('events',await createEvent(),track);
 await edit('events',row,{payment_currency:'USD'},400);await edit('events',row,{payment_mode:'payable'},400);
 row=await edit('events',row,{paid_amount:100.3,status:'Tamamlandı'});assert.equal(paymentInfo(toEvent(row)).key,'paid');
 row=await edit('events',row,{status:'Devam Ediyor'});assert.equal(paymentInfo(toEvent(row)).key,'paid');assert.equal(boardColumn(toEvent(row)),'active');
});
test('maintenance payable tracking retains cost, completion requirements and history',async()=>{
 const car=await send(endpoint('vehicles'),'POST',{plate_number:'34 PLAN',odometer:61000});
 let row=await send(endpoint('vehicle_maintenance'),'POST',{vehicle:car.id,title:'Servis',quantity:1,unit_cost:100,labor_cost:20,vat_rate:20});
 row=await edit('vehicle_maintenance',row,{...track,payment_mode:'payable',calendar_color:'teal'});assert.equal(row.total_cost,144);
 await edit('vehicle_maintenance',row,{status:'Tamamlandı'},400);
 row=await edit('vehicle_maintenance',row,{status:'Tamamlandı',completed_date:'2026-01-01',completed_km:61000});assert.equal(row.paid_amount,30.1);assert.equal(row.total_cost,144);
 assert.equal((await send(`/api/calendar/vehicle_maintenance/${row.id}/history`)).totalItems,3);
});
test('planning history is read-only, scoped, paginated and limited to admins',async()=>{
 let row=await createEvent();for(let i=0;i<21;i++)row=await edit('events',row,{calendar_color:i%2?'blue':'green'});
 const path=`/api/calendar/events/${row.id}/history`,first=await send(path),second=await send(path+'?page=2');assert.equal(first.totalItems,22);assert.equal(first.items.length,20);assert.equal(second.items.length,2);
 await send(path,'GET',null,403,viewer);await send(path,'POST',{},405);await send(path+'?page=0','GET',null,400);await send('/api/calendar/events/missing/history','GET',null,404);
 await send(endpoint('events',row.id),'PATCH',{expectedUpdated:row.updated,...track},403,viewer);
});
test('board dates, manual stages, colors and payment totals are deterministic',()=>{
 const now=new Date('2027-01-05T12:00:00Z');
 assert.equal(boardColumn({...toEvent({}),start:null},now),'planned');assert.equal(boardColumn(toEvent({}),now),'planned');assert.equal(boardColumn(toEvent({}),now,'date'),'upcoming');
 assert.equal(boardColumn(toEvent({status:'Serviste'}),now),'active');assert.equal(boardColumn(toEvent({status:'Parça bekliyor'}),now),'waiting');assert.equal(boardColumn(toEvent({status:'Tamamlandı'}),now),'done');
 assert.equal(boardStatus(toEvent({}, {maintenance_id:'m'}),'active'),'Serviste');assert.equal(boardStatus(toEvent({}),'planned'),'Planlandı');assert.equal(boardStatus(toEvent({}),'planned','date'),null);assert.equal(eventColor(toEvent({status:'Tamamlandı'})),'green');
 const totals=paymentTotals([toEvent({...track,id:'1'}),toEvent({...track,id:'2',payment_currency:'USD'}),toEvent({...track,id:'3',payment_mode:'payable'})]);
 assert.equal(totals.length,3);assert(totals.every(item=>item.amount===70.2));assert.equal(cents(0.1+0.2),30);assert.equal(validatePlanning({...track,payment_amount:0.1+0.2,paid_amount:0,payment_date:''}).payment_amount,0.3);assert.throws(()=>cents(0.001));
 assert.throws(()=>validatePlanning({...track,payment_amount:1e11}));
});
test('planning migration preserves existing states and amounts with inactive payment defaults',()=>{
 const db=new DatabaseSync(':memory:');try{for(const name of readdirSync('migrations').filter(name=>name.endsWith('.sql') && name<'0010').sort())db.exec(readFileSync('migrations/'+name,'utf8'));
 db.exec("INSERT INTO events(id,title,description,start_date,end_date,status) VALUES('old','Eski','Eski','2026-01-01','2026-01-01','İptal Edildi')");
 db.exec("INSERT INTO vehicle_maintenance(id,title,total_cost,status) VALUES('job','Eski bakım',123.45,'Tamamlandı')");db.exec(readFileSync('migrations/0010_calendar_planning.sql','utf8'));
 const row=db.prepare('SELECT * FROM events').get(),job=db.prepare('SELECT * FROM vehicle_maintenance').get();assert.equal(row.status,'İptal Edildi');assert.equal(row.payment_mode,'none');assert.equal(row.calendar_color,'auto');assert.equal(job.total_cost,123.45);assert.equal(job.paid_amount,0);
 }finally{db.close();}
});

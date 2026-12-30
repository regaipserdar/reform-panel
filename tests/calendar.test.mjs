import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateKey,eventsOnDay,eventPhase,nextEvents,scheduleSummary,filterCalendarEvents,eventLink,eventTime } from '../FrontEnd/src/domain/calendar.mjs';
const event = (id,start,end,props={}) => ({id,title:id,start,end,extendedProps:{status:'Planlandı',event_type:['Toplantı'],...props}});
const now = new Date(2027,0,5,12,0);
const timed = (day,hour) => new Date(2027,0,day,hour).toISOString();

test('all-day and multi-day plans honor exclusive boundaries in the local timezone', () => {
  const rows=[{...event('day','2027-01-05'),allDay:true},{...event('multi','2027-01-04','2027-01-06'),allDay:true},event('meeting',timed(4,20),timed(6,0)),event('point',timed(5,0),timed(5,0))];
  assert.deepEqual(eventsOnDay(rows,'2027-01-05').map(e=>e.id),['multi','day','meeting','point']);
  assert.deepEqual(eventsOnDay(rows,'2027-01-06'),[]);
  assert.equal(eventPhase(rows[0],now),'Bugün');
  assert.equal(eventPhase(rows[0],new Date(2027,0,6,0,1)),'Durum bekliyor');
  assert.equal(eventTime(rows[0]),'Gün planı');
});
test('upcoming plans retain ongoing work and exclude past, closed and out-of-window entries', () => {
  const rows=[event('ongoing',timed(5,11),timed(5,13)),event('past',timed(5,9),timed(5,10)),event('tomorrow',timed(6,9)),event('completed',timed(6,9),null,{status:'Tamamlandı'}),event('cancelled',timed(6,10),null,{status:'İptal Edildi'}),event('outside',timed(12,0))];
  assert.deepEqual(nextEvents(rows,now,7).map(e=>e.id),['ongoing','tomorrow']);
  assert.equal(eventPhase(rows[0],now),'Şu anda');
  assert.equal(eventPhase(rows[1],now),'Durum bekliyor');
  assert.equal(dateKey(now),'2027-01-05');
});
test('dashboard distinguishes unresolved events from maintenance due by date or mileage', () => {
  const rows=[event('past',timed(4,9)),event('closed',timed(4,9),null,{status:'Tamamlandı'}),event('job',timed(4,9),null,{maintenance_id:'j1'})];
  const jobs=[{id:'j1',vehicle:'v',status:'Planlandı',due_date:'2027-01-05'},{id:'km',vehicle:'v',status:'Parça bekliyor',due_km:60000},{id:'done',vehicle:'v',status:'Tamamlandı',due_km:50000}];
  const summary=scheduleSummary(rows,jobs,[{id:'v',odometer:61000}],now);
  assert.deepEqual(summary.overdue.map(e=>e.id),['past']);
  assert.deepEqual(summary.dueJobs.map(e=>e.id),['j1','km']);
  assert.deepEqual(summary.waiting.map(e=>e.id),['km']);
  assert.equal(summary.upcoming.length,0);
});
test('calendar searches Turkish text and combines source, type and status filters', () => {
  const rows=[event('job',timed(6,9),null,{maintenance_id:'j/1',responsible_name:'Işık Yılmaz',event_type:['Araç Bakımı']}),event('visit',timed(6,10),null,{searchText:'İstanbul müşteri'}),event('past',timed(4,9))];
  assert.equal(filterCalendarEvents(rows,{search:'ışık',source:'maintenance',status:'open',type:'Araç Bakımı'},now)[0].id,'job');
  assert.equal(filterCalendarEvents(rows,{search:'istanbul'},now)[0].id,'visit');
  assert.deepEqual(filterCalendarEvents(rows,{source:'event',status:'overdue'},now).map(e=>e.id),['past']);
  assert.equal(eventLink(rows[0]),'/reform-vehicles?maintenance=j%2F1');
  assert.equal(eventLink(rows[1]),'/reform-calendar?event=visit');
});

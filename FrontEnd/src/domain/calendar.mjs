import { isOpenJob, jobTiming } from './vehicles.mjs';

export const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const dayDate = (key) => new Date(key + 'T00:00:00');
export const isWorkOrder = event => Boolean(event.extendedProps?.work_order_id);
export const isMaintenance = (event) => Boolean(event.extendedProps?.maintenance_id);
export const isOpenEvent = (event) => !['Tamamlandı','İptal Edildi'].includes(event.extendedProps?.status);
export const eventLink = (event) => isWorkOrder(event) ? '/reform-work-orders/'+encodeURIComponent(event.extendedProps.work_order_id) : isMaintenance(event) ? `/reform-vehicles?maintenance=${encodeURIComponent(event.extendedProps.maintenance_id)}` : `/reform-calendar?event=${encodeURIComponent(event.id)}`;
export const eventStart = (event) => event.allDay ? dayDate(String(event.start).slice(0,10)) : new Date(event.start);

// FullCalendar all-day end dates are exclusive; a date-only job occupies one local day.
export function eventRange(event) {
  const start = eventStart(event);
  let end = event.end ? (event.allDay ? dayDate(String(event.end).slice(0,10)) : new Date(event.end)) : new Date(start);
  if (event.allDay && !(end > start)) { end = new Date(start); end.setDate(end.getDate()+1); }
  if (!Number.isFinite(end.getTime()) || end < start) end = new Date(start);
  return { start, end };
}
export function eventsOnDay(events, key) {
  const start = dayDate(key), end = dayDate(key); end.setDate(end.getDate()+1);
  return events.filter((event) => {
    const range = eventRange(event);
    return range.start < end && (range.end > start || (range.start.getTime() === range.end.getTime() && range.start >= start));
  }).sort((a,b) => Number(b.allDay || false)-Number(a.allDay || false) || eventStart(a)-eventStart(b) || a.title.localeCompare(b.title,'tr'));
}
export function eventPhase(event, now = new Date()) {
  if (!isOpenEvent(event)) return event.extendedProps.status;
  const {start,end} = eventRange(event);
  if (event.allDay && start <= now && end > now) return 'Bugün';
  if (start <= now && end > now) return 'Şu anda';
  if (end < now) return 'Durum bekliyor';
  return 'Yaklaşıyor';
}
export function nextEvents(events, now = new Date(), days = 30) {
  const limit = dayDate(dateKey(now)); limit.setDate(limit.getDate()+days);
  return events.filter((event) => {
    const {start,end} = eventRange(event);
    return isOpenEvent(event) && end >= now && start < limit;
  }).sort((a,b) => eventStart(a)-eventStart(b) || a.title.localeCompare(b.title,'tr'));
}
export function filterCalendarEvents(events, { search = '', source = 'all', status = 'all', type = '' } = {}, now = new Date()) {
  const query = search.trim().toLocaleLowerCase('tr-TR');
  return events.filter((event) => {
    const props = event.extendedProps || {};
    return (source === 'all' || (source === 'maintenance' ? isMaintenance(event) : source === 'work' ? isWorkOrder(event) : !isMaintenance(event) && !isWorkOrder(event))) &&
      (status === 'all' || (status === 'open' ? isOpenEvent(event) : status === 'overdue' ? eventPhase(event,now) === 'Durum bekliyor' : props.status === status)) &&
      (!type || props.event_type?.includes(type)) &&
      (!query || [event.title,props.location,props.description,props.service_name,props.service_contact,props.responsible_name,props.searchText].some((value) => String(value || '').toLocaleLowerCase('tr-TR').includes(query)));
  });
}
export function scheduleSummary(events, jobs = [], vehicles = [], now = new Date()) {
  const cars = new Map(vehicles.map((car) => [car.id,car]));
  const dueJobs = jobs.filter((job) => jobTiming(job,cars.get(job.vehicle),now.toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'})).key === 'due');
  const overdue = events.filter((event) => !isMaintenance(event) && eventPhase(event,now) === 'Durum bekliyor').sort((a,b) => eventStart(b)-eventStart(a));
  return { today:eventsOnDay(events,dateKey(now)).filter(isOpenEvent), upcoming:nextEvents(events,now,7), overdue,dueJobs,
    waiting:jobs.filter((job) => isOpenJob(job) && job.status === 'Parça bekliyor') };
}
export function eventTime(event) {
  if (event.allDay) return 'Gün planı';
  const {start,end} = eventRange(event), options = { hour:'2-digit',minute:'2-digit' };
  const endText = dateKey(start) === dateKey(end) ? end.toLocaleTimeString('tr-TR',options) : end.toLocaleString('tr-TR',{day:'numeric',month:'short',...options});
  return start.toLocaleTimeString('tr-TR',options) + (end > start ? ' – '+endText : '');
}

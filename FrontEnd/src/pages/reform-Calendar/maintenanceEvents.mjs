import {listWorkOrders,workOrderEvent} from '../../domain/workOrders.mjs';
import {optionalList,mayRead} from '../../domain/access.mjs';
export function maintenanceEvents(jobs, vehicles, includeUndated = false) {
  const cars = new Map(vehicles.map((car) => [car.id,car]));
  return jobs.flatMap((job) => {
    const appointment = job.appointment_at && Number.isFinite(Date.parse(job.appointment_at)) ? job.appointment_at : '';
    const candidate = job.due_date?.slice(0,10);
    const date = candidate && Number.isFinite(Date.parse(candidate)) && new Date(candidate).toISOString().slice(0,10)===candidate ? candidate : '';
    if (!includeUndated && !appointment && (!date || !Number.isFinite(Date.parse(date)))) return [];
    const car = cars.get(job.vehicle);
    const description = [job.service_name,job.service_contact,job.service_phone,job.responsible_name && 'Sorumlu: '+job.responsible_name,job.responsible_phone,job.notes].filter(Boolean).join(' · ');
    const state = job.status === 'Tamamlandı' ? 'completed' : job.status === 'İptal Edildi' ? 'cancelled' : 'active';
    return [{ id:'maintenance:'+job.id,title:`${car?.plate_number || 'Araç'} · ${job.title}${state === 'active' ? '' : ' · '+job.status}`,
      start:appointment || date || null,allDay:!appointment,editable:false,startEditable:false,durationEditable:false,
      className:`maintenance-event maintenance-${state}`,description,
      extendedProps:{ record:job,odometer:car?.odometer || 0,maintenance_id:job.id,vehicle_id:job.vehicle,status:job.status,event_type:['Araç Bakımı'],location:job.service_address || '',description,
        service_name:job.service_name,service_contact:job.service_contact,service_phone:job.service_phone,responsible_name:job.responsible_name,responsible_phone:job.responsible_phone },
    }];
  });
}
export function upcomingCalendarEvents(events, now = new Date()) {
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  return events.filter((event) => !['Tamamlandı','İptal Edildi'].includes(event.extendedProps?.status) &&
    (event.allDay ? event.start.slice(0,10) >= today : Date.parse(event.start) >= now.getTime()))
    .sort((a,b) => Date.parse(a.start)-Date.parse(b.start)).slice(0,5);
}
export async function loadCalendarData(pb, getEventClass) {
  const [records,jobs,vehicles,workOrders] = await Promise.all([
    optionalList(pb,'events',{ sort:'start_date',expand:'customer_id,service_id,product_id,invoice_id' }),
    optionalList(pb,'vehicle_maintenance',{ sort:'due_date' }),
    optionalList(pb,'vehicles',{ sort:'plate_number' }),
    mayRead(pb,'jobs')?listWorkOrders(pb):Promise.resolve([]),
  ]);
  const events = records.map((record) => ({ id:record.id,title:record.title,start:record.start_date,end:record.end_date,
    className:getEventClass(record.event_type?.[0]),location:record.location,description:record.description,
    extendedProps:{ record,customer_ids:record.customer_id || [],service_ids:record.service_id || [],product_ids:record.product_id || [],invoice_ids:record.invoice_id || [],
      location:record.location,description:record.description,status:record.status || 'Planlandı',event_type:record.event_type || [],
      searchText:Object.values(record.expand || {}).flat().map((row) => [row?.name,row?.title,row?.company_name].filter(Boolean).join(' ')).join(' ') },
  }));
  return { events:[...events,...maintenanceEvents(jobs,vehicles),...workOrders.filter(row=>row.start_at).map(workOrderEvent)],boardEvents:[...events,...maintenanceEvents(jobs,vehicles,true),...workOrders.map(workOrderEvent)],jobs,vehicles,workOrders };
}
export async function loadCalendarEvents(pb, getEventClass) { return (await loadCalendarData(pb,getEventClass)).events; }

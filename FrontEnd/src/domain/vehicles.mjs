export const jobStatuses = ['Planlandı', 'Serviste', 'Parça bekliyor', 'Tamamlandı', 'İptal Edildi'];
export const jobTypes = ['Periyodik bakım', 'Onarım', 'Muayene', 'Lastik', 'Diğer'];
export const priorities = ['Normal', 'Yüksek', 'Acil'];
export const isOpenJob = (job) => !['Tamamlandı', 'İptal Edildi'].includes(job.status);
export const personName = (person) => [person?.name, person?.surname].filter(Boolean).join(' ');
export const todayTR = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
export const phoneHref = (phone) => {
  if (!phone) return undefined;
  const [number,extension] = phone.split(/[x#]/i);
  return 'tel:' + number.replace(/[^+\d]/g, '') + (extension ? ';ext=' + extension.replace(/\D/g,'') : '');
};
export const mapHref = (address) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
export function appointmentInput(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  return new Date(Date.parse(value) + 3 * 3600000).toISOString().slice(0, 16);
}
export function appointmentISO(value) {
  return value ? new Date(value + ':00+03:00').toISOString() : '';
}
export function appointmentText(value) {
  return value ? new Date(value).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : 'Randevu belirlenmedi';
}
export function jobTiming(job, vehicle, today = todayTR()) {
  if (!isOpenJob(job)) return { key: 'closed', label: job.status };
  const date = [job.due_date?.slice(0, 10),appointmentInput(job.appointment_at).slice(0, 10)].filter(Boolean).sort()[0];
  if ((date && date <= today) || (Number(job.due_km) > 0 && Number(vehicle?.odometer) >= Number(job.due_km)))
    return { key: 'due', label: 'Bakım zamanı geldi' };
  const inSevenDays = new Date(Date.parse(today + 'T12:00:00Z') + 7 * 86400000).toISOString().slice(0, 10);
  if (date && date <= inSevenDays) return { key: 'soon', label: '7 gün içinde' };
  return { key: 'planned', label: date || Number(job.due_km) ? 'Planlı bakım' : 'Tarih / km bekliyor' };
}
export function validateVehicleFields(row, isJob = false) {
  const limits = { responsible_name:120, responsible_phone:50, service_name:160, service_contact:120, service_phone:50,
    service_address:1000, service_reference:100, title:200, notes:5000, cancellation_reason:1000,
    plate_number:30, brand:100, model:100, maintenance_period:200, rented_company:160 };
  for (const [key, max] of Object.entries(limits)) {
    if (row[key] != null && String(row[key]).length > max) throw Error(`Alan çok uzun: ${key} (en fazla ${max} karakter).`);
  }
  for (const key of ['responsible_phone', 'service_phone']) {
    const value = row[key] || '';
    if (value && (!/^[+\d\s().\-x#]+$/i.test(value) || (value.match(/\d/g) || []).length < 7))
      throw Error('Telefon numarasını alan koduyla birlikte girin.');
  }
  for (const key of isJob ? ['due_km','completed_km'] : ['odometer']) {
    if (!Number.isFinite(Number(row[key] || 0)) || Number(row[key]) < 0 || Number(row[key]) > 1e8) throw Error('Kilometre 0–100.000.000 arasında olmalı.');
  }
  if (!isJob) {
    if (Number(row.year) && (!Number.isInteger(Number(row.year)) || Number(row.year) < 1900 || Number(row.year) > 2200)) throw Error('Model yılı geçersiz.');
    return;
  }
  if (!row.title?.trim()) throw Error('Yapılacak işi girin.');
  if (!jobStatuses.includes(row.status) || !priorities.includes(row.priority) || !jobTypes.includes(row.job_type)) throw Error('İş durumu, öncelik veya bakım türü geçersiz.');
  for (const key of ['due_date','completed_date']) {
    if (!row[key]) continue;
    const date = String(row[key]).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) throw Error('Bakım tarihi geçersiz.');
  }
  if (row.appointment_at && (!/(Z|[+-]\d{2}:\d{2})$/i.test(row.appointment_at) || !Number.isFinite(Date.parse(row.appointment_at)))) throw Error('Randevu tarihi ve saat dilimi geçersiz.');
  if (row.status === 'Tamamlandı' && !row.completed_date) throw Error('Tamamlanma tarihi girin.');
  if (row.status === 'İptal Edildi' && !row.cancellation_reason?.trim()) throw Error('İptal nedenini girin.');
}
export function filterJobs(jobs, vehicles, filters = {}) {
  const byId = new Map(vehicles.map((v) => [v.id,v]));
  const search = (filters.search || '').trim().toLocaleLowerCase('tr-TR');
  return jobs.filter((job) => {
    const car = byId.get(job.vehicle);
    return (!filters.vehicle || job.vehicle === filters.vehicle) &&
      (!filters.status || filters.status === 'all' || (filters.status === 'open' ? isOpenJob(job) : filters.status === 'due' ? jobTiming(job,car).key === 'due' : job.status === filters.status)) &&
      (!filters.priority || job.priority === filters.priority) &&
      (!search || [job.title,job.service_name,job.service_contact,job.responsible_name,job.service_reference,car?.plate_number,car?.brand]
        .some((value) => String(value || '').toLocaleLowerCase('tr-TR').includes(search)));
  }).sort((a,b) => {
    const order = (job) => jobTiming(job,byId.get(job.vehicle)).key === 'due' ? 0 : isOpenJob(job) ? 1 : 2;
    const date = (job) => job.due_date?.slice(0,10) || appointmentInput(job.appointment_at).slice(0,10) || '9999';
    return order(a)-order(b) || priorities.indexOf(b.priority)-priorities.indexOf(a.priority) || date(a).localeCompare(date(b)) || a.title.localeCompare(b.title,'tr');
  });
}

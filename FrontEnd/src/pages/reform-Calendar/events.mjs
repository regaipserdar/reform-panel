export function eventDates(range) {
  if (!Array.isArray(range) || range.length !== 2 || range.some((d) => !d || !Number.isFinite(new Date(d).getTime())))
    throw Error('Başlangıç ve bitiş tarihini seçin.');
  const [start, end] = range.map((d) => new Date(d));
  if (end < start) throw Error('Bitiş tarihi başlangıçtan önce olamaz.');
  return { start_date: start.toISOString(), end_date: end.toISOString() };
}
export function externalEvent(event) {
  const type = event.extendedProps.event_type;
  return { title: event.title, description: event.title, status: 'Planlandı',
    event_type: Array.isArray(type) ? type : [type], ...eventDates([event.start, event.end || event.start]) };
}

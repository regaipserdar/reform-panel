import { eventStart, isMaintenance } from './calendar.mjs';
import { todayTR } from './vehicles.mjs';

export const colors = [ ['blue','Mavi'],['violet','Mor'],['teal','Turkuaz'],['amber','Turuncu'],['rose','Kırmızı'],['green','Yeşil'],['slate','Gri'] ];
export const paymentModes = ['none','receivable','payable'];
export const currencies = ['TRY','USD','EUR','GBP'];
export const planningFields = ['calendar_color','payment_mode','payment_amount','paid_amount','payment_currency','payment_due_date','payment_date','payment_note'];
export const normalStatuses = ['Planlandı','Devam Ediyor','Bekliyor','Gecikti','Tamamlandı','İptal Edildi'];
export const planningDefaults = { calendar_color:'auto',payment_mode:'none',payment_amount:0,paid_amount:0,payment_currency:'TRY',payment_due_date:'',payment_date:'',payment_note:'' };
export const planningRecord = (event) => ({...planningDefaults,...event.extendedProps?.record});
export const moneyText = (value,currency='TRY') => new Intl.NumberFormat('tr-TR',{style:'currency',currency:currencies.includes(currency)?currency:'TRY',maximumFractionDigits:2}).format(value || 0);
export function cents(value) {
  const number=Number(value), scaled=number*100, integer=Math.round(scaled);
  if (!Number.isFinite(number) || number<0 || number>1e10 || Math.abs(scaled-integer)>0.0001) throw Error('Tutar 0–10.000.000.000 arasında ve en fazla iki ondalık basamaklı olmalı.');
  return integer;
}
const validDay = (value) => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
export function validatePlanning(input, old = {}, today = new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'})) {
  const row={...planningDefaults,...input};
  if (!['auto',...colors.map(([key])=>key)].includes(row.calendar_color)) throw Error('Renk etiketi geçersiz.');
  if (!paymentModes.includes(row.payment_mode) || !currencies.includes(row.payment_currency)) throw Error('Ödeme türü veya para birimi geçersiz.');
  const total=cents(row.payment_amount), paid=cents(row.paid_amount);
  if (paid>total) throw Error('Alınan / ödenen tutar, toplam tutarı aşamaz.');
  if (String(row.payment_note || '').length>1000) throw Error('Ödeme notu en fazla 1000 karakter olmalı.');
  for(const key of ['payment_due_date','payment_date']) if(row[key] && !validDay(row[key])) throw Error('Ödeme tarihi geçersiz.');
  if (row.payment_mode==='none') {
    if(total || paid || row.payment_due_date || row.payment_date) throw Error('Takibi kapatmadan önce tutarları ve ödeme tarihlerini açıkça temizleyin.');
  } else {
    if(!total) throw Error('Ödeme takibi için toplam tutar sıfırdan büyük olmalı.');
    if(paid<total && !row.payment_due_date) throw Error('Kalan tutar için beklenen ödeme tarihini girin.');
    if(paid && !row.payment_date) throw Error('Alınan / ödenen tutar için son işlem tarihini girin.');
    if(!paid && row.payment_date) throw Error('Henüz ödeme yoksa son işlem tarihini boş bırakın.');
    if(row.payment_date && row.payment_date>today) throw Error('Gerçekleşen ödeme tarihi gelecekte olamaz.');
  }
  if(Number(old.paid_amount)>0 && (row.payment_currency!==old.payment_currency || row.payment_mode!==old.payment_mode)) throw Error('Ödeme kaydı varken para birimi veya tahsilat/ödeme yönü değiştirilemez.');
  return {...row,payment_amount:total/100,paid_amount:paid/100};
}
export function paymentInfo(event, today = todayTR()) {
  const row=planningRecord(event);
  if(row.payment_mode==='none') return {key:'none',label:'Ödeme takibi yok',remaining:0,row};
  const remaining=(cents(row.payment_amount)-cents(row.paid_amount))/100;
  const settled=remaining===0;
  const overdue=!settled && row.payment_due_date && row.payment_due_date<today;
  return {key:settled?'paid':overdue?'overdue':Number(row.paid_amount)>0?'partial':'pending',remaining,row,
    label:settled?(row.payment_mode==='receivable'?'Tahsil edildi':'Ödendi'):overdue?'Vadesi geçti':Number(row.paid_amount)>0?'Kısmi ödeme':row.payment_mode==='receivable'?'Tahsilat bekliyor':'Ödeme bekliyor'};
}
export function eventColor(event) {
  const color=planningRecord(event).calendar_color;
  if(color!=='auto') return color;
  return ({'Planlama bekliyor':'amber',Planlandı:'blue','Devam Ediyor':'violet',Serviste:'violet',Bekliyor:'amber','Parça bekliyor':'amber',Gecikti:'rose',Tamamlandı:'green','İptal Edildi':'slate'})[event.extendedProps?.status] || 'blue';
}
export const boardColumns = [
  {id:'planned',title:'Planlanan',icon:'calendar-line',color:'blue',status:'Planlandı',hint:'Henüz başlamayan işler; tüm tarihler'},
  {id:'upcoming',title:'Yaklaşan işler',icon:'time-line',color:'teal',hint:'7 gün içindeki ve tarihi geçen işler'},
  {id:'active',title:'Devam eden',icon:'play-circle-line',color:'violet',status:'Devam Ediyor'},
  {id:'waiting',title:'Bekleyen',icon:'pause-circle-line',color:'amber',status:'Bekliyor'},
  {id:'done',title:'Tamamlanan',icon:'checkbox-circle-line',color:'green',status:'Tamamlandı'},
  {id:'cancelled',title:'İptal edilen',icon:'close-circle-line',color:'slate',status:'İptal Edildi'},
];
export function boardColumnsFor(grouping='status') {
  return grouping==='date'?boardColumns.map(column=>column.id==='planned'?{...column,title:'İleri tarihli / Tarihsiz',status:undefined,hint:'7 günden sonra veya tarih bekleyen işler'}:column):boardColumns.filter(column=>column.id!=='upcoming');
}
export function boardColumn(event,now=new Date(),grouping='status') {
  const status=event.extendedProps?.status;
  if(status==='Tamamlandı')return 'done'; if(status==='İptal Edildi')return 'cancelled';
  if(['Devam Ediyor','Serviste'].includes(status))return 'active';
  if(['Bekliyor','Parça bekliyor'].includes(status))return 'waiting';
  if(grouping!=='date')return 'planned';
  const limit=new Date(now);limit.setDate(limit.getDate()+7);limit.setHours(0,0,0,0);
  return event.start && eventStart(event)<limit?'upcoming':'planned';
}
export function boardStatus(event,column,grouping='status') {
  const status=boardColumnsFor(grouping).find((item)=>item.id===column)?.status;
  if(!status) return null;
  return isMaintenance(event)?({'Devam Ediyor':'Serviste',Bekliyor:'Parça bekliyor'}[status] || status):status;
}
export function paymentTotals(events) {
  const totals=new Map();
  for(const event of events) {
    const {row,remaining,key}=paymentInfo(event);
    if(key==='none' || remaining<=0)continue;
    const id=row.payment_mode+':'+row.payment_currency;
    const item=totals.get(id) || {mode:row.payment_mode,currency:row.payment_currency,cents:0,count:0};
    item.cents+=cents(remaining);item.count++;totals.set(id,item);
  }
  return [...totals.values()].map(({cents,...item})=>({...item,amount:cents/100}));
}

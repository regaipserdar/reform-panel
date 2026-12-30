import {mayWrite} from '../../access';
import React, { useEffect, useId, useRef, useState } from 'react';
import { Modal, ModalBody, ModalHeader } from 'reactstrap';
import { isMaintenance } from '../../domain/calendar.mjs';
import { colors, currencies, normalStatuses, planningDefaults, planningFields, validatePlanning, moneyText, cents } from '../../domain/planning.mjs';
import { jobStatuses, todayTR } from '../../domain/vehicles.mjs';

const fieldLabels={status:'Durum',calendar_color:'Renk',payment_mode:'Takip türü',payment_amount:'Toplam tutar',paid_amount:'Alınan / ödenen toplam',payment_currency:'Para birimi',payment_due_date:'Beklenen tarih',payment_date:'Son ödeme tarihi',payment_note:'Ödeme notu',cancellation_reason:'İptal nedeni',completed_date:'Tamamlanma tarihi',completed_km:'Tamamlanma km',title:'Başlık',start_date:'Başlangıç',end_date:'Bitiş'};
const colorName=(value)=>value==='auto'?'Duruma göre otomatik':colors.find(([key])=>key===value)?.[1] || value;
const historyValue=(field,value)=>value==null || value===''?'—':field==='calendar_color'?colorName(value):field==='payment_mode'?({none:'Takip yok',receivable:'Tahsilat',payable:'Ödeme'}[value] || value):Array.isArray(value)?value.join(', '):String(value);
function Field({label,children}) {const id=useId();return <div className="planning-field"><label htmlFor={id}>{label}</label>{React.cloneElement(children,{id})}</div>;}
function History({pb,table,id}) {
  const [data,setData]=useState(null),[error,setError]=useState(''),[page,setPage]=useState(1),[attempt,setAttempt]=useState(0);
  useEffect(()=>{let active=true;setData(null);setError('');pb.send(`/api/calendar/${table}/${id}/history`,{query:{page}}).then(value=>{if(active)setData(value);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[pb,table,id,page,attempt]);
  if(error)return <p role="alert" className="alert alert-danger">{error} <button className="btn btn-link" onClick={()=>setAttempt(n=>n+1)}>Yeniden dene</button></p>;
  if(!data)return <p role="status">Geçmiş yükleniyor…</p>;
  return <><p className="planning-note">Bu ekranın geçmişi, kayıt takibi etkinleştirildikten sonraki işlemleri gösterir.</p><ol className="planning-history">{data.items.map(item=><li key={item.id}><strong>{item.details.actorName || 'Yönetici'} · {item.action.endsWith('create')?'Oluşturuldu':'Güncellendi'}</strong><time>{new Date(item.created).toLocaleString('tr-TR')}</time><dl>{item.details.changes.filter(change=>fieldLabels[change.field]).map(change=><div key={change.field}><dt>{fieldLabels[change.field]}</dt><dd><s>{historyValue(change.field,change.previousValue)}</s><span> → {historyValue(change.field,change.newValue)}</span></dd></div>)}</dl></li>)}</ol>{!data.items.length && <p>Henüz işlem geçmişi yok.</p>}<div className="planning-history-pagination"><span>{data.totalItems} işlem</span><button className="btn btn-light btn-sm" disabled={page===1} onClick={()=>setPage(page-1)}>Önceki</button><button className="btn btn-light btn-sm" disabled={page>=data.totalPages} onClick={()=>setPage(page+1)}>Sonraki</button></div></>;
}
export default function PlanningEditor({event,patch={},pb,onClose,onSaved,readOnly=false}) {
  const maintenance=isMaintenance(event),table=maintenance?'vehicle_maintenance':'events',id=event.extendedProps.maintenance_id || event.id;
  readOnly=readOnly || !mayWrite(pb,maintenance?'vehicles':'calendar');
  const opening=useRef({patch,odometer:event.extendedProps.odometer || 0});
  const [record,setRecord]=useState(null),[values,setValues]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState('edit'),[attempt,setAttempt]=useState(0);
  useEffect(()=>{let active=true;setError('');setValues(null);pb.collection(table).getOne(id).then(row=>{if(active){setRecord(row);setValues({...planningDefaults,...row,...opening.current.patch,status:opening.current.patch.status || row.status || 'Planlandı',completed_date:row.completed_date || todayTR(),completed_km:row.completed_km || opening.current.odometer});}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[pb,table,id,attempt]);
  const change=(key,value)=>setValues(old=>({...old,[key]:value}));
  async function save(e) {
    e.preventDefault();if(readOnly)return;setError('');
    try {
      validatePlanning(values,record);
      if(values.status==='İptal Edildi' && !values.cancellation_reason?.trim())throw Error('İptal nedenini girin.');
      setBusy(true);
      const body={expectedUpdated:record.updated,status:values.status,cancellation_reason:values.status==='İptal Edildi'?values.cancellation_reason:''};
      for(const field of planningFields)body[field]=['payment_amount','paid_amount'].includes(field)?Number(values[field]):values[field];
      if(maintenance && values.status==='Tamamlandı') {body.completed_date=values.completed_date;body.completed_km=Number(values.completed_km);}
      await pb.collection(table).update(id,body);await onSaved();onClose();
    } catch(e) {setError(e.message);} finally {setBusy(false);}
  }
  let remaining=0;try{if(values)remaining=(cents(values.payment_amount)-cents(values.paid_amount))/100;}catch{}
  return <Modal isOpen toggle={busy?undefined:onClose} size="lg" className="planning-modal" backdrop={busy?'static':true} keyboard={!busy}><ModalHeader toggle={busy?undefined:onClose}>Kayıt yönetimi</ModalHeader><ModalBody>
    <div className="planning-record-heading"><span>{maintenance?'ARAÇ BAKIMI':'TAKVİM ETKİNLİĞİ'}</span><h2>{event.title}</h2></div>
    <div className="planning-tabs" role="tablist" aria-label="Kayıt yönetimi"><button role="tab" aria-selected={tab==='edit'} onClick={()=>setTab('edit')}>Durum ve ödeme</button><button role="tab" aria-selected={tab==='history'} onClick={()=>setTab('history')}>İşlem geçmişi</button></div>
    {error && <div role="alert" className="alert alert-danger">{error}{!values && <button className="btn btn-link" onClick={()=>setAttempt(n=>n+1)}>Tekrar yükle</button>}</div>}
    {tab==='history'?<History pb={pb} table={table} id={id}/>:!values?<p role="status">{error?'Kayıt açılamadı.':'Güncel kayıt yükleniyor…'}</p>:<form onSubmit={save}><fieldset disabled={busy || readOnly}>
      <div className="planning-fields"><Field label="İş durumu"><select value={values.status || 'Planlandı'} onChange={e=>change('status',e.target.value)}>{(maintenance?jobStatuses:normalStatuses).map(status=><option key={status}>{status}</option>)}</select></Field><Field label="Renk etiketi"><select value={values.calendar_color} onChange={e=>change('calendar_color',e.target.value)}><option value="auto">Duruma göre otomatik</option>{colors.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></Field></div>
      <p className="planning-note">Otomatik renk durumla birlikte değişir. Özel renk etiketi durumdan bağımsızdır.</p>
      {values.status==='İptal Edildi' && <Field label="İptal nedeni"><textarea required maxLength={1000} value={values.cancellation_reason || ''} onChange={e=>change('cancellation_reason',e.target.value)}/></Field>}
      {maintenance && values.status==='Tamamlandı' && <div className="planning-fields"><Field label="Tamamlanma tarihi"><input type="date" required value={values.completed_date} onChange={e=>change('completed_date',e.target.value)}/></Field><Field label="Tamamlanma kilometresi"><input type="number" min="0" max="100000000" value={values.completed_km} onChange={e=>change('completed_km',e.target.value)}/></Field></div>}
      <section className="planning-payment"><div className="planning-section-heading"><i className="ri-bank-card-line" aria-hidden="true"/><div><h3>Tahsilat ve ödeme takibi</h3><p>İşin durumu ile ödeme durumu ayrı takip edilir.</p></div></div>
        <Field label="Takip türü"><select disabled={Number(record.paid_amount)>0} value={values.payment_mode} onChange={e=>change('payment_mode',e.target.value)}><option value="none">Takip yok</option><option value="receivable">Tahsilat — bize yapılacak ödeme</option><option value="payable">Ödeme — bizim yapacağımız ödeme</option></select></Field>
        {values.payment_mode!=='none' && <><div className="planning-fields"><Field label="Toplam tutar"><input type="number" step="0.01" min="0.01" max="10000000000" required value={values.payment_amount} onChange={e=>change('payment_amount',e.target.value)}/></Field><Field label="Para birimi"><select disabled={Number(record.paid_amount)>0} value={values.payment_currency} onChange={e=>change('payment_currency',e.target.value)}>{currencies.map(code=><option key={code}>{code}</option>)}</select></Field></div>
        {maintenance && Number(values.total_cost)>0 && <button className="planning-use-cost" disabled={Number(record.paid_amount)>0 && record.payment_currency!=='TRY'} type="button" onClick={()=>{change('payment_amount',values.total_cost);change('payment_currency','TRY');}}>Bakım tutarını kullan: {moneyText(values.total_cost)}</button>}
        <div className="planning-fields"><Field label={values.payment_mode==='receivable'?'Alınan toplam tutar':'Ödenen toplam tutar'}><input type="number" step="0.01" min="0" max={values.payment_amount || 10000000000} required value={values.paid_amount} onChange={e=>change('paid_amount',e.target.value)}/></Field><Field label="Son işlem tarihi"><input type="date" max={todayTR()} required={Number(values.paid_amount)>0} value={values.payment_date} onChange={e=>change('payment_date',e.target.value)}/></Field><Field label="Beklenen ödeme tarihi"><input type="date" required={remaining>0} value={values.payment_due_date} onChange={e=>change('payment_due_date',e.target.value)}/></Field><div className="planning-balance"><span>Kalan tutar</span><strong>{moneyText(remaining,values.payment_currency)}</strong></div></div>
        <Field label="Ödeme notu"><textarea maxLength={1000} rows={2} placeholder="Vade, açıklama veya son ödeme hakkında not…" value={values.payment_note} onChange={e=>change('payment_note',e.target.value)}/></Field><p className="planning-note">Tutarlar birikimli toplamdır. Her işlemden sonra alınan / ödenen toplamı ve son işlem tarihini güncelleyin. İptal etmek ödeme bilgilerini silmez.</p></>}
        {values.payment_mode==='none' && (Number(values.payment_amount)>0 || values.payment_due_date || values.payment_date) && <p className="planning-note">Önceki ödeme bilgileri korunuyor. Takibi kapatmak için tutar ve tarihleri temizlemelisiniz; değişiklik geçmişte saklanır. <button type="button" className="btn btn-link btn-sm" onClick={()=>setValues(old=>({...old,payment_amount:0,paid_amount:0,payment_due_date:'',payment_date:''}))}>Tutar ve tarihleri temizle</button></p>}
        <p className="planning-note">Ödeme kaydı varken takip yönü ve para birimi kilitlenir.</p><p className="planning-note">Bu alanlar ödeme takibi içindir; para transferi yapmaz, teklif tutarını veya bakım maliyetini değiştirmez.</p>
      </section></fieldset><div className="planning-form-actions"><button className="btn btn-light" type="button" disabled={busy} onClick={onClose}>{readOnly?'Kapat':'Vazgeç'}</button><button hidden={readOnly} disabled={busy} className="btn btn-primary" type="submit">{busy?'Kaydediliyor…':'Değişiklikleri kaydet'}</button></div>
    </form>}
  </ModalBody></Modal>;
}

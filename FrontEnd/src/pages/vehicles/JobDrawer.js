import {mayRead,mayWrite} from '../../access';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, ModalBody, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../PocketBaseContext';
import { appointmentText, isOpenJob, mapHref, phoneHref } from '../../domain/vehicles.mjs';
import { maintenanceCost } from '../../domain/operations.mjs';
import { dateText, money } from '../reform-Invoices/InvoiceDetail/quote.mjs';

export const statusClass = (status) => ({ Planlandı:'planned', Serviste:'service', 'Parça bekliyor':'waiting', Tamamlandı:'done', 'İptal Edildi':'cancelled' }[status] || 'planned');
export function Status({ value }) { return <span className={'fleet-status ' + statusClass(value)}><span />{value}</span>; }
export function Phone({ value, label }) { return value ? <a className="fleet-phone" href={phoneHref(value)} aria-label={label ? `${label}: ${value}` : undefined}><i className="ri-phone-line" aria-hidden="true" />{value}</a> : <span className="fleet-muted">Telefon eklenmemiş</span>; }
const labels = { title:'İş adı', vehicle:'Araç', status:'Durum', priority:'Öncelik', job_type:'Bakım türü', due_date:'Planlanan tarih', due_km:'Bakım km', completed_date:'Tamamlanma tarihi', completed_km:'Tamamlanma km',
  responsible_name:'Sorumlu kişi', responsible_phone:'Sorumlu telefon', service_name:'Servis', service_contact:'Servis yetkilisi', service_phone:'Servis telefon', service_address:'Adres', appointment_at:'Randevu', service_reference:'Servis referansı', quantity:'Miktar', unit_cost:'Birim fiyat', labor_cost:'İşçilik', vat_rate:'KDV', total_cost:'Toplam', notes:'Notlar', cancellation_reason:'İptal nedeni' };
function display(value, field) { return value === '' || value == null ? '—' : field === 'appointment_at' ? appointmentText(value) : String(value); }
function History({ id }) {
  const pb = usePocketBase();
  const [data,setData] = useState(null), [error,setError] = useState(''), [page,setPage] = useState(1), [attempt,setAttempt] = useState(0);
  useEffect(() => {
    let active = true; setData(null); setError('');
    pb.send(`/api/vehicle-maintenance/${id}/history`,{ query:{ page } }).then((res) => { if (active) setData(res); }).catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  },[pb,id,page,attempt]);
  if (error) return <p className="alert alert-danger" role="alert">{error}<button className="btn btn-link" onClick={() => setAttempt((n) => n+1)}>Tekrar dene</button></p>;
  if (!data) return <p role="status" className="fleet-empty">Geçmiş yükleniyor…</p>;
  if (!data.items.length) return <p className="fleet-empty">Bu işin önceki değişiklikleri kaydedilmemiş. Yeni değişiklikler burada görünecek.</p>;
  return <><ol className="fleet-history">{data.items.map((row) => <li key={row.id}><span className="fleet-history-icon"><i className={row.action.endsWith('create') ? 'ri-add-line' : 'ri-edit-line'} aria-hidden="true" /></span><div>
    <strong>{row.action.endsWith('create') ? 'İş emri oluşturuldu' : 'İş emri güncellendi'}</strong><small>{row.details.actorName || 'Kullanıcı'} · {appointmentText(row.created)}</small>
    <dl>{row.details.changes.filter((c) => labels[c.field] && (!row.action.endsWith('create') || c.newValue !== '')).map((change) => <div key={change.field}><dt>{labels[change.field]}</dt><dd>{row.action.endsWith('create') ? display(change.newValue,change.field) : <><s>{display(change.previousValue,change.field)}</s> → {display(change.newValue,change.field)}</>}</dd></div>)}</dl>
  </div></li>)}</ol><div className="fleet-pagination"><span>{data.totalItems} kayıt · Sayfa {page} / {data.totalPages}</span><div><button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage(page-1)}>Önceki</button><button className="btn btn-sm btn-light" disabled={page >= data.totalPages} onClick={() => setPage(page+1)}>Sonraki</button></div></div></>;
}
export default function JobDrawer({ task, vehicle, close, edit, onPlanning }) {
  const pb=usePocketBase();
  const [tab,setTab] = useState('details');
  let cost;
  try { cost = maintenanceCost(task); } catch { cost = null; }
  return <Modal isOpen toggle={close} className="fleet-dialog fleet-drawer" labelledBy="fleet-job-title"><ModalHeader id="fleet-job-title" toggle={close}><span className="fleet-eyebrow">BAKIM İŞ EMRİ · {vehicle?.plate_number || 'Araç'}</span>{task.title}</ModalHeader><ModalBody>
    <div className="fleet-job-badges"><Status value={task.status} /><span className={'fleet-priority ' + (task.priority === 'Acil' ? 'urgent' : '')}>{task.priority} öncelik</span><span className="fleet-muted">{task.job_type}</span></div>
    <button hidden={!mayWrite(pb,'vehicles')} className="btn btn-primary w-100 my-3" onClick={edit}><i className="ri-edit-line me-2" aria-hidden="true" />İş emrini düzenle</button>
    <button className="btn btn-light w-100 mb-3" onClick={onPlanning}><i className="ri-bank-card-line me-2" aria-hidden="true"/>Durum ve ödeme bilgileri</button>
    <Link hidden={!mayRead(pb,'calendar')} className="btn btn-light w-100 mb-3" to={'/reform-calendar?view=kanban&manage='+encodeURIComponent('maintenance:'+task.id)} onClick={close}><i className="ri-bank-card-line me-2" aria-hidden="true"/>Ödeme ve Kanban takibi</Link>
    <div className="fleet-detail-tabs" role="tablist" aria-label="İş emri görünümü">{[['details','İş detayları'],['history','İşlem geçmişi']].map(([value,label]) => <button key={value} role="tab" aria-selected={value === tab} className={value === tab ? 'active' : ''} onClick={() => setTab(value)}>{label}</button>)}</div>
    {tab === 'history' ? <History id={task.id} /> : <>
      <section className="fleet-detail-section"><h3>Planlama</h3><dl className="fleet-facts"><div><dt>Araç</dt><dd>{vehicle?.plate_number} · {vehicle?.brand} {vehicle?.model}</dd></div><div><dt>Planlanan tarih</dt><dd>{dateText(task.due_date)}</dd></div><div><dt>Bakım kilometresi</dt><dd>{task.due_km ? `${Number(task.due_km).toLocaleString('tr-TR')} km` : 'Belirlenmedi'}</dd></div><div><dt>Randevu (Türkiye)</dt><dd>{appointmentText(task.appointment_at)}</dd></div>{task.status === 'Tamamlandı' && <div><dt>Tamamlanma</dt><dd>{dateText(task.completed_date)} · {Number(task.completed_km).toLocaleString('tr-TR')} km</dd></div>}</dl></section>
      <section className="fleet-contact-card"><div className="fleet-contact-icon"><i className="ri-user-follow-line" aria-hidden="true" /></div><div><small>İŞ SORUMLUSU</small><strong>{task.responsible_name || 'Sorumlu atanmadı'}</strong><Phone value={task.responsible_phone} label="İş sorumlusunu ara" /></div></section>
      <section className="fleet-detail-section"><h3>Servis ve iletişim</h3><div className="fleet-service-card"><strong>{task.service_name || 'Servis belirlenmedi'}</strong><p>{task.service_contact || 'Aranacak kişi eklenmedi'}</p><Phone value={task.service_phone} label="Servisi ara" /><hr /><p className="fleet-address">{task.service_address || 'Adres eklenmedi'}</p>{task.service_address && <a className="fleet-map" href={mapHref(task.service_address)} target="_blank" rel="noopener noreferrer"><i className="ri-map-pin-line" aria-hidden="true" />Haritada aç <i className="ri-external-link-line" aria-hidden="true" /></a>}{task.service_reference && <small className="d-block mt-3">Servis referansı: {task.service_reference}</small>}</div></section>
      <section className="fleet-detail-section"><h3>{isOpenJob(task) ? 'Planlanan maliyet' : task.status === 'Tamamlandı' ? 'Gerçekleşen maliyet' : 'İptal edilen işin maliyeti'}</h3><dl className="fleet-facts"><div><dt>Parça / hizmet</dt><dd>{task.quantity} × {money(task.unit_cost)}</dd></div><div><dt>İşçilik</dt><dd>{money(task.labor_cost)}</dd></div><div><dt>Ara toplam</dt><dd>{cost ? money(cost.subtotal) : '—'}</dd></div><div><dt>KDV (%{task.vat_rate})</dt><dd>{cost ? money(cost.tax) : '—'}</dd></div></dl><div className="fleet-total"><span>KDV dahil toplam</span><strong>{money(task.total_cost)}</strong></div></section>
      {task.cancellation_reason && <section className="fleet-detail-section"><h3>İptal nedeni</h3><p className="fleet-notes">{task.cancellation_reason}</p></section>}
      <section className="fleet-detail-section"><h3>Bakım notları</h3><p className="fleet-notes">{task.notes || 'Not eklenmemiş.'}</p></section>
    </>}
  </ModalBody></Modal>;
}

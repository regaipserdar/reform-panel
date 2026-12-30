import PlanningEditor from './reform-Calendar/PlanningEditor';
import {maintenanceEvents} from './reform-Calendar/maintenanceEvents.mjs';
import {mayWrite} from '../access';
import {optionalList} from '../access';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePocketBase } from '../PocketBaseContext';
import { appointmentText, filterJobs, isOpenJob, jobStatuses, jobTiming, personName, priorities } from '../domain/vehicles.mjs';
import { dateText, money } from './reform-Invoices/InvoiceDetail/quote.mjs';
import Editor from './vehicles/Editors';
import JobDrawer, { Phone, Status } from './vehicles/JobDrawer';
import './vehicles/vehicles.css';

const initialFilters = { vehicle:'', search:'', status:'open', priority:'' };
const km = (value) => Number(value || 0).toLocaleString('tr-TR');
export default function Vehicles() {
  const pb = usePocketBase();
  const canEdit=mayWrite(pb,'vehicles');
  const [params,setParams] = useSearchParams();
  const maintenanceId = params.get('maintenance');
  const statusParam = params.get('status');
  const [data,setData] = useState(null), [loading,setLoading] = useState(true), [error,setError] = useState(''), [attempt,setAttempt] = useState(0);
  const [filters,setFilters] = useState(initialFilters), [vehicleSearch,setVehicleSearch] = useState('');
  const [planning,setPlanning]=useState(null);
  const [editor,setEditor] = useState(null), [detail,setDetail] = useState(null), [notice,setNotice] = useState('');
  const [page,setPage] = useState(1);
  const sequence = useRef(0);
  useEffect(() => {
    document.title = 'Araç ve bakım yönetimi | Reform Panel';
    let active = true; const current = ++sequence.current; setLoading(true);
    Promise.all([pb.collection('vehicles').getFullList({ sort:'plate_number' }),pb.collection('vehicle_maintenance').getFullList({ sort:'-updated' }),optionalList(pb,'personel',{ sort:'name' })])
      .then(([vehicles,tasks,people]) => { if (active && current === sequence.current) { setData({ vehicles,tasks,people }); setError(''); } })
      .catch((e) => { if (active && current === sequence.current) setError(e.message); })
      .finally(() => { if (active && current === sequence.current) setLoading(false); });
    return () => { active = false; };
  },[pb,attempt]);
  const { vehicles = [], tasks = [], people = [] } = data || {};
  useEffect(() => {
    if (statusParam !== 'due') return;
    setFilters({ ...initialFilters,status:'due' }); setPage(1);
    setParams((old) => { const next = new URLSearchParams(old); next.delete('status'); return next; },{ replace:true });
  },[statusParam,setParams]);
  useEffect(() => {
    if (!data || !maintenanceId) return;
    const job = data.tasks.find((row) => row.id === maintenanceId);
    if (job) { setDetail(job); setFilters({ ...initialFilters,vehicle:job.vehicle,status:'all' }); }
    else setError('Takvimdeki bakım iş emri bulunamadı. Listeyi yenileyin.');
    setParams((old) => { const next = new URLSearchParams(old); next.delete('maintenance'); return next; },{ replace:true });
  },[data,maintenanceId,setParams]);
  const vehicleById = new Map(vehicles.map((car) => [car.id,car]));
  const vehicle = vehicleById.get(filters.vehicle);
  const person = people.find((p) => p.id === vehicle?.responsible_personnel);
  const vehicleTasks = tasks.filter((job) => !filters.vehicle || job.vehicle === filters.vehicle);
  const open = tasks.filter(isOpenJob), due = open.filter((job) => jobTiming(job,vehicleById.get(job.vehicle)).key === 'due');
  const openTotal = open.reduce((sum,job) => sum + Number(job.total_cost || 0),0);
  const filtered = useMemo(() => filterJobs(data?.tasks || [],data?.vehicles || [],filters),[data,filters]);
  const totalPages = Math.max(1,Math.ceil(filtered.length/10)), currentPage = Math.min(page,totalPages), visible = filtered.slice((currentPage-1)*10,currentPage*10);
  const fleet = vehicles.filter((car) => [car.plate_number,car.brand,car.model,car.responsible_name].some((s) => String(s || '').toLocaleLowerCase('tr-TR').includes(vehicleSearch.trim().toLocaleLowerCase('tr-TR'))));
  function filter(patch) { setFilters((old) => ({ ...old,...patch })); setPage(1); }
  function saved(record,isTask) {
    sequence.current++; setLoading(false);
    setData((old) => { const key = isTask ? 'tasks' : 'vehicles', rows = old?.[key] || []; return { ...old,[key]:rows.some((row) => row.id === record.id) ? rows.map((row) => row.id === record.id ? record : row) : [...rows,record] }; });
    setEditor(null); setNotice(isTask ? 'Bakım iş emri kaydedildi. Değişiklikler işlem geçmişine eklendi.' : 'Araç bilgileri kaydedildi.');
  }
  return <div className="page-content fleet-page">
    <div className="fleet-breadcrumb">Yönetim <i className="ri-arrow-right-s-line" aria-hidden="true" /><span>Araç ve bakım</span></div>
    <header className="fleet-page-header"><div><div className="fleet-title-line"><h1>Araç ve bakım yönetimi</h1><span>Filo operasyonları</span></div><p>Araçları, servis randevularını ve bakım iş emirlerini tek yerden yönetin.</p></div><div hidden={!canEdit} className="fleet-actions"><button className="btn fleet-outline" disabled={!data || loading} onClick={() => setEditor({ vehicle:{} })}><i className="ri-add-line" aria-hidden="true" />Araç ekle</button><button className="btn btn-primary" disabled={!vehicles.length || loading} onClick={() => setEditor({ vehicle,task:{} })}><i className="ri-calendar-check-line" aria-hidden="true" />Bakım planla</button></div></header>
    {error && <div className="alert alert-danger" role="alert">{error}<button className="btn btn-link" onClick={() => setAttempt((n) => n+1)}>Tekrar dene</button></div>}
    {notice && <div className="alert alert-success d-flex justify-content-between align-items-center" role="status">{notice}<button className="btn-close" aria-label="Bildirimi kapat" onClick={() => setNotice('')} /></div>}
    <section className="fleet-metrics" aria-label="Filo özeti">
      <button onClick={() => filter({ vehicle:'',status:'all' })}><div><span className="fleet-metric-icon"><i className="ri-roadster-line" aria-hidden="true" /></span><span>Toplam araç</span></div><strong>{data ? vehicles.length : '—'}</strong><small>Filodaki kayıtlı araçlar</small></button>
      <button onClick={() => filter({ vehicle:'',status:'open' })}><div><span className="fleet-metric-icon blue"><i className="ri-tools-line" aria-hidden="true" /></span><span>Açık iş emirleri</span></div><strong>{data ? open.length : '—'}</strong><small>{tasks.filter((j) => j.status === 'Serviste').length} serviste · {tasks.filter((j) => j.status === 'Parça bekliyor').length} parça bekliyor</small></button>
      <button onClick={() => filter({ vehicle:'',status:'due' })}><div><span className="fleet-metric-icon amber"><i className="ri-alarm-warning-line" aria-hidden="true" /></span><span>Bakım zamanı gelen</span></div><strong>{data ? due.length : '—'}</strong><small>Tarih veya kilometreye göre</small></button>
      <div className="fleet-budget"><div><span>Planlanan bakım bütçesi</span><i className="ri-funds-line" aria-hidden="true" /></div><strong>{data ? money(openTotal) : '—'}</strong><small>Açık işler · TL · KDV dahil</small></div>
    </section>
    {!!due.length && <div className="fleet-alert"><i className="ri-information-line" aria-hidden="true" /><p><strong>{due.length} bakım işi için kontrol gerekiyor.</strong> Tarihi veya kilometresi gelen işleri gözden geçirin.</p><button onClick={() => filter({ ...initialFilters,status:'due' })}>İşleri göster <i className="ri-arrow-right-line" aria-hidden="true" /></button></div>}
    <div className="fleet-workspace"><aside className="fleet-rail" aria-label="Araç listesi">
      <div className="fleet-rail-heading"><h2>Araçlar</h2><span>{vehicles.length}</span></div><div className="fleet-search"><i className="ri-search-line" aria-hidden="true" /><input className="form-control" type="search" aria-label="Araç ara" placeholder="Plaka veya marka ara…" value={vehicleSearch} onChange={(e) => setVehicleSearch(e.target.value)} /></div>
      <button className={'fleet-all-cars ' + (!filters.vehicle ? 'active' : '')} onClick={() => filter({ vehicle:'' })}><i className="ri-dashboard-line" aria-hidden="true" />Tüm araçlar<span>{vehicles.length}</span></button>
      <div className="fleet-car-list">{fleet.map((car) => {
        const jobs = tasks.filter((job) => job.vehicle === car.id && isOpenJob(job)), urgent = jobs.some((job) => jobTiming(job,car).key === 'due');
        const owner = people.find((p) => p.id === car.responsible_personnel);
        return <button key={car.id} className={'fleet-car ' + (filters.vehicle === car.id ? 'active' : '')} onClick={() => filter({ vehicle:car.id })} aria-pressed={filters.vehicle === car.id}><div className="fleet-car-top"><strong>{car.plate_number || 'Plakasız araç'}</strong><i className="ri-arrow-right-s-line" aria-hidden="true" /></div><span>{[car.brand,car.model].filter(Boolean).join(' ') || 'Marka / model eklenmemiş'}</span><small><i className="ri-user-line" aria-hidden="true" />{car.responsible_name || personName(owner) || 'Sorumlu atanmadı'}</small><div className="fleet-car-bottom"><span>{km(car.odometer)} km</span><b className={urgent ? 'due' : ''}>{jobs.length} açık iş</b></div></button>;
      })}</div>
      {data && !fleet.length && <p className="fleet-help p-3">{vehicles.length ? 'Aramanıza uygun araç yok.' : 'Henüz araç eklenmedi.'}</p>}
      {vehicle && <div className="fleet-owner"><small>ARAÇ SORUMLUSU</small><strong>{vehicle.responsible_name || personName(person) || 'Sorumlu atanmadı'}</strong><Phone value={vehicle.responsible_phone || person?.cellphone || person?.phone} label="Araç sorumlusunu ara" />{vehicle.maintenance_period && <p>Bakım periyodu: {vehicle.maintenance_period}</p>}<button hidden={!canEdit} className="btn fleet-outline w-100 mt-3" onClick={() => setEditor({ vehicle })}><i className="ri-edit-line me-1" aria-hidden="true" />Araç kartını düzenle</button></div>}
    </aside><section className="fleet-panel" aria-label="Bakım iş emirleri">
      <div className="fleet-panel-heading"><div><h2>{vehicle ? vehicle.plate_number || 'Seçili araç' : 'Bakım iş emirleri'}</h2><p>{vehicle ? `${vehicle.brand} ${vehicle.model} · ${km(vehicle.odometer)} km` : 'Planlanan işler, servis süreci ve bakım geçmişi'}</p></div><button className="fleet-icon-button" aria-label="Bakım listesini yenile" title="Listeyi yenile" disabled={loading} onClick={() => setAttempt((n) => n+1)}><i className="ri-refresh-line" aria-hidden="true" /></button></div>
      <div className="fleet-filter-toolbar"><div className="fleet-search"><i className="ri-search-line" aria-hidden="true" /><input className="form-control" type="search" aria-label="Bakım ara" placeholder="İş, plaka, servis veya sorumlu ara…" value={filters.search} onChange={(e) => filter({ search:e.target.value })} /></div><select className="form-select" aria-label="İş durumu filtresi" value={filters.status} onChange={(e) => filter({ status:e.target.value })}><option value="open">Açık işler</option><option value="all">Tüm durumlar</option><option value="due">Bakım zamanı gelen</option>{jobStatuses.map((status) => <option key={status}>{status}</option>)}</select><select className="form-select" aria-label="Öncelik filtresi" value={filters.priority} onChange={(e) => filter({ priority:e.target.value })}><option value="">Tüm öncelikler</option>{priorities.map((p) => <option key={p}>{p}</option>)}</select></div>
      <div className="fleet-view-toolbar"><div className="fleet-status-tabs" role="group" aria-label="İş listesi görünümü">{[['open','Açık işler',vehicleTasks.filter(isOpenJob).length],['Tamamlandı','Tamamlanan',vehicleTasks.filter((j) => j.status === 'Tamamlandı').length],['all','Tümü',vehicleTasks.length]].map(([value,label,count]) => <button key={value} className={filters.status === value ? 'active' : ''} aria-pressed={filters.status === value} onClick={() => filter({ status:value })}>{label}<span>{count}</span></button>)}</div><span>Önce zamanı gelen işler</span></div>
      {(filters.search || filters.priority || filters.vehicle || !['open','all'].includes(filters.status)) && <div className="fleet-filter-summary"><span>{filtered.length} iş eşleşiyor</span><button onClick={() => filter(initialFilters)}>Filtreleri temizle</button></div>}
      <div className="fleet-table-wrap"><table className="fleet-table"><thead><tr><th>İŞ EMRİ / ARAÇ</th><th>PLANLAMA</th><th>SERVİS / İLETİŞİM</th><th>SORUMLU</th><th>DURUM</th><th className="text-end">TUTAR</th><th><span className="visually-hidden">Detay</span></th></tr></thead><tbody>{visible.map((job) => {
        const car = vehicleById.get(job.vehicle), timing = jobTiming(job,car);
        return <tr key={job.id}><td><button className="fleet-job-title" onClick={() => setDetail(job)}>{job.title}</button><small>{car?.plate_number || 'Araç'} · {job.job_type}</small><span className={'fleet-priority ' + (job.priority === 'Acil' ? 'urgent' : job.priority === 'Yüksek' ? 'high' : '')}>{job.priority}</span></td>
          <td><strong>{dateText(job.due_date)}</strong><small>{job.due_km ? `${km(job.due_km)} km` : 'Km belirtilmedi'}</small>{isOpenJob(job) && <span className={'fleet-timing ' + timing.key}>{timing.label}</span>}</td>
          <td><strong>{job.service_name || 'Servis belirlenmedi'}</strong><small>{job.service_contact || 'Yetkili eklenmedi'}</small>{job.service_phone && <Phone value={job.service_phone} label={`${job.title} servisini ara`} />}{job.appointment_at && <small className="fleet-appointment"><i className="ri-time-line" aria-hidden="true" />{appointmentText(job.appointment_at)}</small>}</td>
          <td><strong>{job.responsible_name || 'Atanmadı'}</strong>{job.responsible_phone ? <Phone value={job.responsible_phone} label={`${job.title} sorumlusunu ara`} /> : <small>Telefon eklenmedi</small>}</td>
          <td><Status value={job.status} /></td><td className="text-end"><strong>{money(job.total_cost)}</strong><small>KDV dahil</small></td><td><button className="fleet-icon-button" aria-label={`${job.title} detayları`} onClick={() => setDetail(job)}><i className="ri-arrow-right-s-line" aria-hidden="true" /></button></td></tr>;
      })}</tbody></table></div>
      {!data && loading ? <div className="fleet-empty" role="status">Araç ve bakım kayıtları yükleniyor…</div> : !error && !filtered.length && <div className="fleet-empty"><i className="ri-tools-line" aria-hidden="true" /><h3>{!vehicles.length ? 'Filonuzu oluşturmaya başlayın' : tasks.length ? 'Bu görünümde iş bulunamadı' : 'İlk bakımınızı planlayın'}</h3><p>{!vehicles.length ? 'Araç kartını ve sorumlu bilgilerini ekleyerek bakım takibine başlayın.' : 'Araç, servis, sorumlu ve randevu bilgileriyle bakımınızı kaydedin.'}</p>{!vehicles.length ? <button hidden={!canEdit} className="btn btn-primary" disabled={!data} onClick={() => setEditor({ vehicle:{} })}>İlk aracı ekle</button> : <button hidden={!tasks.length && !canEdit} className="btn fleet-outline" onClick={() => tasks.length ? filter({ ...initialFilters,status:'all' }) : setEditor({ vehicle,task:{} })}>{tasks.length ? 'Tüm işleri göster' : 'Bakım planla'}</button>}</div>}
      <div className="fleet-pagination"><span>{filtered.length ? `${(currentPage-1)*10+1}–${Math.min(currentPage*10,filtered.length)}` : 0} / {filtered.length} iş emri</span><div><button className="fleet-icon-button" aria-label="Önceki sayfa" disabled={currentPage === 1} onClick={() => setPage(currentPage-1)}><i className="ri-arrow-left-s-line" aria-hidden="true" /></button><span>{currentPage} / {totalPages}</span><button className="fleet-icon-button" aria-label="Sonraki sayfa" disabled={currentPage === totalPages} onClick={() => setPage(currentPage+1)}><i className="ri-arrow-right-s-line" aria-hidden="true" /></button></div></div>
      <div className="fleet-financial-footer"><span>{vehicle ? 'Bu araç' : 'Tüm filo'} · Tamamlanan bakım tutarı</span><strong>{money(vehicleTasks.filter((j) => j.status === 'Tamamlandı').reduce((sum,j) => sum+Number(j.total_cost || 0),0))}</strong></div>
    </section></div>
    <footer className="fleet-page-footer"><span><i className="ri-information-line" aria-hidden="true" />Randevu saatleri Türkiye saatidir. İptal edilen işler bütçeye dahil edilmez.</span><span>{loading ? 'Yenileniyor…' : `${vehicles.length} araç · ${tasks.length} iş emri`}</span></footer>
    {editor && canEdit && <Editor {...editor} vehicles={vehicles} people={people} close={() => setEditor(null)} saved={saved} />}
    {planning && <PlanningEditor pb={pb} readOnly={!canEdit} event={maintenanceEvents([planning],vehicles,true)[0]} onClose={()=>setPlanning(null)} onSaved={()=>{setAttempt(n=>n+1);setNotice('Durum ve ödeme bilgileri güncellendi.');}}/>}
    {detail && <JobDrawer onPlanning={()=>{setPlanning(detail);setDetail(null);}} task={detail} vehicle={vehicleById.get(detail.vehicle)} close={() => setDetail(null)} edit={() => { setEditor({ vehicle:vehicleById.get(detail.vehicle),task:detail }); setDetail(null); }} />}
  </div>;
}

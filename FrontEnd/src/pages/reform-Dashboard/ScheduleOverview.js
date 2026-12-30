import React, { useState } from 'react';
import { AccessLink as Link } from '../../access';
import { dateKey, eventLink, eventPhase, eventStart, eventTime, isMaintenance, nextEvents, scheduleSummary } from '../../domain/calendar.mjs';

export default function ScheduleOverview({ data }) {
  const { events,jobs,vehicles,workOrders=[],loading,error,updatedAt,refreshing,fetchEvents } = data;
  const [windowDays,setWindowDays] = useState(7);
  const [allPlans,setAllPlans] = useState(false), [allAlerts,setAllAlerts] = useState(false);
  const now = new Date(), summary = scheduleSummary(events,jobs,vehicles,now);
  const rows = windowDays === 0 ? summary.today : nextEvents(events,now,windowDays);
  const cars = new Map(vehicles.map((car) => [car.id,car]));
  const pending=workOrders.filter(job=>job.status==='Planlama bekliyor');
  const alerts = [
    ...pending.map(job=>({id:'work:'+job.id,title:job.title,hint:'Planlama bekliyor · '+job.customer_name,to:'/reform-work-orders/'+job.id,icon:'briefcase-4'})),
    ...summary.dueJobs.map((job) => ({ id:'job:'+job.id,title:`${cars.get(job.vehicle)?.plate_number || 'Araç'} · ${job.title}`,hint:'Bakım tarihi / km hedefi geldi',to:`/reform-vehicles?maintenance=${encodeURIComponent(job.id)}`,icon:'roadster' })),
    ...summary.waiting.filter((job) => !summary.dueJobs.some((due) => due.id === job.id)).map((job) => ({id:'job:'+job.id,title:`${cars.get(job.vehicle)?.plate_number || 'Araç'} · ${job.title}`,hint:'Parça bekliyor',to:`/reform-vehicles?maintenance=${encodeURIComponent(job.id)}`,icon:'tools'})),
    ...summary.overdue.map((event) => ({ id:event.id,title:event.title,hint:'Tarihi geçti · Durumu güncellenmedi',to:eventLink(event),icon:'calendar-event' })),
  ];
  const stats = [
    ['Bugünün planı',summary.today.length,'calendar-check',`/reform-calendar?date=${dateKey(now)}`,'Açık etkinlik ve bakım'],
    ['Önümüzdeki 7 gün',summary.upcoming.length,'time','/reform-calendar','Devam eden ve yaklaşan'],
    ['Durum bekleyen',summary.overdue.length,'calendar-todo','/reform-calendar?status=overdue','Tarihi geçen etkinlik ve işler'],
    ['Planlama bekleyen',pending.length,'briefcase-4','/reform-work-orders?status=Planlama%20bekliyor','Kabul edilen, tarihsiz işler'],
    ['Bakım zamanı gelen',summary.dueJobs.length,'roadster','/reform-vehicles?status=due','Tarih veya km hedefine ulaşan'],
  ];
  return <section className="overview-schedule" aria-label="Operasyon özeti" aria-busy={loading}>
    <div className="operations-heading"><div><span className="operations-eyebrow">GÜNLÜK OPERASYON</span><h2>Planınız ve takip edilecekler</h2></div><button onClick={fetchEvents} disabled={refreshing} className="operations-refresh"><i className="ri-refresh-line" aria-hidden="true"/> {refreshing?'Yenileniyor…':'Yenile'}</button></div>
    {error && <div role="alert" className="alert alert-warning">Takvim ve bakım verileri yüklenemedi. {updatedAt && 'Son yüklenen veriler gösteriliyor.'} <button className="btn btn-link" onClick={fetchEvents}>Tekrar dene</button></div>}
    <div className="operations-stats">{stats.map(([label,count,icon,to,hint],index) => <Link key={label} to={to} className={'operation-metric'+(index>1 && count?' needs-attention':'')}><div><span>{label}</span><strong>{loading || (error && !updatedAt)?'—':count}</strong><small>{hint}</small></div><i className={'ri-'+icon+'-line'} aria-hidden="true"/></Link>)}</div>
    <div className="operations-columns">
      <section className="card operations-plan"><div className="operations-card-heading"><h3>Yaklaşan plan</h3><div role="group" aria-label="Plan dönemi" className="operations-tabs">{[[0,'Bugün'],[7,'7 gün'],[30,'30 gün']].map(([days,label]) => <button key={days} aria-pressed={windowDays===days} onClick={() => {setWindowDays(days);setAllPlans(false);}}>{label}</button>)}</div></div>
        <div className="operations-plan-list">{loading ? <p role="status" className="operations-empty">Plan yükleniyor…</p> : error && !updatedAt ? <p className="operations-empty">Plan bilgisine ulaşılamıyor.</p> : !rows.length ? <div className="operations-empty"><i className="ri-calendar-check-line" aria-hidden="true"/><strong>Bu dönem için açık plan yok</strong><span>Yeni etkinlikler ve tarihli araç bakımları burada görünür.</span></div> : (allPlans?rows:rows.slice(0,6)).map((event) => {
          const start = eventStart(event), phase = eventPhase(event,now), today = dateKey(start) === dateKey(now);
          return <Link key={event.id} to={eventLink(event)} className="operation-event"><time dateTime={String(event.start)} className={today?'is-today':''}><b>{start.getDate()}</b><span>{start.toLocaleDateString('tr-TR',{month:'short'})}</span></time><div className="operation-event-body"><div><span className={'operation-type'+(isMaintenance(event)?' type-maintenance':'')}><i className={isMaintenance(event)?'ri-roadster-line':'ri-calendar-event-line'} aria-hidden="true"/> {isMaintenance(event)?'Araç bakımı':event.extendedProps.event_type?.[0] || 'Etkinlik'}</span><span className="operation-phase">{phase==='Yaklaşıyor'?(today?'Bugün':start.toLocaleDateString('tr-TR',{weekday:'short'})):phase}</span></div><strong>{event.title}</strong><small>{eventTime(event)}{event.extendedProps.location && ' · '+event.extendedProps.location}</small></div><i className="ri-arrow-right-s-line operation-chevron" aria-hidden="true"/></Link>;
        })}</div>{rows.length>6 && <button className="operations-expand" aria-expanded={allPlans} onClick={() => setAllPlans(!allPlans)}>{allPlans?'Daha az göster':`Tüm planı göster (${rows.length})`}</button>}<Link to="/reform-calendar" className="operations-card-link">Planı takvimde aç <i className="ri-arrow-right-line" aria-hidden="true"/></Link>
      </section>
      <section className="card operations-attention"><div className="operations-card-heading"><h3>Takip gerektirenler</h3><span className="attention-count">{loading || (error && !updatedAt)?'—':alerts.length}</span></div><p className="operations-attention-note">Açık kayıtları gözden geçirin ve tamamlanan işlerin durumunu güncelleyin.</p>
        {loading ? <p role="status" className="operations-empty">Durumlar yükleniyor…</p> : error && !updatedAt ? <p className="operations-empty">Durum bilgisine ulaşılamıyor.</p> : !alerts.length ? <div className="operations-empty"><i className="ri-checkbox-circle-line" aria-hidden="true"/><strong>Takip bekleyen kayıt yok</strong><span>Bakım hedefleri ve tarihi geçen açık etkinlikler burada görünür.</span></div> : <div className="operations-alert-list">{(allAlerts?alerts:alerts.slice(0,5)).map((item) => <Link key={item.id} to={item.to} className="operation-alert"><span className="operation-alert-icon"><i className={'ri-'+item.icon+'-line'} aria-hidden="true"/></span><div><strong>{item.title}</strong><small>{item.hint}</small></div><i className="ri-arrow-right-s-line" aria-hidden="true"/></Link>)}{alerts.length>5 && <button className="operations-expand" aria-expanded={allAlerts} onClick={() => setAllAlerts(!allAlerts)}>{allAlerts?'Daha az göster':`Tüm takip kayıtları (${alerts.length})`}</button>}</div>}
        <div className="operations-attention-footer"><Link to="/reform-vehicles">Bakım yönetimi <i className="ri-arrow-right-up-line" aria-hidden="true"/></Link><span>{updatedAt?'Son kontrol '+updatedAt.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}):'Veri bekleniyor'}</span></div>
      </section>
    </div>
  </section>;
}

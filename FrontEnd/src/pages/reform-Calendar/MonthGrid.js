import {mayRead,mayWrite} from '../../access';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import trLocale from '@fullcalendar/core/locales/tr';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import multiMonthPlugin from '@fullcalendar/multimonth';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { usePocketBase } from '../../PocketBaseContext';
import { dateKey, dayDate, eventsOnDay, eventTime, eventPhase, eventStart, filterCalendarEvents, isMaintenance, isWorkOrder, eventLink } from '../../domain/calendar.mjs';
import CreateEventModal from './CreateEventModal';
import EditEventModal from './EditEventModal';
import { eventDates } from './events.mjs';
import useCalendarData from './useCalendarData';
import { colors,eventColor,paymentInfo } from '../../domain/planning.mjs';
import PlanningEditor from './PlanningEditor';
import EventContextMenu from './EventContextMenu';
import KanbanBoard from './KanbanBoard';
import CalendarFilter from './CalendarFilter';
import './maintenance.css';
import './planning.css';
import './calendar.css';

const views = [['dayGridMonth','Ay'],['timeGridWeek','Hafta'],['timeGridDay','Gün'],['listMonth','Ajanda'],['multiMonthYear','Yıl'],['kanban','Kanban']];
const initialView = () => window.innerWidth < 768 ? 'listMonth' : 'dayGridMonth';
const defaultFilters = { search:'',source:'all',status:'all',type:'',color:'',payment:'' };
const option = (value,label=value) => ({value,label});
const sourceOptions = [option('all','Tüm kayıtlar'),option('event','Etkinlikler'),option('maintenance','Araç bakımları'),option('work','İş emirleri')];
const statusOptions = [option('all','Tüm durumlar'),option('open','Açık işler'),option('overdue','Durum bekleyenler'),...['Planlama bekliyor','Planlandı','Devam Ediyor','Bekliyor','Gecikti','Serviste','Parça bekliyor','Tamamlandı','İptal Edildi'].map(value=>option(value))];
const colorOptions = [option('','Tüm renkler'),...colors.map(([value,label])=>({...option(value,label),color:value}))];
const paymentOptions = [option('','Tüm ödemeler'),option('open','Açık ödeme / tahsilat'),option('overdue','Vadesi geçen'),option('partial','Kısmi ödeme'),option('paid','Ödeme tamamlandı'),option('none','Takip yok')];

export default function MonthGrid() {
  const pb = usePocketBase(), navigate = useNavigate();
  const [params,setParams] = useSearchParams();
  const { events,boardEvents,error,setError,loading,refreshing,updatedAt,fetchEvents } = useCalendarData(pb);
  const calendar = useRef(null), fullButton = useRef(null), ownsFullscreen = useRef(false);
  const startingView = useRef(initialView());
  const [view,setView] = useState(startingView.current), [title,setTitle] = useState('Takvim');
  const [day,setDay] = useState(dateKey()), [sidebar,setSidebar] = useState(true), [focus,setFocus] = useState(false);
  const [filters,setFilters] = useState(defaultFilters), [range,setRange] = useState(null);
  const [selectedEvent,setSelectedEvent] = useState(null), [modal,setModal] = useState('');
  const [context,setContext] = useState(null), [managed,setManaged] = useState(null), [notice,setNotice] = useState('');
  const eventListeners = useRef(new WeakMap()), liveEvents = useRef(new Map());
  liveEvents.current = new Map(boardEvents.map(event=>[event.id,event]));
  const canCreate=mayWrite(pb,'calendar');
  const editable=useCallback(event=>isWorkOrder(event)?Boolean(event.extendedProps.record?.can_manage):mayWrite(pb,isMaintenance(event)?'vehicles':'calendar'),[pb]);
  const board = view === 'kanban';
  const filteredEvents = useMemo(() => filterCalendarEvents(board?boardEvents:events,filters).filter(event => (!filters.color || eventColor(event)===filters.color) && (!filters.payment || (filters.payment==='open'?['pending','partial','overdue'].includes(paymentInfo(event).key):paymentInfo(event).key===filters.payment))),[events,boardEvents,board,filters]);
  const visible = useMemo(() => filteredEvents.map(event => ({...event,editable:!isMaintenance(event) && !isWorkOrder(event) && editable(event),className:'schedule-colored tone-'+eventColor(event)+(event.extendedProps.status==='İptal Edildi'?' schedule-cancelled':'')})),[filteredEvents,editable]);
  const dayEvents = useMemo(() => eventsOnDay(visible,day),[visible,day]);
  const types = useMemo(() => [...new Set(events.flatMap((event) => event.extendedProps.event_type || []))].sort((a,b) => a.localeCompare(b,'tr')),[events]);
  const inPeriod = range ? visible.filter((event) => new Date(event.start) < range.end && new Date(event.end || event.start) >= range.start).length : 0;
  const filtered = Object.keys(defaultFilters).some((key) => filters[key] !== defaultFilters[key]);
  const updateFilter = (key,value) => setFilters((state) => ({...state,[key]:value}));

  const openEvent = useCallback((event) => {
    const props = event.extendedProps || {};
    if (props.work_order_id) { navigate(eventLink(event)); return; }
    if (props.maintenance_id) { navigate(`/reform-vehicles?maintenance=${encodeURIComponent(props.maintenance_id)}`); return; }
    setSelectedEvent({ id:event.id,updated:props.record?.updated,cancellation_reason:props.record?.cancellation_reason || '',title:event.title,start:new Date(event.start),end:new Date(event.end || event.start),
      location:props.location,description:props.description,status:props.status,event_type:props.event_type || [],
      customer_id:props.customer_ids || [],service_id:props.service_ids || [],product_id:props.product_ids || [],invoice_id:props.invoice_ids || [] });
    setModal('edit');
  },[navigate]);
  const closeContext = useCallback(() => setContext(null),[]);
  const openMenu = useCallback((event,e) => { e.preventDefault(); e.stopPropagation(); const box=e.currentTarget?.getBoundingClientRect?.(); setContext({event:liveEvents.current.get(event.id) || event,x:e.clientX || box?.left || 20,y:e.clientY || box?.bottom || 20,anchor:e.currentTarget}); },[]);
  const manage = (event,patch={}) => { if(isWorkOrder(event)){navigate(eventLink(event)+(patch.status?'?status='+encodeURIComponent(patch.status):''));return;} setManaged({event,patch}); setModal('manage'); };
  const saved = async () => { await fetchEvents(); setNotice('Kayıt güncellendi.'); };
  const changeColor = async (event,color) => {
    if(!editable(event))return;
    try {const props=event.extendedProps;if(isWorkOrder(event)){await pb.send('/api/work-orders/'+props.work_order_id,{method:'PATCH',body:{expectedUpdated:props.record.updated,calendar_color:color}});await saved();return;}await pb.collection(isMaintenance(event)?'vehicle_maintenance':'events').update(props.maintenance_id || event.id,{expectedUpdated:props.record?.updated,calendar_color:color});await saved();}
    catch(e){setError(e.message);}
  };
  const create = (selection) => {
    if(!canCreate)return;
    const start = selection?.start || new Date(day+'T09:00:00');
    setSelectedEvent({start,end:selection?.end || new Date(start.getTime()+3600000)});
    setModal('create');
  };
  useEffect(() => { document.title = 'Takvim | Reform Panel'; },[]);
  useEffect(() => {
    if (loading || !updatedAt) return;
    const id = params.get('event'), date = params.get('date'), status = params.get('status'), source = params.get('source');
    const requestedView=params.get('view'), manageId=params.get('manage'), payment=params.get('payment');
    if (!id && !date && !status && !source && !requestedView && !manageId && !payment) return;
    if(['open','overdue','paid','partial','none'].includes(payment))setFilters(old=>({...old,payment}));
    if(manageId){const found=boardEvents.find(event=>event.id===manageId);if(found){if(isWorkOrder(found))openEvent(found);else{setManaged({event:found,patch:{}});setModal('manage');}}else setError('Bu kayıt bulunamadı.');}
    if(requestedView==='kanban')setView('kanban');
    if (status || source) setFilters((state) => ({...state,status:['open','overdue','Tamamlandı','İptal Edildi'].includes(status)?status:state.status,source:['event','maintenance','work'].includes(source)?source:state.source}));
    if (status === 'overdue' && !id && !date) {
      const recent = filterCalendarEvents(events,{status,source:source || 'all'}).sort((a,b) => eventStart(b)-eventStart(a))[0];
      if (recent) { const key = dateKey(eventStart(recent)); setDay(key); calendar.current?.getApi().gotoDate(key); calendar.current?.getApi().changeView('listMonth'); }
    }
    if (id) {
      const found = events.find((event) => event.id === id);
      if (found) { const key = dateKey(eventStart(found)); setDay(key); calendar.current?.getApi().gotoDate(key); openEvent(found); }
      else setError('Bu etkinlik bulunamadı; silinmiş olabilir.');
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(dayDate(date).getTime()) && dateKey(dayDate(date))===date) {
      setDay(date); calendar.current?.getApi().gotoDate(date);
    }
    const next = new URLSearchParams(params); ['event','date','status','source','view','manage','payment'].forEach((key) => next.delete(key)); setParams(next,{replace:true});
  },[events,boardEvents,loading,updatedAt,params,setParams,openEvent,setError]);
  useEffect(() => {
    const onFullscreen = () => { if (!document.fullscreenElement && ownsFullscreen.current) { ownsFullscreen.current = false; setFocus(false); fullButton.current?.focus(); } };
    document.addEventListener('fullscreenchange',onFullscreen);
    return () => { document.removeEventListener('fullscreenchange',onFullscreen); if (ownsFullscreen.current && document.fullscreenElement) document.exitFullscreen?.()?.catch(() => {}); };
  },[]);
  const leaveFocus = useCallback(() => {
    setFocus(false);
    if (ownsFullscreen.current && document.fullscreenElement) document.exitFullscreen?.()?.catch(() => {});
    ownsFullscreen.current = false; fullButton.current?.focus();
  },[]);
  useEffect(() => {
    if (!focus) return;
    document.body.classList.add('schedule-focus');
    const escape = (event) => { if (event.key === 'Escape' && !modal && !context) leaveFocus(); };
    document.addEventListener('keydown',escape);
    return () => { document.body.classList.remove('schedule-focus'); document.removeEventListener('keydown',escape); };
  },[focus,modal,context,leaveFocus]);
  useEffect(() => { const frame = requestAnimationFrame(() => calendar.current?.getApi().updateSize()); return () => cancelAnimationFrame(frame); },[focus,sidebar,view]);
  const toggleFullscreen = async () => {
    if (focus) { leaveFocus(); return; }
    setFocus(true);
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      try { await document.documentElement.requestFullscreen(); ownsFullscreen.current = true; }
      catch { /* Focus mode also works when the browser does not support fullscreen. */ }
    }
  };
  const moveEvent = async (info) => {
    if (!editable(info.event) || info.event.extendedProps.maintenance_id || isWorkOrder(info.event)) { info.revert(); return; }
    try { await pb.collection('events').update(info.event.id,{...eventDates([info.event.start,info.event.end || info.event.start]),expectedUpdated:info.event.extendedProps.record?.updated}); await fetchEvents(); }
    catch (e) { info.revert(); setError(e.message); }
  };
  const chooseDay = (key) => { if (!key) return; setDay(key); calendar.current?.getApi().gotoDate(key); };

  return <div className={'page-content reform-calendar'+(focus ? ' calendar-fullscreen' : '')}>
    <header className="schedule-heading">
      <div><span className="schedule-eyebrow">OPERASYON PLANI</span><h1>Takvim</h1><p>Etkinlikler, iş emirleri ve araç bakımları tek yerde.</p></div>
      <div className="schedule-actions">
        <button className="btn btn-light" onClick={fetchEvents} disabled={refreshing} aria-label="Takvimi yenile"><i className={'ri-refresh-line'+(refreshing?' schedule-spinning':'')} aria-hidden="true"/></button>
        <button ref={fullButton} className="btn btn-light" onClick={toggleFullscreen} aria-pressed={focus}><i className={focus?'ri-fullscreen-exit-line':'ri-fullscreen-line'} aria-hidden="true"/> {focus?'Tam ekrandan çık':'Tam ekran'}</button>
        <button hidden={!canCreate} className="btn btn-primary" onClick={() => create()}><i className="ri-add-line" aria-hidden="true"/> Yeni etkinlik</button>
      </div>
    </header>
    {error && <div role="alert" className="alert alert-danger">Takvim yüklenemedi veya işlem tamamlanamadı: {error} {updatedAt && 'Son yüklenen kayıtlar gösteriliyor.'} <button className="btn btn-link" onClick={fetchEvents}>Tekrar dene</button></div>}
    {notice && <div className="schedule-notice" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Bildirimi kapat">×</button></div>}
    <section className="schedule-workspace" aria-label="Planlama takvimi" aria-busy={loading}>
      <div className="schedule-toolbar">
        <div className="schedule-period">{board?<><span className="kanban-heading-icon"><i className="ri-layout-column-line" aria-hidden="true"/></span><h2>İş akışı <small>Tüm tarihler</small></h2></>:<><div className="schedule-arrows"><button aria-label="Önceki dönem" onClick={() => calendar.current?.getApi().prev()}><i className="ri-arrow-left-s-line"/></button><button aria-label="Sonraki dönem" onClick={() => calendar.current?.getApi().next()}><i className="ri-arrow-right-s-line"/></button></div><button className="schedule-today" onClick={() => chooseDay(dateKey())}>Bugün</button><h2 aria-live="polite">{title}</h2></>}</div>
        <div className="schedule-views" role="group" aria-label="Takvim görünümü">{views.map(([key,label]) => <button key={key} aria-pressed={view===key} onClick={() => {setView(key);if(key!=='kanban')calendar.current?.getApi().changeView(key);}}>{label}</button>)}</div>
      </div>
      <div className="schedule-filters">
        <label className="schedule-search"><i className="ri-search-line" aria-hidden="true"/><input type="search" aria-label="Takvimde ara" placeholder="Etkinlik, plaka, kişi veya konum ara…" value={filters.search} onChange={(e) => updateFilter('search',e.target.value)}/></label>
        <CalendarFilter label="Kayıt kaynağı" value={filters.source} options={sourceOptions} onChange={value=>updateFilter('source',value)}/>
        <CalendarFilter label="Etkinlik durumu" value={filters.status} options={statusOptions} onChange={value=>updateFilter('status',value)}/>
        <CalendarFilter label="Etkinlik türü" value={filters.type} options={[option('','Tüm türler'),...types.map(value=>option(value))]} onChange={value=>updateFilter('type',value)}/>
        <CalendarFilter label="Renk filtresi" value={filters.color} options={colorOptions} onChange={value=>updateFilter('color',value)}/>
        <CalendarFilter label="Ödeme filtresi" value={filters.payment} options={paymentOptions} onChange={value=>updateFilter('payment',value)} wide/>
        {filtered && <button className="schedule-clear" onClick={() => setFilters(defaultFilters)}>Temizle</button>}
        <button disabled={board} className="schedule-sidebar-toggle" aria-pressed={sidebar} onClick={() => setSidebar(!sidebar)} title="Gün planını göster veya gizle"><i className="ri-layout-right-line" aria-hidden="true"/> Gün planı</button>
      </div>
      {board && <KanbanBoard canEdit={editable} events={visible} loading={loading} onOpen={openEvent} onManage={manage} onMenu={openMenu}/>}
      <div style={board?{display:'none'}:undefined} className={'schedule-body'+(sidebar?' has-agenda':'')}>
        <div className="schedule-grid">
          {loading && <div className="schedule-loading" role="status">Takvim yükleniyor…</div>}
          <FullCalendar ref={calendar} plugins={[dayGridPlugin,timeGridPlugin,interactionPlugin,listPlugin,multiMonthPlugin]}
            initialView={startingView.current} locale={trLocale} timeZone="local" headerToolbar={false} height="100%" firstDay={1} nowIndicator
            datesSet={(info) => { setTitle(info.view.title); setView(info.view.type); setRange({start:info.start,end:info.end}); }}
            events={visible.filter(event=>event.start)} editable={canCreate} selectable={canCreate} selectMirror dayMaxEvents={3} eventMinHeight={30} eventShortHeight={36} slotEventOverlap={false}
            slotDuration="00:30:00" scrollTime="08:00:00" slotLabelFormat={{hour:'2-digit',minute:'2-digit',hour12:false}}
            eventTimeFormat={{hour:'2-digit',minute:'2-digit',hour12:false}} allDayText="Gün planı" noEventsText={loading?'Yükleniyor…':'Bu dönemde filtrelere uygun kayıt yok.'}
            moreLinkText={(number) => `+${number} kayıt`} multiMonthMaxColumns={3} multiMonthMinWidth={280}
            dateClick={(info) => { setDay(dateKey(info.date)); setSidebar(true); }}
            select={(info) => { setDay(dateKey(info.start)); if (!info.allDay) create(info); calendar.current?.getApi().unselect(); }}
            eventClick={(info) => { info.jsEvent?.preventDefault(); openEvent(info.event); }} eventDrop={moveEvent} eventResize={moveEvent}
            dayCellClassNames={(info) => dateKey(info.date) === day ? ['schedule-selected-day'] : []}
            eventDidMount={(info) => { info.el.title = [info.event.title,info.event.extendedProps.status,'Sağ tık: işlemler'].filter(Boolean).join(' · '); const handler=e=>openMenu(info.event,e); const keyboard=e=>{if(e.key==='ContextMenu'||(e.shiftKey && e.key==='F10'))handler(e);}; eventListeners.current.set(info.el,{handler,keyboard});info.el.addEventListener('contextmenu',handler);info.el.addEventListener('keydown',keyboard); }}
            eventMouseEnter={info=>{const event=liveEvents.current.get(info.event.id) || info.event;info.el.title=[event.title,event.extendedProps.status,'Sağ tık: işlemler'].filter(Boolean).join(' · ');}}
            eventWillUnmount={(info)=>{const listeners=eventListeners.current.get(info.el);if(listeners){info.el.removeEventListener('contextmenu',listeners.handler);info.el.removeEventListener('keydown',listeners.keyboard);eventListeners.current.delete(info.el);}}}
          />
        </div>
        {sidebar && <aside className="schedule-agenda" aria-label="Seçili günün planı">
          <div className="schedule-agenda-heading"><span>GÜN PLANI</span><input type="date" aria-label="Plan tarihi" value={day} onChange={(e) => chooseDay(e.target.value)}/><h3>{dayDate(day).toLocaleDateString('tr-TR',{weekday:'long'})}</h3><p>{dayEvents.length} kayıt · {dayEvents.filter(isMaintenance).length} araç bakımı</p></div>
          <div className="schedule-day-list">{loading ? <p role="status">Plan yükleniyor…</p> : !dayEvents.length ? <div className="schedule-empty"><i className="ri-calendar-check-line" aria-hidden="true"/><strong>{filtered?'Filtreye uygun kayıt yok':'Bu gün için plan yok'}</strong><p>{filtered?'Filtreleri temizleyerek tüm kayıtları görebilirsiniz.':'Yeni etkinlik ekleyerek günü planlayın.'}</p></div> : dayEvents.map((event) => <div key={event.id} className={'schedule-day-item tone-'+eventColor(event)} onContextMenu={e=>openMenu(event,e)}><button className="schedule-day-open" onClick={() => openEvent(event)}>
            <span className="schedule-item-time"><i className={isMaintenance(event)?'ri-roadster-line':'ri-calendar-event-line'} aria-hidden="true"/>{eventTime(event)}</span><strong>{event.title}</strong><small>{event.extendedProps.location || event.extendedProps.event_type?.join(' · ') || 'Etkinlik'}</small><span className={'schedule-state state-'+(eventPhase(event)==='Durum bekliyor'?'pending':'normal')}>{event.extendedProps.status || 'Planlandı'}</span>
          </button><button className="schedule-day-more" aria-label={event.title+' işlemleri'} onClick={e=>openMenu(event,e)}><i className="ri-more-2-fill" aria-hidden="true"/></button></div>)}</div>
          <div className="schedule-agenda-bottom"><button hidden={!canCreate} className="btn btn-light w-100" onClick={() => create()}><i className="ri-add-line" aria-hidden="true"/> Bu güne etkinlik ekle</button><Link hidden={!mayRead(pb,'vehicles')} to="/reform-vehicles">Araç bakım yönetimi <i className="ri-arrow-right-up-line" aria-hidden="true"/></Link></div>
        </aside>}
      </div>
      <footer className="schedule-footer"><div><span className="schedule-dot"/> Duruma göre otomatik veya özel renk <span className="schedule-visible-count">{board?visible.length:inPeriod} kayıt bu görünümde</span></div><span>{updatedAt ? 'Güncellendi '+updatedAt.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}) : 'Bağlanıyor…'} · Cihaz saat dilimi</span></footer>
    </section>
    <p className="schedule-hint">Sağ tık veya ⋮ menüsünden renk, durum ve ödeme işlemlerini açın. Kanban’da kartları taşıyarak düzenleme ekranını açın. İş emirlerinin zaman ve durum değişiklikleri iş dosyasından yapılır.{focus && ' Tam ekrandan çıkmak için Esc tuşunu kullanın.'}</p>
    {context && <EventContextMenu readOnly={!editable(context.event)} context={context} onClose={closeContext} onOpen={openEvent} onManage={manage} onColor={changeColor} onFilterColor={color=>updateFilter('color',color)}/>}
    {modal==='manage' && managed && <PlanningEditor readOnly={!editable(managed.event)} key={managed.event.id} event={managed.event} patch={managed.patch} pb={pb} onClose={()=>setModal('')} onSaved={saved}/>}
    {modal==='create' && canCreate && <CreateEventModal isOpen toggle={() => setModal('')} selectedEvent={selectedEvent} onEventAdded={fetchEvents} pb={pb}/>}
    {modal==='edit' && <EditEventModal readOnly={!canCreate} isOpen toggle={() => setModal('')} selectedEvent={selectedEvent} onEventUpdated={fetchEvents} pb={pb}/>}
  </div>;
}

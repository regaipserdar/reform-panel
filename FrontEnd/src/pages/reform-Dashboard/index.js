import {Access,mayRead} from '../../access';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QuoteUpdates from './QuoteUpdates';
import ReformUpcomingEvents from './ReformUpcomingEvents';
import { useDashboardServices } from './pocketbaseServices';
import { usePocketBase } from '../../PocketBaseContext';
import useCalendarData from '../reform-Calendar/useCalendarData';
import ScheduleOverview from './ScheduleOverview';
import PaymentOverview from './PaymentOverview';
import './dashboard.css';

const statsLinks = [
  ['products','Ürün','archive','primary','products/list'],
  ['invoices','Teklif','file-list-3','success','invoices/list'],
  ['customers','Müşteri','group','info','customers/list'],
  ['companies','Kurumsal müşteri','building-4','warning','customers/list?type=kurumsal']
];

export default function Dashboard() {
  const pb = usePocketBase();
  const calendarData = useCalendarData(pb);
  const { getStatistics, getRecentActivities } = useDashboardServices();
  const [stats,setStats] = useState(null);
  const [items,setItems] = useState([]);
  const [error,setError] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [loading,setLoading] = useState(true);
  useEffect(()=>{
    document.title = 'Genel Bakış | Reform Panel';
    let active=true;
    async function load(){
      try {
        const [values,recent]=await Promise.all([getStatistics(),getRecentActivities()]);
        if(active){setStats(values);setItems(recent);setError(false);}
      } catch {
        if(active) setError(true);
      } finally {
        if(active) setLoading(false);
      }
    }
    load();
    const timer=setInterval(load,300000);
    return ()=>{active=false;clearInterval(timer);};
  },[getStatistics,getRecentActivities,attempt]);

  function refresh(){ setAttempt(n=>n+1); }
  return <div className="page-content reform-dashboard">
    <div className="overview-title">
      <div>
        <h1>Genel bakış</h1>
        <p>{new Date().toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
      </div>
      <div className="overview-title-actions"><Access module="calendar"><Link to="/reform-calendar" className="btn btn-light"><i className="ri-calendar-line" aria-hidden="true"/> Takvimi aç</Link></Access><Access module="invoices" action="write"><Link to="/reform-invoices/detail" className="btn btn-primary new-quote"><i className="ri-add-line" /> Yeni teklif</Link></Access></div>
    </div>
    {error && <div role="alert" className="alert alert-warning">Genel bakış verileri yüklenemedi. <button className="btn btn-link" onClick={refresh}>Tekrar dene</button></div>}
    <div className="overview-stats">
      {statsLinks.filter(([key])=>mayRead(pb,key==='companies'?'customers':key)).map(([key,label,icon,color,path])=>
        <Link key={key} to={'/reform-'+path} className={'metric-card metric-'+color}>
          <span className="metric-icon"><i aria-hidden="true" className={'ri-'+icon+'-line'} /></span>
          <div><span className="metric-label">{label}</span>
            <strong className="metric-total">{stats?.[key]?.toLocaleString('tr-TR') ?? '—'}</strong>
          </div>
        </Link>)}
    </div>
    {(mayRead(pb,'calendar') || mayRead(pb,'vehicles') || mayRead(pb,'jobs')) && <ScheduleOverview data={calendarData}/>}
    {(mayRead(pb,'calendar') || mayRead(pb,'vehicles')) && <PaymentOverview data={calendarData}/>}
    <div className="overview-columns">
      <Access module="invoices"><div>{loading ? <p role="status">Teklifler yükleniyor…</p> : <QuoteUpdates items={items} refresh={refresh} />}</div></Access>
      <Access module="calendar"><ReformUpcomingEvents data={calendarData} /></Access>
    </div>
  </div>;
}

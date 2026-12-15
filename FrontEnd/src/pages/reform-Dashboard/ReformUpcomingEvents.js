import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePocketBase } from '../../PocketBaseContext';

const key = date => date.toLocaleDateString('sv-SE');
const fmt = (date,options) => date.toLocaleDateString('tr-TR',options);

export default function ReformUpcomingEvents({attempt,refresh}) {
  const pb = usePocketBase();
  const today=new Date();
  const [month,setMonth]=useState(()=>new Date(today.getFullYear(),today.getMonth(),1));
  const [selected,setSelected]=useState(null);
  const [events,setEvents]=useState([]);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    setFailed(false);
    pb.collection('events').getFullList({sort:'start_date'}).then(rows=>{
      if(active) setEvents(rows.map(row=>({...row, start:new Date(row.start_date)})));
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[pb,attempt]);
  const year=month.getFullYear(), index=month.getMonth();
  const offset=(month.getDay()+6)%7;
  const length=new Date(year,index+1,0).getDate();
  const marked=new Set(events.map(e=>key(e.start)));
  const upcoming=events.filter(e=>selected ? key(e.start)===key(selected) :
    (year===today.getFullYear() && index===today.getMonth() ? new Date(e.end_date || e.start)>=today :
      e.start.getFullYear()===year && e.start.getMonth()===index)).slice(0,4);
  function shift(step){ setSelected(null);setMonth(new Date(year,index+step,1)); }
  return <section className="panel-agenda card">
    <div className="agenda-heading">
      <h2>{fmt(month,{month:'long',year:'numeric'})}</h2>
      <button onClick={()=>shift(-1)} aria-label="Önceki ay"><i className="ri-arrow-left-s-line" /></button>
      <button onClick={()=>shift(1)} aria-label="Sonraki ay"><i className="ri-arrow-right-s-line" /></button>
    </div>
    <div className="month-grid">
      {['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(day=><span key={day}>{day}</span>)}
      {Array.from({length:offset},(_,i)=><span key={i}/>)}
      {Array.from({length},(_,i)=>{
        const date=new Date(year,index,i+1);
        const pressed=selected && key(selected)===key(date);
        return <button key={key(date)} aria-label={fmt(date,{dateStyle:'long'})}
          aria-pressed={!!pressed} aria-current={key(date)===key(today)?'date':undefined}
          className={marked.has(key(date))?'marked':''} onClick={()=>setSelected(pressed?null:date)}>{i+1}</button>;
      })}
    </div>
    <div className="agenda-events">
      <h3>{selected ? fmt(selected,{day:'numeric',month:'long'})+' etkinlikleri' :
        index===today.getMonth() && year===today.getFullYear() ? 'Yaklaşan etkinlikler' : 'Bu ayki etkinlikler'}</h3>
      {failed ? <p>Etkinlikler yüklenemedi. <button className="btn btn-link" onClick={refresh}>Tekrar dene</button></p> : !upcoming.length ? <p>Planlanan etkinlik yok.</p> :
        upcoming.map(event=><Link className="agenda-item" to="/reform-calendar" key={event.id}>
          <time><b>{event.start.getDate()}</b>{fmt(event.start,{month:'short'})}</time>
          <div><strong>{event.title}</strong>
            <small>{event.start.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})}{event.location && ' · '+event.location}</small>
          </div>
        </Link>)}
    </div>
    <Link className="agenda-link" to="/reform-calendar">Takvimi aç <i className="ri-arrow-right-line" /></Link>
  </section>;
}

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { dateKey, eventsOnDay, eventLink, eventStart, eventTime, isOpenEvent } from '../../domain/calendar.mjs';

export default function ReformUpcomingEvents({ data }) {
  const today = new Date(), { events,loading,error,updatedAt } = data;
  const [month,setMonth] = useState(() => new Date(today.getFullYear(),today.getMonth(),1));
  const [selected,setSelected] = useState(dateKey(today));
  const year=month.getFullYear(), index=month.getMonth(), offset=(month.getDay()+6)%7, length=new Date(year,index+1,0).getDate();
  const open = events.filter(isOpenEvent), chosen = eventsOnDay(open,selected);
  function shift(step) { const date=new Date(year,index+step,1); setMonth(date);setSelected(dateKey(date)); }
  return <section className="panel-agenda card">
    <div className="agenda-heading"><h2>{month.toLocaleDateString('tr-TR',{month:'long',year:'numeric'})}</h2><button onClick={() => shift(-1)} aria-label="Önceki ay"><i className="ri-arrow-left-s-line"/></button><button onClick={() => shift(1)} aria-label="Sonraki ay"><i className="ri-arrow-right-s-line"/></button></div>
    <div className="month-grid">{['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(day => <span key={day}>{day}</span>)}{Array.from({length:offset},(_,i) => <span key={'blank'+i}/>)}{Array.from({length},(_,i) => {
      const date=new Date(year,index,i+1), key=dateKey(date), count=eventsOnDay(open,key).length;
      return <button key={key} aria-label={`${date.toLocaleDateString('tr-TR',{dateStyle:'long'})}, ${count} açık kayıt`} aria-pressed={selected===key} aria-current={key===dateKey(today)?'date':undefined} className={count?'marked':''} onClick={() => setSelected(key)}>{i+1}</button>;
    })}</div>
    <div className="agenda-events"><h3>{new Date(selected+'T12:00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long'})} · Günün planı</h3>
      {loading ? <p role="status">Plan yükleniyor…</p> : error && !updatedAt ? <p>Takvim verilerine ulaşılamıyor.</p> : !chosen.length ? <p>Bu gün için açık kayıt yok.</p> : chosen.slice(0,3).map(event => <Link className="agenda-item" to={eventLink(event)} key={event.id}><time><b>{eventStart(event).getDate()}</b>{eventStart(event).toLocaleDateString('tr-TR',{month:'short'})}</time><div><strong>{event.title}</strong><small>{eventTime(event)}</small></div></Link>)}
      {chosen.length>3 && <p>+{chosen.length-3} kayıt daha</p>}
    </div>
    <Link className="agenda-link" to={'/reform-calendar?date='+selected}>Seçili günü takvimde aç <i className="ri-arrow-right-line"/></Link>
  </section>;
}

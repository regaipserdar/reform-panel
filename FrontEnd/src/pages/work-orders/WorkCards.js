import React from 'react';
import {Link} from 'react-router-dom';
import {workDate} from '../../domain/workOrders.mjs';
import './work-orders.css';
export const workTone=status=>({'Planlama bekliyor':'amber','Planlandı':'blue','Devam Ediyor':'violet','Bekliyor':'amber','Tamamlandı':'green','İptal Edildi':'gray'}[status] || 'blue');
export function WorkBadge({status}){return <span className={'work-badge work-'+workTone(status)}>{status}</span>;}
export function WorkCards({rows}){return <div className="work-cards">{rows.map(job=><Link className="work-card" to={'/reform-work-orders/'+job.id} key={job.id}>
 <div className="work-card-top"><span>{job.invoice_number || 'İş emri'}</span><WorkBadge status={job.status}/></div>
 <h2>{job.title}</h2><p className="work-client"><i className="ri-building-line" aria-hidden="true"/>{job.customer_name || 'Müşteri belirtilmedi'}</p>
 <p className="work-card-date"><i className="ri-calendar-check-line" aria-hidden="true"/>{workDate(job.start_at)}</p>
 <div className="work-card-bottom"><span>{job.assignees.map(user=>user.name || user.username).join(', ') || 'Çalışan ataması bekliyor'}</span><span>{job.priority==='Normal'?'İş dosyasını aç':job.priority} <i className="ri-arrow-right-line" aria-hidden="true"/></span></div>
 </Link>)}</div>;}

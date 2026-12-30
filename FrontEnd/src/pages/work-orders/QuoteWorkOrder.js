import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {isAdmin,mayRead} from '../../domain/access.mjs';
import './work-orders.css';
export default function QuoteWorkOrder({pb,invoice}){
 const enabled=mayRead(pb,'jobs'),[job,setJob]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{if(!enabled || !invoice?.id)return;let live=true;setLoading(true);pb.send('/api/invoices/'+invoice.id+'/work-order').then(data=>{if(live){setJob(data.job);setError('');}}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[pb,invoice?.id,invoice?.updated,enabled,attempt]);
 if(!enabled || !invoice?.id)return null;
 async function create(){setBusy(true);setError('');try{const data=await pb.send('/api/invoices/'+invoice.id+'/work-order',{method:'POST',body:{expectedUpdated:invoice.updated}});setJob(data.job);}catch(e){setError(e.message);}finally{setBusy(false);}}
 if(error)return <div role="alert" className="alert alert-warning">İş emri bilgisi alınamadı: {error}<button className="btn btn-link" onClick={()=>setAttempt(n=>n+1)}>Yenile</button></div>;
 if(loading || (!job && (invoice.status!=='Onaylandı' || !isAdmin(pb.authStore.model))))return null;
 return <aside className="work-quote-link"><div><strong>{job?'Bu teklifin iş emri hazır':'Kabul edilen teklif için iş emri'}</strong><p>{job?job.status+' · '+(job.customer_name || 'İş dosyası'):'Bu eski tekliften bir iş emri açıp tarih ve çalışan atayabilirsiniz.'}</p></div>{job?<Link className="btn btn-primary" to={'/reform-work-orders/'+job.id}>{job.status==='Planlama bekliyor'?'İşi planla':'İş dosyasını aç'} <i className="ri-arrow-right-line" aria-hidden="true"/></Link>:<button className="btn btn-primary" disabled={busy || invoice.archived || !!invoice.deleted_at} onClick={create}>{busy?'Oluşturuluyor…':'İş emri oluştur'}</button>}</aside>;
}

import React,{useEffect,useMemo,useState} from 'react';
import {useParams,useSearchParams} from 'react-router-dom';
import {usePocketBase} from '../../PocketBaseContext';
import {isAdmin} from '../../domain/access.mjs';
import {listWorkOrders,workStatuses} from '../../domain/workOrders.mjs';
import {WorkCards} from './WorkCards';
import WorkOrderDetail from './WorkOrderDetail';
import './work-orders.css';
export default function WorkOrders(){const {id}=useParams();return id?<WorkOrderDetail key={id} id={id}/>:<WorkOrderList/>;}
function WorkOrderList(){
 const pb=usePocketBase(),[params,setParams]=useSearchParams();
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0),[search,setSearch]=useState('');
 const status=params.get('status') || '',customer=params.get('customer') || '';
 useEffect(()=>{document.title='İş emirleri | Reform Panel';let live=true;setLoading(true);listWorkOrders(pb).then(data=>{if(live){setRows(data);setError('');}}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[pb,revision]);
 const shown=useMemo(()=>rows.filter(job=>(!status || job.status===status) && (!customer || job.customer_id===customer) && [job.title,job.customer_name,job.invoice_number].join(' ').toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR'))),[rows,status,customer,search]);
 const customers=[...new Map(rows.filter(job=>job.customer_id).map(job=>[job.customer_id,job.customer_name])).entries()];
 const filter=(key,value)=>{const next=new URLSearchParams(params);if(value)next.set(key,value);else next.delete(key);setParams(next);};
 return <div className="page-content work-page"><header className="work-heading"><div><span className="work-eyebrow">SAHA OPERASYONU</span><h1>{isAdmin(pb.authStore.model)?'İş emirleri':'Bana atanan işler'}</h1><p>Kabul edilen tekliften planlamaya, sahadan iş dosyasına.</p></div><button className="btn btn-light" disabled={loading} onClick={()=>setRevision(n=>n+1)}><i className="ri-refresh-line" aria-hidden="true"/> Yenile</button></header>
 <div className="work-metrics">{[['Tüm işler','',rows.length],['Planlama bekliyor','Planlama bekliyor',rows.filter(j=>j.status==='Planlama bekliyor').length],['Devam eden','Devam Ediyor',rows.filter(j=>j.status==='Devam Ediyor').length],['Tamamlanan','Tamamlandı',rows.filter(j=>j.status==='Tamamlandı').length]].map(([label,value,count])=><button key={label} aria-pressed={status===value} onClick={()=>filter('status',value)}><span>{label}</span><strong>{loading?'—':count}</strong></button>)}</div>
 {error && <div role="alert" className="alert alert-danger">{error}</div>}
 <section className="work-list"><div className="work-filters"><label className="work-search"><i className="ri-search-line" aria-hidden="true"/><input aria-label="İşlerde ara" value={search} onChange={e=>setSearch(e.target.value)} placeholder="İş, müşteri veya teklif numarası ara…"/></label><select className="form-select" aria-label="İş durumu" value={status} onChange={e=>filter('status',e.target.value)}><option value="">Tüm durumlar</option>{workStatuses.map(s=><option key={s}>{s}</option>)}</select><select className="form-select" aria-label="İş müşterisi" value={customer} onChange={e=>filter('customer',e.target.value)}><option value="">Tüm müşteriler</option>{customers.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
 {loading?<p className="work-empty" role="status">İş emirleri yükleniyor…</p>:shown.length?<WorkCards rows={shown}/>:<div className="work-empty"><i className="ri-briefcase-4-line" aria-hidden="true"/><h2>{rows.length?'Filtreye uygun iş yok':'Henüz iş emri yok'}</h2><p>{isAdmin(pb.authStore.model)?'Yeni kabul edilen teklifler otomatik olarak burada görünür. Eski kabul edilmiş teklifleri teklif ekranından iş emrine dönüştürebilirsiniz.':'Size atanan işler burada görünecek. Plan, müşteri bilgileri ve saha dosyalarını işin içinden açabilirsiniz.'}</p></div>}</section>
 </div>;
}

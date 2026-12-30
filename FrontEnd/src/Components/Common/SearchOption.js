import React,{useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {usePocketBase} from '../../PocketBaseContext';
import {can} from '../../domain/access.mjs';
const sources=[['products','Ürünler',['product_name','product_code'],'products'],['customers','Müşteriler',['name','tax_number'],'customers'],['invoices','Teklifler',['title','invoice_number'],'invoices'],['services','Hizmetler',['name'],'calendar']];
export default function SearchOption(){
 const pb=usePocketBase(),root=useRef(null);const [query,setQuery]=useState(''),[results,setResults]=useState([]),[open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;setResults([]);setError('');if(!query.trim()){setLoading(false);return;}
  setLoading(true);const timer=setTimeout(async()=>{try{const selected=sources.filter(source=>can(pb.authStore.model,source[3]));const values=await Promise.all(selected.map(async source=>({source,items:(await pb.collection(source[0]).getList(1,5,{filter:source[2].map(field=>field+' ~ '+JSON.stringify(query.trim())).join(' || ')})).items})));if(active)setResults(values);}catch(e){if(active)setError('Arama tamamlanamadı.');}finally{if(active)setLoading(false);}},300);
  return ()=>{active=false;clearTimeout(timer);};
 },[pb,query]);
 useEffect(()=>{const outside=event=>{if(!root.current?.contains(event.target))setOpen(false);};document.addEventListener('pointerdown',outside);return ()=>document.removeEventListener('pointerdown',outside);},[]);
 return <div ref={root} className="search-box dropdown"><form className="app-search" onSubmit={e=>e.preventDefault()}><div className="position-relative"><input className="form-control" aria-label="Panelde ara" placeholder="Panelde ara…" value={query} onChange={e=>{setQuery(e.target.value);setOpen(true);}} onFocus={()=>setOpen(true)} onKeyDown={e=>{if(e.key==='Escape')setOpen(false);}}/><span className="mdi mdi-magnify search-widget-icon"/>
 {open && query.trim() && <div className="dropdown-menu dropdown-menu-lg show" style={{maxHeight:340,overflowY:'auto'}}>{loading?<p role="status" className="p-3 mb-0">Aranıyor…</p>:error?<p role="alert" className="p-3 mb-0">{error}</p>:<>{results.filter(group=>group.items.length).map(({source,items})=><div className="p-2" key={source[0]}><h6 className="text-muted small">{source[1]}</h6>{items.map(row=><Link className="dropdown-item" key={row.id} to={'/reform-'+source[0]+'/detail/'+row.id} onClick={()=>setOpen(false)}>{row.product_name || row.title || row.name}<small className="text-muted ms-2">{row.product_code || row.invoice_number}</small></Link>)}</div>)}{results.every(group=>!group.items.length) && <p className="p-3 mb-0 text-muted">Sonuç bulunamadı</p>}</>}</div>}</div></form></div>;
}

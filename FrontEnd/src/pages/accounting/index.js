import React,{useCallback,useEffect,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {usePocketBase} from '../../PocketBaseContext';
import {isAdmin} from '../../domain/access.mjs';
import Ledger from './Ledger';
import CostSheet from './CostSheet';
import './accounting.css';
export default function Accounting(){
 const pb=usePocketBase(),[params,setParams]=useSearchParams();const tab=params.get('tab')==='cost'?'cost':'ledger';
 const [dirty,setDirty]=useState(false);const requestedInvoice=params.get('invoice') || '';
 const [references,setReferences]=useState({customers:[],suppliers:[],quotes:[]}),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const loadReferences=useCallback(async()=>{try{setLoading(true);const data=await pb.send('/api/accounting/references'+(requestedInvoice?'?invoice='+encodeURIComponent(requestedInvoice):''));setReferences(data);setError('');}catch(e){setError(e.message);}finally{setLoading(false);}},[pb,requestedInvoice]);
 useEffect(()=>{document.title='Muhasebe | Reform Panel';if(isAdmin(pb.authStore.model))loadReferences();},[pb,loadReferences]);
 const navigate=(tab,extra={})=>setParams({...extra,tab});
 if(!isAdmin(pb.authStore.model))return <div className="page-content"><p>Bu bölüm yalnızca yöneticiler içindir.</p></div>;
 return <div className="page-content accounting-page"><header className="accounting-heading"><div><span className="accounting-eyebrow">YÖNETİCİ ÇALIŞMA ALANI</span><h1>Muhasebe</h1><p>Tahsilatlar, ödemeler ve tekliflerin alış–satış karşılaştırması.</p></div><span className="accounting-admin"><i className="ri-lock-line" aria-hidden="true"/> Yalnızca yönetici</span></header>
 <nav className="accounting-tabs" aria-label="Muhasebe bölümleri"><button aria-pressed={tab==='ledger'} disabled={dirty} onClick={()=>{if(tab!=='ledger')navigate('ledger');}}><i className="ri-exchange-dollar-line" aria-hidden="true"/> Gelir–gider</button><button aria-pressed={tab==='cost'} onClick={()=>{if(tab!=='cost')navigate('cost');}}><i className="ri-table-line" aria-hidden="true"/> Teklif maliyetleri</button></nav>
 {error && <div role="alert" className="alert alert-danger">Seçim listeleri yüklenemedi: {error}<button className="btn btn-link" onClick={loadReferences}>Yenile</button></div>}
 {tab==='ledger'?<Ledger pb={pb} references={references}/>:<CostSheet pb={pb} references={references} referencesLoading={loading} sheetId={params.get('sheet')} quoteId={params.get('invoice')} onSelected={(id,invoice)=>navigate('cost',id?{sheet:id}:invoice?{invoice}:{})} onCreated={loadReferences} onDirtyChange={setDirty}/>}
 </div>;
}

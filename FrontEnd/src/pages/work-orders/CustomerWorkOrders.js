import React,{useEffect,useState} from 'react';
import {listWorkOrders} from '../../domain/workOrders.mjs';
import {WorkCards} from './WorkCards';
export default function CustomerWorkOrders({pb,customerId}){
 const [rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let live=true;setLoading(true);listWorkOrders(pb,{customer:customerId}).then(rows=>{if(live){setRows(rows);setError('');}}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[pb,customerId,attempt]);
 return <div><h3 className="h5">Müşterinin işleri ve saha dosyaları</h3><p className="text-muted">Fotoğraf, PDF ve açıklamaları görmek için ilgili işi açın.</p>{error && <div className="alert alert-danger" role="alert">{error}<button className="btn btn-link" onClick={()=>setAttempt(n=>n+1)}>Yenile</button></div>}{loading?<p role="status">İşler yükleniyor…</p>:rows.length?<WorkCards rows={rows}/>:<p className="work-empty">Bu müşteri için erişebildiğiniz iş emri bulunmuyor.</p>}</div>;
}

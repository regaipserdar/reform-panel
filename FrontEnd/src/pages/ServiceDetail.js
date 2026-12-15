import React, { useEffect,useState } from 'react';
import { useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { usePocketBase } from '../PocketBaseContext';
import BreadCrumb from '../Components/Common/BreadCrumb';

export default function ServiceDetail(){
  const {id}=useParams(), pb=usePocketBase();
  const [row,setRow]=useState(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    document.title='Hizmet bilgileri | Reform Panel';
    pb.collection('services').getOne(id,{expand:'responsible_personnel,products_used'}).then(setRow).catch(()=>setError(true));
  },[pb,id]);
  return <div className="page-content"><div className="container-fluid">
    <BreadCrumb title={row?.name || 'Hizmet bilgileri'} pageTitle="Hizmetler"/>
    <section className="card"><div className="card-body">
      {row ? <>
        <div dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(row.description)}}/>
        <dl><dt>Durum</dt><dd>{row.status?'Aktif':'Pasif'}</dd>
        <dt>Fiyat</dt><dd>{row.price.toLocaleString('tr-TR')}</dd>
        <dt>Sorumlu çalışanlar</dt><dd>{row.expand?.responsible_personnel?.map(p=>p.name+' '+p.surname).join(', ') || '—'}</dd>
        <dt>Ürünler</dt><dd>{row.expand?.products_used?.map(p=>p.product_name).join(', ') || '—'}</dd></dl>
      </>:error?'Hizmet yüklenemedi.':'Yükleniyor…'}
    </div></section>
  </div></div>;
}

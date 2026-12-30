import {mayWrite} from '../../../access';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePocketBase } from '../../../PocketBaseContext';
import BreadCrumb from '../../../Components/Common/BreadCrumb';

export default function Suppliers() {
  const pb=usePocketBase(),canEdit=mayWrite(pb,'suppliers');
  const [rows,setRows]=useState(null);
  const [query,setQuery]=useState('');
  const [error,setError]=useState(false);
  useEffect(()=>{
    document.title='Tedarikçiler | Reform Panel';
    pb.collection('supplier').getFullList({sort:'supplier_name'}).then(setRows).catch(()=>setError(true));
  },[pb]);
  const filtered=rows?.filter(row=>[row.supplier_name,row.contact_person,row.contact_email,row.contact_phone]
    .join(' ').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr').trim()));
  return <div className="page-content"><div className="container-fluid">
    <BreadCrumb title="Tedarikçiler" pageTitle="Yönetim"/>
    <section className="card"><div className="card-body">
      <div className="records-tools">
        <input aria-label="Tedarikçi ara" className="form-control w-auto flex-grow-1" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tedarikçi ara…"/>
        <Link hidden={!canEdit} className="btn btn-primary" to="/reform-suppliers/detail"><i className="ri-add-line me-1"/> Tedarikçi ekle</Link>
      </div>
      {!filtered?.length ? <p className="my-4 text-center">{error?'Tedarikçiler yüklenemedi.':rows?'Tedarikçi bulunamadı.':'Yükleniyor…'}</p> :
      <div className="table-responsive"><table className="table table-hover table-nowrap">
        <thead><tr><th>Tedarikçi</th><th>İlgili kişi</th><th>Telefon</th><th>E-posta</th><th>İşlem</th></tr></thead>
        <tbody>{filtered.map(row=><tr key={row.id}><td><strong>{row.supplier_name}</strong></td>
          <td>{row.contact_person || '—'}</td><td>{row.contact_phone || '—'}</td><td>{row.contact_email || '—'}</td>
          <td><Link to={'/reform-suppliers/detail/'+row.id}>{canEdit?'Düzenle':'Görüntüle'}</Link></td></tr>)}</tbody>
      </table></div>}
    </div></section>
  </div></div>;
}

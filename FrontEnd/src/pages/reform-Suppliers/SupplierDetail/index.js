import {mayWrite} from '../../../access';
import React, { useEffect,useState } from 'react';
import { Link,useNavigate,useParams } from 'react-router-dom';
import { usePocketBase } from '../../../PocketBaseContext';
import BreadCrumb from '../../../Components/Common/BreadCrumb';

const fields={supplier_name:'Tedarikçi adı',contact_person:'İlgili kişi',contact_phone:'Telefon',contact_email:'E-posta',address:'Adres'};
export default function SupplierDetail() {
  const pb=usePocketBase(), {id}=useParams(), navigate=useNavigate();
  const canEdit=mayWrite(pb,'suppliers');
  const [form,setForm]=useState(id?null:{});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const title=id?(canEdit?'Tedarikçiyi düzenle':'Tedarikçi bilgileri'):'Tedarikçi ekle';
  useEffect(()=>{
    document.title=title+' | Reform Panel';
    if(id) pb.collection('supplier').getOne(id).then(setForm).catch(()=>setError('Kayıt yüklenemedi.'));
  },[id,pb,title]);
  async function save(e) {
    e.preventDefault();if(!canEdit)return;
    if(!form.supplier_name?.trim()) return setError('Tedarikçi adını girin.');
    if(form.contact_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.contact_email)) return setError('Geçerli bir e-posta adresi girin.');
    setBusy(true);
    try {
      const suppliers=pb.collection('supplier');
      if(id) await suppliers.update(id,form);
      else await suppliers.create(form);
      navigate('/reform-suppliers/list');
    }catch{ setBusy(false);setError('Tedarikçi kaydedilemedi.'); }
  }
  return <div className="page-content"><div className="container-fluid">
    <BreadCrumb title={title} pageTitle="Tedarikçiler"/>
    <form className="card" onSubmit={save} noValidate><div className="card-body">
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {form && <div className="row g-3">
        {Object.entries(fields).map(([field,label])=><label className={field==='address'?'col-12':'col-md-6'} key={field}>
          <span className="form-label d-block">{label}</span>
          {React.createElement(field==='address'?'textarea':'input',{readOnly:!canEdit,name:field,className:'form-control',value:form[field] || '',
            onChange:e=>setForm({...form,[field]:e.target.value})})}
        </label>)}
      </div>}
      <div className="d-flex gap-2 justify-content-end mt-4">
        <Link className="btn btn-light" to="/reform-suppliers/list">Vazgeç</Link>
        <button hidden={!canEdit} type="submit" className="btn btn-primary" disabled={busy || !form}>{busy?'Kaydediliyor…':'Kaydet'}</button>
      </div>
    </div></form>
  </div></div>;
}

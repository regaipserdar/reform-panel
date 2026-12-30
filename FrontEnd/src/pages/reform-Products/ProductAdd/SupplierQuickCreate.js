import React, { useRef, useState } from 'react';
import { Modal, ModalBody, ModalHeader } from 'reactstrap';
import './supplier-quick-create.css';

const normalizedName = value => String(value || '').trim().replace(/\s+/g,' ').toLocaleLowerCase('tr-TR');

export default function SupplierQuickCreate({ pb, initialName = '', options, onClose, onSaved, depth = 0 }) {
  const [values,setValues] = useState({supplier_name:initialName,contact_person:'',contact_phone:'',contact_email:''});
  const [error,setError] = useState(''), [busy,setBusy] = useState(false);
  const pending = useRef(false), nameInput = useRef(null);
  const existing = values.supplier_name.trim() && options.find(option => normalizedName(option.label) === normalizedName(values.supplier_name));
  const change = event => setValues(old => ({...old,[event.target.name]:event.target.value}));

  async function save(event) {
    event.preventDefault(); event.stopPropagation();
    if (pending.current) return;
    setError('');
    const body = Object.fromEntries(Object.entries(values).map(([key,value]) => [key,value.trim()]));
    if (!body.supplier_name) return setError('Tedarikçi adını girin.');
    if (body.supplier_name.length>200) return setError('Tedarikçi adı en fazla 200 karakter olmalı.');
    if (existing) { onSaved({id:existing.value,supplier_name:existing.label},false); return; }
    if (body.contact_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.contact_email)) return setError('Geçerli bir e-posta adresi girin.');
    pending.current = true; setBusy(true);
    try {
      const record = await pb.collection('supplier').create(body);
      onSaved(record,true);
    } catch (error) {
      setError(error.message || 'Tedarikçi kaydedilemedi. Lütfen tekrar deneyin.');
    } finally { pending.current = false; setBusy(false); }
  }

  return <Modal isOpen centered zIndex={1200+depth*20} labelledBy="supplier-quick-title" className="supplier-quick-modal" toggle={busy?undefined:onClose}
    backdrop={busy?'static':true} keyboard={!busy} onOpened={() => nameInput.current?.focus()}>
    <ModalHeader id="supplier-quick-title" toggle={busy?undefined:onClose}>Yeni tedarikçi</ModalHeader>
    <ModalBody>
      <p className="supplier-quick-help">Yalnızca tedarikçi adı yeterlidir. Kaydedildiğinde listeye eklenir ve seçilir. Açık formunuz korunur.</p>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      <form onSubmit={save} noValidate>
        <fieldset disabled={busy}>
          <div className="mb-3">
            <label className="form-label" htmlFor="quick-supplier-name">Tedarikçi adı <span aria-hidden="true">*</span></label>
            <input ref={nameInput} id="quick-supplier-name" className="form-control" name="supplier_name" required maxLength={200} value={values.supplier_name} onChange={change} placeholder="Firma veya tedarikçi adı"/>
          </div>
          {existing ? <div className="supplier-existing" role="status">Bu isimle kayıtlı bir tedarikçi var: <strong>{existing.label}</strong>. Mevcut kaydı seçebilirsiniz.</div> : <>
            <div className="row g-3 mb-3">
              <div className="col-sm-6"><label className="form-label" htmlFor="quick-supplier-person">İlgili kişi <small>(isteğe bağlı)</small></label><input id="quick-supplier-person" className="form-control" name="contact_person" maxLength={120} value={values.contact_person} onChange={change}/></div>
              <div className="col-sm-6"><label className="form-label" htmlFor="quick-supplier-phone">Telefon <small>(isteğe bağlı)</small></label><input id="quick-supplier-phone" className="form-control" name="contact_phone" type="tel" maxLength={40} value={values.contact_phone} onChange={change}/></div>
            </div>
            <div className="mb-3"><label className="form-label" htmlFor="quick-supplier-email">E-posta <small>(isteğe bağlı)</small></label><input id="quick-supplier-email" className="form-control" name="contact_email" type="email" maxLength={254} value={values.contact_email} onChange={change}/></div>
          </>}
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-light" onClick={onClose}>Vazgeç</button>
            <button type="submit" className="btn btn-primary">{busy?'Kaydediliyor…':existing?'Mevcut tedarikçiyi seç':'Kaydet ve seç'}</button>
          </div>
        </fieldset>
      </form>
    </ModalBody>
  </Modal>;
}

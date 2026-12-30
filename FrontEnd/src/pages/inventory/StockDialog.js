import React, { useRef, useState } from 'react';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../PocketBaseContext';
import { stockChange, quantityText } from '../../domain/inventory.mjs';

export default function StockDialog({ product, products, close, saved }) {
  const pb = usePocketBase();
  const [id, setId] = useState(product?.id || '');
  const [kind, setKind] = useState('in');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const request = useRef(null);
  const guard = useRef(false);
  const row = products.find((item) => item.id === id);
  let change, validation;
  try { if (row && amount !== '') change = stockChange(row.stock_quantity, kind, amount); }
  catch (e) { validation = e.message; }
  async function submit(event) {
    event.preventDefault();
    if (guard.current || !row || !change || change.delta === 0 || !reason.trim()) return;
    guard.current = true; setBusy(true); setError('');
    const body = request.current || { requestId: crypto.randomUUID(), kind, quantity: Number(amount), reason: reason.trim(), expectedUpdated: row.updated };
    request.current = body;
    try {
      const result = await pb.send(`/api/inventory/${row.id}/movements`, { method: 'POST', body });
      saved(result.product);
    } catch (e) {
      setError(e.message);
      setUncertain(e.status === 0 || e.status >= 500);
      if (e.status && e.status < 500) request.current = null;
    } finally { guard.current = false; setBusy(false); }
  }
  return <Modal isOpen centered toggle={busy ? undefined : close} className="inventory-dialog" labelledBy="stock-dialog-title">
    <ModalHeader id="stock-dialog-title" toggle={busy ? undefined : close}>Stok işlemi</ModalHeader>
    <form onSubmit={submit}><ModalBody>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {uncertain && <p className="alert alert-info">Yanıt alınamadı. Aynı işlemi tekrar kontrol edebilirsiniz; miktar ikinci kez uygulanmaz.</p>}
      <fieldset disabled={busy || uncertain}>
        <label className="d-block mb-3">Ürün<select className="form-select mt-1" value={id} onChange={(e) => { setId(e.target.value); setAmount(''); request.current = null; }} required>
          <option value="">Ürün seçin</option>{products.map((p) => <option key={p.id} value={p.id}>{p.product_name} · {p.product_code || 'Kodsuz'}</option>)}
        </select></label>
        <div className="inv-operation-switch" role="group" aria-label="İşlem türü">
          {[['in','Giriş','add'],['out','Çıkış','subtract'],['count','Sayım','equal']].map(([value,label,icon]) => <button key={value} type="button" className={kind === value ? 'active' : ''} aria-pressed={kind === value} onClick={() => { setKind(value); request.current = null; }}><i className={`ri-${icon}-line`} aria-hidden="true" />{label}</button>)}
        </div>
        <label className="d-block my-3">{kind === 'count' ? 'Sayılan toplam miktar' : 'İşlem miktarı'} {row?.stock_type && `(${row.stock_type})`}
          <input className="form-control mt-1" type="number" min={kind === 'count' ? 0 : 0.000001} step="any" max={1000000000} required value={amount} onChange={(e) => { setAmount(e.target.value); request.current = null; }} />
        </label>
        {validation && <p role="alert" className="text-danger">{validation}</p>}
        <div className="inv-stock-preview"><div><small>MEVCUT STOK</small><strong>{row ? quantityText(row.stock_quantity) : '—'}</strong></div><i className="ri-arrow-right-line" aria-hidden="true" /><div><small>İŞLEM SONRASI</small><strong>{change ? quantityText(change.after) : '—'}</strong></div></div>
        <label className="d-block mt-3">İşlem nedeni<textarea className="form-control mt-1" rows={3} maxLength={500} required value={reason} onChange={(e) => { setReason(e.target.value); request.current = null; }} placeholder="Örn. tedarikçi teslimatı, servis kullanımı veya depo sayımı" /></label>
        <p className="form-text mb-0">Miktar, işlem nedeni, tarih ve işlemi yapan kullanıcı hareket geçmişine kaydedilir.</p>
      </fieldset>
    </ModalBody><ModalFooter><button type="button" className="btn btn-light" disabled={busy} onClick={close}>Vazgeç</button>
      <button className="btn btn-primary" disabled={busy || !row || !change || change.delta === 0 || !reason.trim()}>{busy ? 'Kaydediliyor…' : uncertain ? 'Aynı işlemi kontrol et' : 'İşlemi kaydet'}</button>
    </ModalFooter></form>
  </Modal>;
}

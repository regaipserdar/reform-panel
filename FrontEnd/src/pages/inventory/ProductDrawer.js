import {mayWrite} from '../../access';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, ModalBody, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../PocketBaseContext';
import { MovementList } from './MovementHistory';
import { quantityText, currencyCode, stockState } from '../../domain/inventory.mjs';
import { money } from '../reform-Invoices/InvoiceDetail/quote.mjs';
import {isAdmin} from '../../domain/access.mjs';
import PurchaseHistory from './PurchaseHistory';

export default function ProductDrawer({ product, close, adjusted, saved }) {
  const pb = usePocketBase();
  const canEdit=mayWrite(pb,'products');
  const [item, setItem] = useState(product);
  const [tab, setTab] = useState('overview');
  const [minimum, setMinimum] = useState(product.minimum_stock || 0);
  const [location, setLocation] = useState(product.storage_location || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event) {
    event.preventDefault(); if (busy || !canEdit) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await pb.collection('products').update(item.id, { minimum_stock: Number(minimum), storage_location: location.trim(), expectedUpdated: item.updated });
      setItem({ ...item, ...result }); saved(result); setNotice('Stok ayarları kaydedildi.');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const state = stockState(item);
  return <Modal isOpen toggle={busy ? undefined : close} className="inventory-drawer inventory-dialog" labelledBy="inventory-product-title">
    <ModalHeader toggle={busy ? undefined : close} id="inventory-product-title"><span className="inv-eyebrow">ÜRÜN ÖZETİ</span>{item.product_name}</ModalHeader>
    <ModalBody>
      <div className="inv-detail-code">{item.product_code || 'Ürün kodu yok'}<Link to={'/reform-products/detail/' + item.id}>Ürün detayını aç <i className="ri-arrow-right-up-line" aria-hidden="true" /></Link></div>
      <div className={'inv-detail-stock ' + state}><div><small>Mevcut stok</small><strong>{quantityText(item.stock_quantity)} <span>{item.stock_type || 'birim'}</span></strong></div><span className={'inv-status ' + state}>{state === 'empty' ? 'Tükendi' : state === 'low' ? 'Kritik stok' : 'Yeterli'}</span></div>
      <button hidden={!canEdit} className="btn btn-primary w-100 mb-4" onClick={() => adjusted(item)} disabled={busy}><i className="ri-add-circle-line me-2" aria-hidden="true" />Giriş, çıkış veya sayım yap</button>
      <div className="inv-detail-tabs" role="tablist" aria-label="Ürün görünümü">{[['overview','Genel bakış'],['history','Hareket geçmişi'],...(isAdmin(pb.authStore?.model)?[['purchases','Alış geçmişi']]:[])].map(([value,label]) => <button key={value} role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>{label}</button>)}</div>
      {tab==='purchases'?<PurchaseHistory product={item} onProductChanged={row=>{setItem(old=>({...old,...row}));saved(row);}}/>:tab === 'history' ? <MovementList productId={item.id} /> : <>
        <dl className="inv-facts"><div><dt>Kategori</dt><dd>{item.expand?.category_relation?.map((row) => row.brand_name).join(', ') || 'Belirtilmedi'}</dd></div>
          <div><dt>Tedarikçi</dt><dd>{item.expand?.supplier?.supplier_name || 'Belirtilmedi'}</dd></div>
          <div><dt>Birim alış fiyatı</dt><dd>{money(item.purchase_price_excl_vat, currencyCode(item.currency))}</dd></div>
          <div><dt>Alış fiyatı kayıt zamanı (Türkiye)</dt><dd>{item.purchase_price_updated_at?new Date(item.purchase_price_updated_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'Eski fiyat tarihi bilinmiyor'}</dd></div>
          <div><dt>Stok değeri</dt><dd>{money(item.stock_quantity * item.purchase_price_excl_vat, currencyCode(item.currency))} <small>KDV hariç</small></dd></div>
        </dl><form className="inv-settings" onSubmit={submit}><h3>Stok ayarları</h3>
          {error && <p role="alert" className="alert alert-danger">{error}</p>}{notice && <p role="status" className="alert alert-success">{notice}</p>}
          <label className="d-block mb-3">Minimum stok<input className="form-control mt-1" type="number" min="0" max="1000000000" step="any" readOnly={!canEdit} required value={minimum} onChange={(e) => setMinimum(e.target.value)} /><small className="form-text">Bu seviyede veya altında stok uyarısı gösterilir. 0 ile eşik kapatılır.</small></label>
          <label className="d-block mb-3">Depo / raf konumu<input className="form-control mt-1" readOnly={!canEdit} maxLength={120} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Örn. Ana depo · A-03" /></label>
          <button hidden={!canEdit} className="btn btn-outline-primary w-100" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Ayarları kaydet'}</button>
        </form></>}
    </ModalBody>
  </Modal>;
}

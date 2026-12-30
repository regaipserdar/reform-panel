import {optionalList,mayRead,mayWrite} from '../../../access';
import React, { useEffect, useState } from 'react';
import { Modal, ModalHeader, ModalBody } from 'reactstrap';
import QuickCreateDialog from '../../../Components/Common/QuickCreateDialog';
import { usePocketBase } from '../../../PocketBaseContext';
import { currencies, normalize, convert, lineAmount, money } from './quote.mjs';

const units = ['Adet', 'Kg', 'Metre', 'Litre', 'Set', 'Paket'];
const blank = () => ({
  product_name: '',
  product_code: '',
  currency: 'TRY',
  quantity: 1,
  unitPrice: '',
  selectedStockType: 'Adet',
  description: '',
  isManual: true,
});
function number(value) {
  return value === '' ? '' : Number(value);
}
const selectOptions = (items) => items.map((c) => <option key={c}>{c}</option>);
export default function GetProducts({ draft, update, pricing }) {
  const pb = usePocketBase();
  const [mode, setMode] = useState('');
  const [search, setSearch] = useState('');
  const [manual, setManual] = useState(blank);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [quickName,setQuickName]=useState(null);
  const { products, currency, rates } = draft;
  const setProducts = (products) => update({ products });
  const change = (i, data) => setProducts(products.map((p, j) => (j === i ? { ...p, ...data } : p)));
  const add = (p) => {
    setProducts([...products, p]);
    setMode('');
    setManual(blank());
    setSearch('');
  };
  useEffect(() => {
    if (mode !== 'list') return;
    let active = true;
    setError('');
    optionalList(pb,'products',{ sort: 'product_name' })
      .then((items) => {
        if (active) setCatalog(items);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [pb, mode]);
  return (
    <section className="card card-body">
      <div className="quote-bar">
        <h4>Ürünler</h4>
        <div className="d-flex align-items-center gap-2">
          <select
            className="form-select w-auto"
            aria-label="Teklif para birimi"
            value={currency}
            disabled={pricing.locked && !products.length}
            onChange={(e) => update({ currency: e.target.value })}
          >
            {selectOptions(currencies)}
          </select>
          <button className="btn btn-soft-primary" onClick={() => setMode(mayRead(pb,'products')?'list':'manual')}>
            Ürün ekle
          </button>
        </div>
      </div>
      {products.map((p, i) => (
        <div className="quote-item" key={p.id || i}>
          <div className="quote-bar mb-2">
            <strong>
              {i + 1}. {p.product_name}
            </strong>
            <button
              className="btn btn-sm btn-soft-danger"
              aria-label={p.product_name + ' satırını kaldır'}
              onClick={() => setProducts(products.filter((_, j) => i !== j))}
            >
              <i className="ri-delete-bin-line" />
            </button>
          </div>
          <div className="row g-2 align-items-end">
            <label className="col-6 col-lg-2">
              Miktar
              <input
                className="form-control"
                type="number"
                step="any"
                min="0"
                value={p.quantity}
                onChange={(e) => change(i, { quantity: number(e.target.value) })}
              />
            </label>
            <label className="col-6 col-lg-2">
              Birim
              <select
                className="form-select"
                value={p.selectedStockType || 'Adet'}
                onChange={(e) => change(i, { selectedStockType: e.target.value })}
              >
                {selectOptions([...new Set([...units, p.selectedStockType].filter(Boolean))])}
              </select>
            </label>
            <label className="col-6 col-lg-3">
              Birim fiyat
              <input
                type="number"
                min="0"
                step="any"
                className="form-control"
                value={p.unitPrice}
                onChange={(e) => change(i, { unitPrice: number(e.target.value) })}
              />
            </label>
            <label className="col-6 col-lg-2">
              Para birimi
              <select
                className="form-select"
                value={normalize(p.currency)}
                disabled={!rates || p.unitPrice === ''}
                onChange={(e) => {
                  const target = e.target.value;
                  const price = convert(p.unitPrice, p.currency, target, rates);
                  if (price) change(i, { currency: target, unitPrice: price.toDecimalPlaces(6).toNumber() });
                }}
              >
                {selectOptions(currencies)}
              </select>
            </label>
            <div className="col-lg-3 text-end py-2">
              <strong>{money(lineAmount(p, p.currency, rates), p.currency)}</strong>
            </div>
          </div>
        </div>
      ))}
      {!products.length && (
        <p className="text-muted">
          {pricing.locked
            ? 'Bu teklifte ürün satırı bulunmuyor. Kayıtlı tutar gösteriliyor.'
            : 'Henüz ürün eklenmedi.'}
        </p>
      )}
      <div className="quote-bar mt-3 mb-0">
        <span>{pricing.locked ? 'Kayıtlı toplam' : 'Teklif toplamı'}</span>
        <strong className="fs-18">{money(pricing.totals[currency], currency)}</strong>
      </div>
      {currency !== 'TRY' && <div className="text-end text-muted">{money(pricing.totals.TRY)}</div>}
      {products.length > 0 && pricing.totals.TRY == null && (
        <div role="alert" className="text-danger mt-2">
          Miktarları, fiyatları ve döviz kurlarını kontrol edin.
        </div>
      )}
      <Modal isOpen={!!mode} size="lg" toggle={() => setMode('')}>
        <ModalHeader toggle={() => setMode('')} closeAriaLabel="Kapat">
          Ürün ekle
        </ModalHeader>
        <ModalBody>
          <div className="btn-group mb-3">
            {[
              ['list', 'Ürün listesi'],
              ['manual', 'Manuel giriş'],
            ].map(([key, title]) => (
              <button
                key={key}
                disabled={key==='list' && !mayRead(pb,'products')}
                className={'btn btn-' + (mode === key ? 'primary' : 'light')}
                onClick={() => setMode(key)}
              >
                {title}
              </button>
            ))}
          </div>
          {mode === 'list' ? (
            <>
              {mayWrite(pb,'products') && <button type="button" className="btn btn-soft-primary mb-3" disabled={!catalog || !!error} onClick={()=>setQuickName(search.trim())}>+ Yeni ürün kartı ekle</button>}
              <input
                type="search"
                className="form-control mb-2"
                placeholder="Ürün adı veya kodu ile ara…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {error ||
                (!catalog
                  ? 'Yükleniyor…'
                  : catalog
                      .filter((p) =>
                        (p.product_name + ' ' + p.product_code)
                          .toLocaleLowerCase('tr')
                          .includes(search.toLocaleLowerCase('tr')),
                      )
                      .map((p) => (
                        <div key={p.id} className="d-flex gap-2 align-items-center border-bottom py-2">
                          <span className="me-auto">
                            {p.product_name}
                            <small className="d-block text-muted">
                              {p.product_code} · Stok {p.stock_quantity}
                            </small>
                          </span>
                          <span>{money(p.sales_price_incl_vat, p.currency)}</span>
                          <button
                            className="btn btn-sm btn-soft-primary"
                            disabled={products.some((x) => x.id === p.id)}
                            onClick={() =>
                              add({
                                id: p.id,
                                product_name: p.product_name,
                                product_code: p.product_code,
                                quantity: 1,
                                selectedStockType: p.stock_type || 'Adet',
                                unitPrice: p.sales_price_incl_vat,
                                currency: normalize(p.currency),
                              })
                            }
                          >
                            Seç
                          </button>
                        </div>
                      )))}
            </>
          ) : (
            <form
              className="row g-3"
              onSubmit={(e) => {
                e.preventDefault();
                add({ ...manual, id: crypto.randomUUID() });
              }}
            >
              {[
                ['product_name', 'Ürün adı'],
                ['product_code', 'Ürün kodu'],
                ['quantity', 'Miktar'],
                ['unitPrice', 'Birim fiyat'],
                ['selectedStockType', 'Birim'],
                ['currency', 'Para birimi'],
                ['description', 'Açıklama'],
              ].map(([key, label]) => {
                const numeric = key === 'quantity' || key === 'unitPrice';
                const options = key === 'currency' ? currencies : key === 'selectedStockType' ? units : null;
                const props = {
                  value: manual[key],
                  onChange: (e) =>
                    setManual({ ...manual, [key]: numeric ? number(e.target.value) : e.target.value }),
                };
                return (
                  <label key={key} className={key === 'description' ? 'col-12' : 'col-sm-6'}>
                    {label}
                    {options ? (
                      <select className="form-select" {...props}>
                        {selectOptions(options)}
                      </select>
                    ) : (
                      <input
                        className="form-control"
                        type={numeric ? 'number' : 'text'}
                        step="any"
                        min={key === 'quantity' ? 0.000001 : 0}
                        required={numeric || key === 'product_name'}
                        {...props}
                      />
                    )}
                  </label>
                );
              })}
              <div className="text-end">
                <button className="btn btn-primary" disabled={!manual.product_name.trim()}>
                  Ürünü ekle
                </button>
              </div>
            </form>
          )}
        </ModalBody>
      </Modal>
      {quickName!==null && <QuickCreateDialog pb={pb} kind="products" initialName={quickName} options={(catalog || []).map(record=>({value:record.id,label:record.product_name,record}))} onClose={()=>setQuickName(null)} onSaved={record=>{setCatalog(old=>[...(old || []).filter(p=>p.id!==record.id),record]);setQuickName(null);if(products.some(p=>p.id===record.id)){setMode('');return;}add({id:record.id,product_name:record.product_name,product_code:record.product_code,quantity:1,selectedStockType:record.stock_type || 'Adet',unitPrice:record.sales_price_incl_vat,currency:normalize(record.currency)});}}/>}
    </section>
  );
}

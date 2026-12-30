import {mayWrite} from '../access';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePocketBase } from '../PocketBaseContext';
import { inventoryTotals } from '../domain/operations.mjs';
import { currencyCode, filterInventory, inventoryCSV, quantityText, stockState } from '../domain/inventory.mjs';
import { money } from './reform-Invoices/InvoiceDetail/quote.mjs';
import StockDialog from './inventory/StockDialog';
import ProductDrawer from './inventory/ProductDrawer';
import MovementHistory from './inventory/MovementHistory';
import './inventory/inventory.css';

const initialFilters = { search: '', status: 'all', category: '', supplier: '', currency: '', sort: 'critical' };
const statusNames = { healthy: 'Yeterli', low: 'Kritik', empty: 'Tükendi' };
const stamp = (value) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString('tr-TR') : '—';

function SelectPage({ checked, mixed, ...props }) {
  const ref = useRef();
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <input ref={ref} type="checkbox" className="form-check-input" checked={checked} {...props} />;
}

export default function Inventory() {
  const pb = usePocketBase();
  const canEdit=mayWrite(pb,'products');
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [attempt, setAttempt] = useState(0);
  const [updated, setUpdated] = useState(null);
  const [valueCurrency, setValueCurrency] = useState('TRY');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());
  const [stockDialog, setStockDialog] = useState(undefined);
  const [detail, setDetail] = useState(null);
  const [history, setHistory] = useState(false);
  const loadSequence = useRef(0);

  useEffect(() => {
    document.title = 'Envanter | Reform Panel';
    let active = true;
    const sequence = ++loadSequence.current;
    setLoading(true);
    pb.collection('products').getFullList({ expand: 'supplier,category_relation', sort: 'product_name' })
      .then((items) => {
        if (!active || sequence !== loadSequence.current) return;
        setRows(items); setError(''); setUpdated(new Date());
        setSelected((old) => new Set([...old].filter((id) => items.some((item) => item.id === id))));
      }).catch((e) => { if (active && sequence === loadSequence.current) setError(e.message); })
      .finally(() => { if (active && sequence === loadSequence.current) setLoading(false); });
    return () => { active = false; };
  }, [pb, attempt]);

  const all = rows || [];
  const filtered = useMemo(() => filterInventory(rows || [], filters), [rows, filters]);
  const categories = [...new Map(all.flatMap((row) => row.expand?.category_relation || []).map((row) => [row.id, row.brand_name])).entries()].sort((a,b) => a[1].localeCompare(b[1], 'tr'));
  const suppliers = [...new Map(all.filter((row) => row.expand?.supplier).map((row) => [row.supplier, row.expand.supplier.supplier_name])).entries()].sort((a,b) => a[1].localeCompare(b[1], 'tr'));
  const currencyOptions = [...new Set(['TRY', ...all.map((row) => currencyCode(row.currency))])].sort();
  const counts = { all: all.length, available: all.filter((row) => row.stock_quantity > 0).length,
    low: all.filter((row) => stockState(row) === 'low').length, empty: all.filter((row) => stockState(row) === 'empty').length };
  const totals = inventoryTotals(all);
  const valuation = Object.entries(totals).reduce((sum, [code, amount]) => sum + (currencyCode(code) === valueCurrency ? amount : 0), 0);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectedRows = filtered.filter((row) => selected.has(row.id));
  const pageSelected = visible.filter((row) => selected.has(row.id)).length;
  const hasFilters = !!(filters.search || filters.category || filters.supplier || filters.currency || filters.status !== 'all');
  function updateFilters(patch) { setFilters((old) => ({ ...old, ...patch })); setPage(1); setSelected(new Set()); }
  function selectOne(id) { setSelected((old) => { const next = new Set(old); next.has(id) ? next.delete(id) : next.add(id); return next; }); }
  function selectPage() { setSelected((old) => { const next = new Set(old); for (const row of visible) pageSelected === visible.length ? next.delete(row.id) : next.add(row.id); return next; }); }
  function saveProduct(product) { loadSequence.current++; setLoading(false); setRows((old) => old.map((row) => row.id === product.id ? { ...row, ...product } : row)); setUpdated(new Date()); }
  function exportRows() {
    const data = selectedRows.length ? selectedRows : filtered;
    const url = URL.createObjectURL(new Blob([inventoryCSV(data)], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url;
    link.download = `reform-envanter-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(`${data.length} ürün CSV olarak dışa aktarıldı.`);
  }
  return <div className="page-content inventory-page">
    <div className="inv-breadcrumb">Yönetim <i className="ri-arrow-right-s-line" aria-hidden="true" /> <span>Envanter</span></div>
    <header className="inv-page-header">
      <div><div className="inv-heading-line"><h1>Envanter</h1><span className="inv-live"><span /> Stok yönetimi</span></div><p>Ürünleri takip edin, stok hareketlerini yönetin.</p></div>
      <div className="inv-header-actions"><button className="btn inv-outline" onClick={exportRows} disabled={!filtered.length || loading}><i className="ri-download-2-line" aria-hidden="true" />CSV indir</button>
        <Link hidden={!canEdit} className="btn inv-outline" to="/reform-products/add"><i className="ri-add-line" aria-hidden="true" />Ürün ekle</Link>
        <button hidden={!canEdit} className="btn btn-primary" onClick={() => setStockDialog(null)} disabled={!all.length || loading}><i className="ri-exchange-line" aria-hidden="true" />Stok işlemi</button></div>
    </header>
    {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-link" onClick={() => setAttempt((n) => n + 1)}>Tekrar dene</button></div>}
    {notice && <div className="alert alert-success d-flex justify-content-between align-items-center" role="status">{notice}<button className="btn-close" aria-label="Bildirimi kapat" onClick={() => setNotice('')} /></div>}
    <section className="inv-metrics" aria-label="Envanter özeti">
      <button className="inv-metric" onClick={() => updateFilters({ status: 'all' })}><div><span className="inv-metric-icon"><i className="ri-stack-line" aria-hidden="true" /></span><span className="inv-metric-label">Ürün çeşidi</span></div><strong>{rows ? counts.all : '—'}</strong><small>Tüm envanter</small></button>
      <button className="inv-metric" onClick={() => updateFilters({ status: 'available' })}><div><span className="inv-metric-icon green"><i className="ri-checkbox-circle-line" aria-hidden="true" /></span><span className="inv-metric-label">Stokta bulunan</span></div><strong>{rows ? counts.available : '—'}</strong><small>Stok miktarı sıfırdan büyük ürün</small></button>
      <button className="inv-metric" onClick={() => updateFilters({ status: 'critical' })}><div><span className="inv-metric-icon amber"><i className="ri-alert-line" aria-hidden="true" /></span><span className="inv-metric-label">Takip gereken</span></div><strong>{rows ? counts.low + counts.empty : '—'}<span className="inv-metric-unit">ürün</span></strong><small>{counts.low} kritik · {counts.empty} tükenen</small></button>
      <div className="inv-metric inv-valuation"><div><span className="inv-metric-label">Stok alış değeri</span><select aria-label="Özet para birimi" value={valueCurrency} onChange={(e) => setValueCurrency(e.target.value)}>{currencyOptions.map((code) => <option key={code}>{code}</option>)}</select></div><strong>{rows ? money(valuation, valueCurrency) : '—'}</strong><small>Yalnızca {valueCurrency} · KDV hariç</small></div>
    </section>
    {!!(counts.low + counts.empty) && <div className="inv-attention"><span className="inv-attention-icon"><i className="ri-information-line" aria-hidden="true" /></span><p><strong>{counts.low + counts.empty} ürün için stok kontrolü gerekiyor.</strong><span>Kritik seviyedeki ve tükenen ürünleri gözden geçirin.</span></p><button onClick={() => updateFilters({ status: 'critical', category: '', supplier: '', currency: '', search: '' })}>Ürünleri göster <i className="ri-arrow-right-line" aria-hidden="true" /></button></div>}
    <section className="inv-panel" aria-label="Ürün envanteri">
      <div className="inv-panel-heading"><div><h2>Ürün listesi</h2><span>{rows ? `${all.length} kayıt` : 'Yükleniyor'}</span></div><button className="btn btn-sm inv-history-button" onClick={() => setHistory(true)}><i className="ri-history-line" aria-hidden="true" />Hareket geçmişi</button></div>
      <div className="inv-filter-toolbar"><div className="inv-search"><i className="ri-search-line" aria-hidden="true" /><input className="form-control" type="search" aria-label="Envanter ara" placeholder="Ürün adı, kod, tedarikçi veya konum ara…" value={filters.search} onChange={(e) => updateFilters({ search: e.target.value })} /></div>
        <select className="form-select" aria-label="Kategori filtresi" value={filters.category} onChange={(e) => updateFilters({ category: e.target.value })}><option value="">Tüm kategoriler</option>{categories.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select>
        <select className="form-select" aria-label="Tedarikçi filtresi" value={filters.supplier} onChange={(e) => updateFilters({ supplier: e.target.value })}><option value="">Tüm tedarikçiler</option>{suppliers.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select>
        <select className="form-select inv-currency-filter" aria-label="Para birimi filtresi" value={filters.currency} onChange={(e) => updateFilters({ currency: e.target.value })}><option value="">Tüm kurlar</option>{currencyOptions.map((code) => <option key={code}>{code}</option>)}</select>
      </div>
      <div className="inv-view-toolbar"><div className="inv-status-tabs" role="group" aria-label="Stok durumu">{[['all','Tümü',counts.all],['available','Stokta',counts.available],['low','Kritik',counts.low],['empty','Tükendi',counts.empty]].map(([value,label,count]) => <button key={value} aria-pressed={filters.status === value} className={filters.status === value ? 'active' : ''} onClick={() => updateFilters({ status: value })}>{label}<span>{count}</span></button>)}</div>
        <div className="inv-sort"><label htmlFor="inventory-sort">Sırala:</label><select id="inventory-sort" value={filters.sort} onChange={(e) => updateFilters({ sort: e.target.value })}><option value="critical">Önce kritik stok</option><option value="name">Ürün adı A–Z</option><option value="quantity">Stok: azdan çoğa</option><option value="-quantity">Stok: çoktan aza</option><option value="updated">Son güncellenen</option></select><button className="inv-icon-button" aria-label="Envanteri yenile" title="Envanteri yenile" disabled={loading} onClick={() => setAttempt((n) => n + 1)}><i className={'ri-refresh-line' + (loading ? ' inv-spinning' : '')} aria-hidden="true" /></button></div>
      </div>
      {(hasFilters || selectedRows.length > 0) && <div className="inv-active-filters"><span>{selectedRows.length ? `${selectedRows.length} ürün seçildi` : `${filtered.length} ürün eşleşiyor`}{filters.status === 'critical' && ' · Kritik ve tükenen stoklar'}</span><div>{!!selectedRows.length && <><button onClick={exportRows}>Seçilenleri indir</button><button onClick={() => setSelected(new Set())}>Seçimi temizle</button></>}{hasFilters && <button onClick={() => updateFilters(initialFilters)}>Filtreleri temizle</button>}</div></div>}
      <div className="inv-table-wrap"><table className="inv-table"><thead><tr>
        <th><SelectPage aria-label="Bu sayfadaki ürünleri seç" checked={!!visible.length && pageSelected === visible.length} mixed={pageSelected > 0 && pageSelected < visible.length} onChange={selectPage} disabled={!visible.length} /></th>
        <th>ÜRÜN</th><th>STOK DURUMU</th><th className="text-end">MİKTAR</th><th>KONUM / TEDARİKÇİ</th><th className="text-end">STOK DEĞERİ</th><th className="text-end">İŞLEM</th>
      </tr></thead><tbody>{visible.map((row) => {
        const state = stockState(row), category = row.expand?.category_relation?.map((item) => item.brand_name).join(', ');
        return <tr key={row.id} className={selected.has(row.id) ? 'selected' : ''}>
          <td><input className="form-check-input" type="checkbox" aria-label={`${row.product_name} seç`} checked={selected.has(row.id)} onChange={() => selectOne(row.id)} /></td>
          <td><button className="inv-product" onClick={() => setDetail(row)}><span className="inv-product-icon">{row.picture?.[0] ? <img src={pb.files.getUrl(row, row.picture[0])} alt="" /> : <i className="ri-archive-line" aria-hidden="true" />}</span><span><strong>{row.product_name || 'İsimsiz ürün'}</strong><small>{row.product_code || 'Kodsuz'}{category && ` · ${category}`}</small></span></button></td>
          <td><span className={'inv-status ' + state}><span />{statusNames[state]}</span><small className="inv-cell-note">{row.minimum_stock > 0 ? `Alt sınır: ${quantityText(row.minimum_stock)}` : 'Eşik tanımlanmamış'}</small></td>
          <td className="text-end"><strong className={'inv-quantity ' + (state === 'empty' ? 'negative' : '')}>{quantityText(row.stock_quantity)}</strong><small className="inv-cell-note">{row.stock_type || 'Birim belirtilmedi'}</small></td>
          <td><span className="inv-location">{row.storage_location ? <><i className="ri-map-pin-2-line" aria-hidden="true" />{row.storage_location}</> : 'Konum belirtilmedi'}</span><small className="inv-cell-note">{row.expand?.supplier?.supplier_name || 'Tedarikçi belirtilmedi'}</small></td>
          <td className="text-end"><strong className="inv-value">{money(row.stock_quantity * row.purchase_price_excl_vat, currencyCode(row.currency))}</strong><small className="inv-cell-note">Birim {money(row.purchase_price_excl_vat, currencyCode(row.currency))}</small></td>
          <td className="text-end"><div className="inv-row-actions"><button hidden={!canEdit} className="inv-icon-button" aria-label={`${row.product_name} stok işlemi`} title="Stok işlemi" onClick={() => setStockDialog(row)}><i className="ri-exchange-line" aria-hidden="true" /></button><button className="inv-icon-button" aria-label={`${row.product_name} detayları`} title="Detay ve hareketler" onClick={() => setDetail(row)}><i className="ri-arrow-right-s-line" aria-hidden="true" /></button></div><small className="inv-cell-note">{stamp(row.updated)}</small></td>
        </tr>;
      })}</tbody></table></div>
      {!rows && loading ? <div className="inv-empty" role="status"><span className="spinner-border spinner-border-sm" /><p>Envanter yükleniyor…</p></div> : !filtered.length && <div className="inv-empty"><i className="ri-inbox-2-line" aria-hidden="true" /><h3>{all.length ? 'Aramanıza uygun ürün yok' : 'Envanteriniz henüz boş'}</h3><p>{all.length ? 'Filtreleri değiştirerek veya temizleyerek tekrar deneyin.' : 'İlk ürününüzü ekleyerek stok takibine başlayın.'}</p>{all.length ? <button className="btn btn-outline-primary" onClick={() => updateFilters(initialFilters)}>Filtreleri temizle</button> : <Link className="btn btn-primary" to="/reform-products/add">İlk ürünü ekle</Link>}</div>}
      <div className="inv-pagination"><div><select aria-label="Sayfa başına ürün" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>{[10,25,50].map((n) => <option key={n} value={n}>{n} / sayfa</option>)}</select><span>{filtered.length ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)}` : '0'} / {filtered.length} ürün</span></div><div><button className="inv-icon-button" disabled={currentPage === 1} aria-label="Önceki sayfa" onClick={() => setPage(currentPage - 1)}><i className="ri-arrow-left-s-line" aria-hidden="true" /></button><span>Sayfa {currentPage} / {totalPages}</span><button className="inv-icon-button" disabled={currentPage >= totalPages} aria-label="Sonraki sayfa" onClick={() => setPage(currentPage + 1)}><i className="ri-arrow-right-s-line" aria-hidden="true" /></button></div></div>
    </section>
    <footer className="inv-page-footer"><span><i className="ri-information-line" aria-hidden="true" />Stok değerleri alış fiyatına göre, para birimleri ayrı tutularak hesaplanır.</span><span>{loading ? 'Yenileniyor…' : updated ? `Son yenileme ${updated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : ''}</span></footer>
    {canEdit && stockDialog !== undefined && <StockDialog product={stockDialog} products={all} close={() => setStockDialog(undefined)} saved={(product) => { saveProduct(product); setStockDialog(undefined); setNotice('Stok güncellendi ve hareket geçmişine kaydedildi.'); }} />}
    {detail && <ProductDrawer product={detail} close={() => setDetail(null)} saved={saveProduct} adjusted={(product) => { setDetail(null); setStockDialog(product); }} />}
    {history && <MovementHistory close={() => setHistory(false)} />}
  </div>;
}

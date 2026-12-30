import {mayWrite} from '../../../access';
import {isAdmin} from '../../../domain/access.mjs';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../../PocketBaseContext';
import { money, dateText } from '../InvoiceDetail/quote.mjs';

const actions = { archive: 'Arşivle', unarchive: 'Arşivden çıkar', trash: 'Sil', restore: 'Geri al' };
export default function InvoiceList() {
  const pb = usePocketBase();
  const admin=isAdmin(pb.authStore?.model),canEdit=mayWrite(pb,'invoices');
  const [rows, setRows] = useState(null);
  const [scope, setScope] = useState('active');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const activeScope = useRef(scope);
  const requestId = useRef(0);
  activeScope.current = scope;
  const load = useCallback(async () => {
    if (activeScope.current !== scope) return;
    const request = ++requestId.current;
    try {
      const items = await pb.collection('invoices').getFullList({ expand: 'customer', sort: '-updated', scope: scope === 'trash' ? 'trash' : undefined });
      if (request !== requestId.current || activeScope.current !== scope) return;
      const families = new Map();
      for (const row of items) {
        const root = row.original_invoice || row.id;
        const current = families.get(root);
        if (!current || row.version > current.version || (row.version === current.version && row.created > current.created)) families.set(root, row);
      }
      setRows([...families.values()]); setError('');
    } catch (e) { if (request === requestId.current && activeScope.current === scope) setError(e.message); }
  }, [pb, scope]);
  useEffect(() => { document.title = 'Teklifler | Reform Panel'; setRows(null); load(); }, [load]);
  const filtered = (rows || []).filter((row) => (scope === 'trash' || row.archived === (scope === 'archived')) &&
    [row.title,row.invoice_number,row.expand?.customer?.name].some((value) => value?.toLocaleLowerCase('tr').includes(search.trim().toLocaleLowerCase('tr'))));
  async function apply() {
    if (busy || !admin) return;
    setBusy(true); setError('');
    try {
      await pb.send(`/api/invoices/${pending.row.id}/${pending.action}`, { method: 'POST', body: {
        expectedUpdated: pending.row.updated, expectedLatestId: pending.row.id,
      } });
      setNotice(pending.action === 'trash' ? 'Teklifin tüm sürümleri çöp kutusuna taşındı. Çöp kutusundan geri alabilirsiniz.' : 'Teklifin tüm sürümleri güncellendi.');
      setPending(null); await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  const feedback = error && <p role="alert" className="alert alert-danger">{error}</p>;
  return <div className="page-content">
    <div className="d-flex justify-content-between align-items-center mb-3"><h1 className="h3">Teklifler</h1><Link hidden={!canEdit} className="btn btn-primary" to="/reform-invoices/detail">Yeni teklif</Link></div>
    {!pending && feedback}{notice && <p role="status" className="alert alert-success">{notice}</p>}
    <div className="card card-body"><div className="d-flex gap-3 flex-wrap mb-3">
      <input className="form-control" style={{ maxWidth: 350 }} aria-label="Teklif ara" placeholder="Teklif no, başlık veya müşteri ara" value={search} onChange={(e) => setSearch(e.target.value)} />
      <select className="form-select w-auto" aria-label="Teklif görünümü" value={scope} onChange={(e) => setScope(e.target.value)}><option value="active">Aktif teklifler</option><option value="archived">Arşiv</option>{admin && <option value="trash">Çöp kutusu</option>}</select>
      <button className="btn btn-light" onClick={load}>Yenile</button>
    </div><div className="table-responsive"><table className="table align-middle"><thead><tr><th>Teklif no</th><th>Başlık / müşteri</th><th>Tutar</th><th>Durum / ödeme</th><th>Sürüm</th><th>Tarih</th><th>İşlem</th></tr></thead>
      <tbody>{filtered.map((row) => <tr key={row.id}><td>{scope === 'trash' ? row.invoice_number : <Link to={'/reform-invoices/view/' + row.id}>{row.invoice_number}</Link>}</td>
        <td>{row.title}<small className="d-block text-muted">{row.expand?.customer?.name || '—'}</small></td><td>{money(row.amount_try)}</td><td>{row.status}<small className="d-block">{row.payment_status}</small></td><td>V{row.version}</td><td>{dateText(row.invoice_date)}</td>
        <td><div className="d-flex flex-wrap gap-2">{scope !== 'trash' && <Link className="btn btn-sm btn-light" to={'/reform-invoices/view/' + row.id}>Detay / geçmiş</Link>}
          {admin && (scope === 'trash' ? ['restore'] : scope === 'archived' ? ['unarchive','trash'] : ['archive','trash']).map((action) =>
            <button key={action} className={'btn btn-sm ' + (action === 'trash' ? 'btn-outline-danger' : 'btn-outline-primary')} onClick={() => { setError(''); setPending({ row, action }); }}>{actions[action]}</button>)}</div></td>
      </tr>)}</tbody></table></div>{rows === null ? <p role="status">Teklifler yükleniyor…</p> : !filtered.length && <p>Bu görünümde teklif bulunamadı.</p>}</div>
    <Modal isOpen={!!pending} toggle={busy ? undefined : () => setPending(null)}><ModalHeader>{pending && actions[pending.action]}</ModalHeader><ModalBody>
      <p>{pending?.row.invoice_number} numaralı teklifin <strong>tüm sürümleri</strong> için işlem yapılacak.</p>
      {pending?.action === 'trash' && <p>Teklif çöp kutusuna taşınacak. Kayıtlar ve sürüm geçmişi korunacak; daha sonra geri alabilirsiniz.</p>}
      {pending?.action === 'archive' && <p>Arşivdeki teklif, arşivden çıkarılana kadar düzenlenemez.</p>}{feedback}
    </ModalBody><ModalFooter><button className="btn btn-light" disabled={busy} onClick={() => setPending(null)}>Vazgeç</button><button className="btn btn-primary" disabled={busy} onClick={apply}>{pending && actions[pending.action]}</button></ModalFooter></Modal>
  </div>;
}

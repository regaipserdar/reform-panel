import React, { useEffect, useState } from 'react';
import { Modal, ModalBody, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../PocketBaseContext';
import { movementNames, quantityText } from '../../domain/inventory.mjs';

export function MovementList({ productId }) {
  const pb = usePocketBase();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null); setError('');
    pb.send(productId ? `/api/inventory/${productId}/movements` : '/api/inventory/movements', { query: { page, perPage: 12 } })
      .then((result) => { if (active) setData(result); }).catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [pb, productId, page, attempt]);
  if (error) return <p role="alert" className="alert alert-danger">{error} <button className="btn btn-link" onClick={() => setAttempt((n) => n + 1)}>Tekrar dene</button></p>;
  if (!data) return <p role="status" className="p-4 text-center text-muted">Hareketler yükleniyor…</p>;
  if (!data.items.length) return <div className="inv-empty"><i className="ri-history-line" aria-hidden="true" /><h3>Henüz stok hareketi yok</h3><p>Bu özellik eklendikten sonraki giriş, çıkış ve sayımlar burada görünecek.</p></div>;
  return <><ol className="inv-timeline">{data.items.map((row) => <li key={row.id}>
    <span className={'inv-movement-icon ' + row.kind}><i className={row.delta >= 0 ? 'ri-arrow-down-line' : 'ri-arrow-up-line'} aria-hidden="true" /></span>
    <div className="inv-movement-copy"><div className="inv-movement-title"><strong>{movementNames[row.kind]}</strong><b className={row.delta >= 0 ? 'positive' : 'negative'}>{row.delta > 0 ? '+' : ''}{quantityText(row.delta)} {row.stock_type}</b></div>
      {!productId && <p className="fw-semibold">{row.product_name} <small className="text-muted">{row.product_code}</small></p>}
      <p>{row.reason}</p><small>{row.actor_name} · {new Date(row.created).toLocaleString('tr-TR')}</small>
      <span className="inv-balance">{quantityText(row.before_quantity)} → {quantityText(row.after_quantity)} {row.stock_type}</span>
    </div>
  </li>)}</ol><div className="inv-pagination"><span>{data.totalItems} hareket · Sayfa {page} / {data.totalPages}</span><div><button className="btn btn-sm btn-light" disabled={page === 1} onClick={() => setPage((n) => n - 1)}>Önceki</button><button className="btn btn-sm btn-light ms-2" disabled={page >= data.totalPages} onClick={() => setPage((n) => n + 1)}>Sonraki</button></div></div></>;
}
export default function MovementHistory({ close }) {
  return <Modal isOpen centered size="lg" toggle={close} className="inventory-dialog"><ModalHeader toggle={close}>Stok hareketleri</ModalHeader><ModalBody><MovementList /></ModalBody></Modal>;
}

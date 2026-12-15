import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from 'reactstrap';
import './dashboard.css';

const statuses = {
  Taslak: ['draft', 'ri-draft-line'],
  Onaylandı: ['approved', 'ri-checkbox-circle-line'],
  Beklemede: ['pending', 'ri-time-line'],
  Reddedildi: ['cancelled', 'ri-close-circle-line'],
  'İptal Edildi': ['cancelled', 'ri-close-circle-line'],
  Revize: ['draft', 'ri-edit-2-line']
};

function QuoteRow({ item }) {
  const [tone, icon] = statuses[item.status] || ['neutral', 'ri-file-list-3-line'];
  const amount = new Intl.NumberFormat('tr-TR', {
    style: 'currency', currency: item.currency, minimumFractionDigits: 2
  }).format(item.amount);
  return (
    <li className={'quote-row quote-' + tone}>
      <span className="quote-icon"><i aria-hidden="true" className={icon} /></span>
      <div className="quote-body">
        <div className="quote-title">
          <h5>{item.title}</h5>
          <span className="quote-state">{item.status || 'Durum belirtilmedi'}</span>
        </div>
        <div className="quote-customer">
          {item.customerName || 'Müşteri belirtilmedi'} <span aria-hidden="true">·</span> <strong>{amount}</strong>
        </div>
        {item.version_note && <p className="mb-1">{item.version_note}</p>}
        <div className="quote-meta">
          {item.invoice_number && <span>{item.invoice_number}</span>}
          <span>Sürüm {item.version || 1}</span>
          <span><i className="ri-user-line me-1" aria-hidden="true" />{item.user}</span>
        </div>
      </div>
      <div className="quote-actions">
        {item.created_raw && <time dateTime={item.created_raw}>{item.created}</time>}
        <Link to={'/reform-invoices/detail/' + item.id} aria-label={item.title + ' teklifini incele'}>
          İncele <i className="ri-arrow-right-line" aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

export default function QuoteUpdates({ items, refresh }) {
  const [pending, setPending] = useState(false);
  async function reload() {
    setPending(true);
    try { await refresh(); } finally { setPending(false); }
  }
  return (
    <Card className="quote-updates">
      <div className="quote-heading">
        <h4>Son teklifler</h4>
        <button type="button" onClick={reload} disabled={pending}>
          <i className="ri-refresh-line" aria-hidden="true" /> {pending ? 'Yenileniyor…' : 'Yenile'}
        </button>
      </div>
      {items.length > 0 ? (
        <ul className="quote-list" aria-busy={pending}>
          {items.map(item => <QuoteRow key={item.id} item={item} />)}
        </ul>
      ) : <p className="text-center text-muted my-4">Henüz güncellenen teklif yok.</p>}
      <Link className="agenda-link" to="/reform-invoices/list">Tüm teklifleri gör <i className="ri-arrow-right-line" /></Link>
    </Card>
  );
}

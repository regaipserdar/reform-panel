import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'reactstrap';
import { usePocketBase } from '../../../PocketBaseContext';
import GetProducts from './GetProducts';
import GetCustomerInfo from './GetCustomerInfo';
import GetAndSelectNotes from './GetAndSelectNotes';
import { loadRates } from './currencyUtils';
import {
  openQuote,
  quoteTotals,
  serializeQuote,
  revision,
  historyFor,
  money,
  dateText,
  lineAmount,
} from './quote.mjs';
import './quote.css';

const statuses = ['Taslak', 'Beklemede', 'Onaylandı', 'Reddedildi', 'Revize', 'İptal Edildi'];
const payments = ['Beklemede', 'Ödendi', 'İptal Edildi'];
const invoicePath = '/reform-invoices/';
const options = (values) => values.map((v) => <option key={v}>{v}</option>);

export default function InvoiceDetail({ readOnly = false }) {
  const { id } = useParams();
  return <Editor key={id || 'new'} id={id} readOnly={readOnly} />;
}

function Editor({ id, readOnly }) {
  const pb = usePocketBase();
  const navigate = useNavigate();
  const [row, setRow] = useState(null);
  const [draft, setDraft] = useState(() => (id ? null : openQuote()));
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [rateError, setRateError] = useState('');
  const [loadingRate, setLoadingRate] = useState(false);
  const [busy, setBusy] = useState(false);
  const guard = useRef(false);
  const [mail, setMail] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [note, setNote] = useState('');
  const [proposed, setProposed] = useState(null);

  async function refreshHistory(record) {
    try {
      setHistory(await historyFor(pb, record));
      setHistoryError('');
    } catch (e) {
      setHistoryError(e.message);
    }
  }
  useEffect(() => {
    let active = true;
    document.title = (id ? 'Teklif detayı' : 'Yeni teklif') + ' | Reform Panel';
    setLoadError('');
    if (id) {
      pb.collection('invoices')
        .getOne(id, { expand: 'customer,selected_contacts' })
        .then((data) => {
          if (!active) return;
          setDraft(openQuote(data));
          setRow(data);
          refreshHistory(data);
        })
        .catch((e) => {
          if (active) setLoadError(e.message);
        });
    } else {
      setLoadingRate(true);
      loadRates(pb)
        .then((rates) => {
          if (active) setDraft((old) => ({ ...old, rates }));
        })
        .catch(() => {
          if (active) setRateError('Kur bülteni alınamadı. TL ile çalışabilir veya tekrar deneyebilirsiniz.');
        })
        .finally(() => {
          if (active) setLoadingRate(false);
        });
    }
    return () => {
      active = false;
    };
  }, [id, pb, attempt]);

  if (loadError)
    return (
      <div role="alert" className="alert alert-danger">
        {loadError}{' '}
        <button className="btn btn-link" onClick={() => setAttempt((n) => n + 1)}>
          Tekrar dene
        </button>
      </div>
    );
  if (!draft) return <p role="status">Teklif yükleniyor…</p>;
  const pricing = quoteTotals(draft, row);
  const update = (patch) => {
    setDraft((old) => ({ ...old, ...patch }));
    setNotice('');
    setError('');
  };
  const rates = draft.rates;
  const amount = pricing.totals[draft.currency];
  const bulletin = rates?.bulletinNo || row?.exchange_rate_bulletin_no;
  const archived = !draft.products.length && pricing.locked;
  const changeStatus = (status) => {
    if (!row) {
      update({ status });
      return;
    }
    if (status !== draft.status) {
      setNote('Durum değişikliği: ' + draft.status + ' → ' + status);
      setPending(status);
      setError('');
      setNotice('');
    }
  };
  const closeRevision = () => {
    if (!guard.current) {
      setPending(null);
      setNote('');
      setError('');
    }
  };
  async function save(asVersion = false) {
    if (guard.current || loadingRate) return;
    guard.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const next = asVersion ? { ...draft, status: pending } : draft;
      let data = serializeQuote(next, row);
      if (asVersion) data = revision(row, data, await historyFor(pb, row), note, pb.authStore.model.id);
      const collection = pb.collection('invoices');
      const saved = asVersion || !row ? await collection.create(data) : await collection.update(row.id, data);
      if (saved.id !== id) {
        navigate(invoicePath + 'detail/' + saved.id, { replace: !asVersion });
        return;
      }
      saved.expand = { customer: draft.customer, selected_contacts: draft.customer.selectedContacts };
      setRow(saved);
      setDraft(openQuote(saved));
      setNotice('Teklif kaydedildi.');
      refreshHistory(saved);
    } catch (e) {
      setError(e.message);
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  async function refreshRates() {
    setLoadingRate(true);
    setRateError('');
    setNotice('');
    try {
      const fresh = await loadRates(pb);
      if (row) setProposed(fresh);
      else update({ rates: fresh });
    } catch {
      setRateError('Kur bülteni alınamadı. Mevcut tutarlar korunuyor.');
    } finally {
      setLoadingRate(false);
    }
  }
  async function download() {
    setError('');
    setBusy(true);
    try {
      serializeQuote(draft, row);
      const { generatePDF } = await import('./ExportPDF');
      await generatePDF(draft, pricing, bulletin);
    } catch (e) {
      setError('PDF hazırlanamadı. ' + e.message);
    } finally {
      setBusy(false);
    }
  }
  const controls = (
    <div className="d-flex flex-wrap gap-2">
      {readOnly ? (
        <Link to={invoicePath + 'detail/' + id} className="btn btn-primary">
          Düzenle
        </Link>
      ) : (
        <>
          {row && (
            <button
              className="btn btn-outline-primary"
              disabled={busy || loadingRate || row.status === 'İptal Edildi'}
              onClick={() => {
                setPending(draft.status || 'Taslak');
                setNote('');
                setError('');
              }}
            >
              Yeni sürüm
            </button>
          )}
          <button className="btn btn-primary" disabled={busy || loadingRate} onClick={() => save()}>
            Kaydet
          </button>
        </>
      )}
      <button className="btn btn-light" disabled={busy} onClick={download}>
        <i className="ri-file-pdf-line me-1" />
        PDF indir
      </button>
      <button
        className="btn btn-light"
        disabled={busy}
        onClick={() => {
          try {
            serializeQuote(draft, row);
          } catch (e) {
            setError(e.message);
            return;
          }
          setError('');
          setRecipient(draft.customer?.selectedContacts.find((c) => c.email)?.email || '');
          setMail(true);
        }}
      >
        E-posta hazırla
      </button>
    </div>
  );
  const feedback = error ? (
    <p role="alert" className="alert alert-danger">
      {error}
    </p>
  ) : notice ? (
    <p role="status" className="alert alert-success">
      {notice}
    </p>
  ) : null;
  const mailUrl =
    'mailto:' +
    encodeURIComponent(recipient) +
    '?subject=' +
    encodeURIComponent(draft.invoice_number + ' · ' + draft.title) +
    '&body=' +
    encodeURIComponent(
      'Merhaba,\n\n' +
        draft.title +
        ' için hazırladığımız ' +
        draft.invoice_number +
        ' numaralı teklifin toplamı ' +
        money(amount, draft.currency) +
        '.\n\nSaygılarımızla,\nReform Yangın ve Yapı Teknolojileri',
    );
  return (
    <div className="page-content quote-editor">
      <div className="quote-bar quote-actions-bar mb-3">
        <div>
          <Link className="text-muted" to={invoicePath + 'list'}>
            ‹ Teklifler
          </Link>
          <h1 className="h3 mt-2">
            {id ? draft.invoice_number : 'Yeni teklif'}{' '}
            {row && <small className="text-muted fs-14">Sürüm {row.version}</small>}
          </h1>
        </div>
        {controls}
      </div>
      {!mail && !pending && feedback}
      {readOnly ? (
        <Preview draft={draft} pricing={pricing} />
      ) : (
        <fieldset disabled={busy}>
          <section className="card card-body">
            <div className="row g-3">
              <label className="col-md-8">
                Teklif başlığı
                <input
                  className="form-control"
                  value={draft.title}
                  placeholder="İşin adını girin"
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label className="col-md-4">
                Teklif no
                <input className="form-control" readOnly value={draft.invoice_number} />
              </label>
              {[
                ['invoice_date', 'Teklif tarihi'],
                ['valid_until', 'Geçerlilik tarihi'],
                ['due_date', 'Son ödeme tarihi'],
              ].map(([key, title]) => (
                <label key={key} className="col-md-4">
                  {title}
                  <input
                    type="date"
                    className="form-control"
                    value={draft[key]}
                    onChange={(e) => update({ [key]: e.target.value })}
                  />
                </label>
              ))}
              <label className="col-md-6">
                Teklif durumu
                <select
                  className="form-select"
                  value={draft.status}
                  onChange={(e) => changeStatus(e.target.value)}
                >
                  <option value="" disabled>
                    Belirtilmedi
                  </option>
                  {options(statuses)}
                </select>
              </label>
              <label className="col-md-6">
                Ödeme durumu
                <select
                  className="form-select"
                  value={draft.payment_status}
                  onChange={(e) => update({ payment_status: e.target.value })}
                >
                  <option value="">Belirtilmedi</option>
                  {options(payments)}
                </select>
              </label>
            </div>
          </section>
          <GetCustomerInfo value={draft.customer} onChange={(customer) => update({ customer })} />
          <GetProducts draft={draft} update={update} pricing={pricing} />
          <section className="card card-body">
            <div className="quote-bar">
              <h4>Döviz kurları</h4>
              <button
                className="btn btn-soft-primary"
                disabled={loadingRate || archived}
                onClick={refreshRates}
              >
                {loadingRate ? 'Kurlar yükleniyor…' : 'Kurları güncelle'}
              </button>
            </div>
            {rateError && (
              <p role="alert" className="text-danger">
                {rateError}
              </p>
            )}
            {bulletin && (
              <p className="text-muted">
                Bülten {bulletin} · {dateText(rates?.date || row?.exchange_rate_date)}
              </p>
            )}
            {rates ? (
              <div className="row g-2">
                {Object.entries(rates.currencies).map(([code, rate]) => (
                  <div key={code} className="col-md-4">
                    <strong>{code} / TRY</strong>
                    <br />
                    Alış {rate.forexBuying.toLocaleString('tr-TR', { minimumFractionDigits: 4 })} · Satış{' '}
                    {rate.forexSelling.toLocaleString('tr-TR', { minimumFractionDigits: 4 })}
                  </div>
                ))}
              </div>
            ) : (
              row && (
                <span className="text-muted">
                  Bu kayıtta ayrı kur değerleri yok. Döviz dönüşümü için yeni bülten seçin.
                </span>
              )
            )}
          </section>
          <GetAndSelectNotes value={draft.notes} onChange={(notes) => update({ notes })} />
        </fieldset>
      )}
      {row && (
        <section className="card card-body">
          <div className="quote-bar">
            <h4>Sürüm geçmişi</h4>
            <button className="btn btn-light" onClick={() => refreshHistory(row)}>
              Yenile
            </button>
          </div>
          {historyError && <div role="alert">{historyError}</div>}
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Sürüm</th>
                  <th>Teklif no</th>
                  <th>Durum</th>
                  <th>Sürüm notu</th>
                  <th>Teklif tarihi</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>V{item.version}</td>
                    <td>
                      <Link to={invoicePath + 'view/' + item.id}>{item.invoice_number}</Link>
                    </td>
                    <td>{item.status || '—'}</td>
                    <td>{item.version_note || '—'}</td>
                    <td>{dateText(item.invoice_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <Modal isOpen={pending !== null} toggle={closeRevision}>
        <ModalHeader toggle={closeRevision} closeAriaLabel="Kapat">
          Yeni sürüm oluştur
        </ModalHeader>
        <ModalBody>
          <p>Mevcut sürüm korunacak. Ekrandaki değişiklikler yeni sürüme kaydedilecek.</p>
          <label className="w-100 mb-3">
            Yeni durum
            <select
              className="form-select"
              value={pending || ''}
              onChange={(e) => {
                if (note === 'Durum değişikliği: ' + draft.status + ' → ' + pending)
                  setNote('Durum değişikliği: ' + draft.status + ' → ' + e.target.value);
                setPending(e.target.value);
              }}
            >
              {options(statuses)}
            </select>
          </label>
          <label className="w-100">
            Sürüm notu
            <textarea
              className="form-control"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {error && feedback}
        </ModalBody>
        <ModalFooter>
          <button className="btn btn-light" disabled={busy} onClick={closeRevision}>
            İptal
          </button>
          <button
            className="btn btn-primary"
            disabled={!pending || busy || loadingRate || !note.trim()}
            onClick={() => save(true)}
          >
            Sürüm oluştur
          </button>
        </ModalFooter>
      </Modal>
      <Modal isOpen={!!proposed} toggle={() => setProposed(null)}>
        <ModalHeader>Yeni kurları uygula</ModalHeader>
        {proposed && (
          <ModalBody>
            <p>
              {dateText(proposed.date)} tarihli {proposed.bulletinNo} bülteniyle teklif yeniden hesaplanacak.
            </p>
            {Array.from(new Set([draft.currency, 'TRY'])).map((c) => (
              <p key={c}>
                {money(pricing.totals[c], c)} →{' '}
                <strong>{money(quoteTotals({ ...draft, rates: proposed }, null).totals[c], c)}</strong>
              </p>
            ))}
          </ModalBody>
        )}
        <ModalFooter>
          <button className="btn btn-light" onClick={() => setProposed(null)}>
            İptal
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              update({ rates: proposed });
              setProposed(null);
            }}
          >
            Uygula
          </button>
        </ModalFooter>
      </Modal>
      <Modal isOpen={mail} toggle={() => setMail(false)}>
        <ModalHeader toggle={() => setMail(false)} closeAriaLabel="Kapat">
          E-posta hazırla
        </ModalHeader>
        <ModalBody>
          <label className="w-100">
            Alıcı
            <input
              type="email"
              className="form-control"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
          </label>
          <p className="my-3">
            {draft.invoice_number} · {draft.title} · {money(amount, draft.currency)}
          </p>
          <p>
            PDF’yi indirin ve e-posta uygulamanızda açılan taslağa ekleyin. Göndermeden önce alıcıyı ve eki
            kontrol edin.
          </p>
          {error && feedback}
        </ModalBody>
        <ModalFooter>
          <button className="btn btn-light" disabled={busy} onClick={download}>
            PDF indir
          </button>
          <a className="btn btn-primary" href={mailUrl}>
            Taslağı aç
          </a>
        </ModalFooter>
      </Modal>
    </div>
  );
}

function Preview({ draft: d, pricing }) {
  const customer = d.customer;
  return (
    <section className="card card-body">
      <div className="quote-bar">
        <h4>{d.title}</h4>
        <strong>{d.status}</strong>
      </div>
      <p>
        {customer?.name} · {customer?.customer_address}
      </p>
      <p>{customer?.selectedContacts.map((p) => [p.name, p.surname].filter(Boolean).join(' ')).join(', ')}</p>
      {customer?.showAdditionalNotes && <p>{customer.additionalNotes}</p>}
      <p>
        Teklif tarihi {dateText(d.invoice_date)} · Geçerlilik {dateText(d.valid_until)} · Son ödeme{' '}
        {dateText(d.due_date)} · {d.payment_status}
      </p>
      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Ürün</th>
              <th>Miktar</th>
              <th>Birim fiyat</th>
              <th>Tutar</th>
            </tr>
          </thead>
          <tbody>
            {d.products.map((p, i) => (
              <tr key={i}>
                <td>{p.product_name}</td>
                <td>
                  {p.quantity} {p.selectedStockType}
                </td>
                <td>{money(p.unitPrice, p.currency)}</td>
                <td>{money(lineAmount(p, p.currency, d.rates), p.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h4 className="text-end mb-4">Toplam {money(pricing.totals[d.currency], d.currency)}</h4>
      {d.notes.map((n, i) => (
        <p key={i}>
          <strong>{n.category}</strong> · {n.text}
        </p>
      ))}
    </section>
  );
}

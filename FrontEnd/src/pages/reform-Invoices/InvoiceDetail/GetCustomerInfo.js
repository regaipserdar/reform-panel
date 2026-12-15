import React, { useEffect, useState } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter } from 'reactstrap';
import { usePocketBase } from '../../../PocketBaseContext';

export default function GetCustomerInfo({ value, onChange }) {
  const pb = usePocketBase();
  const [list, setList] = useState(null);
  const [mode, setMode] = useState('');
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  function close() {
    setMode('');
    setSearch('');
    setPending(null);
  }
  useEffect(() => {
    if (!mode) return;
    let active = true;
    setError('');
    pb.collection('customers')
      .getFullList({ expand: 'customer_contact', sort: 'name' })
      .then((rows) => {
        if (active) setList(rows);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [pb, mode]);
  const people = (pending && list?.find((c) => c.id === pending.id)?.expand?.customer_contact) || [];
  const matches = (s) => s.toLocaleLowerCase('tr').includes(search.trim().toLocaleLowerCase('tr'));
  const fullName = (p) => [p.name, p.surname].filter(Boolean).join(' ');
  return (
    <section className="card card-body">
      <div className="quote-bar">
        <h4>Müşteri bilgileri</h4>
        <button className="btn btn-soft-primary" onClick={() => setMode('company')}>
          Müşteri seç
        </button>
      </div>
      {value ? (
        <>
          <div className="row g-3">
            <div className="col-md-6">
              <strong>{value.name}</strong>
              <p className="mb-1">{value.customer_address}</p>
              <small className="text-muted">
                {value.tax_office} {value.tax_number || ''}
              </small>
            </div>
            <div className="col-md-6">
              <button
                className="btn btn-link p-0"
                onClick={() => {
                  setPending(value);
                  setMode('people');
                }}
              >
                İlgili kişileri seç
              </button>
              {value.selectedContacts.map((p) => (
                <div key={p.id}>
                  {fullName(p)} <small className="text-muted">{p.email || p.phone}</small>
                </div>
              ))}
            </div>
          </div>
          <label className="mt-3">
            <input
              type="checkbox"
              className="form-check-input me-2"
              checked={value.showAdditionalNotes}
              onChange={(e) => onChange({ ...value, showAdditionalNotes: e.target.checked })}
            />
            Müşteri notunu PDF’te göster
          </label>
          {(value.showAdditionalNotes || value.additionalNotes) && (
            <textarea
              aria-label="Müşteri notu"
              className="form-control mt-2"
              value={value.additionalNotes}
              onChange={(e) => onChange({ ...value, additionalNotes: e.target.value })}
            />
          )}
        </>
      ) : (
        <span className="text-muted">Henüz müşteri seçilmedi.</span>
      )}
      <Modal isOpen={!!mode} toggle={close} size="lg">
        <ModalHeader toggle={close} closeAriaLabel="Kapat">
          {pending ? 'İlgili kişiler · ' + pending.name : 'Müşteri seçimi'}
        </ModalHeader>
        <ModalBody>
          <input
            type="search"
            className="form-control mb-3"
            aria-label="Ara"
            placeholder={pending ? 'Kişi ara…' : 'Müşteri ara…'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {error ? (
            <div role="alert">{error}</div>
          ) : !list ? (
            'Yükleniyor…'
          ) : pending ? (
            !people.length ? (
              <p>Bu müşteri için kayıtlı kişi yok.</p>
            ) : (
              people
                .filter((p) => matches(fullName(p) + ' ' + p.email))
                .map((p) => (
                  <label key={p.id} className="d-block border-bottom py-3">
                    <input
                      type="checkbox"
                      className="form-check-input me-2"
                      checked={pending.selectedContacts.some((x) => x.id === p.id)}
                      onChange={(e) =>
                        setPending({
                          ...pending,
                          selectedContacts: e.target.checked
                            ? [...pending.selectedContacts, p]
                            : pending.selectedContacts.filter((x) => x.id !== p.id),
                        })
                      }
                    />
                    {fullName(p)} <small>{p.email || p.phone}</small>
                  </label>
                ))
            )
          ) : (
            list
              .filter((c) => matches(c.name + ' ' + c.tax_number))
              .map((c) => (
                <button
                  key={c.id}
                  className="d-block w-100 btn text-start border-bottom py-3"
                  onClick={() => {
                    setPending(
                      c.id === value?.id
                        ? value
                        : { ...c, selectedContacts: [], additionalNotes: '', showAdditionalNotes: false },
                    );
                    setSearch('');
                    setMode('people');
                  }}
                >
                  {c.name}
                  <i className="ri-arrow-right-s-line float-end" />
                </button>
              ))
          )}
        </ModalBody>
        <ModalFooter>
          <button className="btn btn-light" onClick={close}>
            İptal
          </button>
          {pending && (
            <button
              className="btn btn-primary"
              onClick={() => {
                onChange(pending);
                close();
              }}
            >
              Seçimi tamamla
            </button>
          )}
        </ModalFooter>
      </Modal>
    </section>
  );
}

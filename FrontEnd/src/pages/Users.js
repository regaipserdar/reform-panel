import React, { useEffect, useState } from 'react';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../PocketBaseContext';

const fields = [
  ['name', 'Ad soyad', 'text', 'name'],
  ['username', 'Kullanıcı adı', 'text', 'off'],
  ['email', 'E-posta', 'email', 'off'],
  ['password', 'Şifre', 'password', 'new-password'],
  ['passwordConfirm', 'Şifre tekrarı', 'password', 'new-password'],
];

function NewUser({ close, created }) {
  const pb = usePocketBase();
  const [role, setRole] = useState('viewer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const draft = Object.fromEntries(new FormData(event.currentTarget));
    if (draft.password !== draft.passwordConfirm) return setError('Şifreler eşleşmiyor.');
    setBusy(true);
    setError('');
    try {
      created(await pb.collection('users').create(draft));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal isOpen centered toggle={busy ? undefined : close} labelledBy="new-user-title">
      <ModalHeader id="new-user-title" toggle={busy ? undefined : close}>
        Yeni kullanıcı
      </ModalHeader>
      <form onSubmit={submit}>
        <ModalBody>
          {error && (
            <div role="alert" className="alert alert-danger">
              {error}
            </div>
          )}
          <div className="row g-3">
            {fields.map(([name, label, type, autoComplete]) => (
              <div className={name === 'email' ? 'col-12' : 'col-sm-6'} key={name}>
                <label className="form-label" htmlFor={'new-' + name}>
                  {label}
                </label>
                <input
                  required
                  className="form-control"
                  id={'new-' + name}
                  name={name}
                  type={type}
                  autoComplete={autoComplete}
                  minLength={type === 'password' ? 10 : name === 'username' ? 3 : 1}
                  maxLength={type === 'password' ? 72 : name === 'username' ? 48 : 200}
                />
              </div>
            ))}
          </div>
          <p className="form-text">Şifre en az 10 karakter olmalı.</p>
          <label className="form-label" htmlFor="new-role">
            Yetki
          </label>
          <select
            id="new-role"
            name="role"
            className="form-select"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="viewer">Kısıtlı kullanıcı</option>
            <option value="admin">Yönetici</option>
          </select>
          <div className="form-text">
            {role === 'admin'
              ? 'Tüm iş kayıtlarını ve kullanıcıları yönetebilir.'
              : 'Yalnızca kendi profilini görüntüleyebilir ve düzenleyebilir.'}
          </div>
        </ModalBody>
        <ModalFooter>
          <button type="button" className="btn btn-light" onClick={close} disabled={busy}>
            Vazgeç
          </button>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Oluşturuluyor…' : 'Kullanıcı oluştur'}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

export default function Users() {
  const pb = usePocketBase();
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    document.title = 'Kullanıcılar | Reform Panel';
    let active = true;
    setError('');
    pb.collection('users')
      .getList()
      .then(({ items }) => {
        if (active) setUsers(items);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [pb, attempt]);
  const rows = users?.filter((user) =>
    [user.name, user.username, user.email].some((s) =>
      s.toLocaleLowerCase('tr').includes(search.trim().toLocaleLowerCase('tr')),
    ),
  );
  function created(user) {
    setUsers((list) => [user, ...list]);
    setSearch('');
    setOpen(false);
    setNotice(user.name + ' için hesap oluşturuldu. Kullanıcı e-posta adresi ve şifresiyle giriş yapabilir.');
  }
  return (
    <div className="page-content">
      <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-4">
        <h1 className="h3 mb-0">Kullanıcılar</h1>
        <button
          className="btn btn-primary"
          disabled={!users}
          onClick={() => {
            setOpen(true);
            setNotice('');
          }}
        >
          <i className="ri-add-line me-1" aria-hidden="true" />
          Yeni kullanıcı
        </button>
      </div>
      {notice && (
        <p role="status" className="alert alert-success">
          {notice}
        </p>
      )}
      <div className="card">
        <div className="card-body">
          {error ? (
            <div role="alert">
              {error}{' '}
              <button className="btn btn-link" onClick={() => setAttempt((n) => n + 1)}>
                Tekrar dene
              </button>
            </div>
          ) : !users ? (
            <p role="status">Kullanıcılar yükleniyor…</p>
          ) : (
            <>
              <div className="records-tools">
                <div className="search-box">
                  <input
                    className="form-control"
                    type="search"
                    aria-label="Kullanıcı ara"
                    placeholder="Ad, kullanıcı adı veya e-posta ara…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <i className="ri-search-line search-icon" />
                </div>
                <span className="text-muted">{rows.length} kullanıcı</span>
              </div>
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Ad soyad</th>
                      <th>Kullanıcı adı</th>
                      <th>E-posta</th>
                      <th>Yetki</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((u) => (
                      <tr key={u.id}>
                        <td className="fw-semibold">
                          {u.name || '—'}
                          {u.id === pb.authStore.model.id && <small className="text-muted ms-2">(Siz)</small>}
                        </td>
                        <td>{u.username}</td>
                        <td>{u.email}</td>
                        <td>
                          <span
                            className={
                              'badge ' +
                              (u.role === 'admin'
                                ? 'bg-primary-subtle text-primary'
                                : 'bg-secondary-subtle text-secondary')
                            }
                          >
                            {u.role === 'admin' ? 'Yönetici' : 'Kısıtlı kullanıcı'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!rows.length && (
                  <p className="text-center text-muted mt-4">Aramanızla eşleşen kullanıcı bulunamadı.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {open && <NewUser close={() => setOpen(false)} created={created} />}
    </div>
  );
}

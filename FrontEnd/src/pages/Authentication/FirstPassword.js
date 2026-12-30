import {homePath} from '../../domain/access.mjs';
import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { usePocketBase } from '../../PocketBaseContext';

export default function FirstPassword() {
  const pb = usePocketBase();
  const user = pb.authStore.model;
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  useEffect(() => {
    document.title = 'Yeni şifre belirle | Reform Panel';
  }, []);
  if (!user) return <Navigate to="/login" replace />;
  if (!user.mustChangePassword) return <Navigate to="/reform-dashboard" replace />;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const { password, passwordConfirm } = Object.fromEntries(new FormData(event.currentTarget));
    if (password !== passwordConfirm) return setError('Şifreler eşleşmiyor.');
    if (password.length < 10 || new TextEncoder().encode(password).length > 72) {
      return setError('Şifre en az 10 karakter ve en fazla 72 bayt olmalı.');
    }
    setBusy(true);
    setError('');
    try {
      pb.authStore.model = await pb.send('/api/first-password', {
        method: 'POST',
        body: { password, passwordConfirm },
      });
      navigate(homePath(pb.authStore.model), { replace: true });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <main className="flex-grow-1 d-flex align-items-center justify-content-center p-3">
      <section className="card w-100 rounded-4 shadow-sm p-4 mb-0" style={{ maxWidth: 450 }}>
        <div className="text-primary mb-2 fw-semibold">Reform Panel · {user.username}</div>
        <h1 className="fs-20 fw-semibold">Yeni şifrenizi belirleyin</h1>
        <p className="text-muted">İlk girişte geçici şifrenizi değiştirmeniz gerekiyor. Yeni şifreniz en az 10 karakter olmalı.</p>
        <form onSubmit={submit} noValidate>
          {error && <div role="alert" className="alert alert-danger">{error}</div>}
          <input type="hidden" name="username" autoComplete="username" value={user.username} />
          {['password', 'passwordConfirm'].map((name) => (
            <div className="mb-3" key={name}>
              <label className="form-label" htmlFor={name}>
                {name === 'password' ? 'Yeni şifre' : 'Yeni şifre tekrarı'}
              </label>
              <input className="form-control py-2" required id={name} name={name}
                type={show ? 'text' : 'password'} autoComplete="new-password" minLength={10} maxLength={72} />
            </div>
          ))}
          <label className="d-flex align-items-center gap-2 mb-4">
            <input type="checkbox" className="form-check-input m-0" checked={show}
              onChange={(event) => setShow(event.target.checked)} />
            Şifreleri göster
          </label>
          <button type="submit" className="btn btn-primary w-100 py-2" disabled={busy}>
            {busy ? 'Kaydediliyor…' : 'Şifreyi kaydet ve devam et'}
          </button>
        </form>
        <Link to="/logout" className="text-center mt-3">Çıkış yap</Link>
      </section>
    </main>
  );
}

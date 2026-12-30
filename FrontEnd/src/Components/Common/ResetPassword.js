import React, { useState } from 'react';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../PocketBaseContext';

export default function ResetPassword({ user, close, saved }) {
  const pb = usePocketBase();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try { saved(await pb.send(`/api/admin/users/${user.id}/password`, { method: 'POST', body })); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return <Modal isOpen centered toggle={busy ? undefined : close}>
    <ModalHeader>Geçici şifre ata · {user.name}</ModalHeader>
    <form onSubmit={submit}><ModalBody>
      <p>Bu kullanıcının tüm oturumları kapanacak. Bir sonraki girişte yeni şifre belirlemesi gerekecek.</p>
      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      {['password','passwordConfirm'].map((name, i) => <label className="d-block mb-3" key={name}>{i ? 'Şifre tekrarı' : 'Geçici şifre'}
        <input className="form-control" type="password" name={name} required minLength={10} maxLength={72} autoComplete="new-password" /></label>)}
    </ModalBody><ModalFooter><button type="button" className="btn btn-light" disabled={busy} onClick={close}>Vazgeç</button>
      <button className="btn btn-primary" disabled={busy}>Geçici şifreyi kaydet</button></ModalFooter></form>
  </Modal>;
}

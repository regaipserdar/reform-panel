import React, { useCallback, useEffect, useState } from 'react';
import { usePocketBase } from '../PocketBaseContext';

const date = (n) => n ? new Date(n * 1000).toLocaleString('tr-TR') : '—';
export default function Sessions() {
  const pb = usePocketBase();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setRows((await pb.send('/api/admin/sessions')).items); setError(''); }
    catch (e) { setError(e.message); }
  }, [pb]);
  useEffect(() => {
    document.title = 'Oturumlar | Reform Panel';
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);
  async function revoke(row, all) {
    if (!window.confirm(all ? `${row.name}: tüm oturumlar kapatılsın mı?` : 'Bu oturum kapatılsın mı?')) return;
    setBusy(true);
    try {
      await pb.send(all ? `/api/admin/users/${row.user_id}/sessions` : `/api/admin/sessions/${row.id}`, { method: 'DELETE' });
      if (row.current || (all && row.user_id === pb.authStore.model.id)) {
        pb.authStore.model = null;
        window.location.assign('/login');
        return;
      }
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <div className="page-content">
    <div className="d-flex justify-content-between mb-3"><h1 className="h3">Kullanıcı oturumları</h1><button className="btn btn-light" onClick={load}>Yenile</button></div>
    <p className="text-muted">Süresi dolmamış oturumlar. Son etkinlik en fazla bir dakika arayla güncellenir.</p>
    {error && <p className="alert alert-danger" role="alert">{error}</p>}
    <div className="card card-body table-responsive"><table className="table align-middle"><thead><tr>
      <th>Kullanıcı</th><th>Cihaz / tarayıcı</th><th>IP</th><th>Giriş</th><th>Son etkinlik</th><th>Bitiş</th><th>İşlem</th>
    </tr></thead><tbody>{rows?.map((row) => <tr key={row.id}>
      <td>{row.name || row.username}{!!row.current && <span className="badge bg-success ms-2">Bu oturum</span>}<small className="d-block">{row.email}</small></td>
      <td style={{ maxWidth: 250, overflowWrap: 'anywhere' }}>{row.user_agent || 'Bilinmiyor'}</td><td>{row.ip || '—'}</td>
      <td>{date(row.created_at)}</td><td>{date(row.last_seen)}</td><td>{date(row.expires)}</td>
      <td><button className="btn btn-sm btn-outline-danger me-2" disabled={busy} onClick={() => revoke(row, false)}>Kapat</button>
        <button className="btn btn-sm btn-light" disabled={busy} onClick={() => revoke(row, true)}>Tümünü kapat</button></td>
    </tr>)}</tbody></table>{rows === null ? <p role="status">Yükleniyor…</p> : !rows.length && <p>Aktif oturum yok.</p>}</div>
  </div>;
}

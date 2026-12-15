import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePocketBase } from '../../PocketBaseContext';

export default function Logout() {
  const pb = usePocketBase();
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  useEffect(() => {
    pb.authStore.clear().then(() => {
      sessionStorage.removeItem('authUser');
      navigate('/login', {replace:true});
    }).catch(() => setError(true));
  }, [pb, navigate]);
  return <p role="status">{error ? 'Çıkış yapılamadı. Sayfayı yenileyin.' : 'Çıkış yapılıyor…'}</p>;
}

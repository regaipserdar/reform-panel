import React, { useContext, useEffect, useState } from 'react';
import { pb } from './panelApi';

export const PocketBaseContext = React.createContext(null);

export const PocketBaseProvider = ({ children }) => {
  const [state, setState] = useState('loading');
  useEffect(() => {
    pb.send('/api/session').then(({user}) => {
      pb.authStore.model = user;
      setState('ready');
    }).catch(() => setState('error'));
  }, []);
  if (state === 'loading') return <p role="status">Oturum kontrol ediliyor…</p>;
  if (state === 'error') return <p role="alert">Panel sunucusuna bağlanılamadı. Lütfen sayfayı yenileyin.</p>;
  return <PocketBaseContext.Provider value={pb}>{children}</PocketBaseContext.Provider>;
};

export const usePocketBase = () => {
  const context = useContext(PocketBaseContext);
  if (!context) throw new Error('Missing panel provider');
  return context;
};

export { pb };

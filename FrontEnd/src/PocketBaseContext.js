import React, { useContext, useEffect, useState, useMemo } from 'react';
import { pb, refreshSession } from './panelApi';

export const PocketBaseContext = React.createContext(null);

export const PocketBaseProvider = ({ children }) => {
  const [state, setState] = useState('loading');
  const [revision,setRevision]=useState(0);
  const context=useMemo(()=>({...pb}),[revision]);
  useEffect(()=>pb.authStore.subscribe(()=>setRevision(value=>value+1)),[]);
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState!=='hidden' && pb.authStore.isValid)refreshSession().catch(()=>{});};
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    const timer=setInterval(refresh,30000);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  useEffect(() => {
    pb.send('/api/session').then(({user}) => {
      pb.authStore.model = user;
      setState('ready');
    }).catch(() => setState('error'));
  }, []);
  if (state === 'loading') return <p role="status">Oturum kontrol ediliyor…</p>;
  if (state === 'error') return <p role="alert">Panel sunucusuna bağlanılamadı. Lütfen sayfayı yenileyin.</p>;
  return <PocketBaseContext.Provider value={context}>{children}</PocketBaseContext.Provider>;
};

export const usePocketBase = () => {
  const context = useContext(PocketBaseContext);
  if (!context) throw new Error('Missing panel provider');
  return context;
};

export { pb };

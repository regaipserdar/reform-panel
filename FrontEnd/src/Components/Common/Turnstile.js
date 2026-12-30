import React, { useEffect, useRef, useState } from 'react';

let loading;
function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => { script.remove(); loading = null; reject(Error('Güvenlik doğrulaması yüklenemedi.')); };
    document.head.appendChild(script);
  });
  return loading;
}
export default function Turnstile({ siteKey, onToken, resetKey }) {
  const container = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true, widget;
    onToken(''); setError('');
    loadScript().then((api) => {
      if (!active) return;
      widget = api.render(container.current, { sitekey: siteKey, action: 'login', language: 'tr',
        callback: (token) => { setError(''); onToken(token); },
        'expired-callback': () => onToken(''),
        'error-callback': () => { onToken(''); setError('Doğrulama tamamlanamadı. Yeniden deneyin.'); },
      });
    }).catch((e) => { if (active) setError(e.message); });
    return () => { active = false; if (widget !== undefined) window.turnstile?.remove(widget); };
  }, [siteKey, onToken, resetKey]);
  return <div className="mb-3"><div ref={container} />{error && <p role="alert" className="text-danger">{error}</p>}</div>;
}

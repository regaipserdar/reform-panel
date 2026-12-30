import { check } from './common.js';

export function loginConfig(req, env) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(req.url).hostname);
  const configured = !!(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
  const required = configured || !local || !!(env.TURNSTILE_SITE_KEY || env.TURNSTILE_SECRET_KEY);
  return { required, siteKey: env.TURNSTILE_SITE_KEY || '', ready: !required || configured };
}

export async function verifyTurnstile(req, env, token, fetcher = fetch) {
  const config = loginConfig(req, env);
  check(config.ready, 503, 'Giriş doğrulaması yapılandırılmamış. Yöneticiye başvurun.');
  if (!config.required) return;
  check(typeof token === 'string' && token.length > 0 && token.length <= 2048,
    400, 'Lütfen güvenlik doğrulamasını tamamlayın.');
  let result;
  try {
    const response = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token,
        remoteip: req.headers.get('CF-Connecting-IP') || undefined }),
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) result = await response.json();
  } catch { /* The form remains closed when verification is unavailable. */ }
  check(result, 503, 'Güvenlik doğrulamasına ulaşılamadı. Tekrar deneyin.');
  check(result.success === true && result.action === 'login' && result.hostname === new URL(req.url).hostname,
    400, 'Güvenlik doğrulaması geçersiz veya süresi dolmuş. Tekrar deneyin.');
}

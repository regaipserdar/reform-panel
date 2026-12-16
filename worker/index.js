import { schema } from './schema.js';
import { HttpError, check, json } from './common.js';
import { login, logout, session, profile, listUsers, createUser, firstPassword } from './auth.js';
import { readRecords } from './query.js';
import { download, writeRecord } from './write.js';
import { currency, currencyTable } from './rates.js';

async function route(req, env) {
  const { pathname: path, searchParams } = new URL(req.url);
  const method = req.method;
  const db = env.DB;
  check(path.startsWith('/api/'), 404);
  if (method !== 'GET') check(req.headers.get('X-Reform-Request') === '1', 403);
  if (method === 'GET' && path === '/api/health') {
    await db.prepare('SELECT id FROM users LIMIT 1').first();
    await env.FILES.list({ limit: 1 });
    return json({ code: 200, message: 'Sistem çevrimiçi.' });
  }
  if (method === 'POST' && path === '/api/collections/users/auth-with-password') return login(req, db);
  if (method === 'POST' && path === '/api/logout') return logout(req, db);
  const user = await session(req, db);
  if (method === 'GET' && path === '/api/session') return json({ user });
  check(user, 401, 'Lütfen giriş yapın.');
  if (method === 'POST' && path === '/api/first-password') return firstPassword(req, db, user);
  check(!user.mustChangePassword, 403, 'Devam etmek için geçici şifrenizi değiştirin.');
  const self = path === '/api/collections/users/records/' + user.id;
  if (self && method === 'GET') return json(user);
  if (self && method === 'PATCH') return profile(req, db, user);
  check(user.role === 'admin', 403, 'Bu işlem için yetkiniz yok.');
  if (path === '/api/collections/users/records') {
    if (method === 'GET') return listUsers(db);
    if (method === 'POST') return createUser(req, db);
    check(false, 405);
  }
  const file = path.match(/^\/api\/files\/([\w-]+)\/([\w-]+)\/([^/]+)$/);
  if (file && method === 'GET') return download(env, user, file[1], file[2], decodeURIComponent(file[3]));
  if (method === 'GET' && path === '/api/custom/tcmb/rates') return currencyTable();
  const rate = path.match(/^\/api\/custom\/tcmb\/currency\/([a-zA-Z]{3})$/);
  if (rate && method === 'GET') return currency(rate[1], searchParams.get('full') === 'true');
  const match = path.match(/^\/api\/collections\/(\w+)\/records(?:\/([\w-]+))?$/);
  check(match && match[1] !== 'users' && Object.hasOwn(schema, match[1]), 404, 'Adres bulunamadı');
  const [, table, id] = match;
  if (method === 'GET') return json(await readRecords(db, table, id, searchParams));
  check(id ? ['PATCH', 'DELETE'].includes(method) : method === 'POST', 405);
  return writeRecord(req, env, table, id);
}

export default {
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      const code =
        e instanceof HttpError
          ? e.code
          : e instanceof URIError
            ? 400
            : e.message?.includes('UNIQUE constraint')
              ? 409
              : 500;
      const message =
        e instanceof HttpError ? e.message : code === 409 ? 'Bu değer zaten kayıtlı.' : 'İstek işlenemedi.';
      return Response.json({ code, message }, { status: code, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};

import { compare, hash, truncates } from 'bcryptjs';
import { check, json, readBody, record } from './common.js';

const TTL = 8 * 3600;
const now = () => Math.floor(Date.now() / 1000);
const digest = async (token) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('');
};

function cookie(req, token, lifetime = TTL) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return {
    'Set-Cookie':
      'reform_session=' +
      token +
      '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=' +
      (token ? lifetime : 0) +
      secure,
  };
}

async function currentDigest(req) {
  const token = req.headers.get('Cookie')?.match(/(?:^|;\s*)reform_session=([\da-f-]{72})(?:;|$)/)?.[1];
  return token && digest(token);
}

export async function session(req, db) {
  const key = await currentDigest(req);
  if (!key) return null;
  const row = await db
    .prepare(
      'SELECT users.* FROM users JOIN sessions ON users.id=sessions.user_id WHERE digest=? AND expires>?',
    )
    .bind(key, now())
    .first();
  return row ? record('users', row) : null;
}

export async function logout(req, db) {
  const key = await currentDigest(req);
  if (key) await db.prepare('DELETE FROM sessions WHERE digest=?').bind(key).run();
  return json({ ok: true }, cookie(req, ''));
}

export async function login(req, db) {
  const { identity, password } = await readBody(req);
  check(
    typeof identity === 'string' &&
      identity.trim() &&
      typeof password === 'string' &&
      password &&
      password.length <= 256,
  );
  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  const time = now();
  await db.batch([
    db.prepare('DELETE FROM login_attempts WHERE expires<=?').bind(time),
    db.prepare('DELETE FROM sessions WHERE expires<=?').bind(time),
  ]);
  const attempt = await db
    .prepare(
      'INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET attempts=attempts+1 RETURNING attempts',
    )
    .bind(ip, time + 300)
    .first();
  check(attempt.attempts <= 10, 429, 'Çok fazla deneme. Birkaç dakika sonra tekrar deneyin.');
  const row = await db
    .prepare(identity.includes('@')
      ? 'SELECT * FROM users WHERE email=? COLLATE NOCASE'
      : 'SELECT * FROM users WHERE username=? COLLATE NOCASE')
    .bind(identity.trim())
    .first();
  const valid = await compare(
    password,
    row?.password || '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  );
  check(valid && row, 401, 'Giriş bilgileri hatalı.');
  const token = crypto.randomUUID() + crypto.randomUUID();
  const lifetime = row.mustChangePassword ? 900 : TTL;
  // A concurrent password change must invalidate a login still comparing the old hash.
  const [, issued] = await db.batch([
    db.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ip),
    db.prepare('INSERT INTO sessions SELECT ?,id,? FROM users WHERE id=? AND password=?')
      .bind(await digest(token), time + lifetime, row.id, row.password),
  ]);
  check(issued.meta.changes === 1, 401, 'Lütfen yeniden giriş yapın.');
  return json(record('users', row), cookie(req, token, lifetime));
}

export async function firstPassword(req, db, user) {
  check(user.mustChangePassword, 403, 'Bu hesap için ilk giriş işlemi gerekmiyor.');
  const { password, passwordConfirm } = await readBody(req);
  check(typeof password === 'string' && password.length >= 10 && password.length <= 72 && !truncates(password),
    400, 'Şifre en az 10 karakter ve en fazla 72 bayt olmalı.');
  check(password === passwordConfirm, 400, 'Şifreler eşleşmiyor.');
  const row = await db.prepare('SELECT password FROM users WHERE id=? AND mustChangePassword=1')
    .bind(user.id).first();
  check(row, 401, 'Lütfen yeniden giriş yapın.');
  check(!(await compare(password, row.password)), 400, 'Yeni şifre geçici şifreden farklı olmalı.');
  const next = await hash(password, 10);
  const token = crypto.randomUUID() + crypto.randomUUID();
  // Only the session that completed this change may receive a full session.
  const [changed] = await db.batch([
    db.prepare(
      'UPDATE users SET password=?,mustChangePassword=0,updated=? WHERE id=? AND mustChangePassword=1 AND password=? ' +
      'AND EXISTS (SELECT 1 FROM sessions WHERE user_id=users.id AND digest=? AND expires>?) RETURNING *',
    ).bind(next, new Date().toISOString(), user.id, row.password, await currentDigest(req), now()),
    db.prepare('DELETE FROM sessions WHERE user_id=? AND EXISTS (SELECT 1 FROM users WHERE id=? AND password=?)')
      .bind(user.id, user.id, next),
    db.prepare('INSERT INTO sessions SELECT ?,id,? FROM users WHERE id=? AND password=?')
      .bind(await digest(token), now() + TTL, user.id, next),
  ]);
  check(changed.results.length === 1, 401, 'Lütfen yeniden giriş yapın.');
  return json(record('users', changed.results[0]), cookie(req, token));
}

export async function profile(req, db, user) {
  const data = await readBody(req);
  const fields = {};
  for (const key of ['name', 'username', 'email']) {
    if (!(key in data)) continue;
    check(typeof data[key] === 'string' && data[key].length <= 200);
    fields[key] = data[key].trim();
  }
  if ('username' in fields) check(fields.username);
  if ('email' in fields) check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email));
  const statements = [];
  if ('password' in data) {
    const { oldPassword, password, passwordConfirm } = data;
    check(
      typeof password === 'string' &&
        password.length >= 10 &&
        !truncates(password) &&
        password === passwordConfirm,
      400,
      'Şifreler aynı ve en az 10 karakter olmalı.',
    );
    const row = await db.prepare('SELECT password FROM users WHERE id=?').bind(user.id).first();
    check(
      typeof oldPassword === 'string' && (await compare(oldPassword, row.password)),
      403,
      'Mevcut şifre hatalı.',
    );
    fields.password = await hash(password, 10);
    statements.push(
      db
        .prepare('DELETE FROM sessions WHERE user_id=? AND digest<>?')
        .bind(user.id, await currentDigest(req)),
    );
  }
  check(Object.keys(fields).length);
  fields.updated = new Date().toISOString();
  const set = Object.keys(fields)
    .map((k) => k + '=?')
    .join(',');
  statements.unshift(
    db.prepare('UPDATE users SET ' + set + ' WHERE id=? RETURNING *').bind(...Object.values(fields), user.id),
  );
  const [result] = await db.batch(statements);
  return json(record('users', result.results[0]));
}

// Do not expose password digests through sorting, filtering or generic record writes.
export async function listUsers(db) {
  const { results } = await db
    .prepare('SELECT id, name, username, email, role, created FROM users ORDER BY created DESC, id')
    .all();
  return json({ items: results });
}

export async function createUser(req, db) {
  const data = await readBody(req);
  check(data && typeof data === 'object');
  const field = (key) => (typeof data[key] === 'string' ? data[key].trim() : '');
  const name = field('name');
  const username = field('username');
  const email = field('email').toLowerCase();
  const { password, passwordConfirm, role } = data;
  check(name && name.length <= 200, 400, 'Ad soyad girin.');
  check(
    /^[\p{L}\p{N}_.-]{3,48}$/u.test(username),
    400,
    'Kullanıcı adı 3–48 karakter olmalı ve boşluk içermemeli.',
  );
  check(
    email.length <= 200 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),
    400,
    'Geçerli bir e-posta adresi girin.',
  );
  check(['admin', 'viewer'].includes(role), 400, 'Geçerli bir rol seçin.');
  check(
    typeof password === 'string' && password.length >= 10 && password.length <= 72 && !truncates(password),
    400,
    'Şifre en az 10 karakter ve en fazla 72 bayt olmalı.',
  );
  check(password === passwordConfirm, 400, 'Şifreler eşleşmiyor.');
  const digest = await hash(password, 10);
  const date = new Date().toISOString();
  const row = await db
    .prepare(
      'INSERT INTO users (id,name,username,email,role,password,created,updated) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id,name,username,email,role,created',
    )
    .bind(crypto.randomUUID(), name, username, email, role, digest, date, date)
    .first();
  check(row, 409, 'Bu e-posta adresi veya kullanıcı adı zaten kayıtlı.');
  return json(row);
}

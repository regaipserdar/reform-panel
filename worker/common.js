import { schema } from './schema.js';

export function check(value, code = 400, message = 'Geçersiz istek') {
  if (!value) throw new HttpError(code, message);
}

export class HttpError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function json(data, headers = {}) {
  return Response.json(data, { headers: { 'Cache-Control': 'private, no-store', ...headers } });
}

export function record(table, row) {
  const out = {
    id: row.id,
    created: row.created,
    updated: row.updated,
    collectionName: table,
    collectionId: schema[table].id,
  };
  for (const [k, f] of Object.entries(schema[table].fields)) {
    if (f.type === 'password') continue;
    if (f.many || f.type === 'json') out[k] = JSON.parse(row[k]);
    else if (f.type === 'bool') out[k] = !!row[k];
    else out[k] = row[k];
  }
  return out;
}

export async function readBody(req) {
  const type = req.headers.get('Content-Type') || '';
  check(Number(req.headers.get('Content-Length') || 0) <= 25 * 1024 * 1024, 413);
  if (type.startsWith('multipart/form-data')) {
    const form = await req.formData().catch(() => null);
    check(form);
    const data = Object.create(null);
    for (const [key, value] of form) {
      if (typeof value === 'string') data[key] = value;
      else (data[key] ??= []).push(value);
    }
    return data;
  }
  check(type.startsWith('application/json'), 415);
  const data = await req.json().catch(() => null);
  check(data && typeof data === 'object' && !Array.isArray(data));
  return data;
}

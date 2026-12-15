import { schema } from './schema.js';
import { check, json, readBody, record } from './common.js';

function arrayValue(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.startsWith('[')) {
    try {
      return JSON.parse(value);
    } catch {
      check(false);
    }
  }
  return [value];
}

async function normalize(db, f, input) {
  if (f.type === 'json') {
    if (input == null || input === '') return null;
    if (typeof input === 'string') {
      try {
        input = JSON.parse(input);
      } catch {
        check(false);
      }
    }
    return JSON.stringify(input);
  }
  if (f.type === 'number') {
    const n = Number(input);
    check(Number.isFinite(n));
    return n;
  }
  if (f.type === 'bool') return [true, 'true', 1, '1'].includes(input) ? 1 : 0;
  if (f.type === 'relation' || f.type === 'select') {
    const list = [...new Set(arrayValue(input))];
    check((f.many || list.length <= 1) && list.every((v) => typeof v === 'string'));
    if (f.type === 'select')
      check(
        list.every((v) => f.values.includes(v)),
        400,
        'Seçenek geçersiz',
      );
    else if (list.length) {
      const row = await db
        .prepare('SELECT count(*) n FROM ' + f.target + ' WHERE id IN (SELECT value FROM json_each(?))')
        .bind(JSON.stringify(list))
        .first();
      check(row.n === list.length, 400, 'İlişkili kayıt bulunamadı');
    }
    return f.many ? JSON.stringify(list) : list[0] || '';
  }
  check(input == null || typeof input === 'string' || typeof input === 'number');
  if (f.type === 'date' && input) check(Number.isFinite(Date.parse(input)), 400, 'Tarih geçersiz');
  return String(input ?? '');
}

function fileNames(table, item) {
  return Object.entries(schema[table].fields)
    .filter(([, f]) => f.type === 'file')
    .flatMap(([k]) => arrayValue(item[k]));
}

function prepareFiles(data, field, f, previous, uploads) {
  const prior = arrayValue(previous);
  let names = [];
  if (!(field in data)) names = prior;
  for (const entry of [...arrayValue(data[field]), ...arrayValue(data[field + '+'])]) {
    if (typeof entry === 'string') {
      check(prior.includes(entry));
      names.push(entry);
    } else {
      check(
        entry instanceof File && entry.size > 0 && entry.size <= (f.size || 10 * 1024 * 1024),
        400,
        'Dosya boyutu geçersiz',
      );
      const name = crypto.randomUUID() + '_' + entry.name.replace(/[^\w.-]/g, '_').slice(-120);
      uploads.set(name, entry);
      names.push(name);
    }
  }
  names = [...new Set(names)].filter((name) => !arrayValue(data[field + '-']).includes(name));
  check(names.length <= f.limit);
  return f.many ? JSON.stringify(names) : names[0] || '';
}

function deleteStatements(db, table, row) {
  // Detach references and delete the record in one atomic D1 batch.
  const statements = [];
  for (const [source, model] of Object.entries(schema)) {
    for (const [k, f] of Object.entries(model.fields)) {
      if (f.target !== table) continue;
      const sql = f.many
        ? 'UPDATE ' +
          source +
          ' SET ' +
          k +
          '=(SELECT json_group_array(value) FROM json_each(' +
          k +
          ') WHERE value<>?1) WHERE EXISTS(SELECT 1 FROM json_each(' +
          k +
          ') WHERE value=?1)'
        : 'UPDATE ' + source + ' SET ' + k + "='' WHERE " + k + '=?1';
      statements.push(db.prepare(sql).bind(row.id));
    }
  }
  statements.push(db.prepare('DELETE FROM ' + table + ' WHERE id=?').bind(row.id));
  return statements;
}

export async function writeRecord(req, { DB, FILES }, table, id) {
  const model = schema[table];
  const old =
    id &&
    (await DB.prepare('SELECT * FROM ' + table + ' WHERE id=?')
      .bind(id)
      .first());
  check(!id || old, 404, 'Kayıt bulunamadı');
  id ||= crypto.randomUUID().replaceAll('-', '').slice(0, 15);
  const previous = old ? record(table, old) : {};
  const prefix = model.id + '/' + id + '/';
  const remove = async (names) => {
    if (names.length) await FILES.delete(names.map((n) => prefix + n));
  };
  if (req.method === 'DELETE') {
    await DB.batch(deleteStatements(DB, table, old));
    await remove(fileNames(table, previous));
    return new Response(null, { status: 204 });
  }
  const input = await readBody(req);
  if (table === 'invoices' && old) {
    check(input.expectedUpdated === old.updated, 409, 'Teklif değişmiş. Kaydetmeden önce yeniden açın.');
    for (const key of ['invoice_number', 'original_invoice', 'version', 'status']) {
      check(!(key in input) || input[key] === old[key], 409, 'Bu değişiklik için yeni bir sürüm oluşturun.');
    }
  }
  const fields = {};
  const uploads = new Map();
  for (const [key, f] of Object.entries(model.fields)) {
    if (f.type === 'file') {
      if ([key, key + '+', key + '-'].some((k) => Object.hasOwn(input, k))) {
        fields[key] = prepareFiles(input, key, f, previous[key], uploads);
      }
    } else if (Object.hasOwn(input, key)) {
      fields[key] = await normalize(DB, f, input[key]);
    }
    if (f.required) {
      const val = Object.hasOwn(fields, key) ? fields[key] : old?.[key];
      check(val != null && val !== '' && val !== 'null', 400, 'Zorunlu alan: ' + key);
    }
  }
  fields.updated = new Date().toISOString();
  if (!old) {
    fields.created = fields.updated;
    fields.id = id;
  }
  // The condition is evaluated inside the insert so two concurrent editors
  // cannot claim the same number or revision. Old imported duplicates stay intact.
  let guard = '';
  const params = [];
  if (table === 'invoices' && !old) {
    check(Number.isSafeInteger(fields.version) && fields.version > 0);
    guard = ' WHERE NOT EXISTS (SELECT 1 FROM invoices WHERE invoice_number=? COLLATE NOCASE)';
    params.push(fields.invoice_number);
    if (fields.original_invoice) {
      guard +=
        " AND EXISTS (SELECT 1 FROM invoices WHERE id=? AND original_invoice='')" +
        ' AND ?=(SELECT MAX(version)+1 FROM invoices WHERE id=? OR original_invoice=?)';
      params.push(fields.original_invoice, fields.version, fields.original_invoice, fields.original_invoice);
      if (input.sourceId) {
        guard +=
          ' AND EXISTS (SELECT 1 FROM invoices WHERE id=? AND updated=? AND (id=? OR original_invoice=?))';
        params.push(input.sourceId, input.expectedUpdated, fields.original_invoice, fields.original_invoice);
      }
    } else check(fields.version === 1);
  }
  const keys = Object.keys(fields);
  const sql = old
    ? 'UPDATE ' +
      table +
      ' SET ' +
      keys.map((k) => '"' + k + '"=?').join(',') +
      ' WHERE id=? AND updated=? RETURNING *'
    : 'INSERT INTO ' +
      table +
      ' (' +
      keys.map((k) => '"' + k + '"').join(',') +
      ') SELECT ' +
      keys.map(() => '?').join(',') +
      guard +
      ' RETURNING *';
  let saved;
  try {
    for (const [name, file] of uploads) await FILES.put(prefix + name, await file.arrayBuffer());
    const row = await DB.prepare(sql)
      .bind(...Object.values(fields), ...(old ? [id, old.updated] : params))
      .first();
    check(
      row,
      409,
      guard
        ? 'Teklif numarası veya sürümü çakıştı. Listeyi kontrol edin.'
        : 'Kayıt değişti, sayfayı yenileyin.',
    );
    saved = record(table, row);
  } catch (error) {
    await remove([...uploads.keys()]);
    throw error;
  }
  const kept = new Set(fileNames(table, saved));
  await remove(fileNames(table, previous).filter((n) => !kept.has(n)));
  return json(saved);
}

export async function download({ DB, FILES }, user, collection, id, name) {
  const table = Object.keys(schema).find((t) => t === collection || schema[t].id === collection);
  check(table && (table !== 'users' || id === user.id), 404);
  const row = await DB.prepare('SELECT * FROM ' + table + ' WHERE id=?')
    .bind(id)
    .first();
  check(row && fileNames(table, record(table, row)).includes(name), 404);
  const file = await FILES.get(schema[table].id + '/' + id + '/' + name);
  check(file, 404);
  const types = new Map(
    Object.entries({
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      pdf: 'application/pdf',
    }),
  );
  const mime = types.get(name.split('.').pop().toLowerCase());
  return new Response(file.body, {
    headers: {
      'Content-Type': mime || 'application/octet-stream',
      'Content-Disposition':
        (mime ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(name),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'",
      'Cache-Control': 'private, no-store',
    },
  });
}

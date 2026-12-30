import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync, mkdtempSync, copyFileSync, rmSync, realpathSync } from 'node:fs';
import { join, sep, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { getPlatformProxy } from 'wrangler';
import { schema } from '../worker/schema.js';

const dir = resolve(process.argv[2] || 'BackEnd/pb_data');
const source = join(dir, 'data.db');
const verify = process.argv.includes('--verify');
const hash = (data) => createHash('sha256').update(new Uint8Array(data)).digest('hex');
if (!existsSync(source) || ['-wal', '-journal'].some((ext) => existsSync(source + ext))) {
  throw Error('Use an offline pb_data snapshot with a checkpointed data.db');
}
const tmp = mkdtempSync(join(tmpdir(), 'reform-'));
let db, proxy;
try {
  // Even the SQLite shared-memory and WAL files stay away from the original directory.
  copyFileSync(source, join(tmp, 'data.db'));
  db = new DatabaseSync(join(tmp, 'data.db'), { readOnly: true });
  proxy = await getPlatformProxy({ remoteBindings: false });
  const { DB, FILES } = proxy.env;
  const rows = [],
    files = new Map(),
    writes = [];
  const names = db.prepare("SELECT name FROM _collections WHERE substr(name,1,1) != '_'").all();
  if (names.some(({ name }) => !Object.hasOwn(schema, name))) throw Error('Unknown source collection');
  for (const [table, { id, fields }] of Object.entries(schema)) {
    if (['product_templates','quote_note_templates'].includes(table)) continue; // Native catalog seeds have no PocketBase counterpart.
    if (!verify && (await DB.prepare('SELECT id FROM ' + table + (table==='category'?" WHERE catalog_key=''":'') + ' LIMIT 1').first())) {
      throw Error('Target is not empty. Use --verify to compare without writing.');
    }
    const columns = db
      .prepare('PRAGMA table_info(' + table + ')')
      .all()
      .map((c) => c.name)
      .filter((k) => k !== 'tokenKey');
    // This collection was introduced after the PocketBase migration.
    if (table === 'vehicle_maintenance' && !columns.length) continue;
    if (columns.some((k) => !['id', 'created', 'updated'].includes(k) && !Object.hasOwn(fields, k))) {
      throw Error('Unmapped column in ' + table);
    }
    const select = columns.map((c) => '"' + c + '"').join(',');
    const records = db.prepare('SELECT ' + select + ' FROM ' + table).all();
    const insert = DB.prepare(
      'INSERT INTO ' + table + ' (' + select + ') VALUES (' + columns.map(() => '?').join(',') + ')',
    );
    for (const row of records) {
      if (table === 'users' && !/^\$2[aby]\$\d\d\$/.test(row.password))
        throw Error('Unknown password format');
      for (const [field, def] of Object.entries(fields)) {
        if (def.type !== 'file' || !row[field]) continue;
        for (const name of def.many ? JSON.parse(row[field]) : [row[field]]) {
          if ([id, row.id, name].some((s) => !s || /[/\\]/.test(s) || s === '.' || s === '..'))
            throw Error('Invalid key');
          const key = [id, row.id, name].join('/');
          const path = realpathSync(join(dir, 'storage', key));
          if (!path.startsWith(realpathSync(join(dir, 'storage')) + sep)) throw Error('Invalid storage path');
          files.set(key, path);
        }
      }
      if (!verify) writes.push(insert.bind(...columns.map((c) => row[c])));
    }
    rows.push({ table, columns, records });
  }
  if (!verify) {
    // Refuse to overwrite any existing R2 object with different contents.
    for (const [key, path] of files) {
      const current = await FILES.get(key);
      const data = readFileSync(path);
      if (!current) await FILES.put(key, data);
      else if (hash(await current.arrayBuffer()) !== hash(data)) throw Error('File conflict');
    }
    if (writes.length) await DB.batch(writes);
  }
  for (const { table, columns, records } of rows) {
    const { results } = await DB.prepare('SELECT * FROM ' + table + (table==='category'?" WHERE catalog_key=''":'')).all();
    const index = new Map(results.map((r) => [r.id, r]));
    if (
      records.length !== index.size ||
      records.some((r) => columns.some((k) => r[k] !== index.get(r.id)?.[k]))
    ) {
      throw Error('Data mismatch in ' + table);
    }
    console.log(table, records.length);
  }
  for (const [key, path] of files) {
    const obj = await FILES.get(key);
    if (!obj || hash(await obj.arrayBuffer()) !== hash(readFileSync(path)))
      throw Error('File verification failed');
  }
  console.log(
    'Verified',
    rows.reduce((n, r) => n + r.records.length, 0),
    'rows and',
    files.size,
    'files (SHA-256)',
  );
} finally {
  db?.close();
  rmSync(tmp, { recursive: true, force: true });
  await proxy?.dispose();
}

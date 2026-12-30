import { schema } from './schema.js';
import { check, record } from './common.js';
import {canReadCollection} from '../FrontEnd/src/domain/access.mjs';

// Only compile the operators used by the panel. Identifiers come from the schema,
// values always go through D1 bindings, including lists of related IDs.
function column(table, key) {
  check(['id', 'created', 'updated'].includes(key) || Object.hasOwn(schema[table].fields, key));
  return '"' + key + '"';
}

export function where(table, input) {
  if (!input) return { sql: '', args: [] };
  check(input.length <= 8192);
  const token =
    /\s*(\(|\)|&&|\|\||[a-zA-Z_]\w*(?:\.id)?\s*(?:\?~|\?=|~|>=|=)\s*(?:"(?:[^"\\]|\\.)*"|true|false))/y;
  const args = [],
    parts = [];
  let depth = 0,
    needValue = true,
    pos = 0;
  while (pos < input.length) {
    token.lastIndex = pos;
    const match = token.exec(input);
    check(match);
    pos = token.lastIndex;
    const part = match[1];
    if (part === '(') {
      check(needValue && ++depth < 10);
      parts.push('(');
    } else if (part === ')') {
      check(!needValue && --depth >= 0);
      parts.push(')');
    } else if (part === '&&' || part === '||') {
      check(!needValue);
      parts.push(part === '&&' ? 'AND' : 'OR');
      needValue = true;
    } else {
      check(needValue && args.length < 90);
      needValue = false;
      const [, name, op, raw] = part.match(/^(\w+)(?:\.id)?\s*(\??[~=]|>=)\s*(.*)$/s);
      let value;
      try {
        value = JSON.parse(raw);
      } catch {
        check(false);
      }
      args.push(typeof value === 'boolean' ? Number(value) : value);
      const key = column(table, name);
      const many = op.startsWith('?');
      if (many) check(schema[table].fields[name]?.many);
      const lhs = many ? 'j.value' : key;
      const compare = op.endsWith('~')
        ? 'instr(lower(' + lhs + '),lower(?))>0'
        : op === '>='
          ? 'julianday(' + lhs + ')>=julianday(?)'
          : lhs + '=?';
      parts.push(many ? 'EXISTS (SELECT 1 FROM json_each(' + key + ') j WHERE ' + compare + ')' : compare);
    }
  }
  check(!needValue && depth === 0);
  return { sql: ' WHERE ' + parts.join(' '), args };
}

async function expand(db, table, items, requested,user) {
  if (!requested) return;
  for (const key of new Set(requested.split(','))) {
    const f = schema[table].fields[key];
    check(f?.type === 'relation');
    if(user && !canReadCollection(user,f.target))continue;
    const ids = [...new Set(items.flatMap((item) => item[key]).filter(Boolean))];
    if (!ids.length) continue;
    const { results } = await db
      .prepare('SELECT * FROM ' + f.target + ' WHERE id IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(ids))
      .all();
    const byId = new Map(results.map((row) => [row.id, record(f.target, row)]));
    for (const item of items) {
      item.expand ??= {};
      item.expand[key] = f.many ? item[key].map((id) => byId.get(id)).filter(Boolean) : byId.get(item[key]);
    }
  }
}

export async function readRecords(db, table, id, params,user) {
  const from = ' FROM ' + table;
  if (id) {
    const row = await db
      .prepare('SELECT *' + from + ' WHERE id=?')
      .bind(id)
      .first();
    check(row && (table !== 'invoices' || !row.deleted_at), 404, 'Kayıt bulunamadı');
    const item = record(table, row);
    await expand(db, table, [item], params.get('expand'),user);
    return item;
  }
  const page = Number(params.get('page') || 1);
  const perPage = Math.min(Number(params.get('perPage') || 30), 200);
  check(
    Number.isSafeInteger(page) && page > 0 && page <= 1000000 && Number.isInteger(perPage) && perPage > 0,
  );
  const sort = params.get('sort') || '-created';
  const order = column(table, sort.replace(/^-/, '')) + (sort.startsWith('-') ? ' DESC' : ' ASC') + ', id';
  let { sql, args } = where(table, params.get('filter'));
  if (table === 'invoices') {
    const scope = params.get('scope');
    const condition = scope === 'trash' ? "deleted_at<>''" : "deleted_at=''";
    sql = ' WHERE ' + condition + (sql ? ' AND (' + sql.slice(7) + ')' : '');
  }
  const [count, rows] = await db.batch([
    db.prepare('SELECT count(*) AS n' + from + sql).bind(...args),
    db
      .prepare('SELECT *' + from + sql + ' ORDER BY ' + order + ' LIMIT ? OFFSET ?')
      .bind(...args, perPage, (page - 1) * perPage),
  ]);
  const totalItems = count.results[0].n;
  const items = rows.results.map((row) => record(table, row));
  await expand(db, table, items, params.get('expand'),user);
  return { items, page, perPage, totalItems, totalPages: Math.ceil(totalItems / perPage) };
}

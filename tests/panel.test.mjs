import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.mjs';
import { rates, quotationRates } from '../worker/rates.js';

const password = crypto.randomUUID();
const endpoint = (table) => '/api/collections/' + table + '/records';
const signIn = '/api/collections/users/auth-with-password';
let app, url, FILES, cookie;

async function call(path, method = 'GET', body, session = cookie, status = 200) {
  const headers = { 'X-Reform-Request': '1' };
  if (session) headers.Cookie = session;
  if (body && !(body instanceof FormData)) {
    body = JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(new URL(path, url), { method, body, headers });
  assert.equal(res.status, status, method + ' ' + path + ' returned ' + res.status);
  return res;
}
const send = async (...args) => (await call(...args)).json();
async function login(role) {
  const res = await call(signIn, 'POST', { identity: role + '@example.test', password }, null);
  const user = await res.json();
  assert.equal(user.role, role);
  assert(!('password' in user));
  const header = res.headers.get('set-cookie');
  assert.match(header, /HttpOnly/);
  return header.split(';')[0];
}
before(async () => {
  ({ app, url, FILES } = await fixture(password));
  cookie = await login('admin');
});
after(async () => await app?.close());

test('SPA routes and API navigations are separate', async () => {
  for (const path of ['/login', '/reform-products/list', '/api/health']) {
    const res = await app.fetch(path, { headers: { 'Sec-Fetch-Mode': 'navigate' } });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), path.startsWith('/api') ? /json/ : /html/);
  }
});
test('sessions, CSRF, user isolation and logout', async () => {
  await call(endpoint('products'), 'GET', null, null, 401);
  assert.equal(
    (await fetch(new URL('/api/logout', url), { method: 'POST', headers: { cookie } })).status,
    403,
  );
  const viewer = await login('viewer');
  await call(endpoint('customers'), 'GET', null, viewer, 403);
  await call(endpoint('users') + '/admin', 'GET', null, viewer, 403);
  const user = await send(endpoint('users') + '/viewer', 'PATCH', { name: 'Demo', role: 'admin' }, viewer);
  assert.equal(user.role, 'viewer');
  assert.equal(user.name, 'Demo');
  await call('/api/logout', 'POST', null, viewer);
  assert.equal((await send('/api/session', 'GET', null, viewer)).user, null);
  await call(signIn, 'POST', { identity: 'admin@example.test', password: 'incorrect' }, null, 401);
});
test('admin can list and create users without leaking passwords or replacing their session', async () => {
  const path = endpoint('users');
  const viewer = await login('viewer');
  const secret = crypto.randomUUID();
  const draft = {
    name: 'Deneme Hesabı',
    email: 'Demo@Example.test',
    username: 'deneme',
    role: 'viewer',
    password: secret,
    passwordConfirm: secret,
  };
  await call(path, 'POST', draft, null, 401);
  await call(path, 'GET', null, viewer, 403);
  await call(path, 'POST', { ...draft, role: 'admin' }, viewer, 403);
  for (const bad of [
    { role: 'owner' },
    { passwordConfirm: 'x' },
    { password: 'x', passwordConfirm: 'x' },
    { email: '@' },
    { username: ' ' },
  ]) {
    await call(path, 'POST', { ...draft, ...bad }, cookie, 400);
  }
  const added = await send(path, 'POST', draft);
  assert.equal(added.email, 'demo@example.test');
  assert(!('password' in added));
  await call(path, 'POST', { ...draft, username: 'someone' }, cookie, 409);
  await call(path, 'POST', { ...draft, email: 'other@example.test' }, cookie, 409);
  const { items } = await send(path);
  assert.equal(items.length, 3);
  assert(items.every((user) => !('password' in user)));
  assert.equal((await send('/api/session')).user.id, 'admin');
  const signedIn = await send(signIn, 'POST', { identity: added.email, password: secret }, null);
  assert.equal(signedIn.id, added.id);
  assert.equal(signedIn.role, 'viewer');
});

test('categories, supplier, multipart product, filters, sorting and reference cleanup', async () => {
  const category = await send(endpoint('category'), 'POST', { brand_name: 'Örnek', category_type: ['Ürün'] });
  const supplier = await send(endpoint('supplier'), 'POST', { supplier_name: 'Tedarikçi' });
  const data = new FormData();
  data.append('supplier', '');
  data.append('supplier', supplier.id);
  data.append('product_name', 'Pompa');
  data.append('stock_quantity', '11');
  data.append('category_relation', JSON.stringify([category.id]));
  const product = await send(endpoint('products'), 'POST', data);
  const filter =
    '(product_name ~ "pom" || product_code ~ "pom") && category_relation.id ?~ "' +
    category.id +
    '" && supplier = "' +
    supplier.id +
    '"';
  const list = await send(
    endpoint('products') +
      '?expand=category_relation,supplier&sort=-stock_quantity&filter=' +
      encodeURIComponent(filter),
  );
  assert.equal(list.totalItems, 1);
  assert.equal(list.items[0].stock_quantity, 11);
  assert.equal(list.items[0].expand.supplier.id, supplier.id);
  assert.equal(list.items[0].expand.category_relation[0].id, category.id);
  await call(endpoint('category') + '/' + category.id, 'DELETE', null, cookie, 204);
  assert.deepEqual((await send(endpoint('products') + '/' + product.id)).category_relation, []);
  await call(endpoint('products') + '?sort=unknown', 'GET', null, cookie, 400);
  await call(endpoint('products') + '?filter=unsupported', 'GET', null, cookie, 400);
});
test('private R2 file upload, append, preview and delete', async () => {
  const customer = await send(endpoint('customers'), 'POST', {
    name: 'Test',
    kurumsallik: 'bireysel',
    nationality: 'TR',
  });
  const path = endpoint('customers') + '/' + customer.id;
  const form = new FormData();
  form.append('pictures+', new Blob(['sample']), 'image.png');
  form.append('pictures+', new Blob(['other']), 'document.svg');
  const updated = await send(path, 'PATCH', form);
  assert.equal(updated.pictures.length, 2);
  const file = '/api/files/customers/' + customer.id + '/' + updated.pictures[0];
  await call(file, 'GET', null, null, 401);
  assert.equal(await (await call(file)).text(), 'sample');
  const other = await call(file.replace(updated.pictures[0], updated.pictures[1]));
  assert.match(other.headers.get('content-disposition'), /attachment/);
  await send(path, 'PATCH', { pictures: [updated.pictures[1]] });
  await call(file, 'GET', null, cookie, 404);
  await call(path, 'DELETE', null, cookie, 204);
  assert.equal((await FILES.list()).objects.length, 0);
});
test('contacts, invoices, versions, JSON, events and exchange rate relations', async () => {
  const person = await send(endpoint('personel'), 'POST', { name: 'Test' });
  const customer = await send(endpoint('customers'), 'POST', { name: 'Test', customer_contact: [person.id] });
  const invoice = await send(endpoint('invoices'), 'POST', {
    title: 'Teklif',
    invoice_number: 'TMP',
    version: 1,
    selected_contacts: [person.id],
    customer: customer.id,
    amount_try: 123,
    total_amount: '{"TRY":123}',
    products: '[]',
  });
  assert.equal(invoice.total_amount.TRY, 123);
  const v2 = await send(endpoint('invoices'), 'POST', {
    ...invoice,
    original_invoice: invoice.id,
    version: 2,
    invoice_number: 'TMP2',
  });
  const filter = 'original_invoice = "' + invoice.id + '" || id = "' + invoice.id + '"';
  const history = await send(
    endpoint('invoices') +
      '?sort=-version&expand=customer,selected_contacts&perPage=1&filter=' +
      encodeURIComponent(filter),
  );
  assert.equal(history.totalPages, 2);
  assert.equal(history.items[0].id, v2.id);
  assert.equal(history.items[0].expand.selected_contacts[0].id, person.id);
  const service = await send(endpoint('services'), 'POST', {
    name: 'Bakım',
    responsible_personnel: [person.id],
  });
  const vehicle = await send(endpoint('vehicles'), 'POST', { brand: 'Test' });
  const start = '2026-01-01T10:00:00Z';
  await send(endpoint('events'), 'POST', {
    title: 'Test',
    description: 'Test',
    start_date: start,
    end_date: start,
    customer_id: [customer.id],
    event_type: ['Bakım'],
    service_id: [service.id],
    vehicle_used: vehicle.id,
    invoice_id: [invoice.id],
  });
  const events = await send(
    endpoint('events') +
      '?filter=' +
      encodeURIComponent('customer_id.id?="' + customer.id + '" && start_date >= "' + start + '"'),
  );
  assert.equal(events.items.length, 1);
  await send(endpoint('exchange_rates'), 'POST', {
    date: '2026-01-01',
    active: true,
    teklifler: [invoice.id],
  });
  const list = await send(endpoint('exchange_rates') + '?filter=active%20%3D%20true&expand=teklifler');
  assert.equal(list.items[0].expand.teklifler[0].id, invoice.id);
});
test('TCMB retains decimal strings and supports full data', () => {
  const xml =
    '<Tarih_Date Bulten_No="2026/001"><Currency Kod="USD"><ForexSelling>42.1000</ForexSelling></Currency></Tarih_Date>';
  assert.equal(rates(xml, 'usd', true).ForexSatis, '42.1000');
  assert.equal(rates(xml, 'USD', false).BultenNo, '2026/001');
  assert.throws(() => rates(xml, 'XYZ', true), { code: 404 });
});
test('password change revokes other sessions', async () => {
  const second = await login('admin');
  const next = crypto.randomUUID();
  await send(endpoint('users') + '/admin', 'PATCH', {
    password: next,
    passwordConfirm: next,
    oldPassword: password,
  });
  assert.equal((await send('/api/session', 'GET', null, second)).user, null);
  await call(signIn, 'POST', { identity: 'admin@example.test', password: next }, null);
});

test('quotation rates are taken from one complete TCMB bulletin', () => {
  const xml =
    '<Tarih_Date Bulten_No="2026/001" Tarih="02.01.2026" Date="01/02/2026">' +
    ['USD', 'EUR', 'GBP']
      .map(
        (code, i) =>
          '<Currency Kod="' +
          code +
          '"><ForexBuying>1.10</ForexBuying><ForexSelling>' +
          (i + 2) +
          '.2000</ForexSelling></Currency>',
      )
      .join('') +
    '</Tarih_Date>';
  const table = quotationRates(xml);
  assert.equal(table.bulletinNo, '2026/001');
  assert.equal(table.usdSelling, '2.2000');
  assert.equal(table.eurSelling, '3.2000');
  assert.equal(table.gbpSelling, '4.2000');
  assert.throws(() => quotationRates(xml.replace('3.2000', '0')), { code: 502 });
});

test('dashboard, category and quote selectors support the panel queries', async () => {
  for (const [table, query] of [
    ['category', 'sort=-created'],
    ['customers', 'sort=name&expand=customer_contact'],
    ['customers', 'filter=' + encodeURIComponent('kurumsallik = "kurumsal"')],
    ['products', 'sort=-created'],
    ['events', 'sort=start_date'],
    ['invoices', 'expand=customer&sort=-updated'],
    ['exchange_rates', 'filter=active%20%3D%20true&sort=-created'],
  ]) {
    const list = await send(endpoint(table) + '?' + query);
    assert.ok(Array.isArray(list.items));
    assert.equal(typeof list.totalItems, 'number');
  }
});

test('invoice identities, stale saves and simultaneous versions are protected', async () => {
  const path = endpoint('invoices');
  const data = {
    invoice_number: 'SAFETY-1',
    title: 'Kayıt testi',
    version: 1,
    total_amount: { TRY: 500 },
    amount_try: 500,
    status: 'Onaylandı',
    payment_status: 'Ödendi',
    rate_snapshot: { date: '12/15/2026' },
  };
  const original = await send(path, 'POST', data);
  await call(path, 'POST', data, cookie, 409);
  const edit = path + '/' + original.id;
  await call(edit, 'PATCH', { status: 'Taslak', expectedUpdated: original.updated }, cookie, 409);
  const saved = await send(edit, 'PATCH', { expectedUpdated: original.updated, title: 'Başlık' });
  assert.deepEqual(saved.rate_snapshot, data.rate_snapshot);
  assert.equal(saved.status, 'Onaylandı');
  assert.equal(saved.payment_status, 'Ödendi');
  await call(edit, 'PATCH', { title: 'Eski sekme', expectedUpdated: original.updated }, cookie, 409);
  const revision = {
    ...data,
    status: 'Beklemede',
    original_invoice: original.id,
    sourceId: original.id,
    expectedUpdated: saved.updated,
    version: 2,
    invoice_number: 'SAFETY-1-V2',
  };
  await call(path, 'POST', { ...revision, version: 1 }, cookie, 409);
  const res = await Promise.all(
    ['A', 'B'].map((n) =>
      fetch(new URL(path, url), {
        method: 'POST',
        headers: { cookie, 'Content-Type': 'application/json', 'X-Reform-Request': '1' },
        body: JSON.stringify({ ...revision, invoice_number: revision.invoice_number + n }),
      }),
    ),
  );
  assert.deepEqual(res.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await send(edit)).status, 'Onaylandı');
});

test('temporary admin must change password before accessing any records, including the user list', async () => {
  const { DB } = await app.getWorker().getEnv();
  await DB.prepare(
    "INSERT INTO users (id,name,email,username,password,role,mustChangePassword) SELECT 'initial','First','first@example.test','first',password,'admin',1 FROM users WHERE id='viewer'",
  ).run();
  const credentials = { identity: 'First', password };
  const response = await call(signIn, 'POST', credentials, null);
  const initial = await response.json();
  assert.equal(initial.mustChangePassword, true);
  assert(!('password' in initial));
  const limited = response.headers.get('set-cookie').split(';')[0];
  const duplicate = (await call(signIn, 'POST', { identity: initial.email, password }, null))
    .headers.get('set-cookie').split(';')[0];
  assert.equal((await send('/api/session', 'GET', null, limited)).user.mustChangePassword, true);
  for (const path of [endpoint('users'), endpoint('invoices'), '/api/files/test/test/test', endpoint('users') + '/initial']) {
    await call(path, 'GET', null, limited, 403);
  }
  await call(endpoint('users'), 'POST', {}, limited, 403);
  await call(endpoint('users') + '/initial', 'PATCH', { mustChangePassword: false, name: 'changed' }, limited, 403);
  const path = '/api/first-password';
  const next = crypto.randomUUID();
  const valid = { password: next, passwordConfirm: next };
  await call(path, 'POST', valid, null, 401);
  await call(path, 'POST', valid, cookie, 403);
  for (const value of ['short', password, 'ş'.repeat(37)]) {
    await call(path, 'POST', { password: value, passwordConfirm: value }, limited, 400);
  }
  await call(path, 'POST', { ...valid, passwordConfirm: 'different' }, limited, 400);
  await call(endpoint('users'), 'GET', null, limited, 403);
  const changed = await call(path, 'POST', valid, limited);
  const updated = await changed.json();
  assert.equal(updated.mustChangePassword, false);
  assert.equal(updated.name, 'First');
  assert(!('password' in updated));
  const full = changed.headers.get('set-cookie').split(';')[0];
  assert.notEqual(full, limited);
  for (const old of [duplicate, limited]) {
    await call(endpoint('users'), 'GET', null, old, 401);
    await call(path, 'POST', valid, old, 401);
  }
  await call(path, 'POST', valid, full, 403);
  await call(signIn, 'POST', credentials, null, 401);
  const again = await send(signIn, 'POST', { identity: 'first', password: next }, null);
  assert.equal(again.mustChangePassword, false);
  const { items } = await send(endpoint('users'), 'GET', null, full);
  const all = await DB.prepare('SELECT count(*) AS total FROM users').first();
  assert.equal(items.length, all.total);
  assert(items.some((item) => item.username === 'first' && item.role === 'admin'));
  assert(items.every((item) => !('password' in item)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  openQuote,
  serializeQuote,
  revision,
  quoteTotals,
  lineAmount,
} from '../FrontEnd/src/pages/reform-Invoices/InvoiceDetail/quote.mjs';

const item = {
  id: 'a',
  product_name: 'Boru',
  unitPrice: 1200,
  quantity: 1.5,
  currency: 'TL',
  selectedStockType: 'Metre',
};
const row = {
  id: 'old',
  title: 'Bakım',
  invoice_number: 'DEMO-02',
  version: 1,
  version_history: [],
  invoice_date: '',
  valid_until: '2027-01-02 00:00:00.000Z',
  due_date: '',
  amount_try: 2400,
  total_amount: { TRY: 2400, GBP: 40 },
  currency: 'GBP',
  status: 'Onaylandı',
  payment_status: 'Ödendi',
  customer: 'customer1',
  selected_contacts: ['p1'],
  contacts_info: [{ id: 'p1', name: 'Örnek' }],
  customer_additional_notes: 'Açıklama',
  show_customer_additional_notes: true,
  products: [item],
  notes: [{ category: 'Teslim', text: 'Bir hafta' }],
  exchange_rate_bulletin_no: '2024/01',
  exchange_rate_date: '01/02/2024',
  rate_snapshot: null,
  updated: '1',
  expand: {
    customer: { id: 'customer1', name: 'Deneme' },
    selected_contacts: [{ id: 'p1', name: 'Yeni bilgi' }],
  },
};
test('no-op edit retains historical totals, payment, dates, notes and people', () => {
  const draft = openQuote(row);
  assert.equal(draft.customer.additionalNotes, 'Açıklama');
  const dto = serializeQuote(draft, row);
  for (const [key, value] of Object.entries(dto))
    if (key !== 'expectedUpdated') assert.deepEqual(value, row[key], key);
  assert.equal(dto.expectedUpdated, '1');
});
test('legacy totals without lines remain intact, removing all lines is rejected', () => {
  const legacy = { ...row, products: [] };
  assert.equal(serializeQuote(openQuote(legacy), legacy).amount_try, 2400);
  assert.throws(() => serializeQuote({ ...openQuote(row), products: [] }, row), /ürün/);
});
test('fractional units, precise rounding and missing FX rates', () => {
  assert.equal(lineAmount(item, 'TRY'), 1800);
  assert.equal(lineAmount({ ...item, quantity: 1, unitPrice: 1.005 }, 'TRY'), 1.01);
  const draft = { ...openQuote(row), products: [{ ...item, quantity: 2 }] };
  assert.throws(() => serializeQuote(draft, row), /kurları/);
  draft.rates = { date: '01/01/2026', bulletinNo: '2026/1', currencies: { GBP: { forexSelling: 50 } } };
  assert.equal(quoteTotals(draft, row).totals.GBP, 48);
  assert.equal(serializeQuote(draft, row).rate_snapshot.bulletinNo, '2026/1');
});
test('first and subsequent revisions capture unsaved form changes and use a stable root', () => {
  const dto = serializeQuote({ ...openQuote(row), title: 'Yeni', status: 'Reddedildi' }, row);
  const v2 = revision(row, dto, [row], 'Düzeltme', 'user');
  assert.equal(v2.invoice_number, 'DEMO-02-V2');
  assert.equal(v2.status, 'Reddedildi');
  assert.equal(v2.title, 'Yeni');
  assert.deepEqual(v2.version_history[0].changes.map((x) => x.field).sort(), ['status', 'title']);
  assert.equal(revision(row, dto, [row, v2], 'Yeni', 'user').version, 3);
  assert.equal(row.status, 'Onaylandı');
});
test('new invoice uses displayed number and does not invent a foreign conversion', () => {
  const draft = openQuote();
  const data = serializeQuote({ ...draft, customer: { id: 'a' }, products: [item], title: 'Yeni' }, null);
  assert.equal(data.invoice_number, draft.invoice_number);
  assert.deepEqual(data.total_amount, { TRY: 1800 });
});

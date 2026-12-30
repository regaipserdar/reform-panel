import Decimal from 'decimal.js';

export const currencies = ['TRY', 'USD', 'EUR', 'GBP'];
export const normalize = (c) => (c === 'TL' || !c ? 'TRY' : c);
export const money = (n, c = 'TRY') =>
  n == null || !Number.isFinite(Number(n))
    ? '—'
    : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: normalize(c) }).format(n);
export const dateText = (value) =>
  value ? new Date(value).toLocaleDateString('tr-TR', { timeZone: 'UTC' }) : '—';
const localDate = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
const list = (x) => (Array.isArray(x) ? x : []);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function openQuote(row = null) {
  const company = row?.expand?.customer || (row?.customer?{id:row.customer,name:'Kayıtlı müşteri'}:null);
  const savedPeople = list(row?.contacts_info);
  const contacts = (row?.selected_contacts || []).map(
    (id) =>
      row.expand?.selected_contacts?.find((p) => p.id === id) ||
      savedPeople.find((p) => p.id === id) || { id, name: 'Kayıtlı kişi' },
  );
  const today = localDate();
  return {
    title: row?.title ?? '',
    invoice_number:
      row?.invoice_number ??
      'RFM-' + today.slice(0, 7).replace('-', '') + '-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
    status: row?.status ?? 'Taslak',
    payment_status: row?.payment_status ?? 'Beklemede',
    invoice_date: row ? row.invoice_date?.slice(0, 10) || '' : today,
    valid_until: row?.valid_until?.slice(0, 10) || '',
    due_date: row?.due_date?.slice(0, 10) || '',
    currency: normalize(row?.currency),
    products: list(row?.products),
    notes: list(row?.notes),
    customer: company
      ? {
          ...company,
          selectedContacts: contacts,
          additionalNotes: row.customer_additional_notes || '',
          showAdditionalNotes: !!row.show_customer_additional_notes,
        }
      : null,
    rates: row?.rate_snapshot ?? null,
  };
}

export function convert(amount, from, to, rates) {
  from = normalize(from);
  to = normalize(to);
  const rate = (c) => (c === 'TRY' ? 1 : Number(rates?.currencies?.[c]?.forexSelling));
  if (from === to) return new Decimal(amount);
  if (!(rate(from) > 0 && rate(to) > 0)) return null;
  return new Decimal(amount).times(rate(from)).div(rate(to));
}

function numeric(p) {
  return (
    p.quantity !== '' &&
    p.unitPrice !== '' &&
    p.unitPrice != null &&
    Number.isFinite(Number(p.quantity)) &&
    Number(p.quantity) > 0 &&
    Number.isFinite(Number(p.unitPrice)) &&
    Number(p.unitPrice) >= 0
  );
}
export function lineAmount(p, c, rates) {
  if (!numeric(p)) return null;
  return (
    convert(new Decimal(p.unitPrice).times(p.quantity), p.currency, c, rates)
      ?.toDecimalPlaces(2)
      .toNumber() ?? null
  );
}
export function quoteTotals(draft, row) {
  // Archived offers without rate snapshots must never be repriced on open or on a metadata-only save.
  const original =
    !!row &&
    same(draft.products, list(row.products)) &&
    draft.currency === normalize(row.currency) &&
    same(draft.rates, row.rate_snapshot ?? null);
  if (
    original ||
    (row && !draft.products.length && !row.products?.length && draft.currency === normalize(row.currency))
  ) {
    return { locked: true, totals: { ...row.total_amount, TRY: row.amount_try ?? row.total_amount?.TRY } };
  }
  const totals = {};
  for (const c of currencies) {
    const amounts = draft.products.map((p) => lineAmount(p, c, draft.rates));
    if (amounts.every((n) => n !== null))
      totals[c] = amounts.reduce((sum, n) => sum.plus(n), new Decimal(0)).toNumber();
  }
  return { locked: false, totals };
}

export function serializeQuote(draft, row) {
  const { customer, rates, ...values } = draft;
  const { locked, totals } = quoteTotals(draft, row);
  if (!draft.title.trim()) throw Error('Teklif başlığı girin.');
  if (!customer?.id) throw Error('Müşteri seçin.');
  if (!draft.products.length && (!locked || row.products?.length)) throw Error('En az bir ürün ekleyin.');
  if (!locked && draft.products.some((p) => !numeric(p)))
    throw Error('Miktar sıfırdan büyük olmalı ve birim fiyat negatif olmamalı.');
  if (!Number.isFinite(totals.TRY) || !Number.isFinite(totals[draft.currency]))
    throw Error('Hesaplama için önce kurları güncelleyin.');
  if (draft.invoice_date && [draft.due_date, draft.valid_until].some((d) => d && d < draft.invoice_date))
    throw Error('Geçerlilik ve ödeme tarihleri teklif tarihinden önce olamaz.');
  // Unedited legacy timestamps keep their original precision and time zone.
  for (const key of ['invoice_date', 'valid_until', 'due_date']) {
    if (row && values[key] === row[key]?.slice(0, 10)) values[key] = row[key];
  }
  const people = customer.selectedContacts || [];
  const ids = people.map((p) => p.id);
  const keepContacts = row && row.customer === customer.id && same(row.selected_contacts, ids);
  return {
    ...values,
    title: draft.title === row?.title ? row.title : draft.title.trim(),
    customer: customer.id,
    selected_contacts: ids,
    contacts_info: keepContacts
      ? row.contacts_info
      : people.map(({ id, name, surname, email, phone, cellphone, position }) => ({
          id,
          name,
          surname,
          email,
          phone,
          cellphone,
          position,
        })),
    customer_additional_notes: customer.additionalNotes || '',
    show_customer_additional_notes: !!customer.showAdditionalNotes,
    notes: row && same(draft.notes, list(row.notes)) ? row.notes : draft.notes,
    products: locked
      ? row.products
      : draft.products.map((p) => ({ ...p, quantity: Number(p.quantity), unitPrice: Number(p.unitPrice) })),
    total_amount: locked ? row.total_amount : totals,
    amount_try: totals.TRY,
    rate_snapshot: locked ? row.rate_snapshot : rates,
    exchange_rate_date: locked ? row.exchange_rate_date : rates?.date || '',
    exchange_rate_bulletin_no: locked ? row.exchange_rate_bulletin_no : rates?.bulletinNo || '',
    version: row?.version ?? 1,
    expectedUpdated: row?.updated,
  };
}

export async function historyFor(pb, row) {
  const id = row.original_invoice || row.id;
  return pb
    .collection('invoices')
    .getFullList({ filter: 'original_invoice = "' + id + '" || id = "' + id + '"', sort: '-version' });
}

export function revision(row, data, history, note, user) {
  const root = row.original_invoice || row.id;
  const base = history.find((r) => r.id === root);
  if (!base) throw Error('Ana teklif bulunamadı.');
  if (!note.trim()) throw Error('Sürüm notu girin.');
  if (row.status === 'İptal Edildi') throw Error('İptal edilen teklif için yeni sürüm oluşturulamaz.');
  const version = Math.max(row.version, ...history.map((r) => Number(r.version))) + 1;
  const changes = Object.keys(data)
    .filter((k) => k !== 'expectedUpdated' && !same(row[k], data[k]))
    .map((field) => ({
      field,
      previousValue: row[field],
      newValue: data[field],
    }));
  const entry = { version, changes, timestamp: new Date().toISOString(), user, sourceId: row.id };
  return {
    ...data,
    version,
    invoice_number: base.invoice_number + '-V' + version,
    original_invoice: root,
    sourceId: row.id,
    version_note: note.trim(),
    version_history: [...list(row.version_history), entry],
  };
}

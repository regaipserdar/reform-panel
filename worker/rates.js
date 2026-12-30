import { XMLParser } from 'fast-xml-parser';
import { check, json } from './common.js';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  parseTagValue: false,
  processEntities: false,
  isArray: (tag) => tag === 'Currency',
});

export function rates(xml, code, full) {
  const root = parser.parse(xml).Tarih_Date;
  check(root?.Currency, 502, 'TCMB verisi okunamadı');
  const c = root.Currency.find((row) => row.Kod === code.toUpperCase());
  check(c, 404, 'Geçersiz para birimi');
  const result = {
    Tarih: root.Tarih,
    Date: root.Date,
    BultenNo: root.Bulten_No,
    Doviz: c.CurrencyName,
    Alis: c.BanknoteBuying,
    Satis: c.BanknoteSelling,
    Kod: c.Kod,
  };
  if (full)
    Object.assign(result, {
      fullData: true,
      Unit: c.Unit,
      Isim: c.Isim,
      ForexAlis: c.ForexBuying,
      ForexSatis: c.ForexSelling,
      CrossRateUSD: c.CrossRateUSD,
      CrossRateOther: c.CrossRateOther,
    });
  return result;
}

async function bulletin() {
  const res = await fetch('https://www.tcmb.gov.tr/kurlar/today.xml', {
    signal: AbortSignal.timeout(10000),
    cf: { cacheEverything: true, cacheTtl: 300 },
  }).catch(() => null);
  check(res?.ok, 502, 'TCMB verisi alınamadı');
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, xml = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      check(bytes <= 1024 * 1024, 502, 'TCMB bülteni beklenen boyutu aşıyor.');
      xml += decoder.decode(value, { stream: true });
    }
    return xml + decoder.decode();
  } finally { await reader.cancel().catch(() => {}); }
}

export async function currency(code, full) {
  return json(rates(await bulletin(), code, full));
}

export function quotationRates(xml) {
  const values = {};
  for (const code of ['USD', 'EUR', 'GBP']) {
    const data = rates(xml, code, true);
    check(
      data.BultenNo &&
        data.Tarih &&
        Number.isFinite(Date.parse(data.Date)) &&
        [data.ForexAlis, data.ForexSatis].every((n) => Number.isFinite(Number(n)) && Number(n) > 0),
      502,
      'TCMB bülteninde eksik kur bilgisi var.',
    );
    values.date = data.Date;
    values.bulletinNo = data.BultenNo;
    values[code.toLowerCase() + 'Buying'] = data.ForexAlis;
    values[code.toLowerCase() + 'Selling'] = data.ForexSatis;
  }
  return values;
}

export function rateFreshness(date, now = Date.now()) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
  check(parts, 502, 'TCMB bülten tarihi geçersiz.');
  const [, month, day, year] = parts;
  const iso = `${year}-${month}-${day}`;
  const stamp = Date.parse(iso + 'T00:00:00Z');
  check(Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === iso, 502, 'TCMB bülten tarihi geçersiz.');
  const ageDays = Math.floor((now - stamp) / 86400000);
  check(ageDays >= -1, 502, 'TCMB bülten tarihi gelecekte.');
  return { bulletinDate: iso, ageDays: Math.max(0, ageDays), stale: ageDays > 4 };
}

export async function currencyTable() {
  const table = quotationRates(await bulletin());
  return json({ ...table, ...rateFreshness(table.date), fetchedAt: new Date().toISOString() });
}

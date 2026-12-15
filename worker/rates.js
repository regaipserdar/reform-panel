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
  return res.text();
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

export async function currencyTable() {
  return json(quotationRates(await bulletin()));
}

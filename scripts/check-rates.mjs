import { quotationRates, rateFreshness } from '../worker/rates.js';
const response = await fetch('https://www.tcmb.gov.tr/kurlar/today.xml', { signal: AbortSignal.timeout(10000) });
if (!response.ok) throw Error('TCMB yanıtı: ' + response.status);
const rates = quotationRates(await response.text());
console.log(JSON.stringify({ ...rates, ...rateFreshness(rates.date), checkedAt: new Date().toISOString() }, null, 2));

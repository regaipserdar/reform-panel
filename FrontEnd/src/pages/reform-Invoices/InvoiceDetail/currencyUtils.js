export async function loadRates(pb) {
  const data = await pb.send('/api/custom/tcmb/rates');
  const currencies = {};
  for (const code of ['USD', 'EUR', 'GBP']) {
    const key = code.toLowerCase();
    const forexBuying = Number(data[key + 'Buying']),
      forexSelling = Number(data[key + 'Selling']);
    if (![forexBuying, forexSelling].every((rate) => Number.isFinite(rate) && rate > 0))
      throw Error('Eksik kur bilgisi.');
    currencies[code] = { forexBuying, forexSelling };
  }
  return { date: data.date, bulletinNo: data.bulletinNo, currencies, stale: data.stale, fetchedAt: data.fetchedAt };
}

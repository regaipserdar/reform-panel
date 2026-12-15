// Use a single TCMB bulletin for all three currencies. Never mix dates and values.
export function formatRates(row) {
  const currencies = {};
  for (const kod of ['USD', 'EUR', 'GBP']) {
    const key = kod.toLowerCase();
    const forexBuying = Number(row[key+'Buying']);
    const forexSelling = Number(row[key+'Selling']);
    if (![forexBuying, forexSelling].every(rate => Number.isFinite(rate) && rate > 0)) {
      throw new Error('Eksik kur bilgisi.');
    }
    currencies[kod] = { kod, birim: 1, forexBuying, forexSelling };
  }
  const date = new Date(row.date);
  if (!row.bulletinNo || !Number.isFinite(date.getTime())) throw new Error('Bülten tarihi bulunamadı.');
  return {date: row.date, turkishDate: date.toLocaleDateString('tr-TR'), bulletinNo: row.bulletinNo, currencies};
}

async function activeRates(pb) {
  const result = await pb.collection('exchange_rates').getList(1,1,{sort:'-created',filter:'active = true'});
  return result.items[0];
}

export async function fetchExchangeRates(pb) {
  const saved = await activeRates(pb);
  if (!saved) throw new Error('Kayıtlı kur bulunamadı.');
  return formatRates(saved);
}

export async function updateExchangeRates(pb) {
  const data = await pb.send('/api/custom/tcmb/rates');
  const result = formatRates(data);
  const old = await activeRates(pb);
  if (old && Object.keys(data).every(key => data[key] === old[key])) return result;
  const table = pb.collection('exchange_rates');
  if (old && !old.teklifler?.length) {
    await table.update(old.id, data);
  } else {
    await table.create({...data, active:true, teklifler:[]});
    if (old) await table.update(old.id,{active:false});
  }
  return result;
}

// Currency conversion function with TRY support
export const convertCurrency = (amount, fromCurrency, toCurrency, rates) => {
    if (!amount || isNaN(amount)) return 0;
    if (!rates?.currencies) {
        console.warn('Exchange rates not available for conversion');
        return amount;
    }

    // Normalize currency codes
    fromCurrency = fromCurrency === 'TL' ? 'TRY' : fromCurrency;
    toCurrency = toCurrency === 'TL' ? 'TRY' : toCurrency;
    
    if (fromCurrency === toCurrency) return amount;

    try {
        if (fromCurrency === 'TRY') {
            return amount / rates.currencies[toCurrency].forexSelling;
        }
        
        if (toCurrency === 'TRY') {
            return amount * rates.currencies[fromCurrency].forexSelling;
        }
        
        const amountInTRY = amount * rates.currencies[fromCurrency].forexSelling;
        return amountInTRY / rates.currencies[toCurrency].forexSelling;
    } catch (error) {
        console.error('Currency conversion failed:', error);
        return amount;
    }
};

// Format currency with better error handling and TRY support
export const formatCurrency = (amount, currency = 'TRY') => {
    if (!amount || isNaN(amount)) return '0,00';
    
    try {
        // Handle special case for Turkish Lira
        if (currency === 'TL') {
            currency = 'TRY';
        }

        const options = {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        };

        // Use tr-TR locale for proper Turkish formatting
        return new Intl.NumberFormat('tr-TR', options).format(amount);
    } catch (error) {
        console.error('Currency formatting failed:', error);
        // Fallback formatting for Turkish Lira
        if (currency === 'TRY') {
            return `₺${amount.toFixed(2).replace('.', ',')}`;
        }
        // Fallback for other currencies
        return `${amount.toFixed(2)} ${currency}`;
    }
};

// Calculate totals with TRY support
export const calculateTotals = (items, exchangeRates, baseCurrency = 'TRY') => {
    if (!items?.length || !exchangeRates?.currencies) {
        return { TRY: 0 };
    }
    
    try {
        const totals = {
            TRY: 0,
            USD: 0,
            EUR: 0,
            GBP: 0
        };
        
        items.forEach(item => {
            const amount = parseFloat(item.total_amount || item.total || 0);
            // Normalize currency code
            const currency = (item.currency === 'TL' ? 'TRY' : item.currency) || baseCurrency;
            
            Object.keys(totals).forEach(targetCurrency => {
                const convertedAmount = convertCurrency(
                    amount,
                    currency,
                    targetCurrency,
                    exchangeRates
                );
                totals[targetCurrency] += convertedAmount;
            });
        });
        
        return totals;
    } catch (error) {
        console.error('Total calculation failed:', error);
        return { TRY: 0 };
    }
};

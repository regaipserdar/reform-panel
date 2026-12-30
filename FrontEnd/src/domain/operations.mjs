const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export function maintenanceCost(row) {
  const values = ['quantity', 'unit_cost', 'labor_cost', 'vat_rate'].map((k) => Number(row[k]));
  if (values.some((n) => !Number.isFinite(n) || n < 0) || values[0] <= 0 || values[3] > 100)
    throw Error('Miktar pozitif; maliyetler sıfır veya üzeri; KDV %0–100 olmalı.');
  const [quantity, unit, labor, vat] = values;
  const subtotal = round(quantity * unit + labor);
  const tax = round(subtotal * vat / 100);
  const total = round(subtotal + tax);
  if (!Number.isSafeInteger(Math.round(total * 100))) throw Error('Tutar çok büyük.');
  return { subtotal, tax, total };
}
export function maintenanceDue(row, odometer, today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' })) {
  if (row.status !== 'Planlandı') return row.status;
  return (row.due_date && row.due_date.slice(0, 10) <= today) || (Number(row.due_km) > 0 && Number(odometer) >= Number(row.due_km))
    ? 'Bakım zamanı geldi' : 'Planlandı';
}
export function inventoryTotals(rows) {
  const totals = {};
  for (const row of rows) {
    if (!(Number(row.stock_quantity) > 0)) continue;
    const code = row.currency === 'TL' ? 'TRY' : row.currency || 'TRY';
    totals[code] = round((totals[code] || 0) + Number(row.stock_quantity) * Number(row.purchase_price_excl_vat || 0));
  }
  return totals;
}

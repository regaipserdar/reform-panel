export const currencyCode = (code) => !code || code === 'TL' ? 'TRY' : code === 'YEN' ? 'JPY' : code;
export const quantityText = (value) => Number(value || 0).toLocaleString('tr-TR', { maximumFractionDigits: 6 });
export const movementNames = { in: 'Stok girişi', out: 'Stok çıkışı', count: 'Sayım', opening: 'Açılış stoğu' };
export function stockState(row) {
  if (Number(row.stock_quantity) <= 0) return 'empty';
  if (Number(row.minimum_stock) > 0 && Number(row.stock_quantity) <= Number(row.minimum_stock)) return 'low';
  return 'healthy';
}
export function stockChange(before, kind, value) {
  if (!['string','number'].includes(typeof value) || String(value).trim() === '' || !Number.isFinite(Number(value))) throw Error('Geçerli bir miktar girin.');
  const quantity = Number(value);
  if (quantity < 0 || quantity > 1e9 || !['in','out','count'].includes(kind) || (kind !== 'count' && quantity === 0))
    throw Error('Giriş ve çıkış miktarı sıfırdan büyük olmalı.');
  const after = Math.round((kind === 'count' ? quantity : Number(before) + (kind === 'in' ? quantity : -quantity)) * 1e6) / 1e6;
  if (after < 0) throw Error('Çıkış miktarı mevcut stoktan fazla olamaz.');
  if (!Number.isFinite(after) || after > 1e9) throw Error('Stok miktarı çok büyük.');
  return { before: Number(before), after, delta: Math.round((after - before) * 1e6) / 1e6, quantity };
}
export function filterInventory(rows, filters) {
  const query = (filters.search || '').trim().toLocaleLowerCase('tr-TR');
  const selected = rows.filter((row) => {
    const state = stockState(row);
    return (!query || [row.product_name, row.product_code, row.storage_location, row.expand?.supplier?.supplier_name]
      .some((value) => String(value || '').toLocaleLowerCase('tr-TR').includes(query))) &&
      (!filters.status || filters.status === 'all' || (filters.status === 'available' ? row.stock_quantity > 0 : filters.status === 'critical' ? state !== 'healthy' : state === filters.status)) &&
      (!filters.category || row.category_relation?.includes(filters.category)) &&
      (!filters.supplier || row.supplier === filters.supplier) &&
      (!filters.currency || currencyCode(row.currency) === filters.currency);
  });
  const sort = filters.sort || 'name';
  return selected.sort((a, b) => {
    const order = sort === 'quantity' ? a.stock_quantity - b.stock_quantity : sort === '-quantity' ? b.stock_quantity - a.stock_quantity :
      sort === 'updated' ? (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0) :
      sort === 'critical' ? ({ empty: 0, low: 1, healthy: 2 }[stockState(a)] - { empty: 0, low: 1, healthy: 2 }[stockState(b)]) : 0;
    return order || (a.product_name || '').localeCompare(b.product_name || '', 'tr') || a.id.localeCompare(b.id);
  });
}
export function inventoryCSV(rows) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const header = ['Ürün kodu','Ürün','Kategori','Tedarikçi','Konum','Stok','Birim','Minimum stok','Durum','Para birimi','Alış fiyatı (KDV hariç)','Stok değeri (KDV hariç)'];
  const status = { healthy: 'Yeterli', low: 'Kritik', empty: 'Tükendi' };
  const data = rows.map((row) => [row.product_code,row.product_name,row.expand?.category_relation?.map((c) => c.brand_name).join(', '),
    row.expand?.supplier?.supplier_name,row.storage_location,row.stock_quantity,row.stock_type,row.minimum_stock || 0,status[stockState(row)],
    currencyCode(row.currency),row.purchase_price_excl_vat,Number((Number(row.stock_quantity) * Number(row.purchase_price_excl_vat)).toFixed(2))]);
  return '\uFEFF' + [header,...data].map((row) => row.map(cell).join(';')).join('\r\n');
}

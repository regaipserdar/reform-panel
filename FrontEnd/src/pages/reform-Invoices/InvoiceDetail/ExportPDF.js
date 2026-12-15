import { jsPDF } from 'jspdf';
import regular from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf';
import bold from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf';
import logo from '../../../assets/images/logo.png';
import { dateText, money, lineAmount } from './quote.mjs';

async function asset(url) {
  const res = await fetch(url);
  if (!res.ok) throw Error('Belge kaynağı yüklenemedi.');
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

// Draw only customer-facing data. No editor controls, internal costs or version history.
export async function makeDocument(d, pricing, bulletin) {
  const [normal, strong, image] = await Promise.all([regular, bold, logo].map(asset));
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  for (const [style, font] of [
    ['normal', normal],
    ['bold', strong],
  ]) {
    pdf.addFileToVFS(style + '.ttf', font);
    pdf.addFont(style + '.ttf', 'Reform', style);
  }
  pdf.setProperties({
    title: d.invoice_number + ' · ' + d.title,
    author: 'Reform Yangın ve Yapı Teknolojileri',
  });
  const blue = '#28469d',
    ink = '#17283d',
    gray = '#50617b';
  let y;
  const font = (size = 10, weight = false, color = ink) =>
    pdf
      .setFont('Reform', weight ? 'bold' : 'normal')
      .setFontSize(size)
      .setTextColor(color);
  function header() {
    pdf.addImage('data:image/png;base64,' + image, 'PNG', 15, 13, 39, 0, 'logo');
    font(15, true, blue).text('TEKLİF', 195, 18, { align: 'right' });
    font(9).text(d.invoice_number, 195, 24, { align: 'right' });
    pdf.setDrawColor(212, 221, 233).line(15, 30, 195, 30);
    y = 39;
  }
  function room(height) {
    if (y + height > 272) {
      pdf.addPage();
      header();
      return true;
    }
    return false;
  }
  function text(value, size = 10, weight = false, color = ink) {
    if (!value) return;
    const lines = font(size, weight, color).splitTextToSize(String(value), 177);
    for (const line of lines) {
      room(7);
      font(size, weight, color).text(line, 15, y);
      y += size * 0.45 + 1;
    }
  }
  header();
  text(d.title, 14, true);
  text(
    'Teklif tarihi  ' +
      dateText(d.invoice_date) +
      '     Geçerlilik  ' +
      dateText(d.valid_until) +
      '     Son ödeme  ' +
      dateText(d.due_date),
    9,
    false,
    gray,
  );
  y += 5;
  text(d.customer.name, 11, true, blue);
  text(d.customer.customer_address, 9);
  if (d.customer.tax_number)
    text([d.customer.tax_office, d.customer.tax_number].filter(Boolean).join(' · '), 9);
  text(d.customer.selectedContacts.map((c) => [c.name, c.surname].filter(Boolean).join(' ')).join(', '), 9);
  if (d.customer.showAdditionalNotes) text(d.customer.additionalNotes, 9);
  y += 5;
  function tableHead() {
    room(20);
    pdf.setFillColor(238, 243, 250).rect(15, y - 6, 180, 10, 'F');
    font(9, true, blue).text('Ürün / hizmet', 18, y);
    for (const [label, x] of [
      ['Miktar', 113],
      ['Birim fiyat', 151],
      ['Tutar', 192],
    ])
      pdf.text(label, x, y, { align: 'right' });
    y += 11;
  }
  if (d.products.length) tableHead();
  for (const p of d.products) {
    const lines = font(9).splitTextToSize(String(p.product_name || '—'), 65);
    if (room(Math.min(lines.length * 5 + 6, 200))) tableHead();
    for (const [value, x] of [
      [
        Number(p.quantity).toLocaleString('tr-TR', { maximumFractionDigits: 8 }) +
          ' ' +
          (p.selectedStockType || ''),
        113,
      ],
      [money(p.unitPrice, p.currency), 151],
      [money(lineAmount(p, p.currency, d.rates), p.currency), 192],
    ]) {
      const size = Math.min(9, (9 * 36) / Math.max(1, font(9).getTextWidth(value)));
      font(size).text(value, x, y, { align: 'right' });
    }
    for (const line of lines) {
      if (room(6)) tableHead();
      font(9).text(line, 18, y);
      y += 5;
    }
    if (p.isManual && p.description) text(p.description, 8, false, gray);
    pdf.line(15, y, 195, y);
    y += 8;
  }
  room(26);
  font(12, true, blue).text('Teklif toplamı    ' + money(pricing.totals[d.currency], d.currency), 195, y, {
    align: 'right',
  });
  y += 8;
  if (d.currency !== 'TRY') {
    font(9).text('TL karşılığı    ' + money(pricing.totals.TRY), 195, y, { align: 'right' });
    y += 7;
  }
  if (bulletin) text('TCMB bülteni  ' + bulletin, 8, false, gray);
  if (d.rates)
    text(
      Object.entries(d.rates.currencies)
        .map(
          ([code, r]) =>
            code + ' / TRY  ' + r.forexSelling.toLocaleString('tr-TR', { minimumFractionDigits: 4 }),
        )
        .join('      '),
      8,
      false,
      gray,
    );
  let group;
  for (const n of d.notes) {
    if (group !== n.category) {
      room(17);
      y += 4;
      text(n.category, 10, true, blue);
      group = n.category;
    }
    text(n.text, 9);
    y += 1;
  }
  y += 4;
  text('Lütfen imzalı ve kaşeli onayınızla birlikte fatura bilgilerinizi de iletin.', 9, false, gray);
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.line(15, 277, 195, 277);
    font(8, true).text('Reform Yangın ve Yapı Teknolojileri Ltd. Şti.', 15, 283);
    font(8, false, gray).text(
      'info@reformyangin.com   ·   0850 888 19 81   ·   www.reformyangin.com',
      15,
      289,
    );
    pdf.text(page + ' / ' + pages, 195, 289, { align: 'right' });
  }
  return pdf;
}

export async function generatePDF(d, pricing, bulletin) {
  const pdf = await makeDocument(d, pricing, bulletin);
  pdf.save('Teklif-' + d.invoice_number.replace(/[^\w.-]/g, '-') + '.pdf');
}

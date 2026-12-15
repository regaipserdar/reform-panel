import { getPlatformProxy } from 'wrangler';
import { hash } from 'bcryptjs';

// This path corresponds to wrangler dev --persist-to .wrangler/demo.
// Never seed the imported database in .wrangler/state.
const demo = await getPlatformProxy({ persist: { path: '.wrangler/demo/v3' }, remoteBindings: false });
try {
  const { DB } = demo.env;
  if (await DB.prepare('SELECT id FROM users LIMIT 1').first()) {
    console.log('Mevcut demo hesapları ve verileri korunuyor.');
  } else {
    const password = crypto.randomUUID();
    const digest = await hash(password, 10);
    const inserts = [
      DB.prepare('INSERT INTO users (id,name,email,username,password,role) VALUES (?,?,?,?,?,?)').bind(
        'admin',
        'Demo Yönetici',
        'admin@example.test',
        'admin',
        digest,
        'admin',
      ),
    ];
    const now = new Date().toISOString();
    for (const [table, rows] of Object.entries({
      category: [{ brand_name: 'Bakım ekipmanları', category_type: '["Ürün"]' }],
      supplier: [{ supplier_name: 'Deneme Tedarik' }],
      personel: [{ name: 'Deneme', surname: 'Kişisi', position: 'Koordinatör' }],
      customers: ['Demo Atölye', 'Örnek Mağaza', 'Test Merkezi', 'Deneme Müşteri'].map((name, i) => ({
        name,
        kurumsallik: i === 3 ? 'bireysel' : 'kurumsal',
        customer_contact: '["personel1"]',
        customer_address: 'Örnek adres ' + (i + 1),
      })),
      products: [
        'Bakım Seti',
        'Kontrol Etiketi',
        'Montaj Aparatı',
        'Kablo Kanalı',
        'İşaret Levhası',
        'Saklama Kutusu',
      ].map((product_name, i) => ({
        product_name,
        product_code: 'TEST-0' + (i + 1),
        stock_quantity: 15 + i,
        currency: 'TL',
        category_relation: '["category1"]',
        supplier: 'supplier1',
        sales_price_excl_vat: 100 + i * 50,
        sales_price_incl_vat: 120 + i * 60,
        kdv_vat_rate: 20,
      })),
      invoices: ['Yıllık bakım', 'Malzeme tedariği', 'Montaj hizmeti'].map((title, i) => ({
        title,
        customer: 'customers' + (i + 1),
        invoice_number: 'DEMO-0' + (i + 1),
        status: ['Taslak', 'Onaylandı', 'Beklemede'][i],
        currency: 'TRY',
        version: 1,
        total_amount: JSON.stringify({ TRY: 1200 * (i + 1) }),
        amount_try: 1200 * (i + 1),
        notes: '[]',
        version_history: '[]',
        products: '[]',
        invoice_date: now.slice(0, 10),
      })),
      events: ['Atölye ziyareti', 'Bakım planlaması', 'Teklif görüşmesi'].map((title, i) => ({
        title,
        description: 'Örnek etkinlik',
        event_type: '["Bakım"]',
        status: 'Planlandı',
        customer_id: JSON.stringify(['customers' + (i + 1)]),
        location: 'Demo ofis',
        start_date: new Date(Date.now() + (i + 1) * 86400000).toISOString(),
        end_date: new Date(Date.now() + (i + 1) * 86400000 + 3600000).toISOString(),
      })),
    })) {
      for (const [i, row] of rows.entries()) {
        const data = { id: table + (i + 1), created: now, updated: now, ...row };
        inserts.push(
          DB.prepare(
            'INSERT INTO ' +
              table +
              ' (' +
              Object.keys(data).join(',') +
              ') VALUES (' +
              Object.keys(data)
                .map(() => '?')
                .join(',') +
              ')',
          ).bind(...Object.values(data)),
        );
      }
    }

    await DB.batch(inserts);
    console.log('Demo hesabı', 'admin@example.test', password);
  }
  console.log('Demo adresi http://localhost:50580');
} finally {
  await demo.dispose();
}

// System families are sourced from reformyangin.com. Templates are editable ERP
// suggestions, not the company's verified SKU list or engineering specifications.
const base = 'https://www.reformyangin.com/tr-TR/urun-ve-sistemler/';
const extinguishing = base + 'yangin-sondurme-sistemleri/index.html';
const family = (key, name, prefix, group, source, items, type = 'Ürün') => ({
  key, name, prefix, group, source, type,
  templates: items.map(([suffix, title, unit, fields]) => ({
    key: key + '-' + suffix, title, unit, fields: ['Marka', 'Model', ...fields],
    namePattern: title + ' · {Marka} {Model}',
  })),
});
export const catalog = [
  family('alarm', 'Yangın algılama ve ihbar', 'YAL', 'Yangın algılama', base + 'yangin-algilama-ve-ihbar-sistemleri/index.html', [
    ['detector', 'Yangın dedektörü', 'Adet', ['Algılama türü', 'Sistem tipi', 'Panel uyumluluğu', 'Besleme']],
    ['panel', 'Yangın alarm paneli', 'Adet', ['Sistem tipi', 'Çevrim / bölge sayısı', 'Kapasite', 'Besleme']],
    ['button', 'Yangın ihbar butonu', 'Adet', ['Sistem tipi', 'Montaj şekli', 'Koruma sınıfı']],
    ['sounder', 'Siren / flaşör', 'Adet', ['Uyarı tipi', 'Besleme', 'Koruma sınıfı']],
    ['module', 'Algılama giriş / çıkış modülü', 'Adet', ['Giriş / çıkış sayısı', 'Panel uyumluluğu']],
  ]),
  family('water', 'Sulu söndürme', 'SUL', 'Yangın söndürme', extinguishing + '?q=sulu-sondurme-sistemleri', [
    ['sprinkler', 'Sprinkler başlığı', 'Adet', ['Tip / yön', 'Bağlantı ölçüsü', 'K faktörü', 'Sıcaklık sınıfı']],
    ['valve', 'Yangın tesisatı vanası', 'Adet', ['Vana tipi', 'Çap', 'Bağlantı', 'Basınç sınıfı']],
    ['pipe', 'Yangın tesisatı borusu', 'Metre', ['Malzeme', 'Çap', 'Et kalınlığı', 'Kaplama']],
    ['fitting', 'Boru bağlantı / askı elemanı', 'Adet', ['Eleman tipi', 'Ölçü', 'Malzeme', 'Bağlantı']],
    ['switch', 'Akış / izleme anahtarı', 'Adet', ['Anahtar tipi', 'Çap', 'Elektrik bağlantısı']],
    ['cabinet', 'Yangın dolabı', 'Adet', ['Dolap tipi', 'Hortum uzunluğu', 'Bağlantı ölçüsü', 'Montaj şekli']],
    ['hydrant', 'Yangın hidrantı', 'Adet', ['Hidrant tipi', 'Çap', 'Çıkış sayısı', 'Bağlantı']],
    ['tank', 'Yangın su deposu', 'Adet', ['Hacim', 'Malzeme', 'Ölçüler', 'Bağlantılar']],
    ['mist', 'Su sisi söndürme ünitesi', 'Set', ['Sistem tipi', 'Çalışma basıncı', 'Nozul tipi', 'Proje referansı']],
  ]),
  family('foam', 'Köpüklü söndürme', 'KOP', 'Yangın söndürme', extinguishing + '?q=kopuklu-sondurme-sistemleri', [
    ['agent', 'Köpük konsantresi', 'Litre', ['Konsantre tipi', 'Karışım oranı', 'Ambalaj', 'Üretici dokümanı']],
    ['monitor', 'Köpük monitörü', 'Adet', ['Kumanda tipi', 'Debi', 'Bağlantı ölçüsü']],
    ['pump', 'Köpük pompası', 'Adet', ['Debi', 'Basınç', 'Tahrik tipi']],
    ['cart', 'Mobil köpük ünitesi', 'Set', ['Tank kapasitesi', 'Hortum', 'Nozul tipi']],
  ]),
  family('gas', 'Gazlı söndürme', 'GAZ', 'Yangın söndürme', extinguishing + '?q=gazli-sondurme-sistemleri', [
    ['cylinder', 'Gazlı söndürme silindiri', 'Adet', ['Söndürücü ajan', 'Silindir hacmi', 'Dolum miktarı', 'Çalışma basıncı']],
    ['nozzle', 'Gazlı söndürme nozulu', 'Adet', ['Ajan uyumluluğu', 'Bağlantı ölçüsü', 'Orifis / proje referansı']],
    ['release', 'Söndürme kontrol ekipmanı', 'Adet', ['Ekipman tipi', 'Sistem uyumluluğu', 'Besleme']],
  ]),
  family('cabinet', 'Pano içi söndürme', 'PNO', 'Yangın söndürme', extinguishing + '?q=pano-ici-sondurme-sistemleri', [
    ['kit', 'Pano içi söndürme seti', 'Set', ['Sistem tipi', 'Söndürücü ajan', 'Silindir kapasitesi', 'Proje referansı']],
    ['tube', 'Pano içi algılama borusu', 'Metre', ['Sistem uyumluluğu', 'Boru ölçüsü']],
  ]),
  family('pump', 'Yangın pompaları', 'PMP', 'Yangın söndürme', extinguishing + '?q=yangin-pompalari', [
    ['main', 'Yangın pompası', 'Adet', ['Pompa tipi', 'Debi', 'Basma yüksekliği', 'Motor gücü', 'Tahrik tipi']],
    ['jockey', 'Jokey pompa', 'Adet', ['Debi', 'Basma yüksekliği', 'Motor gücü']],
    ['controller', 'Pompa kontrol panosu', 'Adet', ['Tahrik tipi', 'Motor gücü', 'Besleme', 'Koruma sınıfı']],
  ]),
  family('hood', 'Davlumbaz söndürme', 'DVL', 'Yangın söndürme', extinguishing, [
    ['kit', 'Davlumbaz söndürme seti', 'Set', ['Söndürücü ajan', 'Kapasite', 'Nozul adedi', 'Proje referansı']],
  ]),
  family('smoke', 'Duman tahliyesi', 'DUM', 'Bina teknolojileri', base + 'duman-tahliye-sistemleri/index.html', [
    ['vent', 'Duman tahliye kapağı', 'Adet', ['Ölçüler', 'Açma mekanizması', 'Montaj tipi']],
    ['curtain', 'Duman perdesi', 'Metrekare', ['Ölçüler', 'Montaj tipi', 'Üretici sınıflandırması']],
  ]),
  family('passive', 'Pasif yangın koruma', 'PAS', 'Bina teknolojileri', base + 'pasif-yangin-koruma-sistemleri/index.html', [
    ['seal', 'Yangın durdurucu dolgu', 'Adet', ['Ürün tipi', 'Ambalaj', 'Uygulama yüzeyi', 'Üretici sistem referansı']],
    ['transit', 'Tesisat geçiş yalıtımı', 'Set', ['Geçiş tipi', 'Ölçü', 'Yüzey tipi', 'Üretici sistem referansı']],
  ]),
  family('cctv', 'CCTV ve görüntüleme', 'CTV', 'Zayıf akım', base + 'cctv-kamera-sistemleri/index.html', [
    ['camera', 'Güvenlik kamerası', 'Adet', ['Kamera tipi', 'Çözünürlük', 'Lens', 'Besleme', 'Koruma sınıfı']],
    ['recorder', 'Görüntü kayıt cihazı', 'Adet', ['Kanal sayısı', 'Disk yuvası', 'Kayıt kapasitesi']],
    ['thermal', 'Termal kamera', 'Adet', ['Çözünürlük', 'Lens', 'Ölçüm aralığı', 'Üretici dokümanı']],
  ]),
  family('audio', 'Acil anons ve seslendirme', 'ANS', 'Zayıf akım', base + 'acil-anons-ve-seslendirme-sistemleri/index.html', [
    ['speaker', 'Anons hoparlörü', 'Adet', ['Güç', 'Hat tipi', 'Montaj tipi']],
    ['amplifier', 'Anons amplifikatörü', 'Adet', ['Güç', 'Kanal sayısı', 'Bölge sayısı']],
    ['console', 'Anons kontrol ünitesi', 'Adet', ['Bölge sayısı', 'Sistem uyumluluğu']],
  ]),
  family('lighting', 'Acil aydınlatma ve yönlendirme', 'AYD', 'Zayıf akım', base + 'acil-aydinlatma-ve-yonlendirme-sistemleri/index.html', [
    ['light', 'Acil aydınlatma armatürü', 'Adet', ['Güç', 'Çalışma süresi', 'Montaj tipi', 'Batarya']],
    ['sign', 'Acil yönlendirme armatürü', 'Adet', ['Piktogram / yön', 'Görüş mesafesi', 'Çalışma süresi', 'Montaj tipi']],
  ]),
  family('hvac', 'GMP / HVAC / iklimlendirme', 'HVK', 'Bina teknolojileri', base + 'gmp---hvac---iklimlendirme/index.html', [
    ['unit', 'İklimlendirme ünitesi', 'Adet', ['Ünite tipi', 'Kapasite', 'Hava debisi', 'Besleme', 'Filtre sınıfı']],
    ['cooling', 'Soğutma ünitesi', 'Adet', ['Kapasite', 'Soğutucu akışkan', 'Besleme']],
  ]),
  family('automation', 'SCADA ve otomasyon', 'OTO', 'Bina teknolojileri', base + 'scada--otomasyon/index.html', [
    ['control', 'Otomasyon kontrolörü', 'Adet', ['Protokol', 'Giriş / çıkış sayısı', 'Besleme']],
    ['sensor', 'Bina otomasyon sensörü', 'Adet', ['Ölçülen değer', 'Ölçüm aralığı', 'Çıkış sinyali']],
    ['software', 'SCADA yazılım lisansı', 'Lisans', ['Sürüm', 'Nokta sayısı', 'Lisans süresi']],
  ]),
];
export const serviceCatalog = [
  ['design', 'Proje ve danışmanlık', 'PRJ', 'projelendirme-ve-danismanlik'],
  ['supply', 'Malzeme tedariki', 'TED', 'malzeme-temini'],
  ['contract', 'Montaj ve taahhüt', 'MNT', 'taahhut'],
  ['commission', 'Süpervizörlük ve devreye alma', 'DVR', 'supervizorluk-ve-devreye-alma'],
  ['maintenance', 'Periyodik bakım', 'BKM', 'periyodik-bakim'],
  ['tightness', 'Oda sızdırmazlık testi', 'SZD', null],
].map(([key,name,prefix,slug]) => ({key,name,prefix,group:'Hizmetler',type:key==='maintenance'?'Düzenli Bakim':'Hizmet',
  source:slug?'https://www.reformyangin.com/tr-TR/hizmet/'+slug+'/index.html':extinguishing+'?q=oda-sizdirmazlik-testi',
  fields:['Sistem / tesis', 'İş kapsamı', 'Mahal', 'Sorumlu kişi', 'Planlanan tarih', ...({
    design:['Keşif bilgileri', 'Çizim / doküman listesi', 'Revizyon kapsamı'],
    supply:['Malzeme listesi', 'Teslim yeri', 'Termin', 'Nakliye kapsamı'],
    contract:['Metraj', 'İş programı', 'Montaj kapsamı', 'Teslim tutanağı'],
    commission:['Sistem / ekipman listesi', 'Devreye alma kapsamı', 'Kabul tutanağı', 'Eğitim kapsamı'],
    maintenance:['Ekipman listesi', 'Ziyaret sıklığı', 'Bakım kapsamı', 'Yedek parça kapsamı', 'Servis raporu'],
    tightness:['Test edilecek oda', 'Sistem / proje referansı', 'Test kapsamı', 'Rapor teslimi'],
  }[key]), 'Hariç tutulan işler'],
}));
export const templates = catalog.flatMap(group => group.templates.map(template => ({...template,categoryKey:group.key})));
export const units = ['Adet','Set','Metre','Metrekare','Kilogram','Litre','Paket','Lisans'];
export const templateUnits = [...units,'İş','Ziyaret','Adam-gün'];
export function validateTemplate(value) {
  if (!value.title?.trim() || value.title.length>160) throw Error('Şablon adı 1–160 karakter olmalı.');
  if (!templateUnits.includes(value.unit)) throw Error('Geçerli bir birim seçin.');
  const fields=value.spec_fields;
  if (!Array.isArray(fields) || fields.length>40 || fields.some(field=>typeof field!=='string' || !field.trim() || field.length>80 || /[{}\n\r]/.test(field) || ['__proto__','constructor','prototype'].includes(field))) throw Error('En fazla 40 teknik alan ekleyin. Alan adları 1–80 karakter olmalı.');
  const names=fields.map(field=>field.trim().toLocaleLowerCase('tr-TR'));
  if(new Set(names).size!==names.length)throw Error('Teknik alan adları tekrarlanamaz.');
  if(typeof value.name_pattern!=='string' || !value.name_pattern.trim() || value.name_pattern.length>500)throw Error('Adlandırma kalıbı 1–500 karakter olmalı.');
  const placeholders=[...value.name_pattern.matchAll(/\{([^{}]+)\}/g)].map(match=>match[1]);
  if(placeholders.some(name=>!fields.includes(name)))throw Error('Kalıptaki {alan} adları teknik alan listesinde bulunmalı.');
  if(/[{}]/.test(value.name_pattern.replace(/\{[^{}]+\}/g,'')))throw Error('Kalıptaki süslü parantezleri kontrol edin.');
}
export const templateName = (pattern,specs={}) => pattern.replace(/\{([^{}]+)\}/g,(_,key)=>specs[key] || '').replace(/\s+/g,' ').replace(/\s*[·,\-]\s*$/,'').trim();
export const catalogId = key => 'rfcat_' + key;
export function validateSpecs(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object' || Object.getPrototypeOf(value)!==Object.prototype) throw Error('Teknik bilgiler alan-değer biçiminde olmalı.');
  if (Object.keys(value).length>40 || Object.entries(value).some(([key,val])=> !key.trim() || key.length>80 || ['__proto__','constructor','prototype'].includes(key) || typeof val!=='string' || val.length>1000)) throw Error('Teknik bilgiler en fazla 40 alan ve alan başına 1.000 karakter içerebilir.');
  return value;
}

# Reform Panel inceleme rehberi

Bu rehber inceleme kapsamını ve doğrulama noktalarını açıklar. Hatasızlık garantisi değildir. Değişiklikler yerel çalışma ağacındadır; uzak ortama dağıtılmadı.

## Çalıştırma ve kontroller

Depo kökünden:

```sh
npm run setup
npm run db:local
npm run build
npm test
npm run test:ui
npm run check
npm run dev -- --port 58906
```

`db:local` yalnızca yerel D1’i günceller. Gerçek veriye işlem yapmadan önce yedek alın. Entegrasyon testleri `tests/fixture.mjs` ile ayrı, geçici D1/R2 oluşturur. `npm test` ile frontend build’i eşzamanlı çalıştırmayın: build sırasında assets klasörü yeniden oluşturulur.

## Veri akışı

- Yöneticiye özel `/reform-activity`, mevcut ve yeni `audit_log` kayıtlarını modül, tarih, kullanıcı/kayıt araması ve kayıt kimliğiyle süzer. Genel iş kayıtlarının oluşturma/düzenleme/silme, stok değişiklikleri ve hesap işlemleri de aynı günlüğe yazılır. Parola değerleri ve oturum anahtarları kaydedilmez.
- `0018_purchase_history.sql`: ürün kartı fiyatları `product_price_history` içinde anlık kopyalarla; gerçek alımlar `product_purchases` içinde tedarikçi, alım/kayıt tarihi, miktar, fiyat ve birimle saklanır. Alım, stok hareketi ve audit aynı D1 batch içindedir. Tekrar gönderim kimliği çift alımı engeller; sürüm koşulu eski stok üzerinden yazmayı reddeder.
- Alım karşılaştırması aynı ürün/tedarikçi/para birimi/birimle sınırlıdır. Geçerli alımlar alım tarihi, kayıt zamanı ve kimlik sırasına göre karşılaştırılır. İptal edilenler karşılaştırmaya girmez; önceki fiyat sıfırsa yüzde üretilmez. Alım kaydı ürün kartı fiyatını, teklif maliyet tablosunu veya muhasebe ödeme kaydını otomatik değiştirmez. [1.15.0 kapsam ve doğrulama](verification-1.15.0.md).
- `worker/index.js` kimlik/rol kontrolünden sonra kaynak işlemlerini yönlendirir. İş verileri sabit rolün modül izinlerine göre okunur/yazılır; sistem yönetimi yalnızca yöneticide kalır.
- `worker/schema.js` yazılabilir alanları ve seçim değerlerini belirler. `worker/write.js` normalizasyon, iş kuralları, sürüm koşulu ve değişiklik kaydını uygular.
- Takvim ve dashboard `loadCalendarData` / `useCalendarData` ile etkinlikleri, bakım işlerini ve araçları birlikte okur. Bakım için ayrıca bir etkinlik oluşturulmaz.
- Tarihli bakımlar takvimde, tarihsizler dahil tüm bakımlar Kanban’da görünür. İşlem, özgün `events` veya `vehicle_maintenance` kaydını günceller.
- Normal etkinlik saatleri UTC saklanır, takvimde cihaz saat diliminde gösterilir. Araç randevu formu Türkiye saatini kullanır. Bakım hedefi ve ödeme vadesi değerlendirmesi Türkiye tarihini kullanır.

## Durumlar ve renkler

Takvim etkinliği açıldığında önce bilgi özeti gösterilir. Yazma yetkisi olan kullanıcı Düzenle düğmesiyle forma geçer; Vazgeç alanları ve tarihleri kayıtlı değerlere döndürür. Kaydetmeden kapatıp yeniden açmak da bilgi görünümünü getirir. Salt okunur kullanıcıda Düzenle, Kaydet ve Sil sunulmaz. Bu akış etkinlik detay penceresindedir; açıkça seçilen durum/ödeme yönetimi ve Kanban sürükleme önerileri mevcut düzenleme akışını kullanır. [1.14.2 doğrulaması](verification-1.14.2.md).

Kanban varsayılan olarak **Duruma göre** gruplanır. Planlanan sütunu tarihi geçmiş, yakın, ileri tarihli ve tarihsiz başlamamış işleri içerir; devam eden, bekleyen, tamamlanan ve iptal edilen işler kendi durum sütunlarında kalır. **Zamana göre** seçeneğinde başlamamış işler, bugünden yedi gün sonrasının gece yarısına kadar olanlar (tarihi geçenler dahil) için Yaklaşan işler; diğerleri için İleri tarihli / Tarihsiz olarak ayrılır. Her kayıt bir kez görünür; gruplama ödeme toplamlarını veya kayıt verilerini değiştirmez.

Sürükleme yalnızca durum sütunlarında yönetim formunu açar; Duruma göre görünümünün Planlanan sütunu da buna dahildir. Kullanıcı kaydetmeden sunucuya yazılmaz; otomatik tarih sütunlarına bırakmak tarihi değiştirmez. Klavyede ve mobilde aynı işlemler kartın işlem menüsünden kullanılabilir. Kanban kartlarının renkli üst çizgileri kaldırılmıştır; renk bilgisi etiketlerde kalır. [1.14.1 doğrulaması](verification-1.14.1.md).

Otomatik renk durumla değişir; özel renk bir etikettir ve durumu değiştirmez. Filtre etkin olarak görünen rengi kullanır. FullCalendar’ın bağladığı menü dinleyicileri, güncel veri haritasından kayıt okur; önceki sürümdeki nesneye bağlı kalmaz. Dinleyiciler kaldırılırken temizlenir.

## Tahsilat ve ödeme modeli

Etkinliklerde ve bakımlarda aynı alanlar bulunur:

- Takip yönü: takip yok / tahsilat / ödeme.
- Beklenen toplam, birikimli alınan/ödenen toplam, para birimi, vade, son işlem tarihi ve not.
- Ödeme durumu tutarlardan hesaplanır. İşin tamamlanması veya iptali ödeme durumunu otomatik değiştirmez.
- Tutarlar iki ondalık basamakla sınırlandırılır ve normalize edilir. Alınan/ödenen toplam hedefi aşamaz. Ödeme varsa gerçekleşme tarihi gerekir; bu tarih gelecekte olamaz. Kalan tutar varsa vade gerekir.
- Ödeme kaydı varken para birimi ve takip yönü değiştirilmez. Ayrı para birimleri ve tahsilat/ödeme yönleri toplamlarda karıştırılmaz.
- Bunlar operasyonel takip alanlarıdır. Banka entegrasyonu, para transferi, otomatik muhasebe fişi, taksit tablosu veya kur çevrimi yoktur. Teklif tutarı ve bakım maliyeti otomatik değiştirilmez.
- Ödeme takibi açık etkinlik kalıcı silinemez; iptal edilebilir. İptal, ödeme alanlarını korur.

## Eşzamanlılık ve geçmiş

Renk/ödeme güncellemelerinde `expectedUpdated` zorunludur. Kayıt değişmişse 409 döner; arayüz formdaki değerleri korur ve güncel kaydın yeniden açılmasını ister. SQL güncellemesi ayrıca `id AND updated` koşuluyla yapılır. Güncelleme ve geçmiş kaydı aynı D1 batch’indedir; başarısız koşul geçmiş satırı oluşturmaz.

Yeni etkinlik işlemleri ve bakım işlemleri kullanıcı, tarih ve önceki/yeni alan değerleriyle kaydedilir. `/api/calendar/{events|vehicle_maintenance}/{id}/history` salt okunur, yönetici erişimli ve sayfalıdır. Eski etkinliklerin tüm geçmişi geri üretilemez; kayıt tutulmaya başlandığı andan sonraki işlemler gösterilir.

## Veri ve kurulum

`0010_calendar_planning.sql` yeni alanları mevcut kayıtları koruyarak ekler. Ödeme takibi varsayılan olarak kapalı, renk otomatik başlar. Yerel uygulama öncesi yedek `.wrangler/backups/before-1.6.0-20261229-234517/` altında alındı. Bu klasör Git’e dahil değildir.

Turnstile’ın canlı anahtarları henüz kullanıcı tarafından kurulmadı. Hazırlanan entegrasyon ve kurulum adımları: [turnstile.md](turnstile.md). Yerel girişte gerçek kullanıcı bilgileri gerekir; test ortamındaki örnek giriş gerçek veritabanına uygulanmaz.

## Önceki geliştirmeler

- [1.3.0 doğrulaması](verification-1.3.0.md): oturumlar, parola işlemleri, teklif yaşam döngüsü, kurlar, eski veri onarımları.
- [1.4.0 doğrulaması](verification-1.4.0.md): envanter ve stok hareketleri.
- [1.5.0 doğrulaması](verification-1.5.0.md): filo, servis/sorumlu bilgileri, bakım maliyetleri ve takvim bağlantısı.
- [1.6.0 doğrulaması](verification-1.6.0.md): profesyonel takvim, dashboard, Kanban, renkler ve ödeme takibi.
- [1.7.0 doğrulaması](verification-1.7.0.md): ürün formunu koruyarak hızlı tedarikçi ekleme ve otomatik seçim.

## Ürün kategorileri ve şablonlar

`0011_product_catalog.sql` kategori metadata alanlarını, 14 ürün + 6 hizmet kategorisini, ürünün ana kategorisini / şablonunu / teknik bilgilerini ve kod sayacını ekler. `0012_editable_catalog.sql` 44 ürün ve 6 hizmet kalıbını `product_templates` tablosuna taşır; tarihi kod öneklerini kategoriye ayıran `category_prefixes` tablosunu oluşturur. Örnek stok ürünü oluşturulmaz.

Ürün kodu öneği ana kategoriden alınır. Yeni ürün kodu boşsa sayaç artırma, ürün kaydı, stok açılış hareketi ve audit aynı D1 batch'indedir. Sayaç hem önceki değeri hem mevcut sayısal kodları dikkate alır; silinen otomatik kod tekrar verilmez. Başarısız koşullu kayıtlarda numara boşlukları oluşabilir; numaralar kesintisiz olma garantisi taşımaz. Yeni/değiştirilen dolu kodlarda aynı kodu kaydetme koşulu SQL içinde denetlenir. Eski içe aktarılmış kopya kodlar otomatik değiştirilmez.

Kategori öneği değiştirilebilir; eski ürünler yeniden numaralanmaz. Eski önek yalnızca aynı kategoride kullanılabilir ve onun eski sayacı korunur. Kategorinin yeni öneği, kategori kaydı ve önek rezervasyonu atomik yazılır. Eşzamanlı çakışma 409 döner. Ürün bağlı ana kategori, ürün türünden çıkarılamaz.

Şablon adı, birim, ad kalıbı, teknik alanlar ve arşiv durumu yöneticilerce düzenlenebilir. Şablonlar başka kategoriye taşınmaz; yeni kategori için yeni şablon açılır. Şablon güncellemelerinde `expectedUpdated` zorunludur. Kayıt ve audit atomiktir. Şablon değişiklikleri ürünlere geçmişe dönük uygulanmaz. Ürün formu teknik değerleri kendi kaydında saklar; ad kalıbını uygulama kullanıcı düğmesine bağlıdır. Alan/kalıp doğrulaması sunucuda da çalışır. Kategori ve şablon arşiv kontrolleri yeni ilişki atanırken SQL içinde yeniden denetlenir.

Kaynak ve başlangıç listesi: [ürün gamı](product-catalog.md), [CSV](product-templates.csv). Bunlar mühendislik hesabı veya üretici SKU/fiyat listesi değildir. [1.8.0 doğrulaması](verification-1.8.0.md), [1.9.0 doğrulaması](verification-1.9.0.md).

## Bilinen bakım konuları

Frontend mevcut Create React App araç zincirini kullanıyor. Babel’in eksik doğrudan bağımlılığı sabitlendi. Eski Browserslist verisi, `color-adjust` kullanımı ve ana paketin büyüklüğü hakkında derleme uyarıları bulunuyor. Bu güncellemede kapsamlı araç zinciri veya bağımlılık göçü yapılmadı.

## Teklif notları kütüphanesi

`0013_quote_note_library.sql`, 28 mevcut notu `quote_note_templates` tablosuna aynen taşır. Yönetim yolu `/reform-quote-notes`; politika okuması `GET /api/quote-notes`. Başlangıçta otomatik veya zorunlu seçim açılmaz.

Yeni ana teklif, kütüphane revizyonunu ve seçili metinleri gönderir. Sunucu geçerli zorunlu notları kendi okumasından `required_notes` alanına alır; istemcinin bu alanını kabul etmez. Revizyon SQL ekleme koşulunda tekrar denetlenir. Kütüphane düzenlemesi/silinmesi, audit ve global politika revizyonu atomiktir. Mevcut teklifler, yeni sürümler ve geri dönüşler kendi zorunlu metin kopyalarını korur. Varsayılan not seçimi yalnızca yeni taslağın ilk başarılı yüklemesinde uygulanır; manuel notlar ve isteğe bağlı eski metinler korunur. Silinen şablon geri yüklenebilir; kayıtlı teklif metinlerinden silinmez.

İnceleme başlangıçları: `worker/quoteNotes.js`, `worker/write.js`, `FrontEnd/src/domain/quoteNotes.mjs`, `FrontEnd/src/pages/quote-notes/`, `InvoiceDetail/useQuoteNotePolicy.js`. API/domain ve arayüz testleri: `tests/quote-notes.test.mjs` ve ilgili bileşen testleri. [1.10.0 doğrulaması](verification-1.10.0.md).

## 1.11.0 — Rol ve menü yönetimi

- `FrontEnd/src/domain/access.mjs`: yedi iş modülü, menü grupları ve aynı modül eşlemelerini kullanan sunucu/arayüz kontrolleri.
- Yönetici sabittir; Operasyon için Kapalı/Görüntüle/Düzenle, Salt okunur için Kapalı/Görüntüle. Özel rol oluşturulmaz. Kategoriler/şablonlar, teklif notları, kullanıcılar, roller, oturumlar ve teklif arşiv/sil/geri yükleme yalnızca yöneticiye aittir.
- `worker/access.js`: rol politikası ve kullanıcı rolü için sürüm kontrolü, atomik audit, kendi rolünü değiştirmeme ve son yöneticiyi koruma. Mevcut kullanıcı rolleri değiştirilmez; eski viewer rolünün boş izinleri korunur.
- Her istek kullanıcı rolünü ve güncel rol politikasını okur. Menü gizleme sunucu kontrolünün yerini almaz. Dosya okumaları ve relation expand sonuçları hedef modül iznine bağlıdır.
- Kapalı modülün nesneleri arama ve ilişki seçeneklerine alınmaz. İzin verilen kayıtta zaten saklı kimlikler, teklif ürün/kişi/not anlık görüntüleri kendi kaydının parçasıdır. Kapalı ilişkiler takvim düzenlenirken PATCH gövdesinden çıkarılarak korunur.
- Açık ekran odaklanınca, 30 saniyelik görünür sekme kontrolünde veya reddedilen istekte yetkileri yeniler. Rol/politika sürümü değiştiğinde sayfa tekrar kurulur; yerel form taslağı kapanır.
- `tests/access.test.mjs`, `Layouts/Access.test.js`, `roles/Roles.test.js`, `EditEventModal.test.js` ve stok/takvim testleri izin davranışını doğrular. [1.11.0 doğrulaması](verification-1.11.0.md).

## 1.12.0 — Müşteri iş emirleri ve mobil kanıt dosyaları

- `worker/workOrderCreation.js`: teklif yazısının D1 batch'i içinde aile başına tek iş ve audit; kabul kapsamı anlık görüntüsü.
- `worker/workOrders.js`: özel iş API'leri, atama kapsamı, CAS plan/ekip yazısı, dosya boyut/tür denetimi, R2 ve D1 eşleştirmesi, idempotent yükleme, açıklama ve geri alınabilir arşiv.
- `migrations/0016_customer_work_orders.sql`: iş, atama ve dosya tabloları; yeni jobs modülü. Mevcut teklifler topluca dönüştürülmez.
- `FrontEnd/src/pages/work-orders/`: iş listesi/detayı, görevlendirme, müşteri/teklif bağlantısı, mobil kamera/galeri/PDF ve tekrar deneme kuyruğu.
- Takvim verisi iş emirlerini özel atama kapsamlı API'den okur; normal etkinliklere kopyalamaz. Tarihsiz işler Kanban/dashboard'da kalır. İş kayıtlarının durum/dönem düzenlemesi kendi formundan yapılır.
- `tests/work-orders.test.mjs` ve `pages/work-orders/WorkOrders.test.js`. [1.12.0 doğrulaması](verification-1.12.0.md).


## Yönetici muhasebesi

`/reform-accounting` ve tüm `/api/accounting/*` işlemleri yalnızca yöneticiye açıktır; rol matrisine aktarılabilen modül değildir. `worker/accounting.js`, `FrontEnd/src/domain/accounting.mjs`, `FrontEnd/src/pages/accounting/` başlangıç dosyalarıdır. `0017_accounting.sql` iki yeni tablo açar, mevcut ödemeleri kopyalamaz.

Gelir–gider görünümü mevcut etkinlik/bakım alanlarını ve manuel kayıtları UNION ile birleştirir. Her kaynak yalnızca bir satır olur; bağlı müşteri/teklifler satır sayısını artırmaz. Özetler sayfalama öncesi tüm filtreli kayıtlardır; para birimleri ayrıdır. Ödenen toplam birikimlidir, tarih son ödeme tarihidir; taksit hareket defteri değildir. Kaynak işin iptali mali kaydı silmez. Ödeme bulunan manuel kayıt arşivlenemez; sıfır ödemeli kayıt arşivlenip geri alınabilir.

Maliyet tablosu tam teklif sürümüne bağlanır. Kaynak satış satırları sabittir; maliyetler, kullanılan alış miktarı, tedarikçi, KDV ve manuel işçilik satırları yönetici tarafından düzenlenir. Alış fiyatı net girilir. Eski tekliflerde KDV modu bilinmediğinden yönetici bunu seçmeden satış farkı çıkarılmaz. Teklif kur kopyası kullanılır, eksik kur elle girilebilir; güncel kurun değişmesi eski maliyeti değiştirmez. Decimal ile satırlar iki ondalık yuvarlanır ve toplanır; 1 trilyonu aşan rapor tutarları gösterilmez. Maliyet tablosu stok düşmez, teklif fiyatını değiştirmez, tahsilat/ödeme üretmez.

Yeni manuel kayıt istemci kimliği ile tekrar denenebilir. Düzeltmeler beklenen güncelleme sürümünü ister; koşullu yazı ve audit tek D1 batch'indedir. Kaynak teklifin sonradan silinmesi kaydedilmiş maliyet tablosunu gizlemez. Ayrı sürümlerin hesapları küresel kâr toplamında birleştirilmez. [1.13.0 doğrulaması](verification-1.13.0.md).


## Hızlı kayıt ekleme

Seçim içi ekleme, müşteri/ürün/hizmet ve tedarikçi oluşturma pencereleri ortak bileşenler üzerinden çalışır. `QuickCreateSelect` mevcut çoklu seçimi korur; yeni seçeneği yerel listeye ekler. `QuickCreateDialog` mevcut koleksiyon API'sini kullanır ve ilgili modülün yazma yetkisini kontrol eder. Alt form submit olayı parent formuna yayılmaz. Takvimde ilişkili seçeneklerin yeniden yüklenmesiyle etkinlik taslağını sıfırlamamak için yeni kayıt seçimi, ana relatedData listesini yeniden yüklemez. Ürün içinden tedarikçi penceresi açılınca ürün formu kilitlenir ve iki kaydetme akışı ayrı kalır. [1.14.0 kapsam ve testler](verification-1.14.0.md).

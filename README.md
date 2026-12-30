# Reform Panel

Panel, Türkçe React arayüzünü ve API’yi aynı Cloudflare Worker üzerinden sunar. D1 iş kayıtlarını ve oturumları, R2 ise yüklenen dosyaları saklar. TCMB kurları Worker tarafından alınır. Go sunucusu ve PocketBase istemcisi çalıştırmaya gerek yoktur. Eski kaynak kodu `BackEnd/` altında karşılaştırma için korunmuştur.

## Sürüm politikası

**Her güncellemede ve hata düzeltmesinde sürüm numarasını artırın.** Bu kural arayüz, Worker, veritabanı ve yapılandırma değişiklikleri için geçerlidir. Sürümün kaynağı `FrontEnd/package.json` dosyasındaki `version` alanıdır. Giriş ekranı ve tüm panel sayfaları aynı alt bilgiyi kullanır.

Değişikliğin kapsamına göre depo kökünde aşağıdaki komutlardan birini çalıştırın.

| Değişiklik | Komut | Örnek |
| --- | --- | --- |
| Hata düzeltmesi veya küçük iyileştirme | `npm --prefix FrontEnd version patch --no-git-tag-version` | 1.1.0 → 1.1.1 |
| Geriye uyumlu yeni özellik | `npm --prefix FrontEnd version minor --no-git-tag-version` | 1.1.0 → 1.2.0 |
| Geriye uyumu bozan değişiklik | `npm --prefix FrontEnd version major --no-git-tag-version` | 1.1.0 → 2.0.0 |

1. Sürüm geçmişinin başına yeni numarayı, tarihi ve değişikliklerin kısa özetini ekleyin.
2. `FrontEnd/package.json`, `FrontEnd/package-lock.json` ve bu dosyayı değişikliklerle birlikte Git’e kaydedin.
3. Yalnızca API değişse bile arayüzü yeniden derleyin. Testlerden sonra yayımlayın ve canlı sayfanın altındaki sürümü kontrol edin.

### Sürüm geçmişi

#### 1.15.1 — 30.12.2026

- Yeni teklif notu ve not düzenleme ekranında kategori alanı, mevcut kategorilerde arama yapılabilen açılır listeye çevrildi. Listeden “Yeni kategori ekle” seçilerek yeni ad girilebilir; kayıtlı notun mevcut kategorisi korunur.
- Veritabanı değişikliği gerekmez. [Doğrulama](docs/verification-1.15.1.md).

#### 1.15.0 — 30.12.2026

- Sistem yönetimi → İşlem geçmişi: yönetici için kullanıcı, tarih, modül ve kayıt filtreli değişiklik günlüğü; önceki/yeni alan değerleri. Müşteri, tedarikçi, çalışan, hizmet, stok ve hesap işlemlerinin kayıt kapsamı genişletildi.
- Ürün ve envanter detayında Alış geçmişi: tedarikçi, alım tarihi, miktar, net birim fiyat, KDV, para birimi ve belge numarasıyla satın alma kaydı. Stoğa ekleme isteğe bağlıdır.
- Aynı ürün/tedarikçi/para birimi/birim için önceki geçerli alıma göre tutar ve yüzde farkı. Geçmiş tarihli girişler doğru tarih sırasıyla karşılaştırılır; iptaller geçmişte korunur.
- Ürün kartındaki alış fiyatı ve fiyat bağlamı değişiklikleri otomatik tarihli kopyalarla saklanır. Eski kayıtlar, fiyat tarihi bilinmeyen başlangıç kaydı olarak korunur.
- `0018_purchase_history.sql` uygulanmalı. [Kapsam ve doğrulama](docs/verification-1.15.0.md).

#### 1.14.2 — 30.12.2026

- Takvim etkinlikleri önce salt okunur bilgi özetiyle açılır. Başlık, tarih, durum, açıklama, konum ve bağlı kayıtlar form alanları olmadan gösterilir.
- Düzenleme yetkisi olan kullanıcı Düzenle düğmesiyle forma geçer. Vazgeç, kaydedilmemiş alanları ve tarihleri geri alıp özete döner; yeniden açılış yine bilgi görünümüdür.
- Kaydetme/silme yalnızca düzenleme modunda kullanılabilir. Kayıt sırasında form ve kapatma kilitlenir; hata halinde taslak korunur. İlişkili listeler yüklenemezse yeniden deneme sunulur.
- Veritabanı göçü gerektirmez. [Doğrulama](docs/verification-1.14.2.md).

#### 1.14.1 — 30.12.2026

- Kanban varsayılan olarak duruma göre gruplanır. Tarihi geçmiş, yakın, ileri tarihli ve tarihsiz başlamamış işler Planlanan sütununda birlikte görünür.
- Zamana göre seçeneği, yakın/tarihi geçmiş işleri ileri tarihli/tarihsiz işlerden ayırır. Gruplama kayıtların durumunu, tarihini veya ödeme toplamlarını değiştirmez.
- Kanban kartlarının renkli üst çizgileri kaldırıldı; renkli etiketler korundu. Planlanan sütununa sürüklemek, diğer durum sütunları gibi kaydetmeden önce düzenleme formunu açar.
- Veritabanı göçü gerektirmez. [Doğrulama](docs/verification-1.14.1.md).

#### 1.14.0 — 30.12.2026

- Takvim müşteri/ürün/hizmet listelerinde, ürün tedarikçi listelerinde ve muhasebe müşteri seçiminde açılır listenin içinden hızlı kayıt ekleme.
- Teklifin müşteri ve ürün seçimi pencerelerinde de yeni kayıt oluşturup otomatik seçme. Ana formdaki değişiklikler ve mevcut çoklu seçimler korunur.
- Hızlı ürün formunda kategori/şablon, otomatik kod öneki, teknik alanlar, birim, açılış stoğu, alış/satış ve KDV; içinden hızlı tedarikçi ekleme.
- Kayıt oluşturma ilgili modülün düzenleme yetkisine bağlıdır. Aynı isimde kayıt önerisi, hata sonrası formu koruma ve yinelenen tıklamaları engelleme.
- Veritabanı göçü gerektirmez. [Doğrulama ve kapsam](docs/verification-1.14.0.md).

#### 1.13.0 — 30.12.2026

- Yalnızca yöneticide Muhasebe: takvim/bakım ödeme takipleri ve manuel gelir–gider kayıtları tek tabloda; vade, tahsil/ödenen, kalan, para birimi ve filtrelenmiş toplamlar.
- Teklif sürümü bazında alış–satış maliyet tablosu. Ürün alış fiyatı, tedarikçi ve KDV bilgileri ilk açılışta saklanır; sonradan ürün fiyatı değişse de eski hesap korunur.
- Kullanılan alış miktarı/maliyeti düzenlenebilir; adam/gün, montaj, hizmet, nakliye ve diğer manuel satırlar eklenebilir. Kaynak teklifin satış alanları korunur.
- KDV dahil/hariç karşılaştırma, açık satış KDV seçimi ve sabitlenmiş kur tablosu. Eksik maliyet/KDV/kur veya hesap sınırını aşan tutarlarda fark gösterilmez. Para birimleri gelir–gider özetinde karıştırılmaz.
- Tekrar denemede çift kayıt önleme, eşzamanlı düzenleme kontrolü ve işlem geçmişi. Maliyet tablosu kaynak teklifi, stoku veya ödeme takibini değiştirmez.
- `0017_accounting.sql` uygulanmalı. [Kullanım, hesap yöntemi ve doğrulama](docs/verification-1.13.0.md).

#### 1.12.0 — 30.12.2026

- Kabul edilen yeni tekliften müşteriyle bağlantılı tek iş emri; teklif sürümleri aynı iş dosyasına bağlanır. Kabul anındaki ürün/miktar kapsamı korunur.
- Operasyon → İş emirleri: tarih, görevli çalışan hesapları, adres, irtibat, talimat, öncelik, durum ve renk. Tarihsiz işler planlama bekler; tarihli işler takvimde, tüm işler Kanban’da görünür.
- Çalışanlar yalnızca atandıkları işleri görür. Düzenleme yetkisiyle ilerleme ve kendi dosya açıklamalarını günceller, fotoğraf/PDF yükler. Yönetici planlar, atar ve dosyaları arşivler/geri alır.
- Mobil kamera/galeri, çoklu seçim, dosya başına açıklama ve tekrar denenebilir yükleme. D1 dosya bilgileri; özel R2 nesneleri; yükleyen kişi ve yükleme zamanı; iş bazında işlem geçmişi.
- Müşteri detayında İşler ve belgeler, teklifte İş dosyasını aç, dashboard’da planlama bekleyen işler.
- `0016_customer_work_orders.sql` uygulanmalı. Eski kabul edilmiş teklifler kendiliğinden açılmaz; teklif ekranından açıkça iş emrine dönüştürülür. [Doğrulama ve kullanım](docs/verification-1.12.0.md).

#### 1.11.0 — 30.12.2026

- Üç sabit rol: Yönetici, Operasyon, Salt okunur. Sistem yönetimi → Roller ve yetkiler ekranından modül bazında Kapalı / Görüntüle / Düzenle ayarı; Kullanıcılar ekranından rol atama.
- Ana menü satış, operasyon, stok/tedarik, organizasyon ve sistem yönetimi gruplarına ayrıldı; bölümler açılıp kapanır. Kapalı modüller arama ve bağlı kayıt listelerinden de çıkarılır.
- API, dosya indirme ve ilişkili kayıt okumaları modül izinlerini uygular. Salt okunur ekranlarda kayıt, stok, takvim, Kanban ve ödeme değişiklikleri kapalıdır; detaylar ve işlem geçmişi okunabilir.
- Yetki değişiklikleri eşzamanlı düzenleme kontrolüyle ve audit kaydıyla saklanır. Yeni isteklerde geçerli olur; açık ekranlar odakta veya en geç 30 saniyede yetkilerini yeniler.
- Mevcut kullanıcı rolleri ve iş kayıtları değiştirilmedi. Mevcut kısıtlı hesaplar otomatik veri erişimi kazanmaz; Salt okunur modüllerini yönetici açar. Operasyon rolü iş modüllerinde düzenleme izniyle gelir; yönetici bölümüne erişemez.
- `0014_roles_and_permissions.sql` ve `0015_fixed_operational_roles.sql` göçleri uygulanmalı. [Doğrulama](docs/verification-1.11.0.md).

#### 1.10.0 — 30.12.2026

- Yönetim → Teklif notları: kategori, metin, sıra, varsayılan ve zorunlu seçim; silinenler ve geri yükleme.
- 28 mevcut not değiştirilmeden veritabanına taşındı. Yeni teklif varsayılanları bir kez uygulanır; zorunlu metinler sunucuda da korunur.
- Kütüphane değişiklikleri kayıtlı teklifleri, sürümlerini ve geri dönüşlerini değiştirmez. Not düzenlemeleri audit kaydına alınır; eşzamanlı yazılar ve eski seçim listesi kontrol edilir.
- `0013_quote_note_library.sql` göçü uygulanmalı. [Doğrulama](docs/verification-1.10.0.md).

#### 1.9.0 — 30.12.2026

- Kategori ve şablon kütüphanesi panelden düzenlenebilir: ürün türü, birim, ad kalıbı, teknik alanlar, yeni şablon ve arşivleme.
- Önek değişikliği yeni ürünlere uygulanır; mevcut kodlar korunur. Eski önekler aynı kategori için ayrılır, başka kategoriye devredilmez.
- Şablonlar veritabanında saklanır, eşzamanlı düzenlemeler denetlenir ve değişiklikler kaydedilir. Ürün adı teknik alan değerlerinden kalıpla oluşturulabilir.
- `0012_editable_catalog.sql` göçü uygulanmalı. [Doğrulama](docs/verification-1.9.0.md).

#### 1.8.0 — 30.12.2026

- Reform ürün gamına göre 14 ürün kategorisi, 6 hizmet başlığı ve 44 düzenlenebilir ürün kartı şablonu.
- Ana kategori, sabit kod öneki, sunucuda atomik sıra numarası, teknik bilgiler ve stok birimi. Mevcut kodlar korunur; kategori değişikliği ürünü yeniden numaralandırmaz.
- Kategori / şablon kütüphanesi, arşivleme ve şablondan ürün açma. Fiyat ve stok içeren örnek ürün eklenmez.
- `0011_product_catalog.sql` göçü uygulanmalı. [Ürün gamı ve kalıplar](docs/product-catalog.md), [doğrulama](docs/verification-1.8.0.md).

#### 1.7.0 — 30.12.2026

- Ürün ekleme ekranında formdan ayrılmadan hızlı tedarikçi oluşturma ve otomatik seçme eklendi. Yalnızca ad zorunludur; iletişim bilgileri isteğe bağlıdır. Ürün taslağı korunur, kayıt hataları gösterilir ve listede aynı isim varsa mevcut kayıt seçilebilir.
- Ürün kaydında tedarikçi ilişkisi tek alan olarak gönderilecek şekilde sadeleştirildi.

#### 1.6.4 — 30.12.2026

- Takvim filtreleri formdakiyle aynı açılır seçim bileşenine geçirildi; arama, klavye kullanımı, renk örnekleri ve açık/koyu tema stilleri eklendi. Menü tam ekranda da kesilmeden açılır.

#### 1.6.3 — 30.12.2026

- Etkinlik oluşturma/düzenleme formlarında seçili etiketler, açılır seçenekler ve yer tutucu metinlerin açık/koyu tema kontrastı düzeltildi.

#### 1.6.2 — 30.12.2026

- Takvim etkinliklerinin kenar çizgileri kaldırıldı; beyaz yazılı, daha canlı dolgu renkleri uygulandı. Özel renkler iptal durumunda da korunur.

#### 1.6.1 — 30.12.2026

- Takvimin gün planındaki kartların renkli sol kenar çizgileri kaldırıldı.

#### 1.6.0 — 29.12.2026

- Takvim; ay, saatli hafta/gün, ajanda ve yıl görünümleriyle yenilendi. Kaynak/durum/tür filtreleri, kişi/plaka/konum araması ve seçili gün planı eklendi.
- Tam ekran düğmesi tarayıcı tam ekranını kullanır; desteklenmediğinde paneli kaplayan odak görünümü açılır. Esc ile çıkış ve tam ekranda etkinlik düzenleme desteklenir.
- Dashboard’da bugünün planı, önümüzdeki 7 gün, durumu güncellenmemiş etkinlikler ve tarih/km sınırına gelen bakımlar gösterilir. Yaklaşan plan 7/30 gün veya bugün olarak süzülebilir.
- Etkinlik, bakım ve mini takvim aynı veri kaynağını kullanır. Kayıtlar ilgili etkinliğe veya bakım iş emrine doğrudan bağlanır; veriler dakika başı ve pencereye dönüldüğünde yenilenir.
- Tamamlanan/iptal edilen işler yaklaşan listeden çıkarılır. Devam eden ve birden fazla güne yayılan işler, gün bazlı bakımlar ve yalnızca km hedefi olan bakım uyarıları hesaba katılır.
- Sağ tık ve mobil işlem menüsü; duruma göre otomatik veya özel kayıt rengi ve renk filtresi eklendi.
- Aynı kayıtlar Türkçe Kanban’da görünür. Planlanan/yaklaşan sütunları tarihe göre, diğer sütunlar kayıt durumuna göre ayrılır. Tarihsiz araç işleri de Kanban’da görünür. Sürükleme değişikliği kaydetmeden önce yönetim penceresi açılır.
- Etkinlik ve araç bakımlarında tahsilat/ödeme yönü, tutar, alınan/ödenen toplam, para birimi, vade ve son işlem tarihi tutulur. Farklı para birimleri ve ödeme yönleri ayrı hesaplanır; iptal ödeme bilgisini silmez.
- Renk, durum ve ödeme değişiklikleri kullanıcı ve önceki/yeni değerlerle kaydedilir. Ödeme/renk güncellemeleri kayıt sürümü ister; geçmiş sayfalıdır. Ödeme takibi olan etkinliklerin kalıcı silinmesi engellenir.
- `0010_calendar_planning.sql` mevcut kayıtları korur; ödeme takibi varsayılan olarak kapalıdır. Bu alanlar ödeme takibidir, para transferi veya muhasebe fişi oluşturmaz.

#### 1.5.0 — 29.12.2026

- Araç bakım ekranı filo özeti, araç kartları, iş emirleri, durum/öncelik filtreleri ve detay paneliyle yenilendi.
- Araç sorumlusu ve iş sorumlusu ayrı tutulur. Kayıtlı personel seçimi veya elle ad/telefon girişi yapılabilir.
- Servis firması, aranacak yetkili, telefon, adres, Türkiye saatiyle randevu ve servis referansı eklendi. Telefonla arama ve haritada açma bağlantıları bulunur.
- Planlandı, Serviste, Parça bekliyor, Tamamlandı ve İptal Edildi durumları; bakım türü ve öncelik takibi eklendi.
- Maliyetler sunucuda hesaplanır; iptal edilen işler planlanan bütçeye dahil edilmez. Değişiklikler kullanıcı ve önceki/yeni değerlerle birlikte kaydedilir. Bakım kayıtları silinmek yerine neden belirtilerek iptal edilir.
- `0009_vehicle_work_orders.sql` mevcut araç ve bakım kayıtlarını koruyarak yeni alanları ekler.
- Araç bakımları takvime doğrudan iş emirlerinden yansır: randevulu işler saatli, yalnızca planlanan tarihi olanlar gün bazında görünür. Takvim kaydı ilgili iş emrini açar; tamamlanan ve iptal edilenler durumlarıyla ayırt edilir.

#### 1.4.0 — 29.12.2026

- Envanter ekranı özet kartları, kritik/tükenen stok uyarıları, arama, kategori/tedarikçi/para birimi filtreleri, sıralama ve sayfalama ile yenilendi.
- Ürün bazında minimum stok ve depo/raf konumu; ürün özeti ve stok hareket geçmişi eklendi.
- Giriş, çıkış ve sayım işlemleri kullanıcı ve neden bilgisiyle atomik kaydedilir. Eşzamanlı değişiklikler kontrol edilir; aynı işlem kimliği stok miktarını ikinci kez değiştirmez.
- Filtrelenmiş veya seçilmiş ürünler CSV olarak dışa aktarılabilir. Eski stoklar korunur; hareket geçmişi bu sürümden itibaren kaydedilir.

#### 1.3.0 — 29.12.2026

- Yönetici oturum listesi, tek/tüm oturumları kapatma ve geçici şifre atama eklendi. Yeni hesaplar ilk girişte şifrelerini değiştirir.
- Giriş ekranına Turnstile ve mevcut giriş API’sine sunucu doğrulaması eklendi. Canlı anahtar kurulumu için [Turnstile kurulumu](docs/turnstile.md).
- Teklif arşivi ve geri alınabilir çöp kutusu tüm sürümleri kapsar. Eski sürümler korunur; geri dönüş yeni sürüm oluşturur. İşlemler sunucu tarafından kaydedilir.
- Araç, kilometre ve bakım işi takibi; parça, işçilik ve KDV hesabı eklendi.
- Stok filtresi, ürün/tedarikçi araması ve para birimine göre stok değerleriyle envanter ekranı eklendi.
- Takvim tarih seçimi, sürükleyerek oluşturma, süre değiştirme ve sürükleme dinleyicilerinin temizlenmesi düzeltildi. Tarih aralığı sunucuda doğrulanır.
- TCMB bülteninin yaşı gösterilir; dört günden eski veriler için uyarı verilir. Giriş, takvim, bakım, teklif yaşam döngüsü ve oturum testleri eklendi.
- Eski aktarımda ana teklif ile bağlı sürümü V1 olan ailelerde bağlı sürüm V2 yapılır; sonraki bağlı sürümler sıraları korunarak bir artırılır. 1970 olarak kayıtlı geçersiz etkinlik bitişleri başlangıca eşitlenir. Teklif numaraları korunur, her düzeltme işlem kaydına yazılır (`0006` ve `0007` migration dosyaları).

#### 1.2.0 — 16.12.2026

- Kullanıcı adı veya e-posta ile giriş desteği eklendi.
- Geçici şifre atanmış hesaplar ilk girişte yeni şifre belirler. Bu işlem tamamlanana kadar panel kayıtlarına ve dosyalara erişim kapalıdır.

#### 1.1.0 — 15.12.2026

- Panel Cloudflare Workers, D1 ve R2’ye taşındı. Türkçe arayüz ve yönetici üzerinden kullanıcı oluşturma eklendi.
- Tekliflerde sürüm geçmişi, kayıtlı kurlar, tutar hesaplama ve Türkçe PDF oluşturma düzeltildi.
- Giriş ekranının kontrastı iyileştirildi. Giriş ve panel sayfalarına ortak sürüm bilgisi eklendi.

## Yerel demo

Node.js 22.19 veya üstünü kullanın. Depo kökünden çalıştırın.

```sh
npm ci
npm run setup
npm run build
npm run demo
```

Demo http://localhost:50580 adresinde çalışır. İlk çalıştırmada terminalde gösterilen rastgele parolayı saklayın. Hesaplar, oturumlar ve örnek kayıtlar yalnızca yerel `.wrangler/demo` dizininde tutulur. Sunucu durursa aynı dizinden `npm run demo` ile tekrar başlatın. Yeni başlangıçta parola değişmez ve örnekler çoğaltılmaz. Derlemeden sonra dosya adları değiştiğinde sunucuyu yeniden başlatın.

## Yerel verileri taşıma

Kaynak olarak kapalı bir PocketBase örneğinin tutarlı `pb_data` kopyasını kullanın. Klasörde `data.db` ile bağlantılı `storage/` dizini bulunmalıdır. Aktarım, açık bir işlem günlüğü varsa veya hedef tablolar doluysa durur. Aşağıdaki yolu kaynak dizinle değiştirin.

```sh
npm run db:local
npm run import:local -- /path/to/pb_data
npm run import:local -- /path/to/pb_data --verify
npm run dev
```

Güncellemelerden sonra sunucuyu başlatmadan önce tekrar `npm run db:local` çalıştırın. Bu komut yalnızca bekleyen şema değişikliklerini uygular. Uygulama varsayılan olarak http://127.0.0.1:8787 adresinde çalışır. İçe aktarılan panel kullanıcıları mevcut e-posta ve parolalarıyla giriş yapar. `--verify` hedefe yazmadan alanları ve R2 dosyalarının SHA-256 özetlerini kaynakla karşılaştırır. Yeni kayıt eklemeden önce çalıştırın.

- Şema için `migrations/` ve `worker/schema.js` kullanılır. Eski `pb_schema.json` teklif sürümleri ve döviz alanlarının tamamını içermiyor.
- Betik 11 uygulama tablosunu, mevcut kimlikleri, ilişkileri, bcrypt parola özetlerini ve kayıtların işaret ettiği özgün dosyaları taşır. Kaynakta bulunmayan oluşturma ve güncelleme tarihlerini boş bırakır.
- PocketBase sistem tabloları, yönetici konsolu hesapları, eski oturum anahtarları, günlükler, yedekler ve türetilmiş küçük resimler aktarılmaz. İstemci yalnızca panelin kullandığı API işlemlerini destekler. Herkese açık kayıt ve e-posta ile parola sıfırlama etkin değildir.
- İş kayıtları ve dosyalar yönetici rolü gerektirir. Her kullanıcı kendi profilini düzenleyebilir. Oturum çerezi sekiz saat geçerlidir.
- Gerçek verilerin bulunduğu `.wrangler/state` dizinini paylaşmayın. Test ve demo bu dizini kullanmaz.

## Kullanıcılar ve teklifler

Geçici şifreyle giriş yapan kullanıcıların şifre belirleme oturumu 15 dakika sürer. Süre dolarsa tekrar giriş yapılabilir. Yeni şifre kaydedildiğinde geçici şifre ve o hesaba ait önceki oturumlar geçersiz olur. Mevcut hesapların şifreleri korunur.

Yöneticiler **Yönetim → Kullanıcılar → Yeni kullanıcı** üzerinden geçici şifreli hesap oluşturabilir. **Geçici şifre ata** işlemi hedef hesabın tüm oturumlarını kapatır; kullanıcı ilk girişte yeni şifre belirler. **Yönetim → Oturumlar** cihaz/tarayıcı, IP, giriş, son etkinlik ve bitiş zamanlarını gösterir; tek oturum veya kullanıcının bütün oturumları kapatılabilir. Aynı sayfaya profilden de ulaşılır. Kısıtlı kullanıcı sadece kendi profilini yönetir. Yönetici tüm iş kayıtlarına ve hesap oluşturma yetkisine erişir. Şifreler bcrypt ile saklanır.

Teklif ekranı USD, EUR ve GBP için tek TCMB bülteni kullanır. Yeni tekliflerde kur bilgileri teklifle birlikte saklanır. Mevcut bir teklifte yalnızca açıklama, iletişim veya durum değişirse kayıtlı tutarlar korunur. Güncel kurlarla yeniden hesaplamak için **Kurları güncelle** düğmesini kullanıp değişikliği onaylayın. Bülten alınamazsa TL ile çalışmaya devam edebilirsiniz.

**PDF indir** Türkçe karakterleri destekleyen bir teklif dosyası oluşturur. **E-posta hazırla** varsayılan e-posta uygulamanızda bir taslak açar. PDF’yi taslağa kendiniz ekleyin ve göndermeden önce alıcıyı kontrol edin.

## Envanter, bakım ve teklif geçmişi

**Envanter** tüm ürünleri kritik stoklar önce olacak şekilde listeler. Stok durumu, kategori, tedarikçi ve para birimiyle filtreleyebilir; ürün adı, kod veya konum arayabilirsiniz. CSV çıktısı seçili ürünleri, seçim yoksa filtrelenmiş listeyi içerir. Alış değerleri KDV hariçtir ve para birimleri ayrı toplanır.

Ürüne tıklayınca açılan özetten minimum stok eşiği ve depo/raf konumu düzenlenir. **Stok işlemi** ile giriş, çıkış veya sayım yapılır; işlem nedeni zorunludur. Stok ve hareket kaydı birlikte saklanır. Ağ yanıtı alınamazsa aynı işlem tekrar kontrol edilebilir; stok iki kez değişmez. Başka biri ürünü değiştirmişse listeyi yenileyip işlemi yeniden açın. Ürün detayından yapılan stok değişiklikleri de kaydedilir.

`0008_inventory.sql` mevcut miktarları değiştirmeden envanter alanlarını ve hareket tablosunu ekler. Önceden kaydedilmemiş stok hareketleri oluşturulmaz. Minimum stok başlangıçta 0’dır; pozitif bir eşik girilince uyarı devreye girer. Tükenen ürünler eşik olmasa da gösterilir. Güncellemeden önce yerel D1 yedeği alın, `npm run db:local` çalıştırın ve sunucuyu yeniden başlatın.

**Araç bakım** ekranında filo ve açık iş emirleri birlikte görünür. Soldan araç seçerek o araca ait işleri ve sorumlu bilgilerini açabilirsiniz. **Araç kartını düzenle** ile kilometre, model yılı, bakım periyodu ve sorumlu kişi/telefon güncellenir. Kayıtlı personeli seçebilir veya iletişim bilgilerini elle yazabilirsiniz.

**Bakım planla**, yapılacak işi, türü, önceliği, tarih/km hedefini, iş sorumlusunu, servis firmasını, aranacak kişiyi, telefonu, açık adresi ve randevuyu kaydeder. Randevu Türkiye saatiyle girilir ve gösterilir. Telefon bağlantıları arama uygulamasını, **Haritada aç** adres aramasını açar; otomatik arama veya mesaj gönderimi yapılmaz. Tarih, randevu günü veya kilometre hedefi gelmiş açık işler işaretlenir.

İş detayından **İş emrini düzenle** ile servise giriş, parça bekleme, tamamlanma veya iptal durumu kaydedilir. Tamamlanmada tarih, iptalde neden zorunludur. Bakım kayıtları kalıcı silinmez. İşlem geçmişi kullanıcıyı ve değişen alanların önceki/yeni değerlerini gösterir; eski kayıtlara geçmiş uydurulmaz. Kayıt başka bir işlemle değişmişse pencereyi kapatıp listeyi yenileyin.

Bir bakım işinin tutarı `miktar × birim fiyat + işçilik + KDV` olarak sunucuda hesaplanır. Tüm tutarlar TL’dir. Açık işlerin maliyeti planlanan bütçede, tamamlananların maliyeti gerçekleşen toplamda görünür; iptal edilenler bu toplamlara dahil edilmez. Tamamlanma tarihi/km bilgisi bakım geçmişinde tutulur; aracın güncel kilometresi araç kartından ayrıca güncellenir.

Teklif listesindeki **Arşivle**, **Sil** ve **Geri al** işlemleri bir teklifin tüm sürümlerini birlikte etkiler. Silme geri alınabilir çöp kutusudur; ilişkiler ve dosyalar korunur. Arşivdeki ve geçmiş sürümler düzenlenemez. **Bu sürüme dön**, seçilen sürümün kayıtlı tutarlarını ve kurlarını yeni sürüme kopyalar. Yüklenmiş raporlar özgün sürümde kalır. İşlem kayıtlarında kullanıcı, zaman, işlem ve sürüm notu bulunur; kayıtlar istemciden değiştirilemez.

## Doğrulama

Araç bakım işleri **Takvim** ekranında da gösterilir. Randevu varsa o tarih/saat, yoksa planlanan bakım günü kullanılır. Yalnızca kilometre bilgisi olan işler tarih girilene kadar takvime yerleştirilmez. Takvimdeki kayda veya yaklaşan işler bağlantısına tıklamak ilgili iş emrini açar. Tarih değişiklikleri iş emrinden yapılır; bakım etkinlikleri takvimde sürüklenmez. Tamamlanan ve iptal edilenler geçmişte görünür, yaklaşan işler listesine girmez. Takvim açılışta, sekmeye dönünce ve görünürken dakikada bir verileri yeniler. Randevular takvimde cihazın saat diliminde, bakım formunda Türkiye saatinde gösterilir.

```sh
npm test
npm run test:ui
npm run rates:check
npm run check
```

Testler izole Workers ortamında çalışır. Son komut yerel paketleme kontrolüdür. Yapılandırmadaki D1 kimliği yer tutucudur. Uzak D1 ve R2 kaynakları tanımlanmadan ve güncel üretim yedeği doğrulanmadan bu dalı yayımlamayın. Yerel içe aktarma betiği uzak bağlantıları kapatır.

## Mevcut Worker’ı güncelleme

Yerel veriler ile canlı veriler ayrıdır. Yayın yapılandırması Git dışında tutulur. Yeni bir çalışma kopyasında veya `wrangler.jsonc` değiştiğinde aşağıdaki iki örnek değeri hedef Cloudflare hesabının ve mevcut `reform-panel` D1 veritabanının kimlikleriyle değiştirin. Hesapta `reform-panel-files` kovası da bulunmalıdır.

```sh
npx wrangler whoami
CLOUDFLARE_ACCOUNT_ID=hesap_kimligi REFORM_D1_ID=veritabani_kimligi node scripts/production-config.mjs
```

Hedef hesabı ve veritabanını doğruladıktan sonra sürümü kontrol edin. Bekleyen şema değişiklikleri varsa yedeği doğruladıktan sonra uygulayın.

```sh
npm run build
npm test
npx wrangler deploy --dry-run --config .wrangler/publish.json
npx wrangler d1 migrations list reform-panel --remote --config .wrangler/publish.json
npx wrangler d1 migrations apply reform-panel --remote --config .wrangler/publish.json
npx wrangler deploy --config .wrangler/publish.json
```

Bu işlem mevcut veritabanına bağlanır. Yerel kayıtları veya demo hesaplarını yüklemez. Yayın sonrasında `/api/health` yanıtını ve giriş ekranını kontrol edin.

[Arayüz geliştirme](FrontEnd/README.md) · [Eski ürün modeli](docs/product-collections.md) · [İlişki notları](docs/customer-services.md)

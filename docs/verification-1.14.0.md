# 1.14.0 — Seçim listesinden hızlı kayıt ekleme

## Kapsam

- Takvim yeni etkinlik ve etkinlik düzenleme: müşteri, ürün ve hizmet listelerinin içinde **Yeni … ekle** seçeneği.
- Ürün ekleme ve düzenleme: tedarikçi listesinin içinde **Yeni tedarikçi ekle**. Ürün eklemedeki mevcut hızlı ekleme düğmesi de korunur.
- Teklif müşteri/ürün seçimi pencereleri: **Yeni müşteri ekle** ve **Yeni ürün kartı ekle**.
- Muhasebe manuel gelir–gider formu: müşteri bağlantısından hızlı müşteri ekleme.

Arama metni yeni kaydın adı olarak forma taşınır. Kaydedilen kayıt listeye eklenip otomatik seçilir; çoklu seçimde önceki seçimler korunur. İptal ve hata ana formu sıfırlamaz. Alt formun gönderimi ana formun kaydetmesini tetiklemez. Her yeni müşteri/ürün/tedarikçi/hizmet kendi bağımsız kaydıdır; ana etkinlik veya teklif sonradan iptal edilse de oluşturulmuş bu kayıt listede kalır.

Müşteri için ad, kurumsal/bireysel tür ve isteğe bağlı adres; tedarikçi için ad ve isteğe bağlı iletişim bilgileri; hizmet için ad, fiyat ve açıklama bulunur. Ürün için mevcut kategori/şablon bileşeni kullanılır: teknik bilgiler, birim, otomatik kod öneki, açılış stoğu, alış/satış net fiyatı, KDV ve para birimi. KDV dahil fiyatlar Decimal ile hesaplanır. Ürün formunun içinden ayrıca tedarikçi oluşturulabilir. Başlangıç stoğu mevcut ürün kaydetme akışıyla envantere işlenir.

Aynı isimde kayıtlar önerilir. Müşteri/ürün/hizmette mevcut kayıt seçilebilir veya bilinçli olarak ayrı yeni kayıt açılabilir. Tedarikçide önceki davranış korunur: aynı isim varsa mevcut kayıt seçilir. Bunlar isim bazlı önerilerdir, tüm veritabanı için benzersizlik garantisi değildir.

Teklif, kategori ve personel listelerine bu sürümde hızlı oluşturma eklenmedi; bu kayıtlar kendi ayrıntılı akışlarını kullanır. Teklife yeni ürün kartından eklenen satır, mevcut ürün seçimiyle aynı KDV dahil satış fiyatını ve birimi kullanır.

## Yetki ve hata davranışı

Hızlı oluşturma ilgili modülün düzenleme yetkisine bağlıdır. Salt okunur veya kapalı modülde oluşturma seçeneği çıkmaz; sunucunun mevcut koleksiyon izinleri değişmedi. İstek sürerken kaydetme kilidi yinelenen tıklamaları engeller. Hata form verilerini korur. Mevcut API yazıları otomatik tekrar denemez; yanıt kaybı mesajında kaydın listeden kontrol edilmesi istenir. Bu sürüm yeni bir sunucu idempotency protokolü eklemez.

Bileşenler: `CreateOptionSelect.js`, `QuickCreateSelect.js`, `QuickCreateDialog.js`. Ürün detayında tedarikçi değişikliği kaydedildiğinde görünen tedarikçi adı da yeni seçime güncellenir.

## Doğrulama

- `npm run test:ui`: 21 test dosyası, **78/78** başarılı.
- Sekiz yeni test: etkinlik başlık/tarih/mevcut ilişkilerinin korunması; iptal ve mevcut kaydı seçme; salt okunur davranış; başarısız istek/çift tıklama/ana form gönderimi; ürün içinden tedarikçi, kategori öneki ve KDV; hizmet oluşturma; teklif müşteri ve ürün seçimi.
- `node --test tests/version.test.mjs`: **1/1** başarılı.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

## Tarayıcı

1.14.0 önizlemesinde etkinlik Müşteriler listesindeki **Yeni müşteri ekle** açıldı. Ayrı geçici önizleme veritabanında **Örnek Hızlı Kayıt Tesisi** oluşturuldu ve otomatik seçildi. Etkinlikte başlık, açıklama, konum ve tarih korunarak müşteri bağlantısı kaydedildi; etkinlik tekrar açılınca seçim yerinde kaldı.

Ürün listesinden hızlı ürün formu ve onun içinden hızlı tedarikçi penceresi açıldı. Tedarikçi ve ürün pencerelerinden Vazgeç ile etkinliğe dönüldü; bu iki örnek formdan yeni kayıt oluşturulmadı. 390 × 844 görünümde belge genişliği 390 px, açık modal genişliği 374 px; yatay taşma yok. Konsol hatası görülmedi. Masaüstü görünümüne dönüldü ve müşteri hızlı ekleme menüsü açık bırakıldı.

Veritabanı şeması ve Worker iş mantığı değiştirilmedi; göç gerekmiyor. Tarayıcı denemesi ayrı geçici önizleme alanında yapıldı, gerçek yerel iş verilerine örnek kayıt yazılmadı. Kullanıcının önceki açık sekmeleri yenilenmedi.

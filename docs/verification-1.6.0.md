# Takvim, Kanban ve ödeme takibi 1.6.0 doğrulaması

29–30.12.2026 yerel çalışma kopyası. Değişiklikler commit edilmedi ve canlı ortama dağıtılmadı. İnceleme başlangıcı: [review-guide.md](review-guide.md).

## Kapsam

- Ay, saatli hafta/gün, ajanda, yıl ve Türkçe Kanban; tam ekran/odak görünümü, arama ve kaynak/durum/tür/renk/ödeme filtreleri.
- Etkinlik ve araç bakımlarında sağ tık veya işlem düğmesiyle renk, durum, gerekçeli iptal ve ödeme yönetimi.
- Tahsilat/ödeme yönü, birikimli tutarlar, para birimi, vade ve son işlem tarihi. İş durumu ödeme durumundan bağımsızdır.
- Dashboard’da yaklaşan işler, devam eden çok günlük etkinlikler, tarih/km bakım uyarıları ve para birimine göre ayrılan ödeme özeti.
- Güncel kayıt sürümüyle yazma, değişiklik geçmişi, sayfalı geçmiş ekranı ve başarısız kayıtta formun korunması.

## Otomatik kontroller

| Kontrol | Sonuç |
| --- | --- |
| `npm test` | 57/57 geçti |
| `npm run test:ui` | 8 test grubunda 28/28 geçti |
| `npm run build` | Başarılı; mevcut araç zinciri uyarıları aşağıda |
| `npm run check` | Worker paketleme / dry-run başarılı; dağıtım yapılmadı |
| `git diff --check` | Başarılı |

Toplam 85 test geçti. API testleri tutar/tarih doğrulamasını, kısmi/tam ödemeyi, iptalde ödeme verisinin korunmasını, eşzamanlı düzenlemede tek kazananı ve tek geçmiş kaydını, yönetici erişimini, bakım maliyetinden bağımsız ödemeyi ve migration uyumluluğunu içerir. Arayüz testleri takvim görünümleri, filtreler, tam ekran temizliği, bağlantılar, sürüklemede yönetim formu, klavye menüsü, iptal gerekçesi ve eski sürüm hatasında formun korunmasını kapsar.

## Tarayıcı kontrolleri

Kontroller ayrı ve geçici D1/R2 üzerinde örnek kayıtlarla yapıldı. Kullanıcıya gösterilen önizlemeden ayrı bir test veritabanı ve farklı yerel host kullanıldı; gerçek iş kayıtları değiştirilmedi.

- Dashboard’dan ödeme kartına ve Kanban’a doğrudan geçiş doğrulandı. 8 etkinlik ve 4 bakım, tarihsiz bakım dahil Kanban’da 12 kart olarak göründü.
- 25.000 TL tahsilat hedefinde alınan toplam 5.000 → 7.500 TL güncellendi; kalan 17.500 TL hem kartta hem özette görüldü. İptal gerekçesi kaydedilince kart iptal sütununa geçti, ödeme tutarları korundu.
- İşlem geçmişinde kullanıcı, zaman, 5.000 → 7.500 değişimi ve iptal gerekçesi görüldü.
- Ay görünümündeki etkinliğe gerçek sağ tıkla menü açıldı. Aynı kayda arka arkaya mor ve turkuaz uygulandı; ikinci işlem güncel sürümü kullandı. Turkuaz filtresi Kanban’da yalnızca ilgili kaydı gösterdi.
- Kanban’da kart fareyle Devam eden sütununa sürüklendi. Kayıt yönetimi formu açıldı; kaydetme sonrasında kart yeni sütuna geçti.
- Tam ekran odak görünümü, içinde modal açılması ve Esc ile çıkış doğrulandı. Ayrı Chromium kontrolünde native fullscreen de doğrulandı; in-app tarayıcı desteklemediğinde uygulamanın odak görünümü kullanıldı.
- Açık/koyu tema ve ödeme formu görsel olarak kontrol edildi. Dolu textarea’nın erişilebilir etiketi düzeltildi. Koyu temadaki gecikme/ödeme etiketlerinin kontrastı artırıldı.
- Önceki takvim/dashboard tarayıcı kontrolünde 390 px görünümde belge taşması görülmedi. Son Kanban kontrolünde masaüstü yatay kaydırmanın pano içinde kaldığı doğrulandı. In-app viewport ayarı test sekmesini 390 px’e değiştirmediği için son Kanban sürümünün mobil görsel kontrolü tamamlanmış sayılmadı.
- Test sekmesinin konsolunda JavaScript hatası görülmedi.

## Yerel veri

`0010_calendar_planning.sql` öncesinde SQLite backup API ile yedek alındı:

`.wrangler/backups/before-1.6.0-20261229-234517/`

| Tablo | Önce | Sonra |
| --- | ---: | ---: |
| Etkinlik | 24 | 24 |
| Araç | 0 | 0 |
| Bakım | 0 | 0 |
| Teklif | 17 | 17 |
| Ürün | 5 | 5 |

Önceki yedekte ve güncel veritabanında SQLite bütünlük kontrolü `ok`. Mevcut 24 etkinlikte ödeme takibi kapalı, tutarlar sıfır ve renk otomatik olarak başladı. Dolu araç/bakım verisinin geçişi ayrıca test veritabanında doğrulandı.

## Çalıştırma ve sınırlar

Gerçek yerel panel `http://127.0.0.1:58906` adresindedir ve mevcut kullanıcı bilgileriyle giriş gerektirir. Kullanıcıya açılan örnek veri önizlemesi `http://127.0.0.1:60817` adresindedir; geçici sunucular durduğunda bu adres çalışmaz. Önizleme ayrı API veritabanını ve güncel frontend derlemesini kullanır.

Turnstile canlı anahtarları henüz kurulmadı; [kurulum adımları](turnstile.md) hazır. Ödeme alanları operasyonel takiptir; banka işlemi, muhasebe fişi, taksit defteri veya kur dönüşümü yapmaz. Geçmiş, kayıt tutulmaya başlanmasından önceki işlemleri geri üretmez.

Derleme mevcut CRA araç zincirinde eski Browserslist verisi, `color-adjust` ve yaklaşık 744 kB gzip ana JS paketi hakkında uyarı veriyor. Babel’in eksik doğrudan bağımlılığı sabitlendi. Test sonuçları hatasızlık garantisi değildir; kalan mobil görsel kontrol ve araç zinciri bakımı ayrıca değerlendirilmelidir.

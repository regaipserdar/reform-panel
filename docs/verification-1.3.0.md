# 1.3.0 doğrulaması — 29.12.2026

Çalışma dalı: `main`. Değişiklikler yerel çalışma ağacında. Canlı yayın yapılmadı.

## Kontroller

- `npm test`: 28 test geçti. İzole D1/R2 üzerinde oturumlar, admin parola atama, ilk giriş, teklif arşiv/çöp kutusu/geri dönüş, eşzamanlı sürümler, takvim CRUD, bakım hesapları ve veri düzeltme migration testleri.
- `npm run test:ui`: 5 test geçti. Turnstile bekleme/başarısız giriş, yapılandırma eksikliği, takvimde değiştirilmiş tarihi kaydetme ve eski liste yanıtının yeni filtreyi ezmemesi.
- `npm run build`: başarılı. Önceden kullanılan Create React App/Babel, Browserslist, CSS `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker paketleme / deploy dry-run başarılı.
- `npm run rates:check`: TCMB 29.12.2026 tarihli `2026/246` bülteni; USD/EUR/GBP alış ve satış değerleri geçerli, bülten güncel.
- İzole tarayıcı kontrolü: giriş, oturum ekranı, admin geçici şifre atama, teklif arşivleme/silme/geri alma, yeni sürüm ve önceki sürüme dönüş başarılı. Bakım formunda 2 × 100 TL + 50 TL işçilik + %20 KDV = 300 TL kaydedildi. Mobil envanterde yatay sayfa taşması yok; stok filtresi çalışıyor. Bu akışlarda JavaScript sayfa hatası gözlenmedi.

Arayüz testlerini engelleyen eski ve eksik derlenmiş opsiyonel `canvas` paketi yerel `node_modules` dışına alındı; `.wrangler/disabled-native/canvas` altında korundu. Uygulama kaynakları bu pakete bağlanmadı.

## Yerel veri kontrolü ve onaylanan düzeltmeler

Yerel D1 yedeği: `.wrangler/backups/before-1.3.0-20261229-222211/`. Testler gerçek veritabanını kullanmadı.

| Kontrol | Önce | Sonra |
| --- | ---: | ---: |
| Teklif kaydı | 17 | 17 |
| Aynı ailede tekrarlanan sürüm numarası grubu | 2 | 0 |
| Geçersiz / ters takvim tarih aralığı | 2 | 0 |
| Negatif ürün stoğu | 0 | 0 |

İki ailede ana teklif V1 korunarak, bağlı sürümler sıraları korunacak şekilde bir artırıldı. Toplam 14 bağlı kaydın sürüm numarası düzeltildi. Teklif numaraları, kimlikler, tutarlar, ilişkiler ve eski geçmiş kayıtları korundu. İki etkinliğin 1970 olarak kayıtlı bitişi, onaylanan şekilde başlangıç tarihine eşitlendi. Toplam 16 düzeltme `audit_log` tablosuna kaydedildi. Düzeltmeler tekrar çalıştırıldığında yeni kayıt oluşturmaz.

## Canlı ortam için kalan kurulum

Turnstile widget henüz yok. Kod ve testler hazır; [kurulum adımları](turnstile.md) tamamlanmadan canlı ortamda doğrulama denenemez. Canlı yayın sırasında site key/secret key ayarlanmalı ve yedek sonrasında `0005`, `0006`, `0007` migration dosyaları uygulanmalıdır. Yerel veritabanı canlı veritabanından ayrıdır.

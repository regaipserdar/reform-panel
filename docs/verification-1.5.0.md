# Araç bakım ve takvim 1.5.0 doğrulaması

29.12.2026 yerel çalışma kopyası. Canlı ortama dağıtım yapılmadı.

## Kapsam

- Araç kartı: sorumlu personel veya elle ad/telefon, kilometre, model yılı, bakım periyodu ve kiralama firması.
- Bakım iş emri: ayrı iş sorumlusu, servis adı, aranacak yetkili, telefon, adres, randevu, servis referansı, tür, öncelik, durum ve maliyet.
- İşlem geçmişi: kullanıcı, değişen alanların önceki/yeni değerleri; kayıt ve geçmiş tek veritabanı işleminde saklanır. Eski veriler için geçmiş üretilmez.
- Takvim: mevcut iş emirlerinden türetilen kayıtlar; randevu öncelikli, tarih varsa gün bazında, yalnızca km varsa takvim dışında. Kayıt iş emrini açar; sürükleme kapalıdır. Tamamlanan/iptal edilenler takvimde ayırt edilir ve yaklaşan işler dışında kalır.

## Kontroller

- `npm test`: 45/45 geçti. Kişi ve iletişim alanları, Türkiye saati dönüşümü, maliyet hesabı, durum geçişleri, iptal nedeni, geçmiş, eşzamanlı/stale kayıt reddi, rol kontrolü, migration ve takvim birleştirme testleri.
- `npm run test:ui`: 16/16 geçti. Personelden bilgi doldurma, servis bilgisi kaydı, tamamlanma tarihi, kayıt hatasında alanların korunması, takvimden doğrudan tamamlanmış iş açılması ve bakım sürüklemesinin normal etkinlik API’sine yazmaması doğrulandı.
- `npm run build`: başarılı. Önceden mevcut CRA/Babel, Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker paketleme kontrolü başarılı; dağıtım yapmaz.
- `git diff --check`: başarılı.

Tarayıcı kontrolü ayrı, geçici D1/R2 ortamında 4 örnek araç ve 7 başlangıç işiyle yapıldı. Araçtan sorumlu bilgileri yeni işe taşındı; servis yetkilisi, telefon, adres ve randevu kaydedildi. `2 × 800 + 500` için ara toplam 2.100 TL, KDV 420 TL, toplam 2.520 TL doğrulandı. Telefon ve harita bağlantıları kontrol edildi; gerçek arama yapılmadı.

09:15 Türkiye saati randevusu takvimde Türkiye saat dilimindeki tarayıcıda 09:15 gösterildi. Kayıt ilgili iş emrini açtı; Planlandı → Serviste → Tamamlandı değişiklikleri saklandı. Tamamlanan iş takvimde tamamlandı biçiminde kaldı ve yaklaşan işler listesinden çıktı. Tarayıcı JavaScript hatası görülmedi.

Randevusuz, planlanan tarihi olan iş gerçek takvimde gün bazında ve saat olmadan gösterildi. İptal edilen gün bazındaki etkinlik metninin kontrastı doğrulandı. Masaüstü, koyu tema, 390 px mobil liste ve bakım formu kontrol edildi: belge genişliği 390 px, form genişliği 374 px; geniş tablo kendi alanında yatay kaydırılır.

## Yerel veri

`0009_vehicle_work_orders.sql` uygulanmadan önce SQLite backup API ile tutarlı yedek alındı:

`.wrangler/backups/before-1.5.0-20261229-230450/`

Gerçek yerel veritabanında başlangıçta araç/bakım kaydı yoktu. Mevcut 24 takvim etkinliği ve 5 ürün korundu; SQLite bütünlük kontrolü `ok`. Eski araç ve bakım kayıtlarının yeni şemaya geçişte korunması ayrıca dolu test veritabanında doğrulandı. Örnek araç ve işler gerçek yerel veritabanına eklenmedi.

Yerel panel: `http://127.0.0.1:58906/reform-vehicles` ve `http://127.0.0.1:58906/reform-calendar`.

Sunucu durdurulursa depo kökünde `npm run dev -- --port 58906` ile başlatılır. Mevcut yerel panel hesabıyla giriş yapılır.

# 1.9.0 düzenlenebilir katalog doğrulaması

30.12.2026. Yerel `main` çalışma ağacı; commit ve uzak dağıtım yapılmadı.

## Davranış

- Kategori adı, grup, tür, önek ve arşiv durumu düzenlenebilir. Ana ürün ilişkisi bulunan kategorinin ürün türünü kaldırmak engellenir.
- Kategori öneği değişince mevcut ürün kodu korunur; yeni ürünler yeni önekten başlar. Eski öneğe dönüldüğünde eski sayaç devam eder. Başka kategori tarihsel öneği devralamaz.
- 44 ürün + 6 hizmet şablonu artık `product_templates` tablosundadır. Şablon adı, birim, ad kalıbı ve teknik alanlar değiştirilebilir; özel şablon eklenebilir, arşivlenebilir ve geri açılabilir.
- Teknik alan adları yinelenemez; en fazla 40 alan, alan adı 80 karakter, değer 1.000 karakter; ad kalıbındaki yer tutucular tanımlı alanlara ait olmalı. Güncellemede eski `expectedUpdated` 409 döner ve form korunur.
- Mevcut ürünler şablon değişikliğinde yeniden yazılmaz. Arşivlenmiş şablonla yeni ürün açılmaz; ona bağlı mevcut ürün düzenlenebilir. Şablon kategori değişimi ve kalıcı silme engellenir.

## Otomatik kontroller

- `npm test`: **67/67** geçti. Kod üretimi, aynı anda kod/sürüm çakışması, önceki kodların korunması, şablon CRUD/doğrulama/arşiv, audit tutarlılığı ve önceki ERP işlemleri dahil.
- `npm run test:ui`: **38/38**, 11 suite geçti. Form ve dosya korunması, teknik bilgiler/otomatik kod aktarımı, şablon güncellemesi, doğrulama, hata ve tekrar deneme, çift gönderim, kalıptan ad oluşturma dahil.
- `npm run build`: başarılı. Bilinen Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `git diff --check`: temiz.
- `npm run check` (Worker dry-run): başarılı; uzak dağıtım yapılmadı.

## Tarayıcı

Önizleme: `http://[::1]:63748/reform-categories`. Uygulama kaynakları gerçek yerel build'den, veri ayrı test fixture'ından gelir.

- Kategori ve şablon kütüphanesi açıldı; kategori önek alanının düzenlenebilir olduğu görüldü.
- Yangın dedektörü şablonuna geçici `Önizleme notu` alanı eklendi ve kaydedildi. Yeni ürün formunda alanın geldiği doğrulandı.
- Marka/model doldurulup **Adı kalıptan oluştur** ile `Yangın dedektörü · Örnek D-100` oluştu. Ürün taslağı kaydedilmedi.
- Geçici alan geri alındı; başlangıç teknik alan listesi kaydedildi. Editör değişmemiş başlangıç içeriğiyle kullanıcıya açık bırakıldı. Tarayıcı konsolunda JavaScript hatası görülmedi.
- Önceki önizlemenin 20 kategorisi, 1 örnek ürünü, 8 etkinliği, 1 aracı, 4 bakımı ve stok hareketi güncellenmiş test ortamına aktarıldı. Gerçek iş verileri kullanılmadı.

## Yerel veri

Yedek: `.wrangler/backups/before-1.9.0/database.sql`. `0012_editable_catalog.sql` uygulandı. Önceki bütün sütun ve satırlar karşılaştırıldı: **5 ürün, 23 kategori, 17 teklif, 24 etkinlik** değişmedi; araç ve bakım sayısı 0 kaldı. 50 şablon eklendi. SQLite bütünlük kontrolü `ok`.

Önek numaraları benzersizdir; başarısız koşullu yazılarda sıra boşluğu oluşabilir. Hizmet kalıpları kapsam tanımıdır; teklif veya bakım raporu oluşturma akışı bu talebin kapsamına eklenmedi. Şablon sürüm farklarının ayrı bir geçmiş ekranı yoktur; değişiklikler mevcut audit tablosunda tutulur.

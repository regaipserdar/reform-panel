# 1.8.0 kategori, kod ve ürün şablonları

30.12.2026. Bu sürüm aynı çalışma oturumunda 1.9.0 düzenlenebilir katalogla genişletildi; güncel kontroller [1.9.0](verification-1.9.0.md) dosyasında.

- 14 ürün kategorisi, 6 hizmet başlığı ve 44 ürün adı/teknik alan şablonu hazırlandı; ürün adı, ana kategori, ek kategori, birim ve teknik bilgiler forma bağlandı.
- Otomatik kodlar sunucuda atomik sayılır; aynı kodla yeni kayıt/yeniden kodlama çakışması engellenir. Stok hareketi ve audit üretilen gerçek kodu içerir.
- API/domain: 64/64; arayüz: 36/36. `npm run build` ve `git diff --check` geçti.
- Browser'da şablondan ürün oluşturuldu: yalnızca ayrı örnek ortamda `Önizleme · Gazlı söndürme silindiri`, kod `GAZ-00001`, stok `2 Adet`, fiyatlar `0`. Ürün detayında marka/model ve ana kategori, envanterde kod/kategori/birim doğrulandı. JavaScript hatası görülmedi.
- Kategori sıralamasının API'nin tek alan sınırıyla uyumsuz olduğu tarayıcı kontrolünde yakalandı, `sort:brand_name` ve istemci grup sıralamasıyla düzeltildi.
- Yerel göçten önce `.wrangler/backups/before-1.8.0/database.sql` yedeği alındı. `0011_product_catalog.sql` uygulandı. Eski sütunlar satır bazında karşılaştırıldı: 5 ürün, 17 teklif, 24 etkinlik, 3 eski kategori değişmedi; kategori sayısı 23 oldu. Araç/bakım sayısı 0 kaldı. SQLite bütünlük kontrolü `ok`.
- Örnek ürün gerçek `.wrangler/state` veritabanına yazılmadı. Commit veya uzak dağıtım yapılmadı.

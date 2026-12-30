# 1.15.1 — Teklif notunda kategori seçimi

Yeni teklif notu ve not düzenleme formundaki metin/datalist alanı, panelin ortak Türkçe açılır seçim bileşenine geçirildi. Mevcut kategoriler Türkçe sıralanır, yazılarak aranabilir ve klavyeyle seçilebilir. Düzenlenen notun mevcut kategorisi seçeneklerde korunur. “+ Yeni kategori ekle” seçilince ayrı ad alanı açılır; yeni kategori girebilme imkânı korunur. Seçim ve ad girişi kayıt sırasında kilitlenir. Mevcut sunucu doğrulaması ve eşzamanlı düzenleme kontrolü değişmedi.

Worker veya veritabanı değişikliği yok. Sürüm 1.15.1 olarak güncellendi.

## Doğrulama

- Mevcut `NoteEditor.test.js` açılır seçim etkileşimine uyarlandı. Not editörü ve not listesi testleri: **3/3** başarılı.
- Sürüm/lock/README uyum testi: **1/1** başarılı.
- Üretim derlemesi başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `git diff --check`: başarılı.
- Kullanıcının yerel teklif notları sayfası 1.15.1 ile yenilendi. Yeni not formunda kategori listesi açıldı, mevcut kategori seçimi ve yeni kategori adı alanının açılması doğrulandı. Hiçbir not kaydedilmedi veya silinmedi. Form yeniden açılarak kategori listesi görünür bırakıldı. Tarayıcı konsol hatası yok.

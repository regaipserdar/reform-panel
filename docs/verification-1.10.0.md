# 1.10.0 teklif notları doğrulaması

30.12.2026. Yerel `main` çalışma ağacı; commit ve uzak dağıtım yapılmadı.

## Davranış

- Yönetim → **Teklif notları**, `/reform-quote-notes`: not ekleme/düzenleme, kategori, sıra, varsayılan/zorunlu seçimi, arama ve filtreler, silinenler ve geri yükleme.
- `0013_quote_note_library.sql`, mevcut 28 sabit notu 5 kategorisi ve eski seçim anahtarlarıyla aynen taşır. İlk aktarımda bütün notlar isteğe bağlıdır. “ZORUNLU AÇIKLAMALAR” başlığı bir kategori adıdır; kendiliğinden zorunluluk uygulamaz. Ticari metinler ve sayılar değiştirilmedi.
- Varsayılanlar yeni teklif taslağı ilk yüklenirken seçilir. Kullanıcı varsayılanı kaldırırsa liste yenileme onu yeniden eklemez. Zorunlu not varsayılanı da açar ve yeni teklifte kaldırılamaz/değiştirilemez.
- Yeni teklif, not kütüphanesi yüklenmeden kaydedilemez veya PDF/e-posta hazırlama işlemi başlatılamaz. Hatalarda yeniden deneme mümkündür. Kayıtlı teklifler kütüphane bağlantısı olmadan kendi notlarıyla düzenlenebilir.
- Not seçimi modal içinde geçicidir; Vazgeç ana taslağı değiştirmez. Özel notlar yalnızca teklife eklenir. Kütüphane bağlantısı taslağı korumak için başka sekmede açılır.
- Silme geri alınabilir: `is_deleted=true` yeni seçimlerden kaldırır. Önceden seçilmiş metinler, kayıtlı teklifler ve PDF metinleri korunur. Silinen notun mevcut teklifteki zorunluluğu kaldırılmaz.
- Yeni ana teklif kendi `required_notes` metin kopyasını saklar. Düzenleme, yeni sürüm ve geri dönüş kaynak teklifin kopyasını kullanır. Sonradan kütüphaneye eklenen zorunluluk eski teklif ailesine uygulanmaz.
- Yeni ana teklif `note_policy_revision` gönderir; liste değişmişse 409 döner. Politika okunduktan sonra eşzamanlı değişirse SQL ekleme koşulu da kaydı durdurur. Kayıt ve teklif audit'i birlikte yazılır.
- Not şablonu güncellemeleri `expectedUpdated` ister. Not, audit ve politika revizyonu aynı D1 batch'indedir. Kaybeden eşzamanlı güncelleme audit veya revizyon artışı oluşturmaz. Geçmiş audit tablosunda tutulur; ayrı not geçmişi ekranı yoktur.
- Kategori 1–120, metin 1–8.000 karakter; sıra 0–100.000 tam sayı. Teklif başına en fazla 200 not. Yönetim ve politika uçları mevcut yönetici rol kontrolünü kullanır.
- Eski API istemcileri, zorunlu aktif not yokken revizyonsuz yeni teklif oluşturabilir. Zorunlu not varsa revizyon ve zorunlu metinler gerekir. Varsayılan seçimi arayüz davranışıdır; isteğe bağlı notları API kendiliğinden eklemez.

## Otomatik kontroller

- `npm test`: **73/73** geçti. Not CRUD, geri alınabilir silme, rol sınırları, zorunlu metin doğrulaması, eski seçim politikası, SQL yarış koşulu, audit/revizyon tutarlılığı, mevcut teklif/sürüm/geri dönüş kopyaları ve önceki ERP işlemleri dahil.
- `npm run test:ui`: **46/46**, 15 suite geçti. Form değerlerini hata sonrası koruma, çift gönderimi önleme, varsayılan/zorunlu anahtarları, silme/geri yükleme, eski metin seçimi, vazgeçme, manuel giriş, ilk yükleme/yenileme/hata davranışı dahil.
- Test fixture'ı SQL metnindeki noktalı virgülleri kesmemek için Wrangler'ın SQL ayrıştırıcısını kullanır. Tüm göçler geçici D1/R2 üzerinde çalıştırılır.
- `npm run build`: başarılı. Bilinen Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: temiz.

## Tarayıcı

Önizleme: `http://[::1]:63748/reform-quote-notes`. Kaynaklar yerel build'den, veriler ayrı test fixture'ından gelir.

- Yönetim menüsü, 28 not ve 5 kategori, arama, filtre ve ekleme formu görüntülendi.
- Ticari koşul içermeyen geçici bir önizleme notu eklendi. Zorunlu seçilince varsayılanın da açıldığı görüldü.
- Yeni teklif ekranında not otomatik geldi; seçim ekranında zorunlu notun kutusu kilitliydi ve kaldırma düğmesi yoktu.
- Not düzenlendi, zorunluluk kaldırılıp varsayılan açık bırakıldı. Yeni taslakta güncel metnin seçili geldiği görüldü.
- Silme onayı, Silinenler filtresi ve Geri yükle çalıştırıldı. Deneme notu ardından tekrar silinenlere taşındı. Aktif kütüphane başlangıçtaki 28 not / 0 varsayılan / 0 zorunlu olarak bırakıldı.
- JavaScript konsolunda hata görülmedi. Yönetim sayfası kullanıcıya açık bırakıldı. Kullanıcının önceki teklif taslağına dokunulmadı.
- Önceki önizlemenin 20 kategorisi, 50 şablonu, 1 örnek ürünü, 8 etkinliği, 1 aracı, 4 bakımı ve stok hareketi korundu. Gerçek iş verileri tarayıcı testlerinde kullanılmadı.

## Yerel veri

Yedek: `.wrangler/backups/before-1.10.0/database.sql` ve `database.sqlite`. `0013_quote_note_library.sql` uygulandı. Önceki bütün sütun ve satırlar karşılaştırıldı: **5 ürün, 23 kategori, 17 teklif, 24 etkinlik ve 50 ürün/hizmet şablonu** değişmedi. Araç ve bakım sayısı 0 kaldı. Mevcut tekliflerin yeni `required_notes` alanı boş listedir. SQLite bütünlük kontrolü `ok`.

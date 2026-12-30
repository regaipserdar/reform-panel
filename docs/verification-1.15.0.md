# 1.15.0 — Yönetici işlem günlüğü ve alış geçmişi

## Kullanım

- **Sistem yönetimi → İşlem geçmişi:** kullanıcı, işlem, kayıt adı/kimliği, modül ve tarih aralığıyla süzülen merkezi günlük. Alan değişikliklerinde önceki ve yeni değerler gösterilir. Ürünün geçmişinden bu ürüne ait işlemlere doğrudan geçilir. Tarih filtreleri ve saatler Türkiye saatine göredir.
- **Envanter → Ürün → Alış geçmişi** veya **Ürün detayı → Alış geçmişi:** Satın almalar ve Ürün kartı fiyatları olmak üzere iki görünüm.
- **Satın alma kaydet:** tedarikçi, gerçek alım tarihi, miktar, KDV hariç birim fiyat, para birimi, KDV, belge numarası ve not girilir. Alım tarihi gelecekte olamaz; kayıt zamanı ve kaydeden kullanıcı sunucuda ayrıca tutulur.
- **Bu alımı stoğa ekle** seçilirse miktar stok girişine dönüşür. Daha önce stoğa işlenmiş eski alımlar için seçim kaldırılır; geçmiş kaydedilirken stok korunur.
- Ürün kartında alış fiyatı, tedarikçi, para birimi, stok birimi veya KDV değişince otomatik fiyat kopyası ve `purchase_price_updated_at` kaydedilir. İlgisiz ürün alanlarının değişmesi fiyat geçmişini çoğaltmaz.

Satın alma kaydı, ürün kartının güncel fiyatını veya tedarikçisini otomatik değiştirmez. Muhasebede ödeme/gider kaydı oluşturmaz; teklif veya daha önce saklanan maliyet tablosunu yeniden hesaplamaz. Bu ekran fiziksel alımın tarihli fiyat kaydıdır; ödeme takibi mevcut muhasebe akışından yürütülür.

## Karşılaştırma ve veri kuralları

Karşılaştırma aynı **ürün + tedarikçi + para birimi + stok birimi** içindeki önceki geçerli alımın KDV hariç birim fiyatıyla yapılır. Alım tarihi, kayıt zamanı ve kimlik sırası kullanılır; sonradan girilen eski alım doğru tarihe yerleşir. Önceki alım başka sayfada olsa da karşılaştırma korunur. Fark hem tutar hem yüzde olarak gösterilir. Eşit fiyatlarda “Fiyat değişmedi”; önceki fiyat sıfırsa tutar farkı ve yüzdenin hesaplanamadığı bilgisi gösterilir. Kur veya farklı stok birimleri arasında örtük dönüşüm yapılmaz.

Miktar pozitif; birim fiyat sıfır veya pozitif olmalıdır. Her ikisi en fazla 6 ondalık basamak ve 1 milyar değerine izin verir. KDV %0–100 arasında, en fazla 2 ondalık basamaktır. Tutarlar ölçekli tamsayı hesabıyla kuruşa yuvarlanır; KDV dahil toplam 10 milyarı aşamaz. Stok eklemede mevcut stok sınırları da uygulanır.

Ürün/tedarikçi adları, ürün kodu ve birim alım sırasında kopyalanır; sonraki ad değişiklikleri geçmişi değiştirmez. Alım kaydı silinmez. Yanlış kayıt gerekçeyle iptal edilir, geçmişte kalır ve fiyat karşılaştırmasından çıkar. Stoğa eklenmiş alımın iptali ters stok hareketi oluşturur. Mevcut stok yetersizse veya ürünün birimi değişmişse iptal reddedilir. Satın alma geçmişi olan ürünün silinmesi engellenir.

Yalnızca yönetici merkezi günlüğü, fiyat/alım geçmişini ve satın alma işlemlerini açabilir. Ürün kartı düzenlemesinin mevcut modül yetkileri korunur. Yeni geçmiş uçları Worker tarafında da yönetici kontrolünden geçer.

## Kayıt ve eşzamanlılık

Yeni `product_purchases` ve `product_price_history` tabloları kullanılır. Satın alma, ürün sürüm kontrolü, isteğe bağlı stok hareketi ve işlem günlüğü tek D1 batch işlemi içinde kaydedilir. Ürün, tedarikçi veya yönetici yetkisi değişmişse kayıt yapılmaz. Aynı işlem kimliğiyle aynı isteğin tekrarı ikinci alımı veya stok girişini oluşturmaz. Farklı içerikle aynı kimliğin kullanılması reddedilir. Yanıtı belirsiz kalan form değiştirilemez ve aynı işlem kimliğiyle kontrol edilir.

Ürün fiyat geçmişi ürün yazımıyla aynı batch içinde kaydedilir. Müşteri, tedarikçi, çalışan, hizmet, stok ve hesap değişikliklerinin günlüğü genişletildi; mevcut teklif, takvim, bakım, yetki, iş emri ve muhasebe günlükleri merkezi ekrandan okunur. Hesap/parola işlemlerinde parola, parola özeti veya oturum sırrı günlüğe yazılmaz. Yalnızca başarılı iş değişiklikleri kaydedilir; geçmişte tutulmamış işlemler geriye dönük uydurulmaz.

## Göç ve yerel veri

`0018_purchase_history.sql` uygulanır. Eski ürün fiyatları göç zamanı alınmış **başlangıç kaydı** olarak korunur. Eski gerçek fiyat tarihi bilinmediği için boş kalır ve arayüzde bu durum açıklanır. Başlangıç kaydı satın alma belgesi sayılmaz; eski stoklardan alım geçmişi üretilmez.

Yerel göçten önce `.wrangler/backups/before-1.15.0/` altında SQLite yedeği ve Wrangler SQL dışa aktarımı alındı. Göç sonrası 25 mevcut iş tablosunun eski sütunlarındaki veriler aynı kaldı; 5 başlangıç fiyat kaydı oluştu, satın alma sayısı 0 kaldı. SQLite bütünlük kontrolü başarılı, yabancı anahtar hatası yok. Gerçek yerel veritabanına örnek satın alma eklenmedi. Uzak dağıtım yapılmadı.

## Doğrulama

- `npm test`: **112/112** başarılı. Yeni 13 senaryo; fiyat kopyaları, tedarikçi/para birimi/birim ayrımı, eşit/sıfır fiyat, tarih sıralama ve sayfalama, tekrar istek/eşzamanlılık, iptal ve stok geri alma, geçersiz veri/yetki, günlük değişiklikleri, kesin tutar hesabı ve göç kapsamını doğrular. Zorlanan veritabanı yazma hatasında ürün/stok/geçmiş/günlüğün birlikte geri alındığı da doğrulandı.
- `npm run test:ui`: **93/93**, 24 dosya başarılı. Yeni geçmiş, alım formu, stok seçimi, belirsiz yanıtı tekrar kontrol etme, iptal gerekçesi, yönetici erişimi ve alan farkı/filtre senaryoları dahil.
- Ortak API istemcisinin yeni günlük filtrelerini gerçek `fetch` URL’sine aktardığını doğrulayan regresyon testi eklendi. Kayıt, arama, modül ve tarih filtrelerinin kaybolması tarayıcı kontrolü sırasında yakalanıp düzeltildi.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

## Tarayıcı kontrolü

Ayrı geçici önizlemede aynı ürün ve tedarikçi için 15 Ocak 2026 tarihli 480 TL ve 15 Temmuz 2026 tarihli 540 TL alımları listelendi. İkinci alımda **+60 TL / +%12,5** ve önceki alım tarihi doğru göründü. Ürün kartı fiyatları sekmesinde otomatik 480 → 540 TL kopyaları, kullanıcı ve Türkiye saatindeki kayıt zamanı doğrulandı.

Arayüzden 15 Aralık 2026 tarihli, 2 adet, 540 TL fiyatlı üçüncü örnek alım kaydedildi. Stoğa ekleme kapatıldı; **Fiyat değişmedi**, net 1.080 TL, KDV dahil 1.296 TL görüldü. Ekran yeniden açıldıktan sonra alım kalıcıydı ve mevcut stok **30 adet** kaldı.

Ürünün tüm değişiklikleri bağlantısı yalnızca bu ürüne ait **6 işlemi** getirdi. Satın almalar ve 30 Aralık tarih filtresinde **3 işlem**, 29 Aralık filtresinde **0 işlem** döndü. Ürün fiyatı değişikliğinin ayrıntısında önceki 480 ve yeni 540, KDV dahil önceki 576 ve yeni 648 değerleri görüldü. Tarayıcı konsol hatası yok. Alış geçmişi önizlemede açık bırakıldı; gerçek yerel iş verilerine örnek yazılmadı.

Teknik dayanaklar: [Workers best practices](https://developers.cloudflare.com/workers/best-practices/), [D1 batch API](https://developers.cloudflare.com/d1/worker-api/d1-database/), [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/).

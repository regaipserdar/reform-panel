# 1.13.0 — Gelir–gider ve teklif maliyetleri

## Kullanım

**Sistem yönetimi → Muhasebe** yalnızca yöneticiye görünür. Aynı kontrol API'de de uygulanır; Operasyon ve Salt okunur rolleri muhasebe kayıtlarını okuyamaz veya değiştiremez. Teklif detayındaki **Alış–satış maliyet tablosu** bağlantısı ilgili sürümü açar. Dashboard ödeme kartından gelir–gider tablosuna geçilebilir.

**Gelir–gider**: Takvim ve araç bakımına girilmiş ödeme takipleri, manuel kayıtlarla aynı tabloda görünür. Kalem/karşı taraf, gelir/gider, kaynak, toplam tutar, birikmiş tahsil/ödenen, kalan, vade, son ödeme ve durum gösterilir. Kaynak, yön, para birimi, durum, vade ve metin filtreleri vardır. Özetler yalnızca görünen sayfayı değil tüm filtreli kayıtları kapsar. Farklı para birimleri ayrı toplanır.

Takvim/bakım satırında Düzenle özgün ödeme formunu açar. Manuel kayıtlar müşteri ve teklife bağlanabilir; ürün, adam/gün, montaj, hizmet, nakliye veya diğer türü seçilebilir. Ödeme bulunan manuel kayıt arşivlenemez. Sıfır ödemeli kayıt arşivlenebilir ve arşiv filtresinden geri alınabilir. Kayıtlar kalıcı silinmez. İş iptali ödeme takibini silmez.

**Teklif maliyetleri**: Teklifi seçip **Tekliften tablo hazırla** ile satış satırlarını ve ilgili ürün kartlarının güncel tedarikçi/alış fiyatlarını bir kez alın. Alış miktarı, net alış birim fiyatı, tedarikçi, KDV oranları ve notlar düzenlenebilir. Tekliften gelen satış adı, miktarı, birimi, fiyatı ve para birimi korunur. Adam/gün, montaj vb. manuel satırlar hem alış hem satış miktarı/fiyatı ile eklenebilir. Satış zaten teklif kaleminde kapsanıyorsa manuel satırın satış miktarını sıfır girin; aynı geliri ikinci kez eklemeyin.

Bu tablo iç hesaplamadır; teklif tutarını, stokları veya ödeme takibini değiştirmez. Gerçek ödemeler Gelir–gider bölümünde tutulur. Ürün kartındaki alış bedeli tedarikçi faturası doğrulaması değildir; yönetici gerçek alış maliyetini düzeltebilir.

## Hesaplama ve veri koruma

- Varsayılan karşılaştırma KDV hariçtir; KDV dahil seçilebilir. Alış birim fiyatı her zaman KDV hariç girilir.
- Eski tekliflerde satış KDV modu açıkça kayıtlı değildir. Yönetici satış fiyatlarının KDV dahil/hariç olduğunu seçmeden pozitif satış tutarının farkı hesaplanmaz. Ürün kartından alınan KDV oranları öneridir ve düzeltilebilir. Sıfır oran ile eksik oran ayrıdır.
- Hesap dövizi TRY/USD/EUR/GBP/JPY olabilir; TL ve YEN ürün kodları normalize edilir. Teklifin kur kopyasındaki döviz satış değeri TRY/birim olarak saklanır. Eksik kur yönetici tarafından girilir. Aynı para birimleri için kur gerekmez. Canlı kur değişikliği eski hesabı değiştirmez.
- Decimal ile hesaplanır; satırlar iki ondalık yuvarlanıp toplanır. Bilinmeyen fiyat sıfır sayılmaz. Eksik maliyet, KDV veya kur varsa ilgili toplam/fark boş kalır. Satır veya toplam tutar 1 trilyonu aştığında sonuç gösterilmez.
- Bir maliyet tablosu tam teklif sürümüne bağlanır. Yeni sürüm ayrı tablo alır; kaynak teklif veya ürün fiyatı değişse de mevcut tablo korunur. Kaynak değişikliği, arşiv/silme veya yeni sürüm uyarı üretir. Kaydedilmiş eski sürümler ve silinmiş kaynakların tabloları seçimde kalır. Farklı teklif sürümleri küresel kâr toplamında birleştirilmez.
- Manuel kayıt oluşturma kimliği tekrar denemede ikinci kayıt üretmez. Güncellemeler `expectedUpdated` ister. SQL sürüm/yönetici koşulu ve audit aynı D1 batch'indedir. Eşzamanlı yazıda tek işlem kazanır. Hatalı kayıtta istemci taslağı korunur.
- Kayıtlı tabloda yenileme, teklif değiştirme ve Gelir–gider sekmesine geçiş kaydedilmemiş değişiklik varken kapalıdır; kaydet veya geri al kullanılabilir. Tam sayfa kapanışında standart kaydedilmemiş değişiklik uyarısı vardır. Kalıcı çevrimdışı taslak saklama yoktur.

## Modelin sınırı

Mevcut ödeme alanı birikimli ödenen tutar ve son işlem tarihidir. Taksit hareket defteri veya günlük banka/kasa hareket dökümü değildir. Vade filtresi işlem günü raporu olarak kullanılmamalıdır. Banka entegrasyonu, para transferi, resmi muhasebe fişi ve fatura kesimi bu özelliğin kapsamında değildir.

## Doğrulama

- On yeni API/hesap testi başarılı: yönetici erişimi, kaynakların tekilleşmesi, para birimleri, filtreli toplamlar/sayfalama, tekrar deneme, tarih/tutar doğrulamaları, eşzamanlı yazı ve audit, KDV/kur/ondalık hesapları, ürün fiyatının sonradan değişmesi, teklif sürümleri ve kaynak silinmesi, eksik değerler ve tutar sınırları.
- Tam API/domain koşusunda 99 testten 98'i başarılıydı; tek hata yeni sürüm notunun henüz README'ye eklenmemesiydi. Sürüm notu eklendikten sonra `tests/version.test.mjs` yeniden çalıştırıldı ve geçti. Böylece 99 kontrolün tümü doğrulandı.
- `npm run test:ui`: 20 dosyada **70/70** başarılı. Altı yeni test yönetici görünümü, gelir–gider satırları, kaynak satış alanları, manuel işçilik, eksik hesap, hata sonrası taslağın korunması ve manuel kayıt tekrar denemesini kapsar.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

## Yerel veri ve tarayıcı

Önce `.wrangler/backups/before-1.13.0/` içine SQLite ve SQL yedeği alındı. `0017_accounting.sql` yerel D1'e uygulandı. Yedekle karşılaştırılan mevcut 25 tablonun kayıtları değişmedi. Yeni `accounting_entries` ve `accounting_sheets` tabloları gerçek yerel veritabanında boş. Bütünlük sonucu `ok`, dış anahtar hatası yok.

Örnek müşteri, tedarikçi, ürünler, teklifler, muhasebe satırları ve iş belgeleri ayrı, geçici önizleme D1/R2 alanındadır. Gerçek yerel iş kayıtlarına örnek veri eklenmedi.

Tarayıcıda 1.13.0 yönetici menüsü, gelir–gider tablosu ve kaynak teklife bağlı maliyet tablosu doğrulandı. Örnek net alış/işçilik 15.340 TRY, satış karşılığı 21.900 TRY, fark 6.560 TRY. Dedektör alış birim fiyatı 480 → 500 değiştirilince toplam maliyet 15.500 TRY ve fark 6.400 TRY oldu; geri al ile kayıtlı değerler döndü. Bu geçici değişiklik kaydedilmedi.

390 × 844 mobil görünümde belge genişliği 390 px, tablo alanı 358 px; geniş tablo kendi alanında yatay kaydırılabilir, sayfa taşması yok. Mobil özet kartları okunabilir. Kontrol edilen sekmede konsol hatası yok. Masaüstü görünümüne dönülüp gelir–gider önizlemesi açık bırakıldı.

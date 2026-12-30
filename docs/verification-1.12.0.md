# 1.12.0 — Tekliften iş emrine, sahadan müşteri dosyasına

## Akış

Yeni bir teklif veya sürüm `Onaylandı` durumunda kaydedilince aynı D1 işleminde iş emri ve oluşturma geçmişi açılır. `invoice_root` tekildir: aynı aile tekrar kabul edilse, yeni sürüm veya geri dönüş oluşsa da ikinci iş açılmaz. İşin kabul edilmiş kaynak sürümü, müşteri/adres/irtibat bilgileri ve ürün/miktar kapsamı korunur; sonraki teklif düzenlemeleri planı ve dosyaları değiştirmez. Yönetici, kaynak teklif değiştiğinde iş detayında uyarı görür.

Eski kabul edilmiş teklifler otomatik toplu dönüşüme sokulmaz. İlgili teklif ekranındaki **İş emri oluştur** ile güncel ve aktif kabul edilmiş teklif açıkça dönüştürülebilir.

İş önce **Planlama bekliyor** durumundadır. Yönetici başlangıç/bitiş, görevli kullanıcı hesapları, adres, irtibat, çalışma talimatı, öncelik, durum ve renk belirler. Tarih girilince takvimde tek kayıt görünür. Tarihsiz işler Kanban’da ve dashboard’daki takip listesinde kalır. Kanban taşıması önerilen durumu iş formuna getirir; kaydetmeden uygulamaz.

## Yetki ve saklama

- Yeni **İş emirleri ve belgeler** modülü, sabit rol matrisiyle yönetilir. Operasyon rolü bu modülde Düzenle ile gelir; mevcut kullanıcı rolleri değiştirilmez. Salt okunur izinleri otomatik genişletilmez.
- Yönetici tüm işleri görür, planlar ve görevlendirir. Diğer hesaplar yalnızca atandıkları işleri görebilir. Düzenleme izni olan atanmış çalışan ilerleme durumunu ve kendi aktif dosyasının açıklamasını günceller, yeni dosya yükler. Salt okunur atanan hesap yalnızca okur.
- Kayıt listesi, müşteri filtresi, detay, geçmiş, yükleme ve dosya indirme aynı iş erişimini uygular. Dosyalar genel koleksiyon veya herkese açık R2 yolu üzerinden sunulmaz.
- D1: `work_orders`, `work_order_assignments`, `work_order_evidence`. Mevcut R2 bağlamasında `work-evidence/<iş>/<dosya>` nesneleri. Dosya meta verileri, açıklama, yükleyen hesap/ad, yükleme zamanı ve audit tutulur.
- Kamera, galeri, JPEG/PNG/WEBP/HEIC ve PDF; dosya başına 15 MB, seçim başına 10, iş başına arşiv dahil 500 dosya. Sunucu istek boyutunu ve dosya imzasını denetler. HEIC için indirme bağlantısı gösterilir.
- İstemci dosyaları sırayla yükler. Başarısız dosyanın açıklaması ve tekrar deneme kimliği korunur; başarıyla saklanan yükleme tekrar denenirse ikinci dosya oluşmaz. D1 kaydı başarısız olursa ilgili R2 nesnesi temizlenir; işlem sonucunun okunamadığı belirsiz durumda veri kaybını önlemek için nesne korunur.
- Plan ve dosya düzenlemeleri beklenen güncelleme sürümünü ister. Atamalar, iş güncellemesi ve audit aynı işlemde yazılır. Eşzamanlı yazıda tek işlem kazanır. Dosya kaldırma yalnızca yöneticinin geri alınabilir arşiv işlemidir.

## Kontroller

- `npm test`: **89/89** başarılı. Sekiz yeni iş emri testi; kabul, sürüm tekrarı, eski kayıt dönüşümü, atama ve salt okunur davranışları, tarih/iptal kuralları, eşzamanlı atama, dosya/PDF, tekrar deneme, açıklama, arşiv/geri alma, takvim ve Kanban ayrımı, işlem hatasında teklif/audit/iş bütünlüğü.
- `npm run test:ui`: **64/64**, 19 dosya başarılı. Yeni altı ekran testi: çalışan ilerlemesi, yönetici planlama, mobil kamera seçimi ve tekrar deneme, salt okunur belge görünümü, teklif bağlantısı, Kanban durumunun kaydetmeden uygulanmaması.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

## Yerel veri

Önce `.wrangler/backups/before-1.12.0/` içine SQLite ve SQL yedeği alındı. `0016_customer_work_orders.sql` yerel D1'e uygulandı. Yedekle satır karşılaştırmasında mevcut iş tabloları ve kullanıcı kayıtları değişmedi; yeni iş/atama/dosya tabloları boş. Bütünlük sonucu `ok`, dış anahtar hatası yok. Operasyon rolüne jobs/write eklendi.

Tarayıcıdaki örnek müşteri, kabul edilmiş teklifler, görevli saha hesabı ve örnek PDF ayrı, geçici önizleme D1/R2 alanındadır. Gerçek yerel iş kayıtlarına örnek veri eklenmedi.

## Kullanım ve sınırlar

Operasyon → İş emirleri. Müşteri detayında **İşler ve belgeler**; teklif detayında **İşi planla / İş dosyasını aç**. Çalışan ataması, Çalışanlar rehberindeki kişi kaydına değil, panele giriş yapabilen kullanıcı hesabına yapılır.

Fotoğraf çekme düğmesi mobil cihazın kamera seçicisini ister; cihaz ve tarayıcıya göre galeri de sunulabilir. Yükleme zamanı tutulur; fotoğrafın gerçek çekim anı veya konumu doğrulanmış kabul edilmez. Çevrimdışı kalıcı kuyruk yoktur: sayfa kapatılmadan yükleme tamamlanmalıdır. HEIC dosyalarının tarayıcı içinde önizlemesi garanti edilmez.

## Tarayıcı doğrulaması

1.12.0 önizlemesinde yönetici oturumu, İş emirleri listesi, iş kapsamı, müşteri irtibatı, görevlendirme formu ve örnek PDF listesi görüldü. Dashboard’da tarihli iş ve planlama bekleyen iş doğru bağlantılarla göründü. 390 × 844 mobil görünümde sayfa/scroll genişliği 390 px, ana içerik 360 px; yatay sayfa taşması yok. Kamera girişinin `capture=environment` niteliği doğrulandı. Gerçek telefon kamerasıyla çekim bu masaüstü oturumunda denenmedi. Önizleme ayrı localhost adresinde açıldı; kullanıcının önceki sekmeleri ve teklif taslağı yenilenmedi.

Son derlemede seçili çalışan etiketleri açık mavi zemin ve koyu mavi yazıyla doğrulandı. İş detayından takvime geçişte yalnızca tarihli iş, Kanban’da ise tarihli ve tarihsiz iki örnek iş göründü. Kanban kartı doğru iş dosyasını açtı. İncelenen sayfada tarayıcı konsol hatası yoktu.

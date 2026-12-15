# Reform Panel

Panel, Türkçe React arayüzünü ve API’yi aynı Cloudflare Worker üzerinden sunar. D1 iş kayıtlarını ve oturumları, R2 ise yüklenen dosyaları saklar. TCMB kurları Worker tarafından alınır. Go sunucusu ve PocketBase istemcisi çalıştırmaya gerek yoktur. Eski kaynak kodu `BackEnd/` altında karşılaştırma için korunmuştur.

## Yerel demo

Node.js 22.19 veya üstünü kullanın. Depo kökünden çalıştırın.

```sh
npm ci
npm run setup
npm run build
npm run demo
```

Demo http://localhost:50580 adresinde çalışır. İlk çalıştırmada terminalde gösterilen rastgele parolayı saklayın. Hesaplar, oturumlar ve örnek kayıtlar yalnızca yerel `.wrangler/demo` dizininde tutulur. Sunucu durursa aynı dizinden `npm run demo` ile tekrar başlatın. Yeni başlangıçta parola değişmez ve örnekler çoğaltılmaz. Derlemeden sonra dosya adları değiştiğinde sunucuyu yeniden başlatın.

## Yerel verileri taşıma

Kaynak olarak kapalı bir PocketBase örneğinin tutarlı `pb_data` kopyasını kullanın. Klasörde `data.db` ile bağlantılı `storage/` dizini bulunmalıdır. Aktarım, açık bir işlem günlüğü varsa veya hedef tablolar doluysa durur. Aşağıdaki yolu kaynak dizinle değiştirin.

```sh
npm run db:local
npm run import:local -- /path/to/pb_data
npm run import:local -- /path/to/pb_data --verify
npm run dev
```

Güncellemelerden sonra sunucuyu başlatmadan önce tekrar `npm run db:local` çalıştırın. Bu komut yalnızca bekleyen şema değişikliklerini uygular. Uygulama varsayılan olarak http://127.0.0.1:8787 adresinde çalışır. İçe aktarılan panel kullanıcıları mevcut e-posta ve parolalarıyla giriş yapar. `--verify` hedefe yazmadan alanları ve R2 dosyalarının SHA-256 özetlerini kaynakla karşılaştırır. Yeni kayıt eklemeden önce çalıştırın.

- Şema için `migrations/` ve `worker/schema.js` kullanılır. Eski `pb_schema.json` teklif sürümleri ve döviz alanlarının tamamını içermiyor.
- Betik 11 uygulama tablosunu, mevcut kimlikleri, ilişkileri, bcrypt parola özetlerini ve kayıtların işaret ettiği özgün dosyaları taşır. Kaynakta bulunmayan oluşturma ve güncelleme tarihlerini boş bırakır.
- PocketBase sistem tabloları, yönetici konsolu hesapları, eski oturum anahtarları, günlükler, yedekler ve türetilmiş küçük resimler aktarılmaz. İstemci yalnızca panelin kullandığı API işlemlerini destekler. Herkese açık kayıt ve e-posta ile parola sıfırlama etkin değildir.
- İş kayıtları ve dosyalar yönetici rolü gerektirir. Her kullanıcı kendi profilini düzenleyebilir. Oturum çerezi sekiz saat geçerlidir.
- Gerçek verilerin bulunduğu `.wrangler/state` dizinini paylaşmayın. Test ve demo bu dizini kullanmaz.

## Kullanıcılar ve teklifler

Yöneticiler **Yönetim → Kullanıcılar → Yeni kullanıcı** üzerinden hesap oluşturabilir. Aynı sayfaya profilden de ulaşılır. Kısıtlı kullanıcı sadece kendi profilini yönetir. Yönetici tüm iş kayıtlarına ve hesap oluşturma yetkisine erişir. Şifreler bcrypt ile saklanır.

Teklif ekranı USD, EUR ve GBP için tek TCMB bülteni kullanır. Yeni tekliflerde kur bilgileri teklifle birlikte saklanır. Mevcut bir teklifte yalnızca açıklama, iletişim veya durum değişirse kayıtlı tutarlar korunur. Güncel kurlarla yeniden hesaplamak için **Kurları güncelle** düğmesini kullanıp değişikliği onaylayın. Bülten alınamazsa TL ile çalışmaya devam edebilirsiniz.

**PDF indir** Türkçe karakterleri destekleyen bir teklif dosyası oluşturur. **E-posta hazırla** varsayılan e-posta uygulamanızda bir taslak açar. PDF’yi taslağa kendiniz ekleyin ve göndermeden önce alıcıyı kontrol edin.

## Doğrulama

```sh
npm test
npm run check
```

Testler izole Workers ortamında çalışır. İkinci komut yerel paketleme kontrolüdür. Yapılandırmadaki D1 kimliği yer tutucudur. Uzak D1 ve R2 kaynakları tanımlanmadan ve güncel üretim yedeği doğrulanmadan bu dalı yayımlamayın. Yerel içe aktarma betiği uzak bağlantıları kapatır.

[Arayüz geliştirme](FrontEnd/README.md) · [Eski ürün modeli](docs/product-collections.md) · [İlişki notları](docs/customer-services.md)

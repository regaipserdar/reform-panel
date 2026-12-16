# Reform Panel

Panel, Türkçe React arayüzünü ve API’yi aynı Cloudflare Worker üzerinden sunar. D1 iş kayıtlarını ve oturumları, R2 ise yüklenen dosyaları saklar. TCMB kurları Worker tarafından alınır. Go sunucusu ve PocketBase istemcisi çalıştırmaya gerek yoktur. Eski kaynak kodu `BackEnd/` altında karşılaştırma için korunmuştur.

## Sürüm politikası

**Her güncellemede ve hata düzeltmesinde sürüm numarasını artırın.** Bu kural arayüz, Worker, veritabanı ve yapılandırma değişiklikleri için geçerlidir. Sürümün kaynağı `FrontEnd/package.json` dosyasındaki `version` alanıdır. Giriş ekranı ve tüm panel sayfaları aynı alt bilgiyi kullanır.

Değişikliğin kapsamına göre depo kökünde aşağıdaki komutlardan birini çalıştırın.

| Değişiklik | Komut | Örnek |
| --- | --- | --- |
| Hata düzeltmesi veya küçük iyileştirme | `npm --prefix FrontEnd version patch --no-git-tag-version` | 1.1.0 → 1.1.1 |
| Geriye uyumlu yeni özellik | `npm --prefix FrontEnd version minor --no-git-tag-version` | 1.1.0 → 1.2.0 |
| Geriye uyumu bozan değişiklik | `npm --prefix FrontEnd version major --no-git-tag-version` | 1.1.0 → 2.0.0 |

1. Sürüm geçmişinin başına yeni numarayı, tarihi ve değişikliklerin kısa özetini ekleyin.
2. `FrontEnd/package.json`, `FrontEnd/package-lock.json` ve bu dosyayı değişikliklerle birlikte Git’e kaydedin.
3. Yalnızca API değişse bile arayüzü yeniden derleyin. Testlerden sonra yayımlayın ve canlı sayfanın altındaki sürümü kontrol edin.

### Sürüm geçmişi

#### 1.2.0 — 16.12.2026

- Kullanıcı adı veya e-posta ile giriş desteği eklendi.
- Geçici şifre atanmış hesaplar ilk girişte yeni şifre belirler. Bu işlem tamamlanana kadar panel kayıtlarına ve dosyalara erişim kapalıdır.

#### 1.1.0 — 15.12.2026

- Panel Cloudflare Workers, D1 ve R2’ye taşındı. Türkçe arayüz ve yönetici üzerinden kullanıcı oluşturma eklendi.
- Tekliflerde sürüm geçmişi, kayıtlı kurlar, tutar hesaplama ve Türkçe PDF oluşturma düzeltildi.
- Giriş ekranının kontrastı iyileştirildi. Giriş ve panel sayfalarına ortak sürüm bilgisi eklendi.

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

Geçici şifreyle giriş yapan kullanıcıların şifre belirleme oturumu 15 dakika sürer. Süre dolarsa tekrar giriş yapılabilir. Yeni şifre kaydedildiğinde geçici şifre ve o hesaba ait önceki oturumlar geçersiz olur. Mevcut hesapların şifreleri korunur.

Yöneticiler **Yönetim → Kullanıcılar → Yeni kullanıcı** üzerinden hesap oluşturabilir. Aynı sayfaya profilden de ulaşılır. Kısıtlı kullanıcı sadece kendi profilini yönetir. Yönetici tüm iş kayıtlarına ve hesap oluşturma yetkisine erişir. Şifreler bcrypt ile saklanır.

Teklif ekranı USD, EUR ve GBP için tek TCMB bülteni kullanır. Yeni tekliflerde kur bilgileri teklifle birlikte saklanır. Mevcut bir teklifte yalnızca açıklama, iletişim veya durum değişirse kayıtlı tutarlar korunur. Güncel kurlarla yeniden hesaplamak için **Kurları güncelle** düğmesini kullanıp değişikliği onaylayın. Bülten alınamazsa TL ile çalışmaya devam edebilirsiniz.

**PDF indir** Türkçe karakterleri destekleyen bir teklif dosyası oluşturur. **E-posta hazırla** varsayılan e-posta uygulamanızda bir taslak açar. PDF’yi taslağa kendiniz ekleyin ve göndermeden önce alıcıyı kontrol edin.

## Doğrulama

```sh
npm test
npm run check
```

Testler izole Workers ortamında çalışır. İkinci komut yerel paketleme kontrolüdür. Yapılandırmadaki D1 kimliği yer tutucudur. Uzak D1 ve R2 kaynakları tanımlanmadan ve güncel üretim yedeği doğrulanmadan bu dalı yayımlamayın. Yerel içe aktarma betiği uzak bağlantıları kapatır.

## Mevcut Worker’ı güncelleme

Yerel veriler ile canlı veriler ayrıdır. Yayın yapılandırması Git dışında tutulur. Yeni bir çalışma kopyasında veya `wrangler.jsonc` değiştiğinde aşağıdaki iki örnek değeri hedef Cloudflare hesabının ve mevcut `reform-panel` D1 veritabanının kimlikleriyle değiştirin. Hesapta `reform-panel-files` kovası da bulunmalıdır.

```sh
npx wrangler whoami
CLOUDFLARE_ACCOUNT_ID=hesap_kimligi REFORM_D1_ID=veritabani_kimligi node scripts/production-config.mjs
```

Hedef hesabı ve veritabanını doğruladıktan sonra sürümü kontrol edin. Bekleyen şema değişiklikleri varsa yedeği doğruladıktan sonra uygulayın.

```sh
npm run build
npm test
npx wrangler deploy --dry-run --config .wrangler/publish.json
npx wrangler d1 migrations list reform-panel --remote --config .wrangler/publish.json
npx wrangler d1 migrations apply reform-panel --remote --config .wrangler/publish.json
npx wrangler deploy --config .wrangler/publish.json
```

Bu işlem mevcut veritabanına bağlanır. Yerel kayıtları veya demo hesaplarını yüklemez. Yayın sonrasında `/api/health` yanıtını ve giriş ekranını kontrol edin.

[Arayüz geliştirme](FrontEnd/README.md) · [Eski ürün modeli](docs/product-collections.md) · [İlişki notları](docs/customer-services.md)

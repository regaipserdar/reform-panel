# Envanter 1.4.0 doğrulaması

29.12.2026 tarihinde yerel çalışma kopyasında doğrulandı. Canlı ortama yayın yapılmadı.

## Otomatik kontroller

- `npm test`: 35/35 test geçti. Stok giriş/çıkış/sayım dengeleri, hareket kaydı, eşzamanlı düzenlemeler, aynı işlem kimliğinin tekrar gönderilmesi, geçersiz miktarlar, rol kontrolü, ürün düzenleme kaydı, Türkçe filtreleme ve CSV kapsamda.
- `npm run test:ui`: 9/9 test geçti. Envanter filtreleri, fazla stok çıkışının reddi, geçerli çıkışın kaydedilmesi, eşik/konum ayarları ve seçili ürünlerin CSV çıktısı kapsamda.
- `npm run build`: başarılı. Mevcut CRA/Babel bağımlılık uyarısı, eski Browserslist verisi, `color-adjust` uyarısı ve paket boyutu uyarısı devam ediyor.
- `npm run check`: Worker paketleme kontrolü başarılı; dağıtım yapılmaz.
- `git diff --check`: başarılı.

## Tarayıcı kontrolü

Gerçek yerel kayıtlara yazmadan, ayrı D1/R2 test ortamındaki 12 örnek ürünle kontrol edildi:

- 10 kayıtlık ilk sayfa ve 2 kayıtlık ikinci sayfa; kategori, para birimi, arama ve kritik stok filtreleri.
- Ürün özetinden minimum stok 15 ve konum `Ana depo · A-07` kaydı; kritik stok göstergesinin güncellenmesi.
- Mevcut 12 adet için 13 adet çıkışın engellenmesi; 3 adet çıkış sonrası 9 adet stok ve güncel alış değeri.
- Hareket geçmişinde `12 → 9`, `-3 Adet`, kullanıcı, tarih ve işlem nedeninin görünmesi.
- İndirilen CSV dosyasında yalnızca seçili ürünün, güncel konumunun ve 9 adet stok miktarının bulunması.
- 1440 px masaüstü ve 390 px mobil görünüm; açık/koyu tema ve stok işlem penceresi. Mobil belge genişliği 390 px; geniş tablo kendi alanında yatay kaydırılır.

## Yerel veri güncellemesi

`0008_inventory.sql` uygulanmadan önce SQLite backup API ile tutarlı yedek alındı:

`.wrangler/backups/before-1.4.0-20261229-224611/`

Migration sonrasında 5 mevcut ürünün kimlik ve miktarları yedekle birebir karşılaştırıldı; değişiklik yok. Minimum stok 0, konum boş başlar. Tarihsel stok hareketi uydurulmaz; ilk durumda hareket tablosu boştur. SQLite bütünlük kontrolü `ok`.

Yerel panel mevcut `.wrangler/state` verileriyle `http://127.0.0.1:58906/reform-inventory` adresinde çalıştırıldı. Durdurulduğunda yeniden başlatmak için depo kökünde:

```sh
npm run dev -- --port 58906
```

Mevcut yerel panel hesabıyla giriş yapılır. Test ortamı ve örnek stok işlemleri gerçek yerel veritabanından ayrıdır.

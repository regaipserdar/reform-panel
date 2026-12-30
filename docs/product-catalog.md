# Reform ürün gamı ve kart kalıpları

1.9.0 · İnceleme: 30.12.2026

[Reform'un sitesi](https://www.reformyangin.com/) 9 ana sistem grubu ve 5 hizmet başlığı içeriyor. ERP'de söndürme alt grupları ve sayfa içindeki davlumbaz grubu ayrılarak **14 ürün kategorisi** oluşturuldu. Oda sızdırmazlık testiyle birlikte **6 hizmet başlığı** var. Aşağıdaki önekler ve teknik alan kalıpları bu panel için önerilmiş adlandırmalardır; şirketin mevcut stok kodları veya doğrulanmış marka/model kataloğu değildir. Teknik kapasite, uygunluk, fiyat ve stok değeri varsayılmadı.

## Ürün kategorileri

| Grup | Kategori / kaynak | Önek | Önerilen kart türleri |
|---|---|---|---|
| Yangın algılama | [Yangın algılama ve ihbar](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-algilama-ve-ihbar-sistemleri/index.html) | YAL | Yangın dedektörü, Yangın alarm paneli, Yangın ihbar butonu, Siren / flaşör, Algılama giriş / çıkış modülü |
| Yangın söndürme | [Sulu söndürme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html?q=sulu-sondurme-sistemleri) | SUL | Sprinkler başlığı, Yangın tesisatı vanası, Yangın tesisatı borusu, Boru bağlantı / askı elemanı, Akış / izleme anahtarı, Yangın dolabı, Yangın hidrantı, Yangın su deposu, Su sisi söndürme ünitesi |
| Yangın söndürme | [Köpüklü söndürme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html?q=kopuklu-sondurme-sistemleri) | KOP | Köpük konsantresi, Köpük monitörü, Köpük pompası, Mobil köpük ünitesi |
| Yangın söndürme | [Gazlı söndürme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html?q=gazli-sondurme-sistemleri) | GAZ | Gazlı söndürme silindiri, Gazlı söndürme nozulu, Söndürme kontrol ekipmanı |
| Yangın söndürme | [Pano içi söndürme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html?q=pano-ici-sondurme-sistemleri) | PNO | Pano içi söndürme seti, Pano içi algılama borusu |
| Yangın söndürme | [Yangın pompaları](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html?q=yangin-pompalari) | PMP | Yangın pompası, Jokey pompa, Pompa kontrol panosu |
| Yangın söndürme | [Davlumbaz söndürme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html) | DVL | Davlumbaz söndürme seti |
| Bina teknolojileri | [Duman tahliyesi](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/duman-tahliye-sistemleri/index.html) | DUM | Duman tahliye kapağı, Duman perdesi |
| Bina teknolojileri | [Pasif yangın koruma](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/pasif-yangin-koruma-sistemleri/index.html) | PAS | Yangın durdurucu dolgu, Tesisat geçiş yalıtımı |
| Zayıf akım | [CCTV ve görüntüleme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/cctv-kamera-sistemleri/index.html) | CTV | Güvenlik kamerası, Görüntü kayıt cihazı, Termal kamera |
| Zayıf akım | [Acil anons ve seslendirme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/acil-anons-ve-seslendirme-sistemleri/index.html) | ANS | Anons hoparlörü, Anons amplifikatörü, Anons kontrol ünitesi |
| Zayıf akım | [Acil aydınlatma ve yönlendirme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/acil-aydinlatma-ve-yonlendirme-sistemleri/index.html) | AYD | Acil aydınlatma armatürü, Acil yönlendirme armatürü |
| Bina teknolojileri | [GMP / HVAC / iklimlendirme](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/gmp---hvac---iklimlendirme/index.html) | HVK | İklimlendirme ünitesi, Soğutma ünitesi |
| Bina teknolojileri | [SCADA ve otomasyon](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/scada--otomasyon/index.html) | OTO | Otomasyon kontrolörü, Bina otomasyon sensörü, SCADA yazılım lisansı |

## Kod ve isim kalıbı

- Stok kodu: **ÖNEK-00001**. Örneğin YAL-00001, PMP-00001, CTV-00001. Her önek kendi sayacını kullanır. Kod alanı boşsa kayıt sırasında sunucuda atanır. Önizleme 00001 örnektir, ayrılmış numara değildir.
- Elle kod verilecekse kategori önekiyle başlanır; örneğin PMP-MODEL-A. Yeni veya değiştirilen dolu kodlarda büyük/küçük harf ve kenar boşlukları yok sayılarak çakışma engellenir.
- Ad: **Ürün türü · Marka Model**. Kod, ürün adından ayrı tutulur. Şablon seçimi yalnızca boş adı/birimi doldurur; girilmiş bilgileri değiştirmez.
- Eski ürün kodları, adları, fiyatları ve stokları değişmez. Eski ürüne ana kategori atanması kodu değiştirmez. Önceden içe aktarılmış aynı kodlu kayıtlar yerinde kalır; kodları değişmeden düzenlenebilir.
- Önek panelden düzenlenebilir. Değişiklik yeni ürünlere uygulanır; mevcut kodlar değişmez. Önceki önek kategoriye ayrılmış kalır ve aynı kategoride yeniden kullanıldığında eski sayaçtan devam eder. Başka kategori bu öneki devralamaz. Önek veya şablon geçmişi olan kategori silinmez, arşivlenir. Arşiv yeni seçimden kaldırır; tarihsel ürün ilişkileri korunur.
- Bir ana kategori kodlamayı belirler; ek kategoriler filtreleme içindir. Ana kategori, ürünün kategori listesine sunucuda dahil edilir.

## 44 ürün kartı şablonu

Alanlar üretici/satıcı belgesiyle doldurulur; aşağıdakiler seçim veya kapasite hesabı değildir. Şablonu kullanmak envantere kayıt eklemez. Ürün ancak normal ürün formu kaydedilince oluşturulur.

| Kategori | Kart | Birim | Teknik alanlar |
|---|---|---|---|
| YAL | Yangın dedektörü | Adet | Marka, Model, Algılama türü, Sistem tipi, Panel uyumluluğu, Besleme |
| YAL | Yangın alarm paneli | Adet | Marka, Model, Sistem tipi, Çevrim / bölge sayısı, Kapasite, Besleme |
| YAL | Yangın ihbar butonu | Adet | Marka, Model, Sistem tipi, Montaj şekli, Koruma sınıfı |
| YAL | Siren / flaşör | Adet | Marka, Model, Uyarı tipi, Besleme, Koruma sınıfı |
| YAL | Algılama giriş / çıkış modülü | Adet | Marka, Model, Giriş / çıkış sayısı, Panel uyumluluğu |
| SUL | Sprinkler başlığı | Adet | Marka, Model, Tip / yön, Bağlantı ölçüsü, K faktörü, Sıcaklık sınıfı |
| SUL | Yangın tesisatı vanası | Adet | Marka, Model, Vana tipi, Çap, Bağlantı, Basınç sınıfı |
| SUL | Yangın tesisatı borusu | Metre | Marka, Model, Malzeme, Çap, Et kalınlığı, Kaplama |
| SUL | Boru bağlantı / askı elemanı | Adet | Marka, Model, Eleman tipi, Ölçü, Malzeme, Bağlantı |
| SUL | Akış / izleme anahtarı | Adet | Marka, Model, Anahtar tipi, Çap, Elektrik bağlantısı |
| SUL | Yangın dolabı | Adet | Marka, Model, Dolap tipi, Hortum uzunluğu, Bağlantı ölçüsü, Montaj şekli |
| SUL | Yangın hidrantı | Adet | Marka, Model, Hidrant tipi, Çap, Çıkış sayısı, Bağlantı |
| SUL | Yangın su deposu | Adet | Marka, Model, Hacim, Malzeme, Ölçüler, Bağlantılar |
| SUL | Su sisi söndürme ünitesi | Set | Marka, Model, Sistem tipi, Çalışma basıncı, Nozul tipi, Proje referansı |
| KOP | Köpük konsantresi | Litre | Marka, Model, Konsantre tipi, Karışım oranı, Ambalaj, Üretici dokümanı |
| KOP | Köpük monitörü | Adet | Marka, Model, Kumanda tipi, Debi, Bağlantı ölçüsü |
| KOP | Köpük pompası | Adet | Marka, Model, Debi, Basınç, Tahrik tipi |
| KOP | Mobil köpük ünitesi | Set | Marka, Model, Tank kapasitesi, Hortum, Nozul tipi |
| GAZ | Gazlı söndürme silindiri | Adet | Marka, Model, Söndürücü ajan, Silindir hacmi, Dolum miktarı, Çalışma basıncı |
| GAZ | Gazlı söndürme nozulu | Adet | Marka, Model, Ajan uyumluluğu, Bağlantı ölçüsü, Orifis / proje referansı |
| GAZ | Söndürme kontrol ekipmanı | Adet | Marka, Model, Ekipman tipi, Sistem uyumluluğu, Besleme |
| PNO | Pano içi söndürme seti | Set | Marka, Model, Sistem tipi, Söndürücü ajan, Silindir kapasitesi, Proje referansı |
| PNO | Pano içi algılama borusu | Metre | Marka, Model, Sistem uyumluluğu, Boru ölçüsü |
| PMP | Yangın pompası | Adet | Marka, Model, Pompa tipi, Debi, Basma yüksekliği, Motor gücü, Tahrik tipi |
| PMP | Jokey pompa | Adet | Marka, Model, Debi, Basma yüksekliği, Motor gücü |
| PMP | Pompa kontrol panosu | Adet | Marka, Model, Tahrik tipi, Motor gücü, Besleme, Koruma sınıfı |
| DVL | Davlumbaz söndürme seti | Set | Marka, Model, Söndürücü ajan, Kapasite, Nozul adedi, Proje referansı |
| DUM | Duman tahliye kapağı | Adet | Marka, Model, Ölçüler, Açma mekanizması, Montaj tipi |
| DUM | Duman perdesi | Metrekare | Marka, Model, Ölçüler, Montaj tipi, Üretici sınıflandırması |
| PAS | Yangın durdurucu dolgu | Adet | Marka, Model, Ürün tipi, Ambalaj, Uygulama yüzeyi, Üretici sistem referansı |
| PAS | Tesisat geçiş yalıtımı | Set | Marka, Model, Geçiş tipi, Ölçü, Yüzey tipi, Üretici sistem referansı |
| CTV | Güvenlik kamerası | Adet | Marka, Model, Kamera tipi, Çözünürlük, Lens, Besleme, Koruma sınıfı |
| CTV | Görüntü kayıt cihazı | Adet | Marka, Model, Kanal sayısı, Disk yuvası, Kayıt kapasitesi |
| CTV | Termal kamera | Adet | Marka, Model, Çözünürlük, Lens, Ölçüm aralığı, Üretici dokümanı |
| ANS | Anons hoparlörü | Adet | Marka, Model, Güç, Hat tipi, Montaj tipi |
| ANS | Anons amplifikatörü | Adet | Marka, Model, Güç, Kanal sayısı, Bölge sayısı |
| ANS | Anons kontrol ünitesi | Adet | Marka, Model, Bölge sayısı, Sistem uyumluluğu |
| AYD | Acil aydınlatma armatürü | Adet | Marka, Model, Güç, Çalışma süresi, Montaj tipi, Batarya |
| AYD | Acil yönlendirme armatürü | Adet | Marka, Model, Piktogram / yön, Görüş mesafesi, Çalışma süresi, Montaj tipi |
| HVK | İklimlendirme ünitesi | Adet | Marka, Model, Ünite tipi, Kapasite, Hava debisi, Besleme, Filtre sınıfı |
| HVK | Soğutma ünitesi | Adet | Marka, Model, Kapasite, Soğutucu akışkan, Besleme |
| OTO | Otomasyon kontrolörü | Adet | Marka, Model, Protokol, Giriş / çıkış sayısı, Besleme |
| OTO | Bina otomasyon sensörü | Adet | Marka, Model, Ölçülen değer, Ölçüm aralığı, Çıkış sinyali |
| OTO | SCADA yazılım lisansı | Lisans | Marka, Model, Sürüm, Nokta sayısı, Lisans süresi |

## Hizmet kalıpları

Bu başlıklar kategori olarak tanımlıdır; stok ürünü oluşturulmaz. Panelde kütüphaneden kapsam alanları görülebilir. Bunlar doldurulup gönderilen teklif veya bakım raporu formları değildir. Hizmetlere otomatik numaralama bu sürümde uygulanmaz.

| Önek | Hizmet / kaynak | Kapsam alanları |
|---|---|---|
| PRJ | [Proje ve danışmanlık](https://www.reformyangin.com/tr-TR/hizmet/projelendirme-ve-danismanlik/index.html) | Sistem / tesis, İş kapsamı, Mahal, Sorumlu kişi, Planlanan tarih, Keşif bilgileri, Çizim / doküman listesi, Revizyon kapsamı, Hariç tutulan işler |
| TED | [Malzeme tedariki](https://www.reformyangin.com/tr-TR/hizmet/malzeme-temini/index.html) | Sistem / tesis, İş kapsamı, Mahal, Sorumlu kişi, Planlanan tarih, Malzeme listesi, Teslim yeri, Termin, Nakliye kapsamı, Hariç tutulan işler |
| MNT | [Montaj ve taahhüt](https://www.reformyangin.com/tr-TR/hizmet/taahhut/index.html) | Sistem / tesis, İş kapsamı, Mahal, Sorumlu kişi, Planlanan tarih, Metraj, İş programı, Montaj kapsamı, Teslim tutanağı, Hariç tutulan işler |
| DVR | [Süpervizörlük ve devreye alma](https://www.reformyangin.com/tr-TR/hizmet/supervizorluk-ve-devreye-alma/index.html) | Sistem / tesis, İş kapsamı, Mahal, Sorumlu kişi, Planlanan tarih, Sistem / ekipman listesi, Devreye alma kapsamı, Kabul tutanağı, Eğitim kapsamı, Hariç tutulan işler |
| BKM | [Periyodik bakım](https://www.reformyangin.com/tr-TR/hizmet/periyodik-bakim/index.html) | Sistem / tesis, İş kapsamı, Mahal, Sorumlu kişi, Planlanan tarih, Ekipman listesi, Ziyaret sıklığı, Bakım kapsamı, Yedek parça kapsamı, Servis raporu, Hariç tutulan işler |
| SZD | [Oda sızdırmazlık testi](https://www.reformyangin.com/tr-TR/urun-ve-sistemler/yangin-sondurme-sistemleri/index.html?q=oda-sizdirmazlik-testi) | Sistem / tesis, İş kapsamı, Mahal, Sorumlu kişi, Planlanan tarih, Test edilecek oda, Sistem / proje referansı, Test kapsamı, Rapor teslimi, Hariç tutulan işler |

## Kullanım

1. **Kategoriler → Ürün ve hizmet kalıpları** ekranını açın. Ürün grubu altında **Kullan** ile ürün formunu açın.
2. Ana kategori, şablon, birim ve teknik bilgileri kontrol edin. Marka/model, vergi, fiyat ve stok bilgilerini girin.
3. Otomatik kod için ürün kodunu boş bırakın ve kaydedin. Kod ürün listesi, teklif seçimleri ve envanterde standart ürün kodu alanında görünür.
4. Şablondaki **Düzenle** ile ürün türü, birim, ad kalıbı ve teknik alan listesini değiştirin. **Yeni şablon** ile kendi kalıbınızı ekleyin. Alanları her satıra bir ad yazarak düzenleyin; kalıpta `{Marka}` gibi alan adları kullanılabilir. **Adı kalıptan oluştur** düğmesi girilmiş teknik değerleri ürün adına uygular.
5. Şablonlar veritabanında tutulur. Şablon değişikliği mevcut ürün adını, birimini ve teknik değerlerini yeniden yazmaz. Kaldırılan teknik alanın mevcut üründeki verisi korunur. Arşivlenmiş şablon yeni seçimlerde görünmez, eski ürün ilişkileri korunur.
6. Özel kategori için **Yeni kategori** kullanın; ad, tür, grup ve isteğe bağlı önek girin. Hazır kütüphane dışındaki bir kategoride manuel ürün adı/kodu kullanılabilir.

Doküman ve [CSV şablon listesi](product-templates.csv) başlangıç önerilerini içerir; güncel düzenlemelerin kaynağı paneldeki kütüphanedir. CSV inceleme ve planlama içindir; gerçek stok/fiyat içermez.

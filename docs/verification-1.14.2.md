# 1.14.2 — Etkinlikte önce bilgi, sonra düzenleme

## Kapsam

Takvim, gün planı, ajanda veya Kanban kartından açılan normal etkinlikler önce **Etkinlik bilgileri** özetiyle açılır. Başlık, durum, başlangıç/bitiş, etkinlik tipi, konum, açıklama, varsa iptal nedeni ve erişilebilen bağlı kayıtlar gösterilir. İlk görünümde metin girişi, tarih seçici, açılır seçim, Kaydet veya Sil bulunmaz.

Takvim düzenleme yetkisi olan kullanıcı **Düzenle** düğmesiyle mevcut forma geçer. **Vazgeç**, kaydedilmemiş alanları ve tarih aralığını kayıtlı değerlere döndürür; özet görünümünü açar. Pencere kapatılıp tekrar açıldığında da bilgi görünümü gelir. Kaydetme başarılı olunca mevcut davranışla pencere kapanır ve takvim yenilenir. Salt okunur kullanıcıda Düzenle sunulmaz.

Kaydetme ve silme işlemleri düzenleme modunu ve mevcut yetki kontrolünü gerektirir. İstek sırasında alanlar, alt kayıt oluşturma, tekrar kaydetme ve kapatma kapalıdır. Başarısız kaydetme taslağı korur. Sürüm koşulu (`expectedUpdated`) değişmedi. İlişkili veri yüklenemediğinde mevcut etkinlik özeti görünür, hata ve Yeniden dene sunulur; eksik listeyle düzenleme başlatılmaz.

Vazgeç sonrası ilişkili listeler yeniden alınır; hızlı oluşturmayla bağımsız kaydedilmiş müşteri/ürün/hizmet sonraki düzenlemede seçilebilir. Vazgeç bu bağımsız kayıtları silmez, yalnızca etkinliğin kaydedilmemiş ilişkisini geri alır.

Değişiklik `EditEventModal` ile sınırlıdır. Yeni etkinlik oluşturma, açıkça seçilen durum/ödeme yönetimi, Kanban sürükleme önerileri ve iş emri/araç bakımının kendi ekranları mevcut akışlarını kullanır. Worker ve veritabanı şeması değişmedi; göç gerekmiyor.

## Doğrulama

- `npm run test:ui`: 22 dosya, **86/86** başarılı.
- Yeni dört senaryo: ilk açılışın salt okunur özeti ve vazgeçince alan/tarihlerin geri alınması; başarısız kaydetmede taslağın korunması; aynı etkinliği yeniden açınca özet ve kayıtlı değerler; ilişkili liste hatası ve başarılı yeniden deneme.
- Mevcut etkinlik düzenleme, kapalı modül ilişkilerini koruma, salt okunur kullanıcı ve hızlı müşteri oluşturma testleri yeni Düzenle adımına uyarlandı.
- Asenkron test beklemeleri düzeltildikten sonra `EditEventModal.test.js` ve `QuickCreate.test.js`: **14/14** başarılı, React act uyarısı yok.
- `node --test tests/version.test.mjs`: **1/1** başarılı.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

## Tarayıcı

1.14.2 yerel önizlemede Kanban üzerinden **Saha uygulaması** açıldı. İlk görünümde düzenlenebilir alan bulunmuyor; tarih, konum, açıklama ve **Örnek Hızlı Kayıt Tesisi** müşteri ilişkisi okunuyor. Düzenle seçilince form ve mevcut kayıtlı değerler açıldı. Başlık geçici olarak değiştirildi; Vazgeç sonrası **Saha uygulaması** başlığı, tarih aralığı ve müşteri bağlantısı aynı bilgi özetinde korundu. Kaydetme veya silme yapılmadı.

Tarayıcı konsol hatası yok. Etkinlik bilgi penceresi açık bırakıldı. Kontrol ayrı geçici önizleme alanında yapıldı; gerçek yerel iş verilerine yazılmadı.

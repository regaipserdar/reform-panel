# 1.14.1 — Kanban planlanan işler ve kart görünümü

## Davranış

Önceki görünümde Planlanan sütunu yalnızca yedi günlük aralığın dışındaki veya tarihi olmayan başlamamış işleri içeriyordu. Yakın tarihli ve tarihi geçmiş tüm planlar Yaklaşan işler sütununa taşındığı için Planlanan sütunu boş görünebiliyordu.

Kanban şimdi **Duruma göre** açılır. Tarihi geçmiş, yakın, ileri tarihli ve tarihsiz başlamamış işler Planlanan sütununda birlikte görünür. Planlama bekleyen iş emirleri de dahildir. Devam eden/serviste, bekleyen/parça bekleyen, tamamlanan ve iptal edilen işler kendi sütunlarında kalır. Tarihi geçen kartların uyarısı korunur.

**Zamana göre** düğmesi eski tarih ayrımını sunar: başlangıcı cihazın bugünkü tarihinden yedi gün sonrasının gece yarısından önce olan başlamamış işler Yaklaşan işler sütunundadır; tarihi olmayan veya bu sınır ve sonrasındaki işler İleri tarihli / Tarihsiz sütunundadır. Bu seçim geçici görünüm durumudur; yeniden açıldığında varsayılan Duruma göre görünümü kullanılır. Üst arama ve filtreler iki görünümde de uygulanır.

Her kayıt bir kez gösterilir. Gruplama kayıt durumunu, başlangıç tarihini veya ödeme bilgisini yazmaz. Duruma göre görünümünün Planlanan sütununa kart bırakmak, `Planlandı` önerisiyle mevcut düzenleme formunu açar. Kullanıcı kaydetmeden kalıcı değişiklik yapılmaz. Tarihe göre otomatik ayrılan iki sütuna bırakma değişiklik başlatmaz. İş emirleri mevcut iş dosyasına yönlenir; tarih ve durum doğrulamaları kendi formundadır. Salt okunur kartlar sürüklenemez.

Kanban kartlarındaki renkli üst çizgiler kaldırıldı. Kartın dört tarafında aynı ince nötr sınır, üst etiketlerde kayıt rengi korunur. Sütun sayısı Duruma göre beş, Zamana göre altıdır.

## Doğrulama

- `npm run test:ui`: 22 dosya, **82/82** başarılı. Dört yeni test; tüm tarih türlerinin Planlanan'da görünmesi, grup değişiminde kayıt/ödeme toplamlarının korunması, Planlanan'a bırakmanın yalnızca düzenleme önerisi oluşturması, salt okunur davranış. Mevcut bakım sürükleme testi tarih görünümünü açıkça seçer.
- `node --test tests/planning.test.mjs tests/version.test.mjs`: **9/9** başarılı. Durum ve tarih sınıflandırması, ödeme hesapları, mevcut planlama API davranışları ve sürüm tutarlılığı.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

## Tarayıcı

1.14.1 yerel önizlemede 15 kayıt görüldü. Varsayılan görünümde Planlanan 11; Devam eden, Bekleyen, Tamamlanan ve İptal edilen sütunları birer kayıt içeriyor. Zamana göre seçildiğinde bu 11 plan, Yaklaşan işler 10 ve İleri tarihli / Tarihsiz 1 olarak ayrıldı. Tekrar Duruma göre seçilince aynı 11 kart bir araya geldi. Beklenen tahsilat ₺36.280,00 ve yapılacak ödeme ₺2.760,00 değerleri değişmedi.

Kartların hesaplanmış üst ve sağ sınırları aynı: 1 px ve nötr `rgb(226, 232, 241)`. Renkli etiketler görünür. Son sayfa kontrolünde tarayıcı konsol hatası yok. Kanban, Duruma göre seçili bırakıldı. Tarayıcı kontrolü ayrı geçici önizleme alanında yapıldı; iş verisi yazılmadı.

Değişiklik arayüz ve ortak planlama sınıflandırmasıyla sınırlıdır. Worker iş mantığı ve veritabanı şeması değişmedi; göç gerekmiyor.

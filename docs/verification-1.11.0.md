# 1.11.0 — Rol, menü ve modül yetkileri

## Kapsam

Yönetici, Operasyon ve Salt okunur olmak üzere üç sabit rol eklendi. Menü grupları açılıp kapanır. Sistem yönetimi altında kategori/şablonlar, teklif notları, kullanıcılar, roller ve oturumlar bulunur. İş modülleri için Operasyon rolünde Kapalı/Görüntüle/Düzenle; Salt okunur rolünde Kapalı/Görüntüle seçilir.

Kullanıcı rolü ve rol politikası beklenen güncelleme sürümüyle yazılır, audit ile aynı işlemde kaydedilir. Yönetici kendi rolünü değiştiremez; son yönetici korunur. Modül yetkileri her API isteğinde güncel kullanıcı/rol kayıtlarından alınır. Profil işlemleri kullanıcıya ait kalır.

## Otomatik doğrulama

- `npm test`: **81/81** başarılı.
- `npm run test:ui`: **58/58**, 18 dosya başarılı.
- `npm run build`: başarılı. Önceden bulunan Browserslist, `color-adjust` ve paket boyutu uyarıları devam ediyor.
- `npm run check`: Worker dry-run başarılı; uzak dağıtım yapılmadı.
- `git diff --check`: başarılı.

Yeni kontroller: Operasyon rolüyle yeni kullanıcı oluşturma; yedi modülün izin matrisi; sabit rol listesi; mevcut oturuma yansıma; kullanıcı rol ataması; eşzamanlı yazıda tek audit; kapalı modül ilişkileri; yetkisiz rotada bileşenin yüklenmemesi; modül state'inin yetki değişince temizlenmesi; salt okunur stok/takvim; kapalı ilişki kimliklerinin etkinlik güncellemesinde korunması; rol arayüzünde başarısız işlemde taslağın kalması.

## Yerel veri

Önce `.wrangler/backups/before-1.11.0/` içine SQL ve SQLite yedeği alındı. `0014` ve `0015` yerel D1'e uygulandı. SQLite bütünlük kontrolü `ok`.

Yedekle satır karşılaştırmasında iş tabloları, üç mevcut kullanıcı, audit kayıtları, 23 kategori, 50 ürün şablonu ve 28 teklif notu değişmedi. Mevcut kullanıcılara rol atanmadı. Eski viewer izinleri boş kaldı; yönetici modülleri açabilir. Operasyon rolü iş modüllerinde düzenleme izniyle gelir; kullanıcıları bu role geçirmek ayrıca yapılır.

## Tarayıcı

Örnek verilerin kopyalandığı ayrı D1/R2 önizlemesinde yeni menü, sistem yönetimi grubu, üç rol kartı, Operasyon matrisi, Salt okunur için yalnızca iki izin seçeneği ve Kullanıcılar rol seçme penceresi kontrol edildi. Sürüm 1.11.0 görüldü. Salt okunur hesapla yönetici bölümünün görünmediği, envanterde ekleme/stok işlemlerinin gizlendiği, takvimde renk/iptal menülerinin kapandığı, ödeme alanlarının pasif ve geçmişin okunabilir olduğu doğrulandı. Pencere kapatma düğmesi için ek regresyon testi eklendi ve son derlemede tarayıcıdan da çalıştığı görüldü. Tarayıcıdan hiçbir kullanıcının rolü veya rol politikası değiştirilmedi.

Önizlemenin test amaçlı `viewer` hesabına yalnızca geçici veritabanında okuma izinleri tanımlandı. Gerçek yerel hesaplar etkilenmedi. Eski teklif taslağının açık olduğu sekme yenilenmedi.

## Kullanım

Sistem yönetimi → Roller ve yetkiler: rol seçin, modül düzeylerini ayarlayın, Yetkileri kaydet.
Sistem yönetimi → Kullanıcılar: hedef kullanıcıda Rolü değiştir.

İzin değişiklikleri yeni sunucu isteklerine hemen uygulanır. Açık görünür sekme odaklanınca veya en geç 30 saniyede güncellenir; 403 yanıtı da oturum yenilemesi tetikler. Rol/politika değişirse sayfadaki yerel taslak kapanır. Yetki verilmiş kayıtta zaten saklı anlık görüntüler ve ilişki kimlikleri o kaydın parçası olarak korunur; kapalı modüllerin canlı kayıtları ayrıca yüklenmez.

# Reform Panel arayüzü

[Depo kökündeki kurulum](../README.md) React ve Worker bağımlılıklarını hazırlar. Üretim derlemesi için kök dizinde `npm run build` çalıştırın.

Yerel geliştirme sırasında Worker’ı kök dizinde `npm run dev` ile başlatın. Ayrı bir terminalde bu dizinden `npm start` çalıştırıldığında React geliştirme sunucusu API çağrılarını 127.0.0.1 üzerindeki 8787 numaralı bağlantı noktasına iletir.

`src/panelApi.js` aynı kaynaktan yapılan API çağrılarını ve dosya bağlantılarını yönetir. `PocketBaseContext.js` mevcut bileşenlerin beklediği isimleri korur. Etkin arayüzde PocketBase SDK veya ayrı bir PocketBase sunucusu kullanılmaz.

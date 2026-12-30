# Turnstile kurulumu

Giriş formu tokenı mevcut `/api/collections/users/auth-with-password` isteğinde gönderir. Worker parola doğrulamasından önce Cloudflare Siteverify çağrısını yapar; `success`, `action=login` ve isteğin alan adı kontrol edilir. Süresi dolan veya başarısız tokenla oturum açılmaz. Gizli anahtar tarayıcıya verilmez.

1. Cloudflare hesabında **Turnstile → Add widget** üzerinden panel için **Managed** widget oluşturun. Panelin gerçek alan adını ekleyin. Yerel test gerekiyorsa `localhost` ve `127.0.0.1` eklenebilir.
2. Gizli olmayan site key’i `.wrangler/publish.json` içindeki `vars.TURNSTILE_SITE_KEY` alanına yazın. Bu dosya Git dışında kalır. `scripts/production-config.mjs` ile yeniden oluştururken `TURNSTILE_SITE_KEY` ortam değişkenini verin.
3. Secret key’i terminalde aşağıdaki komutun açtığı gizli girişe yazın. Kaynak koda, Git’e veya sohbete eklemeyin:

   ```sh
   npx wrangler secret put TURNSTILE_SECRET_KEY --config .wrangler/publish.json
   ```

4. README’deki derleme, test, yedekleme, uzak migration ve yayın adımlarını tamamlayın. `/api/login-config` yanıtında `required: true`, `ready: true` ve site key görünmelidir; secret key görünmez.
5. Giriş ekranında doğrulama tamamlanana kadar giriş düğmesinin kapalı olduğunu, başarılı girişin çalıştığını ve hatalı parola sonrasında yeni doğrulama istendiğini kontrol edin. İlk giriş parola değiştirme akışını da deneyin.

Canlı alan adlarında anahtarlar eksikse giriş kapalı kalır ve yapılandırma mesajı görünür. Anahtarsız yerel geliştirme yalnızca `localhost`, `127.0.0.1` ve `[::1]` üzerinde çalışır. Anahtarlardan biri tanımlanmışsa diğeri de zorunludur. Bu sürümde canlı widget oluşturulmamıştır; canlı doğrulama ancak yukarıdaki kurulumdan sonra tamamlanabilir.

Kaynaklar: [Cloudflare istemci entegrasyonu](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/), [sunucu doğrulaması](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

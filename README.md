# KPSS Takip

Türkçe, mobil uyumlu KPSS ilan ve başvuru takip paneli.

## Çalışma biçimi

- Arayüz: statik HTML/CSS/JS, GitHub Pages için **docs/**.
- Backend: Supabase Edge Function **kpss-listings**.
- Veritabanı: **public.kpss_listing_cache**, yalnızca hizmet rolünün yazabildiği, RLS etkin tek kayıtlı ilan önbelleği.
- Her açılışta ve görünürken beş dakikada bir sorgu yapılır. Backend kaynaklar üzerinde beş dakikalık önbellekleme ve eşzamanlı sorguları engelleyen kilit uygular.
- ÖSYM KPSS duyuruları otomatik okunur. İlan.gov.tr kaynak sayfası dinamik olduğu ve bağlantılar okunamadığı için son doğrulanmış kayıtlar tarihleriyle eski olarak gösterilir. Kariyer Kapısı manuel bağlantıdır.
- P93/P94 işareti yalnızca ön filtredir; başvuru koşullarını resmî ilanda kontrol edin. Asgari puan otomatik tahmin edilmez.
- Kullanıcının puanı, tercihleri, takip listesi ve tema tercihi browser localStorage'da kalır. Kişisel bilgiler Supabase'e gönderilmez.
- docs/config.js içindeki yalnızca publishable API anahtarı tarayıcıda kullanılmak üzere tasarlanmıştır. Hiçbir servis rolü veya gizli anahtar depoya eklenmemelidir.

## Yayınlama

1. GitHub Pages ayarları > Source: Deploy from a branch > main > /docs.
2. Supabase'de migration dosyalarını ve kpss-listings Edge Function'ını yayınlayın. Mevcut proje için backend ve migration'lar oluşturulmuştur. verify_jwt=false ayarı kullanılır, ancak işlev kendi publishable apikey doğrulamasını yapar.
3. Yeni Supabase projesine taşırsanız docs/config.js ve işlevin public key ayarını değiştirin. Uygulama hiçbir servis rolü anahtarını tarayıcıya vermez.

## Test

Node.js 20+ ile:

    node --test tests/*.test.mjs

Testler kaynak ayrıştırma, hata yönetimi, sahte DOM üzerinde arayüz, filtre ve tema davranışını kapsar. Canlı Supabase API testi ayrıca net.http_get ile doğrulanmıştır. ÖSYM canlı kontrolü çalışmıştır; İlan.gov.tr akışı için önceki kayıtlar ve kaynak bağlantısı korunur.

## Güvenlik

RLS ve tablo yetkileri, doğrudan anon/authenticated erişimini kapatır. Edge Function GET ve OPTIONS dışında yöntem kabul etmez. Kişisel kayıtlar bir sunucuya aktarılmaz; JSON dışa/içe aktarma ile taşınabilir.

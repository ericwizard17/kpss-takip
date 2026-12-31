# KPSS Takip

Türkçe, mobil uyumlu KPSS ilan ve başvuru takip paneli.

## Çalışma biçimi

- Arayüz: statik HTML/CSS/JS, GitHub Pages için **docs/**.
- Backend: Supabase Edge Function **kpss-listings**.
- Veritabanı: **public.kpss_listing_cache**, yalnızca hizmet rolünün yazabildiği, RLS etkin tek kayıtlı ilan önbelleği.
- Her açılışta ve görünürken beş dakikada bir sorgu yapılır. Backend kaynaklar üzerinde beş dakikalık önbellekleme ve eşzamanlı sorguları engelleyen kilit uygular.
- ÖSYM KPSS duyuruları otomatik okunur. Kariyer Kapısı'nın [resmî RSS](https://kariyerkapisi.gov.tr/RSS/RssLinkiAl) akışından B grubu memur, sözleşmeli personel ve işçi ilanları otomatik alınır. Merkezî yerleştirmeler ÖSYM kaynağında gösterilir. Akışın başlık/kategori/kurum ve yayın tarihi alanları kullanılır; yayın tarihi başvuru sonu olarak kabul edilmez. Eğitim ve KPSS bilgisi yalnızca açıkça yazılmışsa işaretlenir. İlan.gov.tr kaynak sayfası dinamik olduğu ve bağlantılar okunamadığı için son doğrulanmış kayıtlar tarihleriyle eski olarak gösterilir.
- RSS ilanlarının kartlarında kaynak logosu, kuruma ait RSS logosu varsa kurum logosu, kurum, ilan başlığı, son başvuru bilgisi ve resmî ilana bağlantı yer alır. Eksik tarihler ve eğitim şartları resmî ilandan doğrulanmak üzere işaretlenir; ilan listesi 12'şer kayıt halinde genişletilebilir.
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

Testler ÖSYM ve Kariyer Kapısı kaynak ayrıştırma, güvenli URL, hata yönetimi, tarih ve eğitim belirsizliği, sahte DOM üzerinde arayüz, filtre, sayfalama ve tema davranışını kapsar. Canlı Supabase API testi ayrıca net.http_get ile doğrulanır. İlan.gov.tr akışı için önceki kayıtlar ve kaynak bağlantısı korunur.

## Güvenlik

RLS ve tablo yetkileri, doğrudan anon/authenticated erişimini kapatır. Edge Function GET ve OPTIONS dışında yöntem kabul etmez. Kişisel kayıtlar bir sunucuya aktarılmaz; JSON dışa/içe aktarma ile taşınabilir.

## Uygunluk değerlendirmesi

Profilde P94 ve P93 puanları ve sınav yılları ayrı tutulur. Eğitim düzeyi, geçerli KPSS puanı/yılı, ilgili kadroya ait asgari eşik, son başvuru tarihi ve kullanıcının doğruladığı özel şartlar birlikte değerlendirilir. Şehir ve kadro tercihleri yalnızca sıralamayı iyileştirir; başvuru koşulu değildir.

- **Girilen koşullarla uyumlu:** kişisel takip kaydında gerekli bilgiler tamamlanmış, açık tarih, puan kuralı ve tüm özel koşullar doğrulanmış.
- **Ön incelemeye uygun:** eğitim ve puan bilgisi eşleşiyor ancak kesin değerlendirme için koşullar eksik.
- **Bilgi eksik:** eğitim/puan/dönem bilgisi doğrulanamıyor.
- **Uyumsuz / süre doldu:** kişisel kayıttaki bilinen şart karşılanmıyor veya doğrulanmış son tarih geçmiş.

Canlı kaynak metnindeki puan eşikleri sadece ipucu olarak kullanılır: bir duyuru birden fazla kadro içerebilir. ÖSYM tarafından yayımlanan ilgili kadro tablosu, genel kılavuz ve nitelik kodu PDF bağlantıları bulunursa kartta açılır. PDF tablolarının kadro/nitelik ve puan alanları otomatik çıkarılmaz. Kullanıcı tek kadroyu kaydederek şartları karşılıyor/karşılamıyor/kontrol edilmedi olarak işaretleyebilir; kayıt düzenlenirse son onay yenilenir. Bu bir atama olasılığı modeli değildir.

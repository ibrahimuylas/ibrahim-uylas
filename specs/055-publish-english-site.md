# Spec 055 — Sitenin İngilizce sürümü

**Durum:** Teknik kabul 3 Aralık 2026 tarihinde yerel üretim çıktısında tamamlandı. Canlı sitedeki kontroller o tarihte yayında olan sürüme aittir.

## Amaç ve tamamlanma ölçütü

İngilizce okuyan bir ziyaretçi Google'dan bir yazıya gelebilmeli, sitede arama yapabilmeli, bir rehbere geçebilmeli ve bulunduğu sayfanın Türkçe orijinalini tek seçimle açabilmeli. Türkçe içerikler bugünkü adreslerinde kalır. Gatsby, İngilizce sürümleri `/en/` altında statik HTML olarak üretir.

25 Kasım 2026 itibarıyla `site/content/posts` altında 178 MDX yazısı ve yaklaşık 93.000 kelimelik yazı gövdesi bulunuyor. Uygulamanın kapsamını o günkü **herkese açık site envanteri** belirler. Çeviriler gruplar halinde hazırlanabilir. Bu spec, kapsamdaki tüm sayfaların İngilizce karşılıkları ve teknik kabul kontrolleri tamamlandığında biter. İnsan tarafından yapılacak editoryal inceleme, bütün çeviriler hazır olduktan sonra ayrı bir çalışmada yürütülür.

## Kapsam

| Alan | İngilizce karşılığı |
| --- | --- |
| Blog arşivi | Yayımdaki her yazının başlığı, özeti, gövdesi, tabloları, görsel açıklamaları, alternatif metinleri ve ilgili yazı bağlantıları |
| Sayfalar ve rehberler | Ana sayfa, kategori ve liste sayfaları, sayfalama, yazar ve etiket sayfaları, hakkımda, iletişim, 404 ve yayında olan Likya dahil özel rehberlerin okura görünen içeriği |
| Ortak arayüz | Menü, altbilgi, site içi arama, filtreler, tarihler, okuma süresi, paylaşım, yorum ve tepki kontrolleri, bülten ve iletişim formlarının etiketleri, erişilebilir adları, hata ve başarı mesajları |
| Kapsam sınırı | Yönetim paneli ve yayıma kapalı içerikler genel site envanterinin dışında kalır. Ziyaretçi yorumları ve harici kaynaklardan gelen özgün alıntılar kendi dillerinde gösterilebilir. Rehberlerin mevcut yayın koşulları her iki dilde de geçerlidir. |

## Okurun dil seçimi

- Doğrudan açılan bağlantının dili geçerlidir. Örneğin tarayıcı Türkçe olsa da paylaşılan bir `/en/` bağlantısı İngilizce açılır. Aynı adres, çerezden veya tarayıcı dilinden bağımsız olarak aynı HTML dilini sunar.
- Kayıtlı seçim yoksa tarayıcının sıralı dil tercihlerindeki ilk desteklenen dil kullanılır. Örneğin `en-GB` İngilizce, `tr-TR` Türkçe sayılır. Tercih ile açık sayfa farklıysa karşılık gelen sayfaya tek dokunuşla geçiş önerilir. Desteklenen bir tercih yoksa ziyaretçi açtığı sayfada kalır.
- Telefon, tablet ve masaüstünde dil önerisi ekranın güvenli üst kenarından inen, ortalanmış bir bildirim olarak gösterilir. Telefonda kart ekranın tamamen dışından, opak biçimde yaklaşık yarım saniyede aşağı kayar. Bildirim sayfa kaydırılırken yerini korur. Tek satırda kart 46 piksel, dokunma alanları en az 44 pikseldir. Yeni bildirim en üstten girer, öncekiler aşağı kayar. Her bildirim bağımsız kapanır. Bildirimin zemini açık temada koyu, koyu temada açıktır. Sekme görünürken sekiz saniye sonra bildirim kapanır. İşaretçi üzerindeyken veya klavye odağı içindeyken sayaç durur. Süre dolduğunda ya da okur bildirimi kapattığında aynı sekmede o dile geçiş tekrar önerilmez. Hareketi azaltma tercihi etkinse kart animasyonsuz görünür.
- Menüdeki **Türkçe / English** bağlantıları aynı içeriğin iki sürümü arasında geçiş sağlar. Öneriyi kabul etmek veya menüden dil seçmek açık tercih sayılır ve aynı tarayıcıda hatırlanır. Sonradan yapılan seçim önceliklidir. Tercih kaydedilemese de bağlantılar çalışır.
- Site içi bağlantılar gezinilen dili izler. Kademeli hazırlık sırasında henüz İngilizce karşılığı olmayan bir hedefe bağlantı gerekiyorsa dilini belirtir. Eksik çeviri, boş sayfaya veya sessizce ana sayfaya götürmez.

## Çeviri ve bakım

1. Üretim kurallarıyla oluşturulan Türkçe sayfalardan bir envanter çıkar. Her çifte dilden ve başlık değişikliğinden bağımsız bir içerik kimliği ver. Dil seçici, iç bağlantılar ve SEO etiketleri aynı eşlemeyi kullansın.
2. İngilizce metinleri yayın öncesinde üret ve depoda sürümle. Normal Gatsby derlemesi ve ziyaretçi istekleri kayıtlı çevirileri kullanır. Çeviriler Türkçe yazı akışına, yazı sayılarına veya arama sonuçlarına ikinci bir yazı olarak karışmaz.
3. Birinci şahıs anlatımı, yer adları, tarihler, mesafeler, güvenlikle ilgili ifadeler ve kaynak atıfları korunur. MDX bileşenleri, görsel dosyaları, tablo kapsayıcıları ve dış bağlantılar çalışmaya devam eder. Sayfa içi bağlantılar İngilizce başlığın gerçek bağlantı hedefine gider.
4. Türkçe kaynak sürümünü çeviriyle ilişkilendir. İşlem kesildiğinde eksik öğelerden devam edilebilmeli. Yeniden çalıştırma mevcut İngilizce düzenlemeleri sessizce ezmemeli. Yeni kaynaklar ve çeviriden sonra değişen kaynaklar ayrı ayrı listelenebilmeli.

## Google, AI aramaları ve site içi arama

- Her iki sayfada doğru HTML dili (`tr` veya `en`), o dilde başlık ve açıklama, kendisine işaret eden canonical ve iki sürümü de gösteren karşılıklı `hreflang` bağlantıları bulunur. Varsayılan dil hedefi (`x-default`) Türkçe orijinaldir. Bu etiketler üretilmiş HTML'de yer alır.
- Mevcut `/sitemap-index.xml` üzerinden iki dilin de indekslenmesi amaçlanan canonical adreslerine ulaşılır. Mevcut site haritası hariç tutmaları ve `noindex` kararları İngilizce karşılıklarına da uygulanır. Taslaklar, yönlendirmeler ve mevcut olmayan çeviriler site haritasına girmez.
- Makale gövdesi, yazar, tarihler ve kaynak bağlantıları JavaScript çalıştırmadan okunabilir. Mevcut Article ve BreadcrumbList verileri görünen içerikle ve dildeki sayfa adresleriyle eşleşir. Googlebot ve ChatGPT aramasının kullandığı OAI-SearchBot herkese açık sayfalara erişebilir. Başarı ölçütü taranabilirliktir. Arama sonuçlarına girme veya AI yanıtında alıntılanma dış sistemlerin kararıdır.
- Pagefind, İngilizce arayüzde İngilizce başlık ve gövdelerden sonuç getirir. Aynı yazının Türkçe ve İngilizce sürümleri tek dildeki sonuç listesinde yinelenmez.

Google'ın önerdiği ayrı dil adresleri, arama özellikleri için teknik koşullar ve OpenAI arama tarayıcısının rolü için birincil kaynaklar: [Çok dilli siteler](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites), [Google AI arama özellikleri](https://developers.google.com/search/docs/appearance/ai-features), [OpenAI tarayıcıları](https://developers.openai.com/api/docs/bots).

## Uygulama sırası ve teknik kabul

1. **Envanter ve altyapı.** Sayfa eşlemesini, ortak arayüz metinlerini ve dil seçiciyi kur. Masaüstü, mobil ve klavyeyle aynı yazıda dil değişimini, tercihin hatırlanmasını ve doğrudan bağlantının önceliğini doğrula.
2. **Tüm çeviriler.** Yazıları ve özel sayfaları gruplar halinde üret. Envanter ile üretilen adresleri karşılaştır. Her kapsam içi Türkçe sayfa için tam bir İngilizce karşılık bulunmalı. Yayıma kapalı bir Türkçe rehberin İngilizcesi de aynı koşula tabi olmalı.
3. **Derleme ve keşfedilebilirlik.** Mevcut testleri ve üretim derlemesini çalıştır. Üretilen çıktıda dil çiftlerini, canonical ve hreflang hedeflerini, site haritasını ve iç bağlantıları otomatik doğrula. Örnek bir yazı, kategori ve özel rehberi JavaScript kapalıyken kontrol et. Her iki dilde birer arama yap ve sonuçtan doğru dildeki yazıya git.
4. **Editoryal incelemeye devir.** Türkçe ve İngilizce adresleri, çevrilen kaynak sürümünü ve sonradan değişen kaynakları içeren listeyi hazırla. Tüm çeviriler teknik olarak kullanılabilir olduğunda bu spec tamamlanır. Üslup, akıcılık, terminoloji ve kaynakla cümle düzeyinde karşılaştırma son aşamadaki ayrı editoryal spec'in konusudur.

Canlıya alma kararı verildiğinde her iki dilden örnek adreslerin HTTP yanıtı, robots kuralları ve site haritası canlı alan adında doğrulanır. Güncel site haritası ve örnek URL'ler Google Search Console'da kontrol edilir.

## Teknik kabul kaydı — 3 Aralık 2026

| Kontrol | Doğrulanan davranış |
| --- | --- |
| İçerik ve arama envanteri | 341 Türkçe sayfanın tamamının İngilizce karşılığı var. Pagefind her dilde 175 herkese açık yazı indeksliyor. Üç özel yazı arama ve site haritası dışında. |
| Mobilde dil ve arama | Pixel 7 dokunmatik Chrome emülasyonunda İngilizce öneri ilk ekranda ve 48 CSS piksel yüksekliğinde. Aynı yazıya geçiş, tercih kaydı, Türkçe seçildikten sonra önerinin kaybolması ve doğrudan İngilizce adres açıldığında Türkçe önerinin görünmesi kontrol edildi. Her iki dilde arama yapılarak sonuçtan yazıya gidildi. |
| Dar ekran ve klavye | 320 piksel genişlikte koyu temada, depolama engelliyken Türkçe karşılığa dokunarak geçilebildi. Karşılaştırma tablosu kendi alanında kaydı. Masaüstünde öneriye Tab ile ulaşıldı, görünür odak ve Enter ile geçiş doğrulandı. |
| Statik HTML | Türkçe ve İngilizce örnek yazı, kamp kategorisi ve Likya rehberinde JavaScript kapalıyken başlık, içerik ve dil bağlantıları erişilebilir. Üretilen HTML kontrolü dil çiftleri, canonical adresler, hreflang, site haritası ve iç bağlantıları kapsıyor. |
| Tekrar çalıştırma | Depo kökünden `npm test`, `npm run clean -w site`, `npm run build:local`, `npm run validate:html` ve `npm run validate:seo`. Mobil senaryo için yerel üretim çıktısını sun, temiz ve İngilizce bir dokunmatik Chrome oturumunda yerel adresi aç ve `playwright-cli run-code --filename=tests/browser/mobile-language.playwright.js` komutunu çalıştır. |

Mobil axe taramasında dil önerisi görünürken ve gizliyken aynı bulgular elde edildi. Önerinin metni ve gezinme alanı son taramada ihlal üretmedi. Örnek yazının genel şablonunda 34 kontrast, bir ana içerik bölgesi eksikliği ve 37 içeriğin adlandırılmış bölge dışında kalması bulgusu sürüyor. Axe ayrıca üç kontrast ve iki metin içi bağlantı için elle inceleme istedi.

## Canlı site ve Search Console kontrolü — 3 Aralık 2026

- Google Search Console, `/sitemap-index.xml` için son okumayı 27 Kasım 2026 ve durumu başarılı gösterdi. Bildirilen 364 keşfedilmiş URL, site haritasına ait sayıdır. Dil envanteri ayrıca site haritası dışında tutulan sayfaları da içerir.
- URL Denetimi'nde `/outdoor-ne-demek/` ve `/en/what-does-outdoor-mean/` dizine alınmıştı. Google her dilde, o sayfanın bildirdiği kendi adresini canonical olarak seçmişti.
- Her iki dilin ana sayfası ve örnek yazısı, robots.txt, site haritası indeksi ve alt site haritası Googlebot ve OAI-SearchBot kullanıcı aracısı adlarıyla yapılan HTTP isteklerine 200 döndürdü. AI yanıtlarında gösterim bu kontrolle ölçülmedi.

Editoryal inceleme, kaynak belirsizlikleri ve düzeltme örnekleri [Spec 056](056-review-english-translations.md) içinde kayıtlıdır.

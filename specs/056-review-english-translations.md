# Spec 056 — İngilizce sürümün editoryal incelemesi

## Kapsam ve sonuç

3 Aralık 2026'da İngilizce arşiv, [dil envanterindeki](../site/src/i18n/translations.json) Türkçe kaynaklarla karşılaştırıldı. Başlık, özet, gövde, mevcut görsel açıklamaları ve görünür bağlantı metinleri incelendi. Çalışma kopyasındaki 175 yazının 164'ünde düzeltme yapıldı. İncelemenin başlangıç sürümü `bcc3940` idi.

| Türkçe kaynak klasörü | İncelenen yazı |
| --- | ---: |
| Diğer | 69 |
| Rotalar | 61 |
| Ekipmanlar | 19 |
| Kampçılık | 15 |
| Doğa yürüyüşleri | 11 |
| **Toplam** | **175** |

Ortak arayüzde menü, arama, bülten, iletişim formu, yorumlar, kategori bağlantıları ve rehber metinleri de karşılaştırıldı. Bu metinlerin kullanıldığı 166 yazı dışı sayfa çifti, aynı metnin iki dilde kalmış olabileceği yerler için tarandı. Ziyaretçi yorumları ve özel isimler özgün dillerinde tutuldu.

## Anlamı değiştiren düzeltmelerden örnekler

- Aktur'a gidişte Kurucabük tabelasından sonraki dönüş ve Karlık'a çıkarken 11 km içinde kazanılan 800 m irtifa Türkçe anlatımla eşleştirildi.
- Likya günlüğünde saat 16.00 yürüyüş süresi olarak çevrilmişti. Saat, gün ve etap adları kaynak günlüklerle karşılaştırıldı. Körmen Adası karşısındaki kampın konumu düzeltildi.
- Sülüklü Göl anlatısında Furkan'ın yamaçta kayarken dallara tutunup durduğu açıkça ifade edildi. Kano yapımında kişi adı olan Yunus'un yanlışlıkla hayvan adı olarak çevrildiği yer düzeltildi.
- Kamp hamağındaki 2–3 lira uzatma ipinin fiyatıydı. Araç şarjının takıldığı yer çakmak soketiydi. Kıyafet ve ayakkabı yazılarında “su toplaması” yeniden bağlamına göre “blisters” olarak aktarıldı.
- İlk kamp listesindeki “ocak” kamp ocağı, LOWA incelemesindeki “bot” yürüyüş botu olarak düzeltildi. Çadırı rüzgârda kazıklarla sabitleme uyarısındaki anlam tersliği giderildi.

## Kaynağa ilişkin kararlar

**Tarih ve rota belirsizlikleri.** “Likya'ya 1 Kala” hem Ağustos hazırlık notlarını hem de yola çıkmaya bir gün kaldığını anlatıyor. İngilizce metinde yeni bir tarih türetilmedi. Serindere–Sultaniye'nin 10 km'lik tarifinde kaynak ters yöndeki metni tekrarlıyor. Yukarı Kavrun'un 8,8 km'lik tarifinde gölden geçide devam eden bölüm anlatılmıyor. İngilizce metinler bu sınırları okura bildiriyor. Saklıkent için verilen tarihsel mesafe, eski ücretler ve tesis gözlemleri güncel saha ölçümü olarak doğrulanmadı.

**Soğukta geceleme.** [Uyku tulumu yazısında](../site/content/translations/en/what-to-do-when-your-sleeping-bag-isnt-warm-enough.mdx) Türkçe kaynakta önerilen motorla ısınma ve tek kullanımlık şişeyi ateşte ısıtma, İngilizce sürümde tarihsel anlatı olarak belirtildi. Karbonmonoksit ve hipotermi için güncel ilk yardım bilgisi kaynak gösterilerek ayrıldı. Türkçe orijinaldeki bu iki öneri yazarın bilgisine sunuluyor. [CDC](https://www.cdc.gov/natural-disasters/psa-toolkit/clear-snow-from-tailpipes.html) · [NHS](https://www.nhs.uk/conditions/hypothermia/)

## Sonraki güncellemeler

Derlemenin ürettiği `site/.cache/translation-inventory.json` her yazının Türkçe ve İngilizce adreslerini ve çevrilen kaynak sürümünü içerir. İleride `source-changed` durumuna geçen yazıların değişen bölümleri yeniden karşılaştırılabilir. Bu kaydın kapsamı burada belirtilen kaynak sürümleridir.

# Partinyo

Tek telefonla, internetsiz ve reklamsız oynanan parti oyunu uygulaması.

Canlı web sürümü: https://partinyo.vercel.app/

## Oyunlar

- **İmposter Kim?** — 360 kelimelik havuzla elden ele rol dağıtımı, tartışma ve oylama.
- **Vampir Köylü** — 7 farklı rol, anlatıcılı veya anlatıcısız (otomatik) oyun modu.
- **Tabu** — 500 kartlık deste, takım skoru takibi, tur özeti ve son aksiyonu geri alma.

## Özellikler

- **%100 Çevrimdışı:** İnternet bağlantısı olmadan çalışır (PWA desteği).
- **Sıfır Reklam ve Sıfır Veri Toplama:** Harici analitik, takipçi veya sunucu bağlantısı yoktur; ayarlar ve oyun verileri yalnızca cihazda (`localStorage`) saklanır.
- **Neo-Brutalist Arayüz:** Yüksek kontrastlı, sade ve dokunmatik öncelikli tasarım.
- **Çoklu Platform:** Web, iOS ve Android desteği.

## Teknoloji Yığını

- React
- Vite
- Tailwind CSS
- Capacitor

## Kurulum ve Çalıştırma

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev

# Üretim derlemesi al
npm run build

# Web derlemesini iOS ve Android projelerine senkronize et
npx cap sync
```

## Lisans

Bu proje [GNU General Public License v3.0 (GPL-3.0)](LICENSE) ile lisanslanmıştır.

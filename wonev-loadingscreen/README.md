# Loading Screen v1.4.0

## Kurulum

1. Eski `loading` klasörünü yedekleyin.
2. ZIP içindeki `loading` klasörünü resources dizinine yerleştirin.
3. `server.cfg` içine `ensure loading` ekleyin.
4. `web/config.js` dosyasını düzenleyin, resource'u yeniden başlatın ve sunucuya yeniden bağlanın.

## Merkezi yapılandırma

Tüm kullanıcı ayarları `web/config.js` içinde bulunur.

- `serverName`: Ekrandaki sunucu adı.
- `music.autoplay`: Müzik otomatik başlasın mı?
- `music.defaultVolume`: 0–100 arası başlangıç ses seviyesi.
- `music.tracks`: Parçaların başlığı, sanatçısı ve dosya yolu. MP3 dosyalarını `assets/music/` içine koyup aşağıdaki yapıyla listeye ekleyin. Manifest bu klasördeki dosyaları otomatik dahil eder.

```js
{ title: 'Parça adı', artist: 'Sanatçı', src: '../assets/music/yeni.mp3' }
```

- `updates.enabled`: false ise güncellemeler paneli tamamen gizlenir.
- `updates.defaultOpen`: false ise panel başlangıçta kapalı, başlığı görünür olur.
- `updates.items`: Duyuru/güncellemeleri en yeni en üstte olacak şekilde diziye ekleyin.

```js
{ version: 'v1.5', date: '01.12.2026', title: 'Yeni meslek', description: 'Yeni meslek sistemi eklendi.' }
```

- `team.enabled`: false ise ekip paneli tamamen gizlenir.
- `team.defaultOpen`: false ise panel başlangıçta kapalı, başlığı görünür olur.
- `team.members`: Her üyeye isim, görev ve fotoğraf yolu ekleyin. Fotoğrafları `assets/team/` içine koyun. Birden fazla Owner, Developer veya Admin eklenebilir. Mevcut isimler ve SVG avatarlar örnektir; gerçek kişi fotoğrafları değildir. Fotoğraf boşsa veya yüklenemezse isim baş harfleri görünür.

```js
{ name: 'Oyuncu Adı', role: 'Developer', photo: '../assets/team/developer.png' }
```

Oyuncu iki panelin başlığına tıklayarak içeriklerini bağımsız açıp kapatabilir. Uzun listeler kaydırılabilir. Ayarlar resource tekrar yüklendiğinde uygulanır; canlı veritabanı veya uzaktan güncelleme servisi yoktur.

## Arka plan

`background.mode` için üç seçenek:
- `local`: Varsayılan. `assets/roleplay-city.mp4` tam ekran, sessiz ve döngülü oynar. Video 48 saniye, 1280×720, 24 fps, H.264. Önceki yapay zekâ üretimi şehir animasyonundan altı kadraj, yumuşak geçiş, kamera hareketi, renk düzenlemesi ve hafif yağmur efektiyle hazırlanmıştır. Kaynak 551×309 boyutlu dokuz karedir; gerçek GTA V oyun kaydı veya doğal 720p video çekimi değildir. Bu video sürümü FFmpeg ile doğrulanmıştır; gerçek FiveM testi yapılmamıştır.
- `youtube`: `background.youtubeId` içine gömme izni olan bir YouTube video ID'si veya bağlantısı girin. Önceki API desteği korunmuştur. YouTube politikaları gereği oynatıcı arayüzün altında örtülmez, kullanılabilir alan içinde görüntülenir; küçük ekranlarda uygun alan yoksa sabit görsel gösterilir. YouTube logosu ve reklamların görünmemesi garanti edilmez.
- `static`: Yalnızca `background.poster` görselini gösterir.

Yerel videonun gömülü ses kanalı yoktur. Müzik tamamen bağımsızdır. Video yüklenmezse sabit arka plan görünür. Reduced-motion tercihinde yerel video başlamaz. Yeni video dosyası kullanacaksanız config yolunu ve gerekirse manifest dosya listesini güncelleyin.

## Müzik

Mevcut music.mp3 korunmuştur. Üç yeni enstrümantal demo parça (Midnight Avenue, After Hours, City Lights) bu proje için algoritmik olarak özgün sentezlenmiştir; ticari şarkı kopyaları değildir. `Wonev Originals` örnek sanatçı etiketidir. Mevcut orijinal MP3'ün hak durumunu sunucu sahibi kontrol etmelidir.

## Testler ve sınırlamalar

JavaScript sözdizimi, Chromium'da yerel medya veri URL'leriyle oynatma, sessiz video, parça geçişi, playlist, mute, panel açma/kapatma, config üzerinden panellerin gizlenmesi, yükleme ilerlemesi, kapanış, video hata fallback'i ve reduced-motion kontrol edildi. 1920×1080, 2560×1440, 1366×768, 3440×1440, 800×600, 390×844 çözünürlüklerinde panellerin geometrisi kontrol edildi. Gerçek FiveM istemcisi ve canlı YouTube akışı bu ortamda test edilemedi. İlk kurulumda FiveM içinde video kodeği, ses, yeniden bağlanma ve kapanışı kontrol edin.

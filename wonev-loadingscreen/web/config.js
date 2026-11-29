const CONFIG = {
    serverName: 'Wonev Development',
    background: {
        mode: 'youtube',
        // video: yerel mp4 kullanmak istersen mode: 'local' yap ve mp4 yolunu buraya yaz (fxmanifest'e de ekle)
        poster: '', // bekleme görseli yok; istersen '../assets/background.jpg' gibi bir yol yaz
        youtubeId: 'DAQYMyzE8ww',
        // Hata 153 çözümü: https üzerinden barındırılan youtube-embed.html adresi.
        // Boş bırakılırsa YouTube FiveM içinde Hata 153 verir.
        embedHost: 'https://isotmu.github.io/yt/youtube-embed.html',
        startupTimeout: 20000
    },
    music: {
        autoplay: true,
        defaultVolume: 30,
        // cover (isteğe bağlı): kapak resmi, örn. cover: '../assets/covers/loser.jpg' (kare, 200x200 yeterli)
        tracks: [
            { title: 'Heroes Tonight', artist: 'Janji', src: '../assets/music.mp3', cover: '../assets/covers/Janji.jpg' },
            { title: 'Tuesday', artist: 'Burak Yeter', src: '../assets/music/tuesday.mp3', cover: '../assets/covers/tuesday.jpg' },
            { title: 'Loser', artist: 'Tame Impala', src: '../assets/music/Loser.mp3', cover: '../assets/covers/loser.jpg' },
            { title: 'Project X - Yeah Yeah Yeahs', artist: 'Amanda Florie', src: '../assets/music/Yeah.mp3', cover: '../assets/covers/yeah.jpg' }
        ]
    },
    updates: {
        enabled: true,
        defaultOpen: true,
        items: [
            { version: 'v1.4', date: '26.11.2026', title: 'Yeni yükleme ekranı', description: 'Sinematik arka plan, yeni müzik listesi ve topluluk panelleri.' },
            { version: 'ÖRNEK', date: '', title: 'Sunucu duyuruları', description: 'Sunucu güncellemelerini ve etkinliklerini burada paylaşabilirsiniz.' }
        ]
    },
    team: {
        enabled: true,
        defaultOpen: true,
        members: [
            { name: 'Swecih', role: 'Owner', photo: '../assets/team/swecih.jpg' },
            { name: 'Rexhor', role: 'Mapper', photo: '../assets/team/dayi.jpg' },
            { name: 'IsoT', role: 'Generalist', photo: '../assets/team/isot.webp' }
        ]
    }
};

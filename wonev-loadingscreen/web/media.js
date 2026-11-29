const MUSIC_CONFIG = CONFIG.music;

(() => {
    const byId = id => document.getElementById(id);
    const audio = byId('music');
    const panel = document.querySelector('.media-player');
    const play = byId('playBtn');
    const prev = byId('prevBtn');
    const next = byId('nextBtn');
    const mute = byId('muteBtn');
    const volume = byId('volume');
    const seek = byId('seek');
    const list = byId('trackList');
    const toggle = byId('playlistBtn');
    const tracks = MUSIC_CONFIG.tracks.filter(track => track && typeof track.src === 'string' && track.src.trim());
    let index = 0;
    let closing = false;
    let request = 0;
    let lastVolume = Math.max(1, Math.min(100, Number(MUSIC_CONFIG.defaultVolume) || 30));
    let buttons = [];

    function formatTime(seconds) {
        const time = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
        return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`;
    }

    function setStatus(text) {
        byId('mediaStatus').textContent = text;
    }

    function rangeFill(element, percent) {
        element.style.setProperty('--range-progress', `${Math.max(0, Math.min(100, percent))}%`);
    }

    function syncTime() {
        const valid = Number.isFinite(audio.duration) && audio.duration > 0;
        const fraction = valid ? audio.currentTime / audio.duration : 0;
        seek.disabled = !valid || closing;
        seek.value = String(Math.round(fraction * 1000));
        rangeFill(seek, fraction * 100);
        byId('currentTime').textContent = formatTime(audio.currentTime);
        byId('duration').textContent = formatTime(audio.duration);
        seek.setAttribute('aria-valuetext', `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`);
    }

    function syncPlayback() {
        const playing = !audio.paused && !audio.ended && !audio.error && !closing;
        panel.classList.toggle('is-playing', playing);
        play.setAttribute('aria-label', playing ? 'Duraklat' : 'Oynat');
        play.title = playing ? 'Duraklat' : 'Oynat';
    }

    function syncVolume() {
        const value = Math.round(audio.volume * 100);
        volume.value = String(value);
        const silent = audio.muted || value === 0;
        mute.classList.toggle('is-muted', silent);
        mute.setAttribute('aria-label', silent ? 'Sesi aç' : 'Sesi kapat');
        mute.title = silent ? 'Sesi aç' : 'Sesi kapat';
        mute.setAttribute('aria-pressed', String(silent));
        byId('volumeValue').textContent = `${silent ? 0 : value}%`;
        rangeFill(volume, silent ? 0 : value);
    }

    function setPlaylist(open) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Çalma listesini kapat' : 'Çalma listesini aç');
        byId('mediaNow').hidden = open;
        byId('mediaPlaylist').hidden = !open;
    }

    const art = document.querySelector('.media-art');
    const artIcon = art.querySelector('svg');
    let artImage = null;

    function setCover(src) {
        if (artImage) { artImage.remove(); artImage = null; }
        artIcon.style.display = '';
        if (typeof src !== 'string' || !src.trim()) return;
        const image = new Image();
        image.alt = '';
        image.draggable = false;
        artImage = image;
        image.addEventListener('load', () => { if (artImage === image) artIcon.style.display = 'none'; });
        image.addEventListener('error', () => { if (artImage === image) { image.remove(); artImage = null; } });
        image.src = src;
        art.append(image);
    }

    function updateTrack() {
        const track = tracks[index];
        setCover(track.cover);
        byId('trackTitle').textContent = track.title || `Track ${index + 1}`;
        byId('trackTitle').title = byId('trackTitle').textContent;
        byId('trackArtist').textContent = track.artist || 'Server Soundtrack';
        byId('trackArtist').title = byId('trackArtist').textContent;
        buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    }

    function playAudio() {
        if (closing || !tracks.length) return;
        const token = ++request;
        setStatus('BAŞLATILIYOR');
        audio.play().catch(error => {
            if (closing || token !== request) return;
            syncPlayback();
            if (error.name === 'AbortError') return;
            setStatus(error.name === 'NotAllowedError' ? 'OYNATMAK İÇİN TIKLA' : 'SES YÜKLENEMEDİ');
        });
    }

    function loadTrack(position, shouldPlay) {
        if (closing || !tracks.length) return;
        request++;
        audio.pause();
        index = (position + tracks.length) % tracks.length;
        audio.src = tracks[index].src;
        audio.loop = tracks.length === 1;
        audio.load();
        updateTrack();
        syncTime();
        syncPlayback();
        setStatus('HAZIR');
        if (shouldPlay) playAudio();
    }

    buttons = tracks.map((track, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        const number = document.createElement('span');
        number.className = 'media-list-index';
        number.textContent = String(i + 1).padStart(2, '0');
        const info = document.createElement('span');
        info.className = 'media-list-info';
        const title = document.createElement('strong');
        title.textContent = track.title || `Track ${i + 1}`;
        const artist = document.createElement('small');
        artist.textContent = track.artist || 'Server Soundtrack';
        info.append(title, artist);
        button.append(number, info);
        button.addEventListener('click', () => {
            if (closing) return;
            if (index !== i || audio.error) loadTrack(i, true);
            else playAudio();
            setPlaylist(false);
            play.focus();
        });
        list.append(button);
        return button;
    });

    byId('trackCount').textContent = String(tracks.length).padStart(2, '0');
    prev.disabled = tracks.length < 2;
    next.disabled = tracks.length < 2;
    toggle.disabled = tracks.length === 0;
    play.disabled = tracks.length === 0;
    audio.volume = Math.max(0, Math.min(100, Number(MUSIC_CONFIG.defaultVolume) || 0)) / 100;
    syncVolume();

    toggle.addEventListener('click', () => setPlaylist(toggle.getAttribute('aria-expanded') !== 'true'));
    panel.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setPlaylist(false);
            toggle.focus();
        }
    });
    play.addEventListener('click', () => {
        if (closing) return;
        if (audio.error) loadTrack(index, true);
        else if (audio.paused || audio.ended) playAudio();
        else { request++; audio.pause(); }
    });
    prev.addEventListener('click', () => loadTrack(index - 1, true));
    next.addEventListener('click', () => loadTrack(index + 1, true));
    volume.addEventListener('input', () => {
        if (closing) return;
        const value = Number(volume.value);
        if (value > 0) lastVolume = value;
        audio.volume = value / 100;
        audio.muted = value === 0;
        syncVolume();
    });
    mute.addEventListener('click', () => {
        if (closing) return;
        if (audio.muted || audio.volume === 0) {
            if (audio.volume === 0) audio.volume = lastVolume / 100;
            audio.muted = false;
        } else audio.muted = true;
        syncVolume();
    });
    seek.addEventListener('input', () => {
        if (!closing && Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = Number(seek.value) / 1000 * audio.duration;
            syncTime();
        }
    });
    ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked', 'emptied'].forEach(event => audio.addEventListener(event, syncTime));
    audio.addEventListener('volumechange', () => { if (!closing) syncVolume(); });
    audio.addEventListener('playing', () => { if (!closing) { syncPlayback(); setStatus('ÇALIYOR'); } });
    audio.addEventListener('pause', () => { if (!closing && audio.paused && !audio.error) { syncPlayback(); setStatus('DURAKLATILDI'); } });
    audio.addEventListener('waiting', () => { if (!closing && !audio.paused) setStatus('YÜKLENİYOR'); });
    audio.addEventListener('error', () => { if (!closing) { syncPlayback(); setStatus('SES YÜKLENEMEDİ'); } });
    audio.addEventListener('ended', () => { if (!closing && tracks.length > 1) loadTrack(index + 1, true); });

    window.addEventListener('loading:close', () => {
        if (closing) return;
        closing = true;
        request++;
        panel.querySelectorAll('button, input').forEach(element => { element.disabled = true; });
        setStatus('KAPANIYOR');
        syncPlayback();
        if (audio.paused || audio.muted || audio.volume === 0) { audio.pause(); return; }
        const start = audio.volume;
        let step = 0;
        const timer = setInterval(() => {
            step++;
            audio.volume = Math.max(0, start * (1 - step / 20));
            if (step >= 20) { clearInterval(timer); audio.pause(); }
        }, 50);
    }, { once: true });

    if (tracks.length) loadTrack(0, MUSIC_CONFIG.autoplay);
    else { byId('trackTitle').textContent = 'Parça bulunamadı'; setStatus('LİSTE BOŞ'); }
})();

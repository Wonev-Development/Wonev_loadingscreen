const BACKGROUND_VIDEO = {
    videoId: CONFIG.background.youtubeId,
    autoplay: true,
    mute: true,
    loop: true,
    startupTimeout: CONFIG.background.startupTimeout,
    bufferingTimeout: CONFIG.background.startupTimeout
};

(() => {
    const bg = document.getElementById('bg');
    const video = document.getElementById('localBackground');
    if (CONFIG.background.poster) bg.style.backgroundImage = `url(${JSON.stringify(CONFIG.background.poster)})`;
    if (CONFIG.background.mode !== 'local') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer;
    let closed = false;
    function fallback() {
        clearTimeout(timer);
        video.classList.remove('is-playing');
        video.hidden = true;
        video.pause();
        video.removeAttribute('src');
        video.load();
    }
    function stop() { closed = true; fallback(); }
    function start() {
        if (closed || motion.matches) return;
        video.hidden = false;
        video.muted = true;
        video.defaultMuted = true;
        video.volume = 0;
        video.src = CONFIG.background.video;
        timer = setTimeout(fallback, CONFIG.background.startupTimeout);
        video.play().catch(fallback);
    }
    video.addEventListener('playing', () => { clearTimeout(timer); video.classList.add('is-playing'); });
    video.addEventListener('error', fallback);
    video.addEventListener('waiting', () => { clearTimeout(timer); timer = setTimeout(fallback, CONFIG.background.startupTimeout); });
    if (motion.addEventListener) motion.addEventListener('change', event => { if (event.matches) fallback(); else start(); });
    window.addEventListener('loading:close', stop, { once: true });
    window.addEventListener('pagehide', stop, { once: true });
    start();
})();

(() => {
    const host = document.getElementById('youtubeBackground');
    if (!host || CONFIG.background.mode !== 'youtube') return;

    let player = null;
    let iframe = null;
    let apiScript = null;
    let startupTimer = null;
    let bufferTimer = null;
    let resizeFrame = null;
    let playFrame = null;
    let observer = null;
    let stopped = false;
    let started = false;
    let initialized = false;
    let ready = false;
    let waitingForVisibility = false;

    function videoId(value) {
        if (typeof value !== 'string') return null;
        const input = value.trim();
        if (/^[A-Za-z0-9_-]{11}$/.test(input)) return input;
        try {
            const url = new URL(input);
            if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
            const domain = url.hostname.toLowerCase();
            let id = null;
            if (domain === 'youtu.be') id = url.pathname.split('/')[1];
            if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(domain)) {
                const parts = url.pathname.split('/');
                if (url.pathname === '/watch') id = url.searchParams.get('v');
                else if (['embed', 'shorts', 'live'].includes(parts[1])) id = parts[2];
            }
            return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
        } catch {
            return null;
        }
    }

    const id = videoId(BACKGROUND_VIDEO.videoId);

    function layout() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const top = document.querySelector('.top-left').getBoundingClientRect().bottom + 20;
        const bottom = Math.min(...['.loader', '.spinner', '.controls'].map(selector => document.querySelector(selector).getBoundingClientRect().top)) - 16;
        const community = document.querySelector('.community');
        const right = community.hidden ? width - 20 : community.getBoundingClientRect().left - 20;
        const left = 20;
        const frameWidth = Math.floor(Math.min(right - left, (bottom - top) * 16 / 9));
        const frameHeight = Math.floor(frameWidth * 9 / 16);
        if (frameWidth < 200 || frameHeight < 200) return false;
        Object.assign(host.style, {
            width: `${frameWidth}px`,
            height: `${frameHeight}px`,
            left: `${left + (right - left - frameWidth) / 2}px`,
            top: `${top + (bottom - top - frameHeight) / 2}px`
        });
        return true;
    }

    function stop(reason) {
        if (stopped) return;
        stopped = true;
        clearTimeout(startupTimer);
        clearTimeout(bufferTimer);
        if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
        if (playFrame !== null) cancelAnimationFrame(playFrame);
        if (observer) observer.disconnect();
        window.removeEventListener('resize', onResize);
        window.removeEventListener('message', onEmbedMessage);
        window.removeEventListener('pagehide', onPageHide);
        document.removeEventListener('visibilitychange', onVisibility);
        host.hidden = true;
        host.dataset.state = 'fallback';
        if (apiScript) {
            apiScript.onerror = null;
            apiScript.remove();
        }
        if (window.onYouTubeIframeAPIReady === onApiReady) delete window.onYouTubeIframeAPIReady;
        if (player) {
            try { player.destroy(); } catch {}
        }
        host.replaceChildren();
        if (reason !== 'closed') console.warn('[loading:youtube] Fallback:', reason);
    }

    function onPageHide() {
        stop('closed');
    }

    function onResize() {
        if (stopped || !initialized || resizeFrame !== null) return;
        resizeFrame = requestAnimationFrame(() => {
            resizeFrame = null;
            if (!layout()) stop('viewport too small for a visible player');
        });
    }

    function startPlayback() {
        if (stopped || !ready) return;
        if (document.hidden) {
            waitingForVisibility = true;
            clearTimeout(startupTimer);
            return;
        }
        waitingForVisibility = false;
        host.dataset.state = 'ready';
        playFrame = requestAnimationFrame(() => {
            playFrame = null;
            if (stopped || document.hidden) {
                waitingForVisibility = !stopped;
                clearTimeout(startupTimer);
                return;
            }
            try {
                if (BACKGROUND_VIDEO.mute) {
                    player.mute();
                    player.setVolume(0);
                }
                if (BACKGROUND_VIDEO.autoplay) player.playVideo();
                else clearTimeout(startupTimer);
            } catch {
                stop('playback initialization failed');
            }
        });
    }

    function onVisibility() {
        if (stopped) return;
        if (document.hidden && ready) {
            try { player.pauseVideo(); } catch {}
            waitingForVisibility = BACKGROUND_VIDEO.autoplay;
            clearTimeout(bufferTimer);
            clearTimeout(startupTimer);
        } else if (!document.hidden && waitingForVisibility) {
            startupTimer = setTimeout(() => stop('playback timeout'), BACKGROUND_VIDEO.startupTimeout);
            startPlayback();
        } else if (!document.hidden && !initialized) {
            begin();
        }
    }

    function onReady(event) {
        if (stopped) return;
        player = event.target;
        ready = true;
        try {
            if (BACKGROUND_VIDEO.mute) {
                player.mute();
                player.setVolume(0);
            }
            player.setLoop(BACKGROUND_VIDEO.loop);
            if (!layout()) return stop('viewport too small for a visible player');
            startPlayback();
        } catch {
            stop('player ready handler failed');
        }
    }

    function onStateChange(event) {
        if (stopped) return;
        const state = event.data;
        const states = window.YT.PlayerState;
        if (state === states.PLAYING) {
            if (BACKGROUND_VIDEO.mute) {
                try { event.target.mute(); event.target.setVolume(0); } catch { return stop('mute failed'); }
            }
            clearTimeout(startupTimer);
            clearTimeout(bufferTimer);
            started = true;
            host.dataset.state = 'playing';
            if (document.hidden) onVisibility();
        } else if (state === states.BUFFERING && started && !document.hidden) {
            clearTimeout(bufferTimer);
            bufferTimer = setTimeout(() => stop('buffering timeout'), BACKGROUND_VIDEO.bufferingTimeout);
        } else if (state === states.ENDED && BACKGROUND_VIDEO.loop && !document.hidden) {
            clearTimeout(bufferTimer);
            bufferTimer = setTimeout(() => stop('loop playback timeout'), BACKGROUND_VIDEO.bufferingTimeout);
            try {
                event.target.seekTo(0, true);
                event.target.playVideo();
            } catch {
                stop('loop playback failed');
            }
        } else if (state === states.PAUSED || state === states.ENDED) {
            clearTimeout(bufferTimer);
        }
    }

    function onApiReady() {
        if (stopped) return;
        if (!window.YT || typeof window.YT.Player !== 'function') return stop('IFrame API unavailable');
        try {
            const url = new URL(`https://www.youtube.com/embed/${id}`);
            const params = {
                enablejsapi: '1',
                autoplay: '0',
                controls: '0',
                playsinline: '1',
                rel: '0',
                loop: BACKGROUND_VIDEO.loop ? '1' : '0'
            };
            if (BACKGROUND_VIDEO.loop) params.playlist = id;
            if (/^https?:\/\//.test(window.location.origin)) params.origin = window.location.origin;
            Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
            iframe = document.createElement('iframe');
            iframe.id = 'youtubeBackgroundPlayer';
            iframe.title = 'YouTube video';
            iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.src = url.toString();
            host.hidden = false;
            host.dataset.state = 'loading';
            host.appendChild(iframe);
            player = new window.YT.Player(iframe, {
                events: {
                    onReady,
                    onStateChange,
                    onError: event => stop(`YouTube error ${event.data}`),
                    onAutoplayBlocked: () => stop('autoplay blocked')
                }
            });
        } catch {
            stop('IFrame creation failed');
        }
    }

    function beginEmbed() {
        const host_url = CONFIG.background.embedHost;
        iframe = document.createElement('iframe');
        iframe.id = 'youtubeBackgroundPlayer';
        iframe.title = 'YouTube video';
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.src = `${host_url}${host_url.includes('?') ? '&' : '?'}v=${id}`;
        window.addEventListener('message', onEmbedMessage);
        host.hidden = false;
        host.dataset.embed = '1';
        host.dataset.state = 'loading';
        host.appendChild(iframe);
    }

    function onEmbedMessage(event) {
        if (stopped || !iframe || event.source !== iframe.contentWindow) return;
        const message = event.data;
        if (!message || message.source !== 'wonev-yt') return;
        if (message.type === 'ready') {
            host.dataset.state = 'ready';
        } else if (message.type === 'playing') {
            clearTimeout(startupTimer);
            started = true;
            host.dataset.state = 'playing';
        } else if (message.type === 'error') {
            stop(`YouTube error ${message.data}`);
        }
    }

    function begin() {
        const embed = Boolean(CONFIG.background.embedHost);
        if (initialized || stopped || document.hidden || (!embed && document.body.classList.contains('intro-active'))) return;
        if (document.body.classList.contains('closing')) return stop('closed');
        if (!id) return stop('invalid video ID or URL');
        if (!embed && !layout()) return stop('viewport too small for a visible player');
        initialized = true;
        startupTimer = setTimeout(() => stop('startup timeout'), BACKGROUND_VIDEO.startupTimeout);
        if (CONFIG.background.embedHost) return beginEmbed();
        if (window.YT && typeof window.YT.Player === 'function') return onApiReady();
        window.onYouTubeIframeAPIReady = onApiReady;
        apiScript = document.createElement('script');
        apiScript.src = 'https://www.youtube.com/iframe_api';
        apiScript.async = true;
        apiScript.onerror = () => stop('IFrame API network error');
        document.head.appendChild(apiScript);
    }

    observer = new MutationObserver(() => {
        if (document.body.classList.contains('closing')) stop('closed');
        else begin();
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', onResize);
    window.addEventListener('loading:close', onPageHide, { once: true });
    window.addEventListener('pagehide', onPageHide, { once: true });
    document.addEventListener('visibilitychange', onVisibility);
    begin();
})();

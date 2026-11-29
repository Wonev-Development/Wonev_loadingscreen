const fill = document.getElementById('fill');
const percent = document.getElementById('percent');
const status = document.getElementById('status');
function playLogoIntro() {
    const logo = document.getElementById('serverLogo');
    const title = document.querySelector('.top-left h1');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const duration = 2600;
    let animation = null;
    let loadTimeout = null;
    let resizeFrame = null;
    let finished = false;
    let started = false;

    function cleanup() {
        clearTimeout(loadTimeout);
        if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
        window.removeEventListener('resize', onResize);
        if (motion.removeEventListener) motion.removeEventListener('change', onMotionChange);
        if (logo) {
            logo.removeEventListener('load', onLoad);
            logo.removeEventListener('error', onError);
        }
    }

    function finish(revealTitle = false) {
        if (finished) return;
        finished = true;
        cleanup();

        document.body.classList.remove('intro-active');

        if (animation) {
            animation.onfinish = null;
            animation.oncancel = null;
            animation.cancel();
            animation = null;
        }

        if (revealTitle && title && !motion.matches && typeof title.animate === 'function') {
            title.animate([
                { opacity: 0, transform: 'translateY(7px)' },
                { opacity: 1, transform: 'translateY(0)' }
            ], {
                duration: 420,
                delay: 80,
                easing: 'cubic-bezier(.22, .61, .36, 1)',
                fill: 'both'
            });
        }
    }

    function start() {
        if (finished || started) return;
        if (!logo || !logo.naturalWidth || motion.matches) return finish();

        started = true;
        clearTimeout(loadTimeout);

        try {
            const target = logo.getBoundingClientRect();
            if (!target.width || !target.height) return finish();

            const x = window.innerWidth / 2 - (target.left + target.width / 2);
            const y = window.innerHeight / 2 - (target.top + target.height / 2);
            const scale = Math.max(
                1,
                Math.min(
                    3.4,
                    window.innerWidth * 0.64 / target.width,
                    window.innerHeight * 0.48 / target.height
                )
            );

            const centerTransform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

            animation = logo.animate([
                {
                    opacity: 0,
                    transform: centerTransform,
                    filter: 'blur(5px)',
                    offset: 0,
                    easing: 'cubic-bezier(.22, .61, .36, 1)'
                },
                {
                    opacity: 1,
                    transform: centerTransform,
                    filter: 'blur(0px)',
                    offset: 0.22
                },
                {
                    opacity: 1,
                    transform: centerTransform,
                    filter: 'blur(0px)',
                    offset: 0.34,
                    easing: 'cubic-bezier(.42, .02, .20, 1)'
                },
                {
                    opacity: 1,
                    transform: 'translate3d(0, 0, 0) scale(1)',
                    filter: 'blur(0px)',
                    offset: 1
                }
            ], {
                duration,
                easing: 'linear',
                fill: 'both'
            });

            animation.onfinish = () => finish(true);
            animation.oncancel = () => {
                if (!finished) finish();
            };
        } catch (error) {
            console.warn('[LoadingScreen] Logo intro animation failed:', error);
            finish();
        }
    }

    function onResize() {
        // Animasyon sırasında hedef konumu yeniden hesaplamak yerine,
        // pencere boyutu değişirse animasyonu güvenli şekilde tamamla.
        if (animation && !finished) finish(true);
    }

    function onMotionChange(event) {
        if (event.matches) finish();
    }

    function onError() {
        console.warn('[LoadingScreen] Logo could not be loaded; intro skipped.');
        finish();
    }

    function onLoad() {
        if (finished || started) return;
        if (!logo.naturalWidth) return onError();

        // decode() bazı CEF sürümlerinde desteklenmeyebilir veya reject olabilir.
        // Her iki durumda da yüklenmiş görselle animasyonu başlat.
        if (typeof logo.decode === 'function') {
            logo.decode().then(start).catch(start);
        } else {
            start();
        }
    }

    if (!logo || motion.matches || typeof logo.animate !== 'function') {
        return finish();
    }

    window.addEventListener('resize', onResize);
    if (motion.addEventListener) motion.addEventListener('change', onMotionChange);

    logo.addEventListener('load', onLoad);
    logo.addEventListener('error', onError);

    // Bu süre animasyon süresinden bağımsızdır; yalnızca dosyanın yüklenmesini bekler.
    loadTimeout = setTimeout(() => {
        if (!started) {
            console.warn('[LoadingScreen] Logo load timed out; intro skipped.');
            finish();
        }
    }, 10000);

    if (logo.complete) {
        if (logo.naturalWidth) onLoad();
        else onError();
    }
}
playLogoIntro();

let progress = 0;
let realProgressSeen = false;
let closing = false;

function setProgress(p) {
    progress = Math.max(progress, Math.min(100, p));
    fill.style.width = progress + '%';
    percent.textContent = Math.floor(progress) + '%';
}

function closeScreen() {
    if (closing) return;
    closing = true;
    setProgress(100);
    status.textContent = 'Hoş geldin!';
    document.body.classList.add('closing');
    window.dispatchEvent(new Event('loading:close'));
}

// FiveM + client.lua olayları
window.addEventListener('message', (e) => {
    const externalPlayer = document.getElementById('youtubeBackgroundPlayer');
    if (externalPlayer && e.source === externalPlayer.contentWindow) return;
    const d = e.data;
    if (!d) return;

    // client.lua mesajları (ana NUI kullanılıyorsa)
    if (d.type === 'forceClose') return closeScreen();
    if (d.type === 'startLoading') return;

    // FiveM'in loadscreen olayları
    switch (d.eventName) {
        case 'loadProgress':
            realProgressSeen = true;
            setProgress(d.loadFraction * 100);
            break;
        case 'startInitFunctionOrder':
            status.textContent = 'Başlatılıyor...';
            break;
        case 'initFunctionInvoking':
            status.textContent = 'Oyun yükleniyor...';
            break;
        case 'startDataFileEntries':
            status.textContent = 'Veriler yükleniyor...';
            break;
        case 'performMapLoadFunction':
            status.textContent = 'Harita yükleniyor...';
            break;
        case 'endInitFunctionOrder':
            setProgress(98);
            status.textContent = 'Sunucuya bağlanılıyor...';
            break;
    }
});

// Gerçek ilerleme gelmezse (tarayıcıda test) sahte ilerleme
setInterval(() => {
    if (!closing && !realProgressSeen && progress < 95) {
        setProgress(progress + Math.random() * 1.5);
    }
}, 400);

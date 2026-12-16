export function setupTheme({ storageKey, colors = {}, tokens = {}, light = {}, reminderAt = 80 }) {
    const root = document.documentElement;
    const themeToggle = document.querySelector('#theme-toggle');
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    function applyTheme(theme) {
        const isLight = theme === 'light';
        for (const [key, value] of Object.entries(tokens)) {
            root.style.setProperty(key, isLight ? light[key] ?? value : value);
        }
        if (isLight) {
            root.setAttribute('data-theme', 'light');
        } else {
            root.removeAttribute('data-theme');
        }
        if (themeToggle) {
            const label = isLight ? 'Switch to dark mode' : 'Switch to light mode';
            themeToggle.setAttribute('aria-pressed', String(isLight));
            themeToggle.setAttribute('aria-label', label);
            themeToggle.setAttribute('title', label);
        }
        if (themeMeta && colors[theme]) {
            themeMeta.setAttribute('content', colors[theme]);
        }
    }

    try {
        applyTheme(localStorage.getItem(storageKey) || 'dark');
    } catch {
        applyTheme('dark');
    }

    themeToggle?.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        themeToggle.setAttribute('data-hover-locked', 'true');
        applyTheme(next);
        try {
            localStorage.setItem(storageKey, next);
        } catch {
            // Ignore storage errors in private browsing
        }
    });

    themeToggle?.addEventListener('mouseleave', () => {
        themeToggle.removeAttribute('data-hover-locked');
    });

    const scrollReminder = document.querySelector('.scroll-reminder');
    let waitingForFrame = false;

    function updateProgress() {
        waitingForFrame = false;
        const distance = root.scrollHeight - root.clientHeight;
        const fraction = distance > 0 ? Math.max(0, Math.min(1, window.scrollY / distance)) : 0;
        root.style.setProperty('--scroll-pos', `${(fraction * 100).toFixed(2)}%`);
        if (scrollReminder) scrollReminder.classList.toggle('is-hidden', window.scrollY > reminderAt);
    }

    function scheduleProgress() {
        if (waitingForFrame) return;
        waitingForFrame = true;
        requestAnimationFrame(updateProgress);
    }

    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress);
    window.addEventListener('pageshow', scheduleProgress);
    new ResizeObserver(scheduleProgress).observe(document.querySelector('main'));
    updateProgress();
}

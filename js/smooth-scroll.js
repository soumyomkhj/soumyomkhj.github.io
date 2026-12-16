(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = matchMedia('(pointer: coarse)');
    let current = window.scrollY;
    let target = current;
    let lastScrollY = current;
    let rafId = 0;
    let lastTime = 0;
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

    function hasScrollableParent(node, deltaY) {
        for (let el = node; el instanceof Element && el !== document.documentElement; el = el.parentElement) {
            const style = getComputedStyle(el);
            if (!/(auto|scroll)/.test(style.overflowY)) continue;
            if (el.scrollHeight <= el.clientHeight) continue;
            if (deltaY < 0 && el.scrollTop > 0) return true;
            if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
        }
        return false;
    }

    function stop() {
        cancelAnimationFrame(rafId);
        rafId = 0;
        lastTime = 0;
    }

    function step(now) {
        // A browser or script scroll takes over from the pending wheel animation.
        if (window.scrollY !== lastScrollY) {
            stop();
            return;
        }
        const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
        lastTime = now;
        const alpha = 1 - Math.exp(-18 * dt);
        current += (target - current) * alpha;
        const done = Math.abs(target - current) < 0.5;
        window.scrollTo({ top: done ? target : current, behavior: 'instant' });
        lastScrollY = window.scrollY;
        if (done) stop();
        else rafId = requestAnimationFrame(step);
    }

    window.addEventListener('wheel', event => {
        if (reduced.matches || coarse.matches || event.defaultPrevented || !event.cancelable ||
            event.ctrlKey || event.metaKey || event.altKey ||
            Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
            hasScrollableParent(event.target, event.deltaY)) {
            stop();
            return;
        }

        const scrollingElement = document.scrollingElement;
        const max = scrollingElement.scrollHeight - scrollingElement.clientHeight;
        if (max <= 0) return;
        event.preventDefault();

        const delta = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaMode === 2 ? event.deltaY * window.innerHeight : event.deltaY;
        if (window.scrollY !== lastScrollY) stop();
        if (!rafId) {
            current = target = lastScrollY = window.scrollY;
            lastTime = performance.now();
            rafId = requestAnimationFrame(step);
        }
        target = Math.max(0, Math.min(max, target + delta));
    }, { passive: false });

    window.addEventListener('pointerdown', stop, { passive: true });
    window.addEventListener('keydown', event => {
        if (!event.defaultPrevented && scrollKeys.has(event.key)) stop();
    });
    window.addEventListener('click', event => {
        if (event.target instanceof Element && event.target.closest('a[href^="#"]')) stop();
    }, { capture: true });
    window.addEventListener('hashchange', stop);
    reduced.addEventListener('change', stop);
    coarse.addEventListener('change', stop);
})();

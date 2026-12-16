export function mountPersonas(section, signal) {
    const stage = section.querySelector('.persona-stage');
    const viewport = section.querySelector('.persona-viewport');
    const track = section.querySelector('.persona-track');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let distance = 0;

    function update() {
        frame = undefined;
        if (!section.classList.contains('has-persona-scroll')) return;
        viewport.scrollLeft = Math.max(0, Math.min(distance, -section.getBoundingClientRect().top));
    }

    function schedule() {
        if (frame == null) frame = requestAnimationFrame(update);
    }

    function measure() {
        distance = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const pinned = !reduced.matches && distance > 0;
        section.classList.toggle('has-persona-scroll', pinned);
        if (pinned) section.style.setProperty('--persona-length', stage.offsetHeight + distance + 'px');
        else section.style.removeProperty('--persona-length');
        schedule();
    }

    viewport.addEventListener('keydown', event => {
        if (!section.classList.contains('has-persona-scroll')) return;
        const points = [...track.children].map(item => Math.min(distance,
            item.offsetLeft - track.firstElementChild.offsetLeft));
        const current = viewport.scrollLeft;
        let target;
        if (event.key === 'ArrowRight') target = points.find(point => point > current + 1) ?? distance;
        if (event.key === 'ArrowLeft') target = points.findLast(point => point < current - 1) ?? 0;
        if (event.key === 'Home') target = 0;
        if (event.key === 'End') target = distance;
        if (target == null) return;
        event.preventDefault();
        window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top + target, behavior: 'instant' });
    }, { signal });

    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(viewport);
    observer.observe(track);
    const cardObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('nl-persona-in');
            cardObserver.unobserve(entry.target);
        }
    }, { root: viewport, threshold: .2 });
    [...track.children].forEach(card => cardObserver.observe(card));
    window.addEventListener('scroll', schedule, { passive: true, signal });
    reduced.addEventListener('change', measure, { signal });
    signal.addEventListener('abort', () => {
        observer.disconnect();
        cardObserver.disconnect();
        cancelAnimationFrame(frame);
    }, { once: true });
    measure();
}

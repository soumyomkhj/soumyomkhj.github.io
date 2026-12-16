import { node } from './handoff.js';

const svgNS = 'http://www.w3.org/2000/svg';
const idleDelay = 3000;

export function idleSwipeHint(stage, signal) {
    const section = stage.closest('section');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    const source = new URL('../../../../img/nextlevel/demo/swipe-hint.json', import.meta.url);
    const artwork = fetch(source, { signal: controller.signal })
        .then(response => response.ok ? response.json() : null).catch(() => null);
    let visible = false;
    let timer;
    let hint;
    let animation;
    let flexFrame;
    let activity = 0;

    function clear() {
        clearTimeout(timer);
        cancelAnimationFrame(flexFrame);
        animation?.cancel();
        hint?.remove();
        activity++;
    }

    async function show(attempt) {
        const data = await artwork;
        if (!data || attempt !== activity || controller.signal.aborted) return;
        hint = node('div', { class: 'nl-swipe-hint', 'aria-hidden': 'true' });
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', data.viewBox);
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', data.paths[0]);
        svg.append(path);
        hint.append(svg);
        stage.append(hint);
        animation = hint.animate(data.frames, { duration: data.duration, iterations: Infinity });
        const coordinate = /-?\d+(?:\.\d+)?/g;
        const template = data.paths[0].split(coordinate);
        const poses = data.paths.map(shape => shape.match(coordinate).map(Number));

        function flex() {
            const progress = animation.effect.getComputedTiming().progress ?? 0;
            const index = data.frames.findIndex((frame, i) => i > 0 && progress <= frame.offset);
            const start = data.frames[index - 1].offset;
            const span = data.frames[index].offset - start;
            const time = (progress - start) / span;
            const amount = time * time * (3 - 2 * time);
            const shape = poses[index - 1].map((value, i) =>
                template[i] + (value + (poses[index][i] - value) * amount).toFixed(2));
            path.setAttribute('d', shape.join('') + template.at(-1));
            flexFrame = requestAnimationFrame(flex);
        }
        flexFrame = requestAnimationFrame(flex);
    }

    function schedule() {
        clear();
        if (visible && !document.hidden && !reduced.matches && !controller.signal.aborted) {
            const attempt = activity;
            timer = setTimeout(() => show(attempt), idleDelay);
        }
    }

    const observer = new IntersectionObserver(([entry]) => {
        const inView = entry.intersectionRatio >= .3;
        if (visible === inView) return;
        visible = inView;
        schedule();
    }, { threshold: .3 });
    observer.observe(stage.parentElement);
    for (const event of ['pointermove', 'pointerdown', 'touchstart', 'focusin', 'keydown']) {
        section.addEventListener(event, schedule, options);
    }
    window.addEventListener('scroll', schedule, options);
    document.addEventListener('visibilitychange', schedule, options);
    reduced.addEventListener('change', schedule, options);

    function dismiss() {
        clear();
        observer.disconnect();
        controller.abort();
    }
    signal.addEventListener('abort', dismiss, { once: true });
    return dismiss;
}

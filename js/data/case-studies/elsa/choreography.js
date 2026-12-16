import { behavior } from './options.js';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia(behavior.mobile);
const verticalStories = matchMedia(behavior.verticalStories);
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const scenes = new Set();
let requested = false;

function paint() {
    requested = false;
    const y = window.scrollY;
    const height = window.innerHeight;
    const visible = [];
    for (const scene of scenes) {
        const rect = scene.element.getBoundingClientRect();
        if (rect.bottom < -height || rect.top > height * 2) continue;
        visible.push([scene, rect]);
    }
    for (const [scene, rect] of visible) scene.update(rect, height, y);
}

function queue() {
    if (!requested) {
        requested = true;
        requestAnimationFrame(paint);
    }
}

export function scrollScene(element, update) {
    scenes.add({ element, update });
    queue();
}

window.addEventListener('scroll', queue, { passive: true });
window.addEventListener('resize', queue);
reduced.addEventListener('change', queue);
new ResizeObserver(queue).observe(document.querySelector('main'));

export function comparison(element) {
    const view = element.querySelector('.compare-viewport');
    const stage = element.querySelector('.comparison');
    const knob = element.querySelector('[role="slider"]');
    let manual = false;
    let pointer;
    let value = .5;

    function set(next) {
        value = clamp(next);
        view.style.setProperty('--split', percent(value));
        knob.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    }

    const percent = fraction => fraction * 100 + '%';
    const position = event => {
        const rect = view.getBoundingClientRect();
        set((event.clientX - rect.left) / rect.width);
    };
    view.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        manual = true;
        pointer = event.pointerId;
        view.setPointerCapture(pointer);
        knob.focus({ preventScroll: true });
        position(event);
    });
    view.addEventListener('pointermove', event => { if (event.pointerId === pointer) position(event); });
    view.addEventListener('lostpointercapture', () => { pointer = undefined; });
    knob.addEventListener('keydown', event => {
        const step = behavior.sliderKeys[event.key];
        const next = step == null ? { Home: 0, End: 1 }[event.key] : value + step;
        if (next === undefined) return;
        event.preventDefault();
        manual = true;
        set(next);
    });
    scrollScene(element, (rect, height) => {
        if (manual) return;
        if (reduced.matches) { set(.5); return; }
        const travel = Math.max(1, rect.height - stage.offsetHeight);
        const pinTop = parseFloat(getComputedStyle(stage).top) || 0;
        const approach = height * .38;
        const progress = compact.matches
            ? clamp(((height - rect.top) / (height + rect.height) - .22) / .46)
            : clamp((pinTop + approach - rect.top) / (travel + approach));
        set(.78 - .56 * progress);
    });
}

export function tabs(tablist, activate) {
    const items = [...tablist.querySelectorAll('[role="tab"]')];
    function select(index, focus = false) {
        items.forEach((item, position) => {
            const active = position === index;
            item.setAttribute('aria-selected', String(active));
            item.tabIndex = active ? 0 : -1;
        });
        if (focus) items[index].focus();
        activate(index);
    }
    items.forEach((item, index) => {
        item.addEventListener('click', () => select(index));
        item.addEventListener('keydown', event => {
            const next = { ArrowLeft: (index + items.length - 1) % items.length, ArrowRight: (index + 1) % items.length, Home: 0, End: items.length - 1 }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            select(next, true);
        });
    });
    select(0);
    return select;
}

const lerp = (a, b, t) => a + (b - a) * t;
const range = (start, end, value) => clamp((value - start) / Math.max(0.001, end - start));

export function skillSequence(section) {
    if (!section) return;
    const words = [...section.querySelectorAll('[data-skill]')];
    const cards = [...section.querySelectorAll('[data-skill-card]')];
    cards.forEach(card => {
        card.querySelectorAll('[data-draw]').forEach(shape => {
            const len = typeof shape.getTotalLength === 'function' ? Math.ceil(shape.getTotalLength()) : 120;
            shape.style.setProperty('--len', String(len));
        });
    });
    scrollScene(section, (rect, height) => {
        const progress = reduced.matches ? 1 : clamp((height * .66 - rect.top) / (height * .42));
        words.forEach((word, index) => {
            const lit = progress >= index * .18;
            word.classList.toggle('is-lit', lit);
            const card = cards[index];
            if (!card) return;
            const local = reduced.matches ? 1 : clamp((progress - index * .15) / .24);
            card.style.setProperty('--card-o', String(.2 + .8 * local));
            card.style.setProperty('--card-y', `${(1 - local) * 14}px`);
            card.querySelectorAll('[data-draw]').forEach(shape => shape.style.setProperty('--draw', String(local)));
            card.classList.toggle('is-lit', lit);
        });
    });
}

export function wordSequence(section) {
    if (!section) return;
    const words = [...section.querySelectorAll('[data-word]')];
    const labels = [...section.querySelectorAll('[data-label]')];
    const track = section.querySelector('.pivot-track');
    if (track && !track.querySelector('.tick--minor')) {
        for (let i = 0; i < 24; i++) {
            if (i % 6 === 0) continue;
            const tick = document.createElement('span');
            tick.className = 'tick tick--minor';
            tick.style.setProperty('--tick', `${(i / 24) * 100}%`);
            track.prepend(tick);
        }
    }
    scrollScene(section, (rect, height) => {
        const progress = reduced.matches ? 1 : clamp(-rect.top / Math.max(1, rect.height - height));
        section.style.setProperty('--p', String(progress));
        const current = Math.min(3, Math.floor((progress + .04) / .25));
        words.forEach((word, index) => {
            const base = index * .25;
            const enter = index === 0 ? 1 : clamp((progress - (base - .04)) / .04);
            const strike = index === 3 ? 0 : clamp((progress - (base + .08)) / .08);
            const exit = index === 3 ? 0 : clamp((progress - (base + .21)) / .04);
            word.style.setProperty('--go', String(enter * (1 - exit)));
            word.style.setProperty('--gy', `${105 * (1 - enter) - 105 * exit}%`);
            word.style.setProperty('--gk', String(strike));
            word.style.setProperty('--gd', String(1 - .62 * strike));
            const label = labels[index];
            if (label) {
                label.classList.toggle('is-current', index === current);
                label.classList.toggle('is-struck', index < 3 && progress >= base + .16);
            }
        });
    });
}

const dockFrames = {
    voice: { from: { x: 0, y: 0, w: 13.5, h: 100 }, to: { x: 84, y: 9.7, w: 13, h: 80 }, q: 'qv' },
    quizzes: { from: { x: 15, y: 0, w: 15.5, h: 100 }, to: { x: 47.5, y: 9.7, w: 33.5, h: 80 }, q: 'qq' },
    cards: { from: { x: 32, y: 0, w: 14, h: 100 }, to: { x: 3, y: 9.7, w: 41.5, h: 15.5 }, q: 'qc' },
    chat: { from: { x: 47.5, y: 0, w: 52.5, h: 100 }, to: { x: 0, y: 0, w: 100, h: 100 }, q: 'qm' }
};

// Keep the rows in reading order as the chat frame expands around them.
const verticalDockFrames = {
    voice: { from: { x: 0, y: 86, w: 100, h: 14 }, to: { x: 5, y: 82, w: 90, h: 14 }, q: 'qm' },
    quizzes: { from: { x: 0, y: 69, w: 100, h: 14 }, to: { x: 5, y: 52, w: 90, h: 27 }, q: 'qm' },
    cards: { from: { x: 0, y: 52, w: 100, h: 14 }, to: { x: 66, y: 24, w: 29, h: 25 }, q: 'qm' },
    chat: { from: { x: 0, y: 0, w: 100, h: 49 }, to: { x: 0, y: 0, w: 100, h: 100 }, q: 'qm' }
};

export function dockSequence(section) {
    if (!section) return;
    const boxes = Object.fromEntries([...section.querySelectorAll('[data-box]')].map(el => [el.dataset.box, el]));
    const before = section.querySelector('[data-cap="before"]');
    const after = section.querySelector('[data-cap="after"]');
    const bars = section.querySelector('.dock-bars');
    scrollScene(section, (rect, height) => {
        const s = reduced.matches ? 1 : clamp(-rect.top / Math.max(1, rect.height - height));
        const cues = {
            qv: range(.06, .42, s),
            qq: range(.16, .52, s),
            qc: range(.30, .66, s),
            qm: range(.06, .66, s)
        };
        const frames = verticalStories.matches ? verticalDockFrames : dockFrames;
        // Fade the crossing edge while the chat frame passes behind row labels.
        boxes.chat.style.borderBottomColor = verticalStories.matches && cues.qm > 0 && cues.qm < 1
            ? `color-mix(in srgb, var(--accent-primary) ${100 * Math.max(0, 1 - Math.min(cues.qm, 1 - cues.qm) * 14)}%, transparent)`
            : '';
        for (const [key, spec] of Object.entries(frames)) {
            const box = boxes[key];
            if (!box) continue;
            const t = cues[spec.q];
            box.style.left = `${lerp(spec.from.x, spec.to.x, t)}%`;
            box.style.top = `${lerp(spec.from.y, spec.to.y, t)}%`;
            box.style.width = `${lerp(spec.from.w, spec.to.w, t)}%`;
            box.style.height = `${lerp(spec.from.h, spec.to.h, t)}%`;
            if (key !== 'chat') {
                box.style.backgroundColor = `rgba(var(--dock-box-rgb), calc(${t.toFixed(3)} * var(--dock-box-alpha)))`;
            }
        }
        if (bars) {
            bars.style.setProperty('--dock-progress', cues.qm);
            bars.style.opacity = String(1 - .35 * cues.qm);
        }
        const cross = range(.45, .72, s);
        if (before) before.style.opacity = String(1 - cross);
        if (after) after.style.opacity = String(cross);
    });
}

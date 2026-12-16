import { behavior, screens } from './options.js';
import { createPrototype } from './prototype.js';
import { loadFrames } from './figcraft.js';
import { comparison, dockSequence, scrollScene, skillSequence, tabs, wordSequence } from './choreography.js';
import { lessonScenes, matchRoutes } from './stages.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia(behavior.mobile);

// Keep mounted frames and their state when a rotation changes the layout.
for (const { selector, label, choices } of behavior.previews) {
    const group = document.querySelector(selector);
    const panels = [...group.querySelectorAll('.demo-host')];
    const list = document.createElement('div');
    list.className = 'preview-switch';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', label);
    panels.forEach((panel, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = panel.id + '-tab';
        button.textContent = choices[index];
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', panel.id);
        list.append(button);
    });
    group.prepend(list);
    let selected = 0;
    function sync() {
        list.hidden = !mobile.matches;
        panels.forEach((panel, index) => {
            panel.hidden = mobile.matches && selected !== index;
            if (mobile.matches) {
                panel.setAttribute('role', 'tabpanel');
                panel.setAttribute('aria-labelledby', list.children[index].id);
                panel.tabIndex = 0;
            } else {
                panel.removeAttribute('role');
                panel.removeAttribute('aria-labelledby');
                panel.removeAttribute('tabindex');
            }
        });
    }
    tabs(list, index => { selected = index; sync(); });
    mobile.addEventListener('change', sync);
}

// Reserve actual wrapped copy height, including changes after web fonts load.
const measureCopy = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
        target.parentElement.style.setProperty('--copy-height', Math.ceil(contentRect.height) + 'px');
    }
});
document.querySelectorAll('.game-controls, .comparison-controls, .learning > :first-child, .feedback-flow > :first-child')
    .forEach(node => measureCopy.observe(node));

document.querySelectorAll('[data-reveal]').forEach(element => {
    const children = [...element.children];
    scrollScene(element, (rect, height) => {
        const progress = (height * behavior.reveal.start - rect.top) / (height * behavior.reveal.distance);
        children.forEach((child, index) => {
            const position = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, progress - index * behavior.reveal.stagger));
            child.style.opacity = position;
            child.style.transform = `translate3d(0,${(1 - position) * behavior.reveal.offset}px,0)`;
        });
    });
});

const scaleList = document.querySelector('.scale-data');
if (scaleList) {
    const counters = [...scaleList.querySelectorAll('[data-count]')];
    const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        if (reducedMotion.matches) return;
        const start = performance.now();
        const duration = behavior.counterDuration;
        const tick = now => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            for (const el of counters) {
                const target = Number(el.dataset.count);
                el.textContent = String(Math.round(target * eased));
            }
            if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }, { threshold: .35 });
    observer.observe(scaleList);
}

const openMatch = () => loadFrames(screens.hero.frames);
const renderMatch = host => createPrototype(host, {
    ...screens.hero,
    routes: matchRoutes(openMatch)
});
const heroHost = document.querySelector('#hero-game');
const hero = renderMatch(heroHost);
new IntersectionObserver(([entry]) => hero.setActive(entry.isIntersecting)).observe(heroHost);

function nearViewport(element, load) {
    const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        load();
    }, { rootMargin: behavior.lazyMargin });
    observer.observe(element);
}

function mountComparison(selector, before, after) {
    const compare = document.querySelector(selector);
    const compact = matchMedia(behavior.compactComparison);
    const toggle = compare.querySelector('.compare-toggle');
    const notes = compare.querySelector('#comparison-notes');
    function showNotes(visible) {
        toggle.hidden = !compact.matches;
        toggle.setAttribute('aria-expanded', String(visible));
        notes.hidden = !visible;
    }
    toggle.addEventListener('click', () => showNotes(notes.hidden));
    compact.addEventListener('change', () => showNotes(!compact.matches));
    showNotes(!compact.matches);
    comparison(compare);
    nearViewport(compare, () => {
        const [right, left] = compare.querySelectorAll('.compare-pane');
        createPrototype(left, { ...before, controls: false });
        createPrototype(right, { ...after, controls: false });
    });
}

mountComparison('#comparison', screens.before, screens.after);

const feedbackSection = document.querySelector('#feedback-comparison');
const feedbackCompleted = document.querySelector('#feedback-completed');
const feedbackSummary = document.querySelector('#feedback-summary');
if (feedbackSection && feedbackCompleted && feedbackSummary) {
    nearViewport(feedbackSection, () => {
        const mountStatic = (host, { label, start, group }) => {
            const element = document.createElement('div');
            element.className = 'fig-scene is-current';
            host.append(element);
            return createPrototype(element, { label, group, start, routes: {}, controls: false });
        };
        mountStatic(feedbackCompleted, screens.completed);
        const summaryProto = mountStatic(feedbackSummary, screens.summary);
        summaryProto.setActive(false);
        new IntersectionObserver(([entry]) => {
            summaryProto.setActive(entry.isIntersecting);
        }, { threshold: .35 }).observe(feedbackSummary);
    });
}

const picker = document.querySelector('#game-picker');
const storyHost = document.querySelector('#story-game');
const stage = storyHost.closest('.game-stage');
const story = stage.closest('.game-story');
const steps = document.querySelector('#game-steps');
const gameDetail = document.querySelector('#game-detail');
const scenes = [];
let activeGame = -1;
let storyReady = false;
let visible = true;

function selectGame(index) {
    if (index === activeGame) return;
    const previous = scenes[activeGame];
    previous?.prototype?.setActive(false);
    previous?.element.setAttribute('inert', '');
    previous?.element.classList.remove('is-current');
    previous?.step.classList.remove('is-active');
    const scene = scenes[index];
    scene.element.removeAttribute('inert');
    scene.element.classList.add('is-current');
    scene.step.classList.add('is-active');
    scene.prototype ??= scene.key === 'match' ? renderMatch(scene.element) : createPrototype(scene.element, {
        label: scene.title,
        group: scene.group,
        start: scene.start,
        prompt: scene.key,
        routes: scene.routes,
        controls: scene.controls ?? true
    });
    scene.prototype.setActive(visible);
    picker.value = scene.key;
    gameDetail.textContent = scene.detail;
    activeGame = index;
}

for (const game of lessonScenes) {
    picker.add(new Option(game.title, game.key));
    const step = document.createElement('article');
    step.className = 'game-step';
    const summary = game.nextBeat ? `${game.detail} ${game.nextBeat}` : game.detail;
    step.innerHTML = `<div class="story-beat"><h3>${game.title}</h3><p>${summary}</p></div>`;
    steps.append(step);
    const element = document.createElement('div');
    element.className = 'fig-scene';
    element.inert = true;
    storyHost.append(element);
    const scene = { ...game, step, element };
    element.addEventListener('click', () => { scene.engaged = true; }, { capture: true });
    element.addEventListener('keydown', () => { scene.engaged = true; }, { capture: true });
    scenes.push(scene);
}

nearViewport(story, () => {
    storyReady = true;
    selectGame(picker.selectedIndex);
});
picker.addEventListener('change', () => {
    if (storyReady) selectGame(picker.selectedIndex);
});
new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scenes[activeGame]?.prototype?.setActive(visible);
}).observe(stage);

scrollScene(story, (_, height, y) => {
    if (!storyReady || (behavior.mobilePicker && mobile.matches)) return;
    const target = y + height * behavior.sceneThreshold;
    let index = 0;
    for (let i = 1; i < scenes.length; i++) {
        if (scenes[i].step.offsetTop + steps.getBoundingClientRect().top + y <= target) index = i;
    }
    if (index !== activeGame) selectGame(index);
});

const learningHost = document.querySelector('#learning-game');
const learningState = { ...screens.introduction, routes: lessonScenes[screens.introduction.routeIndex].routes };
let learningVisible = false;
nearViewport(learningHost, () => {
    const element = document.createElement('div');
    element.className = 'fig-scene is-current';
    learningHost.append(element);
    learningState.prototype = createPrototype(element, learningState);
    learningState.prototype.setActive(learningVisible);
});
new IntersectionObserver(([entry]) => {
    learningVisible = entry.isIntersecting;
    learningState.prototype?.setActive(learningVisible);
}).observe(learningHost);
skillSequence(document.querySelector('.intro-data'));
wordSequence(document.querySelector('.story-pivot'));
dockSequence(document.querySelector('.dock'));

function mountExample({ selector, start, label, group }) {
    const host = document.querySelector(selector);
    if (!host) return;
    nearViewport(host, () => {
        const element = document.createElement('div');
        element.className = 'fig-scene is-current';
        host.append(element);
        createPrototype(element, { label, group, start, routes: {}, controls: false });
    });
}

screens.examples.forEach(mountExample);

(() => {
    const coarse = matchMedia('(pointer: coarse)');
    const { snap } = behavior;
    if (!behavior.desktopSnap) return;

    let animating = false;
    let lockedUntil = 0;
    let lastDir = 0;

    function hasScrollableParent(node, deltaY) {
        for (let el = node; el && el !== document.documentElement; el = el.parentElement) {
            const style = getComputedStyle(el);
            if (!/(auto|scroll)/.test(style.overflowY)) continue;
            if (el.scrollHeight <= el.clientHeight) continue;
            if (deltaY < 0 && el.scrollTop > 0) return true;
            if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
        }
        return false;
    }

    function getGameStops() {
        return [...steps.querySelectorAll('.game-step')].map(step => Math.round(step.getBoundingClientRect().top + window.scrollY));
    }

    function jumpTo(targetY) {
        const startY = window.scrollY;
        const dist = targetY - startY;
        if (Math.abs(dist) < 2) return;
        animating = true;
        const duration = Math.min(snap.max, Math.max(snap.min, Math.abs(dist) * snap.factor));
        const start = performance.now();
        const ease = t => 1 - Math.pow(1 - t, 3);
        function frame(now) {
            if (mobile.matches || reducedMotion.matches || coarse.matches) {
                animating = false;
                return;
            }
            const t = Math.min(1, (now - start) / duration);
            window.scrollTo({ top: startY + dist * ease(t), behavior: 'instant' });
            if (t < 1) requestAnimationFrame(frame);
            else {
                window.scrollTo({ top: targetY, behavior: 'instant' });
                animating = false;
                window.dispatchEvent(new Event('scroll'));
            }
        }
        requestAnimationFrame(frame);
    }

    window.addEventListener('wheel', event => {
        if (mobile.matches || reducedMotion.matches || coarse.matches) return;
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || Math.abs(event.deltaY) < snap.threshold) return;
        if (hasScrollableParent(event.target, event.deltaY)) return;

        const stops = getGameStops();
        if (!stops.length) return;
        const y = window.scrollY;
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (y < first - snap.margin || y > last + snap.margin) return;

        const dir = event.deltaY > 0 ? 1 : -1;
        const target = dir > 0
            ? stops.find(stop => stop > y + snap.tolerance)
            : [...stops].reverse().find(stop => stop < y - snap.tolerance);
        if (target === undefined) return;

        event.preventDefault();
        const now = performance.now();
        if (animating || (now < lockedUntil && dir === lastDir)) return;
        lastDir = dir;
        lockedUntil = now + snap.lock;
        jumpTo(target);
    }, { passive: false, capture: true });
})();

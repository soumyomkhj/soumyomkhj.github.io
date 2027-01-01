import { frame, loadGroup, node, phone } from './handoff.js';
import { sendDemo } from './send.js';
import { receiveDemo } from './receive.js';
import { onboardingDemo, profileDemo } from './secondary.js';
import { mountPersonas } from './personas.js';
import { mountHero } from './hero.js?v=kudos-chat-10';
import { mountBadgeCluster } from './badge-cluster.js';

const demos = { send: sendDemo, receive: receiveDemo, profile: profileDemo, onboarding: onboardingDemo };

function mountDemo(host, group, signal) {
    const container = node('div', { class: 'nl-demo' });
    const feedback = node('p', { class: 'nl-feedback', role: 'status', tabindex: '-1' });
    const replay = node('button', { type: 'button', 'aria-label': 'Replay', title: 'Replay' });
    replay.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
    const toolbar = node('div', { class: 'fig-toolbar', hidden: '' }, replay);
    host.before(container);
    container.append(host, feedback);
    const stage = phone(host, { w: 360, h: 720 }, signal);
    if (host.dataset.demo !== 'profile') host.append(toolbar);
    const ui = { replay, start() { toolbar.hidden = false; }, report(message, focus = false) {
        feedback.textContent = message;
        if (focus) feedback.focus({ preventScroll: true });
    } };
    demos[host.dataset.demo](stage, group, ui, signal);
}

export function enhance(main) {
    const controller = new AbortController();
    const { signal } = controller;
    const hero = main.querySelector('#hero');
    if (hero) mountHero(hero, signal).catch(console.warn);
    const audiences = main.querySelector('#audiences');
    if (audiences) mountPersonas(audiences, signal);
    mountScrollChoreography(main, signal);
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) activate(entry.target);
    }, { rootMargin: '450px 0px' });

    const mounts = new Map();
    function activate(host) {
        if (mounts.has(host)) return mounts.get(host);
        observer.unobserve(host);
        const pending = loadGroup(host.dataset.group).then(group => {
            if (signal.aborted || !host.isConnected) return;
            if (host.dataset.demo) {
                mountDemo(host, group, signal);
            } else if (host.dataset.motion === 'badge-cluster') {
                mountBadgeCluster(host, group, signal);
            } else {
                const { art, source } = frame(group, host.dataset.frame);
                art.setAttribute('aria-hidden', 'true');
                phone(host, source, signal).append(art);
            }
        }).catch(error => {
            console.error(error);
            host.replaceChildren(node('p', { class: 'nl-load-error' }, 'This NextLevel example could not load.'));
        });
        mounts.set(host, pending);
        return pending;
    }

    for (const host of main.querySelectorAll('.nl-host')) {
        if (host.closest('#hero') || ['send', 'receive'].includes(host.dataset.demo)) activate(host);
        else observer.observe(host);
    }
    for (const link of main.querySelectorAll('.nl-demo-link')) {
        link.addEventListener('click', () => {
            const host = document.getElementById(link.hash.slice(1));
            if (host) activate(host).then(() => host.focus({ preventScroll: true }));
        }, { signal });
    }

    function cleanup() {
        observer.disconnect();
        controller.abort();
        mounts.clear();
    }
    window.addEventListener('pagehide', event => {
        if (!event.persisted) cleanup();
    }, { signal });
    return cleanup;
}

function mountScrollChoreography(main, signal) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const targets = [...main.querySelectorAll('.section:not(.hero)')].flatMap(section => {
        const candidates = section.querySelectorAll(':scope > .copy, :scope > .views, :scope > .numbers, :scope > .notes, :scope > .split, :scope > .evidence, :scope > .nl-editorial-art');
        return [...candidates].flatMap(block => {
            const items = block.matches('.views, .numbers, .notes')
                ? [...block.children]
                : [block];
            return items.map((item, index) => {
                item.classList.add('nl-scroll-reveal');
                item.style.setProperty('--nl-reveal-delay', Math.min(index * 85, 340) + 'ms');
                return item;
            });
        });
    });
    if (!targets.length) return;

    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('nl-scroll-reveal-in');
            observer.unobserve(entry.target);
        }
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    targets.forEach(target => observer.observe(target));
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

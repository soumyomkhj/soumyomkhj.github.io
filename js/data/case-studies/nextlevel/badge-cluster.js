import { frame, phone } from './handoff.js';

// These are the individual source layers in App Kudos Handoff node 10762.
// Animate the badge artwork and labels separately; never move the badge cards as a whole.
const entrances = [
    { parts: [10866, 10868, 10879, 10881] },
    { parts: [10977, 10986, 11024, 11013] },
    { parts: [10772, 10775, 10797, 10799, 10800] },
    { parts: [10833, 10839, 10842, 10845, 10849, 10838] },
    { parts: [11097, 11103, 11106, 11109, 11096] },
    { parts: [11049, 11051, 11074, 11076, 11080] },
    { parts: [10948, 10954, 10959, 10963, 10945] },
    { parts: [10884, 10905, 10885, 10906, 10886, 10907, 10908, 10924] }
];

export function mountBadgeCluster(host, group, signal) {
    const stage = phone(host, { w: 360, h: 360 }, signal);
    const { art, layers } = frame(group, 10762);
    art.setAttribute('aria-hidden', 'true');
    art.classList.add('nl-badge-art');
    stage.append(art);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const introAnimations = [];
    const idleAnimations = [];
    let visible = false;
    let introStarted = false;
    let introFinished = false;

    function animateIntro() {
        introStarted = true;
        entrances.forEach(({ parts }, badgeIndex) => {
            parts.forEach((id, partIndex) => {
                const layer = layers.get(id);
                if (!layer) return;
                const opacity = Number.parseFloat(getComputedStyle(layer).opacity) || 1;
                const isLabel = layer.classList.contains('nl-text');
                const animation = layer.animate([
                    { opacity: 0, translate: `0 ${isLabel ? 7 : 4}px` },
                    { opacity, translate: '0 0' }
                ], {
                    duration: isLabel ? 540 : 470,
                    delay: badgeIndex * 115 + partIndex * 58,
                    easing: 'cubic-bezier(.2,.72,.28,1)',
                    fill: 'both'
                });
                introAnimations.push(animation);
            });
        });
        Promise.allSettled(introAnimations.map(animation => animation.finished)).then(() => {
            introFinished = true;
            syncMotion();
        });
    }

    function idle(id, keyframes, duration, delay = 0) {
        const layer = layers.get(id);
        if (!layer) return;
        idleAnimations.push(layer.animate(keyframes, {
            duration, delay, iterations: Infinity, easing: 'ease-in-out'
        }));
    }

    function startIdleMotion() {
        // The familiar badge symbols move in ways that echo their meaning.
        // Paired shapes stay in sync where the FigCraft artwork uses an outline and fill layer.
        [[10852, 10866], [11049, 11074], [11051, 11076],
            [10884, 10905], [10885, 10906], [10886, 10907]].forEach((pair, index) => {
            pair.forEach(id => idle(id, [
                { translate: '0 0' }, { translate: `0 ${index < 2 ? -1.2 : -1}px` }, { translate: '0 0' }
            ], index < 2 ? 4800 : 4300, index * 130));
        });

        // Balance Beacon gently rocks on its two hands; its heart is the visual center.
        idle(10995, [{ translate: '0 0' }, { translate: '0 -1px' }, { translate: '0 0' }], 5200);
        idle(11004, [{ translate: '0 -1px' }, { translate: '0 0' }, { translate: '0 -1px' }], 5200);
        idle(11024, [{ opacity: 1 }, { opacity: .78 }, { opacity: 1 }], 3000, 250);

        // Small glows and glints belong to the bulb, chart and badge stars, not their frames.
        [10833, 11097].forEach((id, index) => idle(id,
            [{ opacity: 1, scale: '1' }, { opacity: .82, scale: '1.035' }, { opacity: 1, scale: '1' }],
            3600, index * 500));
        [10838, 10881, 10799, 10800, 10925, 10926, 10927, 10971, 10972,
            10973, 11081, 11082, 11083, 11102].forEach((id, index) => idle(id,
            [{ opacity: .72 }, { opacity: 1 }, { opacity: .72 }], 2800 + (index % 4) * 430, index * 170));

        // The idea bulb rays and wellness petals breathe independently.
        [10839, 10842, 10845].forEach((id, index) => idle(id,
            [{ opacity: .72 }, { opacity: 1 }, { opacity: .72 }], 3400, index * 360));
        [10948, 10954, 10959, 10963].forEach((id, index) => idle(id,
            [{ opacity: .88 }, { opacity: 1 }, { opacity: .88 }], 4400, index * 300));

        // The handshake closes slightly, and the sand shifts within the hourglass.
        idle(10775, [{ translate: '0 0' }, { translate: '1px 0' }, { translate: '0 0' }], 4700, 280);
        idle(10875, [{ translate: '0 0' }, { translate: '0 -.8px' }, { translate: '0 0' }], 5600, 400);
    }

    function syncMotion() {
        if (reduced.matches) {
            [...introAnimations, ...idleAnimations].forEach(animation => animation.cancel());
            introAnimations.length = 0;
            idleAnimations.length = 0;
            introStarted = true;
            introFinished = true;
            return;
        }
        const active = visible && !document.hidden && !reduced.matches;
        if (!active) {
            [...introAnimations, ...idleAnimations].forEach(animation => animation.pause());
            return;
        }
        if (!introStarted) animateIntro();
        else [...introAnimations, ...idleAnimations].forEach(animation => animation.play());
        if (introFinished && !idleAnimations.length) startIdleMotion();
    }

    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncMotion();
    }, { threshold: .2 });
    observer.observe(host);
    document.addEventListener('visibilitychange', syncMotion, { signal });
    reduced.addEventListener('change', syncMotion, { signal });
    signal.addEventListener('abort', () => {
        observer.disconnect();
        [...introAnimations, ...idleAnimations].forEach(animation => animation.cancel());
    }, { once: true });
}

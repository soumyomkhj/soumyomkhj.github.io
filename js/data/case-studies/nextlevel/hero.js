import { node, phone, loadGroup, frame } from './handoff.js';

const canvas = { w: 2074, h: 1268 };
const spacing = 888;
const screenHeight = 854.4;
const driftSpeed = 14;
const diagonal = Math.SQRT1_2;
const screenAssets = new URL('../../../../img/nextlevel/demo/hero/', import.meta.url);

// The staggered starting positions match the portfolio composition.
const lanes = [
    { x: 589, y: 61, direction: -1, screens: [7825, 6809, 5525, 113520] },
    { x: 1204, y: 107, direction: 1, screens: [74637, 134657, 142799, 113520] },
    { x: 1853, y: 107, direction: -1, screens: [155433, 8655, 10134, 5525] },
];

export async function mountHero(hero, signal) {
    const stickerScreens = await loadGroup('sticker-screens', 'chat-7');
    if (signal.aborted) return;
    const spotlight = hero.querySelector('.spotlight');
    const stage = phone(spotlight, canvas, signal);
    stage.setAttribute('aria-hidden', 'true');

    const tracks = lanes.map(({ x, y, direction, screens }) => {
        const track = node('div', { class: 'hero-lane' });
        track.style.transform = `translate(${x}px, ${y}px) rotate(45deg)`;
        const tiles = screens.map((id, index) => {
            // Each handoff screen moves as one surface, including its text.
            let tile;
            // Use the original 2x Kudos exports so tiny pupils survive diagonal scaling.
            const kudosPortrait = id === 6809 || id === 8655;
            if (!kudosPortrait && stickerScreens.frames[id]) {
                tile = node('div', { class: 'hero-brick', 'data-screen': id });
                const { art } = frame(stickerScreens, id);
                art.style.transform = 'scale(1.1866666667)';
                art.style.transformOrigin = '0 0';
                art.style.overflow = 'hidden';
                for (const layer of [art, ...art.querySelectorAll('.nl-layer')]) {
                    Object.assign(layer.style, { position: 'absolute', top: '0', left: '0', transformOrigin: '0 0', boxSizing: 'border-box' });
                }
                art.querySelectorAll('.nl-mask').forEach(mask => Object.assign(mask.style, { position: 'absolute', inset: '0' }));
                art.querySelectorAll('.nl-text').forEach(text => { text.style.whiteSpace = 'pre-wrap'; });
                // Replace the oversized grain and grid layers behind Tanvi's profile.
                const backdrop = art.querySelector('[data-layer="155439"]');
                if (backdrop) {
                    backdrop.replaceChildren();
                    backdrop.style.background = 'radial-gradient(ellipse at 54% 18%, #995434, transparent 50%), linear-gradient(155deg, #51352e, #19252c 74%)';
                }
                // Keep the uppercase CTA centered when fallback fonts exceed the design width.
                const profile = art.querySelector('[data-layer="155766"]');
                if (profile) Object.assign(profile.style, {
                    whiteSpace: 'nowrap', textAlign: 'center', width: '126px',
                    marginLeft: '-19.5px', fontSize: '11px'
                });
                tile.append(art);
            } else tile = node('img', {
                class: 'hero-brick', 'data-screen': id, alt: '', decoding: 'async',
                width: 720, height: 1440, fetchpriority: index === 0 ? 'high' : 'auto',
                src: new URL(id + '.webp', screenAssets).href
            });
            track.append(tile);
            return tile;
        });
        stage.append(track);
        // Recycle a tile beyond both edges of the masked area.
        const center = (x - canvas.w / 2 + canvas.h / 2 - y) * diagonal;
        const period = screens.length * spacing;
        const start = center - (screenHeight + period) / 2;
        return { direction, tiles, period, start };
    });

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let animation = 0;
    let previous = null;
    let travel = 0;
    let hovered = false;
    let speed = driftSpeed;

    function draw(distance) {
        for (const { direction, tiles, period, start } of tracks) {
            tiles.forEach((tile, index) => {
                const position = index * spacing + direction * distance - start;
                const wrapped = ((position % period) + period) % period + start;
                tile.style.transform = `translate3d(0, ${wrapped}px, 0)`;
            });
        }
    }

    function tick(time) {
        animation = 0;
        const elapsed = previous === null ? 0 : Math.min(time - previous, 50);
        const target = hovered ? 0 : driftSpeed;
        speed += (target - speed) * (1 - Math.exp(-elapsed / 85));
        if (Math.abs(target - speed) < .03) speed = target;
        travel += elapsed * speed / 1000;
        previous = time;
        draw(travel);
        if (speed || !hovered) animation = requestAnimationFrame(tick);
        else previous = null;
    }

    function startMotion() {
        if (!animation && visible && !document.hidden && !reduced.matches && (speed || !hovered)) {
            animation = requestAnimationFrame(tick);
        }
    }

    function updateMotion() {
        cancelAnimationFrame(animation);
        animation = 0;
        previous = null;
        speed = hovered ? 0 : driftSpeed;
        if (reduced.matches) {
            travel = 0;
            draw(travel);
        }
        startMotion();
    }

    draw(0);
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateMotion();
    });
    observer.observe(hero);
    signal.addEventListener('abort', () => {
        observer.disconnect();
        cancelAnimationFrame(animation);
    }, { once: true });
    reduced.addEventListener('change', updateMotion, { signal });
    document.addEventListener('visibilitychange', updateMotion, { signal });
    spotlight.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'touch') hovered = true;
    }, { signal });
    spotlight.addEventListener('pointerleave', () => {
        hovered = false;
        startMotion();
    }, { signal });
}

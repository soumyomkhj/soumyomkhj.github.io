import { frame, node } from './handoff.js';
import { idleSwipeHint } from './swipe-hint.js';

const control = (action, label) => ({ action, label });
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const leftLimit = -137;
const shareStart = 51.57;
const shareLimit = 127.43;
const commitDistance = 62;
// Match the distinct cards in the receiver stack around 142799, keeping their authored artwork and copy.
const deck = [
    { layer: 134213, sticker: 134229, copy: 134279, title: 'Trend Tracker' },
    { layer: 134777, sticker: 134793, copy: 134818, title: 'Constant Chatterbox' },
    { layer: 134660, sticker: 134676, copy: 134721, title: 'Absolute Bar-Raiser' },
    { layer: 134524, sticker: 134540, copy: 134604, title: 'Multi-Skilled Ninja' },
    { layer: 141463, sticker: 141479, copy: 141521, title: 'Idea Igniter' }
];

function pose(offset) {
    // Reference transforms from Handoff 135277, 136088 and 135670, relative to the resting card.
    const early = offset >= 0 && offset <= shareStart;
    const fraction = Math.min(1, Math.abs(offset) / (offset < 0 ? -leftLimit : shareLimit));
    const progress = early ? offset / shareStart : Math.max(0, (offset - shareStart) / (shareLimit - shareStart));
    const angle = offset < 0 ? -15 * fraction : early ? 6.55 * progress : 6.55 + 8.45 * Math.min(1, progress);
    const rise = offset < 0 ? 34.89 * fraction : early ? -19.01 * progress : -19.01 - 30.99 * Math.min(1, progress);
    const blue = offset > 0 ? (early ? 2 / 3 * progress : 2 / 3 + Math.min(1, progress) / 3) : 0;
    const reveal = Math.min(1, Math.max(0, -offset / 360));
    return {
        transform: `translate(${16 + offset}px,${80 + rise}px) rotate(${angle}deg)`,
        blue, back: Math.min(1, Math.max(0, -offset / 36)),
        backTransform: `translate(${40.3 - 24.3 * reveal}px,${171.8 - 91.8 * reveal}px) scale(${.852 + .148 * reveal})`
    };
}

export function receiveDemo(stage, group, ui, signal) {
    let view;
    let card;
    let backCard;
    let blue;
    let resetButton;
    let preview;
    let origin;
    let pointer;
    let offset = 0;
    let transition;
    let index = 0;
    let started = false;
    const dismissHint = idleSwipeHint(stage, signal);

    function engage() {
        started = true;
        resetButton.hidden = false;
        dismissHint();
        ui.start();
    }

    function render() {
        const { art, layers } = frame(group, 134210, {
            134314: control('dismiss', 'Reset received card'),
            134296: control('share', 'Preview LinkedIn post'),
            134323: control('share', 'Preview card artwork')
        });
        view = art;
        resetButton = layers.get(134314);
        resetButton.hidden = !started;
        const { title } = deck[index];
        const position = `${index + 1} / ${deck.length} Kudos`;
        layers.get(134319).textContent = position;
        layers.get(134322).style.width = (30 + 202 * index / (deck.length - 1)) + 'px';
        const firstCard = layers.get(134213);
        const sheet = firstCard.parentElement;
        sheet.insertBefore(layers.get(134331), firstCard);
        sheet.insertBefore(layers.get(134330), firstCard);
        firstCard.remove();

        card = index === 0 ? firstCard : frame(group, deck[index].layer).art;
        card.classList.add('nl-card');
        if (index === 0) card.classList.add('nl-card-trend');
        card.tabIndex = 0;
        card.setAttribute('role', 'group');
        card.setAttribute('aria-label', `${title} from Garima Dhar to Anil. ${position}`);
        card.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Escape');
        const next = deck[index + 1];
        backCard = next ? frame(group, next.layer).art : node('div');
        backCard.classList.add('nl-layer', 'nl-swipe-back');
        backCard.setAttribute('aria-hidden', 'true');
        art.append(backCard, card);

        blue = frame(group, 136156).art;
        blue.classList.add('nl-swipe-tint');
        blue.setAttribute('aria-hidden', 'true');
        card.append(blue);
        const shareMark = layers.get(134297);
        shareMark.replaceChildren('in');
        shareMark.classList.add('nl-linkedin-mark');
        shareMark.setAttribute('aria-hidden', 'true');
        setOffset(0);
        stage.replaceChildren(art);
    }

    function setOffset(value) {
        offset = value;
        const position = pose(value);
        card.style.transform = position.transform;
        blue.style.opacity = position.blue;
        backCard.style.opacity = position.back;
        backCard.style.transform = position.backTransform;
    }

    function cancelTransition() {
        const canceled = transition;
        transition = null;
        canceled?.animations.forEach(animation => animation.cancel());
    }

    async function settle(destination, { duration = 260, committed = false } = {}) {
        const start = pose(offset);
        setOffset(destination);
        const end = pose(destination);
        if (start.transform === end.transform || reduced.matches) return true;
        const timing = { duration, easing: 'cubic-bezier(.22,.65,.32,1)' };
        const animations = [
            card.animate([{ transform: start.transform }, { transform: end.transform }], timing),
            blue.animate([{ opacity: start.blue }, { opacity: end.blue }], timing),
            backCard.animate([{ opacity: start.back, transform: start.backTransform },
                { opacity: end.back, transform: end.backTransform }], timing)
        ];
        const active = { animations, committed };
        transition = active;
        const finished = await animations[0].finished.then(() => true, () => false);
        if (transition !== active) return false;
        transition = null;
        return finished;
    }

    function showPreview(trigger) {
        if (preview) return;
        engage();
        cancelTransition();
        origin = trigger;
        setOffset(0);
        const { art, layers } = frame(group, 193785);
        preview = art;
        art.setAttribute('role', 'region');
        art.setAttribute('aria-label', 'LinkedIn post preview');
        layers.get(193787).hidden = true;
        layers.get(193867).hidden = true;
        const artwork = layers.get(193791);
        const active = deck[index];
        if (index > 0) {
            const source = frame(group, active.layer).layers;
            const sticker = source.get(active.sticker);
            const copy = source.get(active.copy);
            sticker.style.transform = 'translate(33px,16px) scale(.891667)';
            layers.get(193810).replaceWith(sticker);
            layers.get(193861).textContent = copy.textContent;
        }
        artwork.style.transform = 'translate(32px,63px) scale(.94)';
        const post = node('article', { class: 'nl-post' },
            node('header', {}, node('span', { class: 'nl-linkedin-mark', 'aria-hidden': 'true' }, 'in'),
                node('div', {}, node('strong', {}, 'Anil'), node('span', {}, active.title + ' Kudos'))),
            artwork);
        const back = node('button', { type: 'button', class: 'nl-layer nl-control nl-post-back',
            'aria-label': 'Back to Kudos card', 'data-action': 'close-preview' });
        back.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>';
        art.append(back, node('h3', { class: 'nl-post-title' }, 'LinkedIn post preview'), post);
        view.hidden = true;
        stage.append(art);
        back.focus({ preventScroll: true });
    }

    function closePreview() {
        preview?.remove();
        preview = null;
        view.hidden = false;
        origin?.focus({ preventScroll: true });
        origin = null;
    }

    async function swipe(direction) {
        engage();
        if (direction < 0) {
            if (index === deck.length - 1) {
                await settle(0);
            } else if (await settle(-360, { duration: 300, committed: true })) {
                index++;
                render();
                card.focus({ preventScroll: true });
            }
        } else if (await settle(390, { duration: 300, committed: true })) {
            showPreview(card);
        }
    }

    function reset() {
        const id = pointer?.id;
        pointer = null;
        if (id != null && stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
        cancelTransition();
        if (preview) closePreview();
        index = 0;
        render();
        card.focus({ preventScroll: true });
    }

    stage.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        const action = button?.dataset.action;
        if (action === 'dismiss') { engage(); reset(); }
        if (action === 'share') showPreview(button);
        if (action === 'close-preview') closePreview();
    }, { signal });
    stage.addEventListener('keydown', event => {
        if (event.key === 'Escape' && preview) {
            closePreview();
            return;
        }
        if (event.target !== card || event.repeat || transition) return;
        if (event.key === 'Escape' && offset) settle(0);
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        swipe(event.key === 'ArrowRight' ? 1 : -1);
    }, { signal });

    stage.addEventListener('pointerdown', event => {
        if (pointer || transition?.committed || preview ||
            !card.contains(event.target) || event.button !== 0) return;
        const destination = offset;
        if (transition) {
            const visibleOffset = new DOMMatrixReadOnly(getComputedStyle(card).transform).m41 - 16;
            cancelTransition();
            setOffset(visibleOffset);
        }
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, destination, start: offset,
            scale: stage.getBoundingClientRect().width / 360 };
    }, { signal });

    stage.addEventListener('pointermove', event => {
        if (pointer?.id !== event.pointerId) return;
        const x = event.clientX - pointer.x;
        const y = event.clientY - pointer.y;
        if (!pointer.mode && Math.hypot(x, y) > 8) {
            pointer.mode = Math.abs(x) > Math.abs(y) ? 'drag' : 'scroll';
            if (pointer.mode === 'drag') {
                engage();
                card.focus({ preventScroll: true });
                stage.setPointerCapture(event.pointerId);
            }
        }
        if (pointer.mode !== 'drag') return;
        pointer.dx = x / pointer.scale;
        const limit = index < deck.length - 1 ? leftLimit : -16;
        setOffset(Math.max(limit, Math.min(shareLimit, pointer.start + pointer.dx)));
    }, { signal });

    function finishPointer(event) {
        if (pointer?.id !== event.pointerId) return;
        if (event.type === 'lostpointercapture' && event.target !== stage) return;
        const { dx, mode, destination } = pointer;
        pointer = null;
        if (mode === 'drag' && event.type === 'pointerup' && Math.abs(dx) >= commitDistance) {
            swipe(Math.sign(dx));
        } else if (mode === 'drag' || offset !== destination) {
            settle(destination);
        }
    }

    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        stage.addEventListener(event, finishPointer, { signal });
    }
    stage.addEventListener('pointerleave', event => {
        if (pointer && !stage.hasPointerCapture(pointer.id)) finishPointer(event);
    }, { signal });

    ui.replay.addEventListener('click', reset, { signal });
    signal.addEventListener('abort', cancelTransition, { once: true });
    render();
}

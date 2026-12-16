import { frame } from './handoff.js';
import { loadLottie } from '../lottie.js';
import { tapHintPath } from '../elsa/options.js';

const themes = [
    [63974, 'Rosé'], [64269, 'Mauve'], [64560, 'Velvet'], [64852, 'Azure'], [65143, 'Mint'],
    [65434, 'Emerald'], [65726, 'Gold'], [66017, 'Amber'], [66308, 'Ruby'], [66600, 'Noir']
];
const profileStickers = [37388, 37452, 37503, 37543, 37592, 37643];
const action = (type, label) => ({ action: type, label });

export function profileDemo(stage, group, _ui, signal) {
    const swatches = Object.fromEntries(themes.map(([id, name]) => [id, action('theme-' + id, name)]));
    const profile = frame(group, 36937, {
        37286: action('options', 'Profile options'),
        37252: action('looking', 'Actively looking')
    });
    const menu = frame(group, 40504, { 40505: action('picker', 'Change theme') });
    const picker = frame(group, 63959, swatches);
    const header = profile.layers.get(36938);
    header.append(frame(group, 21010).layers.get(21012));
    const launch = profile.layers.get(37286);
    const menuItem = menu.layers.get(40505);
    const track = profile.layers.get(37254);
    const knob = profile.layers.get(37255);
    const check = profile.layers.get(37257);
    const knobPosition = knob.style.transform;
    const toggle = profile.layers.get(37252);
    const body = profile.layers.get(37300);
    const badgeScroll = document.createElement('div');
    badgeScroll.className = 'nl-profile-scroll';
    badgeScroll.setAttribute('role', 'region');
    badgeScroll.setAttribute('aria-label', 'Profile details and Kudos');
    badgeScroll.tabIndex = 0;
    body.replaceWith(badgeScroll);
    badgeScroll.append(body);
    body.style.transform = 'none';
    // End the scroll area after the second Kudos row.
    body.style.height = '498px';
    body.style.overflow = 'hidden';
    for (const id of profileStickers) {
        const sticker = profile.layers.get(id);
        const artwork = document.createElement('div');
        artwork.className = 'nl-profile-sticker-art';
        artwork.append(...sticker.children);
        sticker.append(artwork);
        sticker.style.overflow = 'visible';
    }
    menu.art.style.cssText += ';transform:translate(161px,84px);height:40px';
    menu.art.setAttribute('aria-label', 'Profile options');
    for (const child of [...menu.art.children]) if (child !== menuItem) child.remove();
    let selected = themes[0][0];
    let panel = '';
    let looking = true;
    let visible = false;
    let guided = false;
    let interacted = false;
    let badgesRevealed = false;
    const badgeAnimations = [];
    let timer;
    let animation;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const hint = document.createElement('div');
    hint.className = 'nl-theme-tap-hint';
    hint.setAttribute('aria-hidden', 'true');

    function updateHint() {
        if (!visible || panel !== 'picker') {
            animation?.destroy();
            animation = undefined;
            hint.remove();
            return;
        }
        if (hint.isConnected) return;
        stage.append(hint);
        loadLottie().then(player => {
            if (!hint.isConnected || animation || signal.aborted) return;
            animation = player.loadAnimation({
                container: hint, renderer: 'svg', loop: true,
                autoplay: !reduced.matches, path: tapHintPath
            });
        }).catch(() => {});
    }

    function render(focus = true) {
        header.style.backgroundImage = picker.layers.get(selected).style.backgroundImage;
        const color = header.style.backgroundImage.match(/rgba?\([^)]+\)/)?.[0] || '#3d89f8';
        track.style.backgroundImage = looking ? header.style.backgroundImage : 'linear-gradient(#606b79,#606b79)';
        knob.style.transform = looking ? knobPosition : 'translate(2px,2px)';
        check.hidden = !looking;
        for (const path of check.querySelectorAll('path[stroke]')) path.setAttribute('stroke', color);
        toggle.setAttribute('aria-pressed', String(looking));
        launch.setAttribute('aria-expanded', String(!!panel));
        const profileName = themes.find(([id]) => id === selected)[1];
        profile.art.setAttribute('aria-label', `Kanwal Ghoshal, ${profileName} theme`);
        profile.art.setAttribute('role', 'group');
        profile.art.inert = panel === 'picker';
        if (profile.art.parentNode !== stage) stage.append(profile.art);
        if (panel !== 'menu') menu.art.remove();
        if (panel !== 'picker') picker.art.remove();
        if (panel === 'menu') {
            stage.append(menu.art);
            if (focus) menuItem.focus({ preventScroll: true });
        }
        if (panel === 'picker') {
            for (const [id] of themes) {
                const tile = picker.layers.get(id);
                tile.classList.toggle('nl-current-theme', id === selected);
                tile.style.boxShadow = '';
                tile.setAttribute('aria-current', id === selected ? 'true' : 'false');
            }
            stage.append(picker.art);
            if (focus) picker.layers.get(selected).focus({ preventScroll: true });
        }
        updateHint();
    }

    function step() {
        if (!visible || guided || interacted) return;
        if (reduced.matches || panel === 'menu') {
            guided = true;
            panel = 'picker';
            render(false);
            return;
        }
        panel = 'menu';
        render(false);
        timer = setTimeout(() => tap(menuItem), 850);
    }

    function tap(button) {
        if (!button || reduced.matches) {
            step();
            return;
        }
        button.classList.add('nl-profile-auto-tap');
        timer = setTimeout(() => {
            button.classList.remove('nl-profile-auto-tap');
            step();
        }, 270);
    }

    function revealBadges() {
        if (badgesRevealed || reduced.matches) return;
        badgesRevealed = true;
        profileStickers.forEach((id, index) => {
            const artwork = profile.layers.get(id)?.querySelector('.nl-profile-sticker-art');
            if (!artwork) return;
            const animation = artwork.animate([
                { opacity: 0, translate: '0 14px', scale: '.88' },
                { opacity: 1, translate: '0 0', scale: '1' }
            ], {
                duration: 560,
                delay: index * 105,
                easing: 'cubic-bezier(.2,.72,.28,1)',
                fill: 'both'
            });
            badgeAnimations.push(animation);
        });
    }

    function cancelGuide() {
        clearTimeout(timer);
        launch.classList.remove('nl-profile-auto-tap');
        menuItem.classList.remove('nl-profile-auto-tap');
    }

    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .3;
        cancelGuide();
        if (visible) revealBadges();
        if (visible && !guided && !interacted) {
            timer = setTimeout(() => tap(panel === 'menu' ? menuItem : launch), 600);
        }
        updateHint();
    }, { threshold: .3 });
    observer.observe(stage.parentElement);
    signal.addEventListener('abort', () => {
        observer.disconnect();
        cancelGuide();
        badgeAnimations.forEach(animation => animation.cancel());
        visible = false;
        updateHint();
    }, { once: true });

    function dismiss() {
        panel = '';
        render();
        launch.focus({ preventScroll: true });
    }
    stage.addEventListener('keydown', event => {
        if (event.key === 'Escape' && panel) dismiss();
    }, { signal });
    stage.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        const type = button?.dataset.action;
        if (button || panel) {
            interacted = true;
            cancelGuide();
        }
        if (type === 'options') {
            if (panel === 'menu') dismiss();
            else {
                panel = 'menu';
                render();
            }
        } else if (type === 'picker') {
            panel = 'picker';
            render();
        } else if (type === 'looking') {
            looking = !looking;
            render();
            toggle.focus({ preventScroll: true });
        } else if (type?.startsWith('theme-')) {
            selected = Number(type.slice(6));
            dismiss();
        } else if (panel === 'menu' || (panel === 'picker' && event.target === picker.art)) {
            dismiss();
        }
    }, { signal });
    stage.addEventListener('focusin', () => {
        interacted = true;
        cancelGuide();
    }, { signal });
    badgeScroll.addEventListener('scroll', () => {
        interacted = true;
        cancelGuide();
    }, { signal });
    render();
}

export function onboardingDemo(stage, group, ui, signal) {
    let notifications = false;
    let choiceMade = false;
    const first = { 7872: action('sync', 'Sync contacts'), 7936: action('skip', 'Skip contact sync') };
    const second = { 7815: action('notify', 'Notify me when they do'), 7615: action('skip-notify', 'Skip notifications') };

    function render() {
        const { art, layers } = frame(group, notifications ? 7589 : 7825, choiceMade ? {} : notifications ? second : first);
        if (notifications) {
            layers.get(7715).classList.add('nl-onboard-glow');
            layers.get(7716).hidden = true;
        }
        stage.replaceChildren(art);
    }
    stage.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        if (!button || choiceMade) return;
        ui.start();
        const type = button.dataset.action;
        if (notifications) {
            choiceMade = true;
            render();
            ui.report(type === 'notify' ? 'Notification choice saved for this demo.' : 'Notification preview skipped.', true);
            return;
        }
        notifications = true;
        render();
        ui.report(type === 'sync' ? 'Contact preview complete. Five Kudos are waiting.' : 'Contact sync skipped.');
        stage.querySelector('[data-action="notify"]').focus({ preventScroll: true });
    }, { signal });
    ui.replay.addEventListener('click', () => {
        notifications = choiceMade = false;
        render();
        ui.report('');
        stage.querySelector('[data-action="sync"]').focus({ preventScroll: true });
    }, { signal });
    render();
}

import { sparklePath, confettiPath, summaryConfettiPath, ftueAnimations, tapHintPath, screens } from './options.js';
import { loadLottie } from '../lottie.js';
import { frameMarkup, loadFrames } from './figcraft.js';
import { cue, observeAudio, setSpeechActive } from './audio.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const easing = { easeOut: 'ease-out', easeIn: 'ease-in', easeInOut: 'ease-in-out', gentle: 'cubic-bezier(.22,.8,.26,1)', linear: 'linear' };
const text = node => node.s?.trim() || node.k?.map(text).find(Boolean);
export function createPrototype(host, { label, group, start, prompt, routes = {}, controls = true }) {
    const shell = document.createElement('div');
    shell.className = 'fig-phone';
    shell.setAttribute('role', 'group');
    shell.setAttribute('aria-label', label);
    shell.innerHTML = '<div class="fig-viewport"><div class="fig-stage"></div></div>';
    const viewport = shell.querySelector('.fig-viewport');
    const stage = shell.querySelector('.fig-stage');
    const status = document.createElement('p');
    status.className = 'fig-status';
    status.setAttribute('role', 'status');
    shell.append(status);
    host.append(shell);
    observeAudio(shell);
    new ResizeObserver(([entry]) => {
        stage.style.scale = entry.contentRect.width / 375;
    }).observe(viewport);

    let active, timer, delayed, toolbar, paused = false;
    let tapHintTimer, tapHintBox, tapHintLottie, tapHintDismissed = false, isReady = false;

    function removeTapHint() {
        clearTimeout(tapHintTimer);
        tapHintTimer = undefined;
        tapHintLottie?.destroy();
        tapHintLottie = undefined;
        tapHintBox?.remove();
        tapHintBox = undefined;
    }

    function showTapHint() {
        if (!controls || tapHintDismissed || paused || !isReady || tapHintBox) return;
        const box = document.createElement('div');
        box.className = 'fig-tap-hint';
        box.setAttribute('aria-hidden', 'true');
        viewport.append(box);
        tapHintBox = box;
        loadLottie().then(player => {
            if (!box.isConnected || tapHintDismissed || paused) return;
            tapHintLottie = player.loadAnimation({
                container: box,
                renderer: 'svg',
                loop: true,
                autoplay: !reduced.matches,
                path: tapHintPath
            });
        }).catch(() => {});
    }

    function scheduleTapHint() {
        if (!controls || tapHintDismissed || paused || !isReady || tapHintBox || tapHintTimer) return;
        tapHintTimer = setTimeout(showTapHint, 3000);
    }

    function resetTapHint() {
        removeTapHint();
        scheduleTapHint();
    }

    if (controls) {
        viewport.addEventListener('pointerdown', resetTapHint, { capture: true });
        viewport.addEventListener('pointermove', resetTapHint, { passive: true });
        viewport.addEventListener('keydown', resetTapHint, { passive: true });
    }
    const announce = message => { status.textContent = message; };
    let speechRequest;

    function distance(a, b) {
        const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
        for (let j = 1; j <= b.length; j++) {
            let prev = dp[0];
            dp[0] = j;
            for (let i = 1; i <= a.length; i++) {
                const temp = dp[i];
                dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
                prev = temp;
            }
        }
        return dp[a.length];
    }

    function matchesSpeech(answer, expected) {
        if (typeof expected === 'function') return expected(answer);
        const normalize = string => string.toLowerCase().replace(/[^a-z\s]/g, '').trim().replace(/\s+/g, ' ');
        const got = normalize(answer);
        const want = normalize(expected);
        if (!got) return false;
        if (got === want) return true;
        const maxDist = Math.max(2, Math.floor(want.length * .25));
        if (distance(got, want) <= maxDist) return true;
        const gotWords = got.split(' ');
        const wantWords = want.split(' ');
        const matched = wantWords.filter(w => gotWords.some(g => distance(g, w) <= Math.max(1, Math.floor(w.length * .3))));
        return matched.length >= Math.ceil(wantWords.length * .75);
    }

    function playSparkle(container, box = null, overlay = true, path = sparklePath) {
        if (!container || reduced.matches) return;
        let host = container;
        if (overlay) {
            host = document.createElement('div');
            host.className = 'fig-sparkle-lottie';
            host.setAttribute('aria-hidden', 'true');
            const w = box ? Math.max(180, box[2] * 1.4) : 240;
            const h = w * 0.5;
            const left = box ? Math.max(0, Math.min(375 - w, box[0] + box[2] / 2 - w / 2)) : 68;
            const top = box ? Math.max(0, Math.min(812 - h, box[1] + box[3] / 2 - h / 2)) : 300;
            host.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px;`;
            container.append(host);
        }
        loadLottie().then(player => {
            if (!host.isConnected) return;
            const anim = player.loadAnimation({
                container: host,
                renderer: 'svg',
                loop: false,
                autoplay: true,
                path: encodeURI(path)
            });
            if (overlay) {
                const cleanup = () => { anim.destroy(); host.remove(); };
                anim.addEventListener('complete', cleanup);
                setTimeout(() => { if (host.isConnected) cleanup(); }, 1400);
            }
        }).catch(() => { if (overlay) host.remove(); });
    }

    function playSummaryConfetti() {
        const surface = active?.surface;
        if (!surface || reduced.matches || surface.dataset.confettiPlayed) return;
        surface.dataset.confettiPlayed = '1';
        const host = document.createElement('div');
        host.className = 'fig-summary-confetti';
        host.setAttribute('aria-hidden', 'true');
        surface.append(host);
        loadLottie().then(player => {
            if (!host.isConnected || active?.surface !== surface) return;
            const anim = player.loadAnimation({
                container: host,
                renderer: 'svg',
                loop: false,
                autoplay: true,
                path: encodeURI(summaryConfettiPath)
            });
            anim.addEventListener('complete', () => { anim.destroy(); host.remove(); });
        }).catch(() => host.remove());
    }

    function chatReply(message, tone = '') {
        if (!active?.surface) return;
        active.surface.querySelector('.fig-chat-reply')?.remove();
        const bubble = document.createElement('div');
        bubble.className = 'fig-chat-reply' + (tone ? ' ' + tone : '');
        bubble.textContent = message;
        active.surface.append(bubble);
    }

    function setMatchTiles(surface, labels, selected) {
        const normalize = value => value.replace(/\s+/g, ' ').trim();
        const labelIndexes = new Map(labels.map((label, index) => [normalize(label), index]));
        for (const textNode of surface.querySelectorAll('.fig-text')) {
            const index = labelIndexes.get(normalize(textNode.textContent));
            if (index === undefined) continue;
            const tile = textNode.parentElement;
            tile.dataset.matchChoice = String(index);
            tile.dataset.matchSelected = String(index === selected);
        }
    }

    function practice(expected, next) {
        if (speechRequest) { speechRequest.stop(); return; }
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            chatReply('Speech recognition is unavailable in this browser.', 'is-wrong');
            return;
        }
        const request = new Recognition();
        speechRequest = request;
        request.lang = 'en-US';
        request.interimResults = false;
        const normalize = string => string.toLowerCase().replace(/[^a-z\s]/g, '').trim().replace(/\s+/g, ' ');
        request.onstart = () => {
            chatReply('Listening…');
        };
        request.onresult = event => {
            const raw = event.results[0][0].transcript;
            const answer = normalize(raw);
            if (!matchesSpeech(answer, expected)) {
                cue('wrong');
                chatReply(`Heard “${raw}”. Try saying it one more time.`, 'is-wrong');
                return;
            }
            cue('correct');
            const target = typeof next === 'function' ? next() : next;
            if (target) show(target, { sparkle: true, sparkleBox: [68, 620, 240, 120] });
            else {
                chatReply(`Great job! “${raw}”`, 'is-correct');
                playSparkle(active?.surface, [68, 620, 240, 120]);
            }
        };
        request.onerror = () => chatReply('Could not hear you. Tap the mic to try again.', 'is-wrong');
        request.onend = () => {
            setSpeechActive(request, false);
            speechRequest = undefined;
        };
        try {
            request.start();
            cue('listening');
            setSpeechActive(request, true);
        } catch {
            request.onerror();
            request.onend();
        }
    }

    function follow(event, extra = {}) {
        const action = event.actions.find(item => item.type === 'navigate' || item.type === 'changeTo');
        if (action?.dest) show(action.dest, { ...event, ...extra });
    }

    function schedule() {
        clearTimeout(timer);
        if (!paused && delayed) timer = setTimeout(() => follow(delayed), Math.max(16, (delayed.trigger.ms || 0) + active.duration));
    }

    function hotspot(surface, box, name, run, onPress = false) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'fig-hotspot';
        button.setAttribute('aria-label', name);
        ['left', 'top', 'width', 'height'].forEach((key, i) => { button.style[key] = box[i] + 'px'; });
        const activate = () => { cue('click'); run(); };
        if (onPress) button.addEventListener('pointerdown', activate);
        button.addEventListener('click', event => { if (!onPress || event.detail === 0) activate(); });
        surface.append(button);
    }

    function show(id, transition = {}) {
        clearTimeout(timer);
        if (!transition.keepStatus) announce('');
        const previous = active;
        for (const stale of stage.querySelectorAll('.fig-surface')) {
            if (stale !== previous?.surface) stale.remove();
        }
        const oldRects = previous ? new Map([...previous.motion].map(([key, node]) => [key, node.getBoundingClientRect()])) : new Map();
        const hadFocus = stage.contains(document.activeElement);
        const { art, targets, motion, node } = frameMarkup(id);
        const surface = document.createElement('div');
        surface.className = 'fig-surface';
        surface.dataset.frame = id;
        surface.tabIndex = -1;
        surface.append(art);
        stage.append(surface);
        const duration = reduced.matches || transition.transition?.type === 'instant' ? 0 : transition.duration_ms ?? 220;
        const timing = { duration, easing: easing[transition.easing] || 'ease-out' };
        if (previous) {
            previous.lottie?.destroy();
            previous.surface.inert = true;
            previous.surface.setAttribute('aria-hidden', 'true');
            if (duration) {
                const continuousMatchFrame = prompt === 'match'
                    && transition.transition?.type === 'smartAnimate'
                    && transition.trigger?.type === 'afterDelay';
                if (prompt === 'match' && !continuousMatchFrame) {
                    // Match frames fill the phone. Cross-fading two full surfaces causes a
                    // visible brightness dip, so settle user-selected states with transform only.
                    // Timed FigCraft frames keep their authored Smart Animate chain below.
                    surface.style.transformOrigin = 'center';
                    surface.animate([
                        { transform: 'translateY(3px) scale(.99)' },
                        { transform: 'translateY(0) scale(1)' }
                    ], timing).finished.then(() => previous.surface.remove()).catch(() => {});
                } else if (transition.transition?.type === 'smartAnimate') {
                    // The incoming FigCraft frame is fully opaque; keep the old frame beneath
                    // it until the matched layers finish moving, without fading the timeline.
                    setTimeout(() => previous.surface.remove(), duration);
                    const scale = viewport.clientWidth / 375 || 1;
                    for (const [key, element] of motion) {
                        const from = oldRects.get(key);
                        if (!from) continue;
                        const to = element.getBoundingClientRect();
                        if (Math.abs(from.left - to.left) + Math.abs(from.top - to.top) < 2) continue;
                        element.animate([
                            { translate: `${(from.left - to.left) / scale}px ${(from.top - to.top) / scale}px` },
                            { translate: '0px 0px' }
                        ], timing);
                    }
                } else {
                    previous.surface.animate([{ opacity: 1 }, { opacity: 0 }], timing).finished.then(() => previous.surface.remove());
                    surface.animate([{ opacity: .2 }, { opacity: 1 }], timing);
                }
            } else previous.surface.remove();
        }
        active = { surface, motion, duration };
        delayed = undefined;
        if (screens.disabledMic.includes(id)) surface.classList.add('is-mic-disabled');
        if (toolbar) toolbar.hidden = id === start;
        surface.querySelectorAll('[data-sparkle-lottie]').forEach(el => playSparkle(el, null, false, sparklePath));
        surface.querySelectorAll('[data-confetti-lottie]').forEach(el => playSparkle(el, null, false, confettiPath));
        if (id === screens.summary.start && !paused) playSummaryConfetti();
        if (transition.sparkle) playSparkle(surface, transition.sparkleBox || null);
        const lottiePath = ftueAnimations[id];
        if (lottiePath) {
            const box = document.createElement('div');
            box.className = 'fig-ftue-lottie';
            box.setAttribute('aria-hidden', 'true');
            surface.append(box);
            loadLottie().then(player => {
                if (!box.isConnected || active?.surface !== surface) return;
                active.lottie = player.loadAnimation({
                    container: box,
                    renderer: 'svg',
                    loop: true,
                    autoplay: !reduced.matches,
                    path: encodeURI(lottiePath)
                });
            }).catch(() => {});
        }
        if (!controls) return;
        const frameBox = art.getBoundingClientRect();
        const scale = frameBox.width / 375 || 1;
        const extra = routes[id] || [];
        for (const target of targets) {
            const rect = target.element.getBoundingClientRect();
            const isFrame = target.node === node;
            for (const event of target.events) {
                const trigger = event.trigger.type;
                if (trigger === 'afterDelay') delayed ??= event;
                if (trigger === 'keyPress') {
                    surface.addEventListener('keydown', key => {
                        if (key.key === event.trigger.key) { key.preventDefault(); follow(event); }
                    });
                }
                if (!['onClick', 'mouseDown'].includes(trigger) || (isFrame && extra.length)) continue;
                const box = isFrame ? [20, 377, 335, 280]
                    : [(rect.left - frameBox.left) / scale, (rect.top - frameBox.top) / scale, rect.width / scale, rect.height / scale];
                hotspot(surface, box, isFrame ? 'Continue the prototype' : text(target.node) || 'Continue', () => follow(event, isFrame ? {} : { sparkle: true, sparkleBox: box }), trigger === 'mouseDown');
            }
        }
        const clearMark = () => surface.querySelectorAll('.fig-answer:not(.is-idle)').forEach(element => element.remove());
        const mark = (box, tone) => {
            const highlight = document.createElement('span');
            highlight.className = 'fig-answer ' + tone;
            ['left', 'top', 'width', 'height'].forEach((key, index) => { highlight.style[key] = box[index] + 'px'; });
            clearMark();
            surface.append(highlight);
        };
        for (const route of extra) {
            if (route.onEnter) {
                route.onEnter({ mark, clearMark, setMatchTiles: (labels, selected) => setMatchTiles(surface, labels, selected) });
                continue;
            }
            if (route.disabled) continue;
            hotspot(surface, route.box, route.label, () => {
                if (route.next) {
                    const isAnswer = route.tone === 'is-correct' || (!route.tone && !/got it|close|restart|return|replay/i.test(route.label || ''));
                    if (route.tone) {
                        mark(route.box, route.tone);
                        if (isAnswer) playSparkle(surface, route.box);
                        setTimeout(() => show(route.next, { duration_ms: 300, transition: { type: 'smartAnimate' }, easing: 'easeOut', sparkle: isAnswer, sparkleBox: route.box }), 320);
                    } else {
                        show(route.next, { duration_ms: 300, transition: { type: 'smartAnimate' }, easing: 'easeOut', sparkle: isAnswer, sparkleBox: route.box });
                    }
                } else route.run?.({
                    show, announce, mark, clearMark,
                    setMatchTiles: (labels, selected) => setMatchTiles(surface, labels, selected),
                    sparkle: box => playSparkle(surface, box),
                    practice: (expected, next) => practice(expected, next, mark),
                    follow(type = 'onClick') {
                        const event = node.a?.find(item => item.trigger.type === type);
                        if (event) follow(event);
                    }
                });
            });
        }
        if (hadFocus) (surface.querySelector('button') || surface).focus({ preventScroll: true });
        schedule();
    }

    if (controls) {
        toolbar = document.createElement('div');
        toolbar.className = 'fig-toolbar';
        toolbar.hidden = true;
        toolbar.innerHTML = '<button type="button" aria-label="Restart" title="Restart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>';
        const [restart] = toolbar.children;
        restart.addEventListener('click', () => { if (active) show(start, { duration_ms: 0 }); });
        shell.append(toolbar);
    }
    const ready = loadFrames(group).then(() => {
        show(start, { duration_ms: 0 });
        isReady = true;
        scheduleTapHint();
    }).catch(() => {
        announce('The FigCraft prototype could not load.');
    });
    return {
        ready,
        show(id) { return ready.then(() => show(id)); },
        setActive(status) {
            paused = !status;
            if (paused) {
                speechRequest?.abort();
                removeTapHint();
            } else {
                scheduleTapHint();
                if (active?.surface?.dataset.frame === String(screens.summary.start)) playSummaryConfetti();
            }
            schedule();
        }
    };
}

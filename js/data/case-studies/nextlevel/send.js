import { frame, node } from './handoff.js';

const prompts = [
    { source: 113520, badge: 'Creative Crusader', peers: [113606, 113612, 113619, 113625],
        actions: [113631, 113632, 113634], progress: 113543 },
    { source: 108368, badge: 'Trend Tracker', peers: [108455, 108461, 108468],
        actions: [108488, 108489, 108491], search: 108474, progress: 108391 }
];
const names = ['Prashant Chauhan', 'Prithvi Raj', 'Shivam Vats', 'Tanvi Joshi'];
const contacts = [
    [109364, 'Annette Black', 'IIT Bombay', 'AB', '#9eb15b'],
    [109375, 'Cody Fisher', 'In your Contacts', 'CF', '#b4976d'],
    [109386, 'Darrell Steward', 'Unacademy', 'DS', '#a24748'],
    [109397, 'Jenny Wilson', 'Your connection', 'JW', '#449a95'],
    [109419, 'Marvin McKinney', 'Your connection', 'MM', '#5978a9'],
    [109429, 'Ralph Edwards', 'In your Contacts', 'RE', '#8c73b1']
];
const lookupContact = new Map(contacts.map(([, name, ...data]) => [name, data]));
const control = (action, label) => ({ action, label });
const offset = (element, x, y) => { element.style.transform = `translate(${x}px, ${y}px)`; };
const countdownDuration = 2500;

function replacePeer(button, name) {
    const [affiliation, initials, color] = lookupContact.get(name);
    const [title, subtitle] = button.querySelectorAll('.nl-text');
    title.textContent = name;
    subtitle.textContent = affiliation;
    const avatar = button.firstElementChild.firstElementChild;
    avatar.style.background = color;
    avatar.classList.add('nl-initials');
    avatar.textContent = initials;
}

export function sendDemo(stage, group, ui, signal) {
    const fresh = () => ({ prompt: 0, shuffled: false, selected: null, progress: 1, search: false });
    let state = fresh();
    let countdown;
    const focus = selector => stage.querySelector(selector)?.focus({ preventScroll: true });

    function renderPrompt() {
        const prompt = prompts[state.prompt];
        const options = names.slice(0, prompt.peers.length);
        if (state.shuffled) {
            options[0] = contacts[state.prompt][1];
            options[1] = contacts[state.prompt + 2][1];
        }
        if (state.selected && !options.includes(state.selected)) options[options.length - 1] = state.selected;
        const [, skip, shuffle] = prompt.actions;
        const controls = {
            [skip]: control('skip', 'Skip prompt'),
            [shuffle]: control('shuffle', 'Shuffle suggestions')
        };
        options.forEach((name, i) => { controls[prompt.peers[i]] = control('peer', name); });
        if (prompt.search) controls[prompt.search] = control('search', 'Search connections');
        const { art, layers } = frame(group, prompt.source, controls);
        options.forEach((name, i) => {
            const peer = layers.get(prompt.peers[i]);
            if (lookupContact.has(name)) replacePeer(peer, name);
            peer.dataset.peer = name;
            peer.setAttribute('aria-pressed', String(name === state.selected));
        });
        const selectedView = (state.selected || state.progress > 1) && frame(group, 88490,
            state.selected ? { 88600: control('send', 'Next') } : {}).layers;
        if (state.selected) {
            const next = selectedView.get(88600);
            next.style.backgroundImage = 'linear-gradient(#2965b8,#2965b8)';
            next.prepend(node('span', { class: 'nl-send-fill', 'aria-hidden': 'true' }));
            layers.get(prompt.actions[0]).replaceChildren(next);
        }
        let progress = layers.get(prompt.progress);
        if (selectedView) {
            progress.parentElement.replaceWith(selectedView.get(88508));
            selectedView.get(88520).textContent = state.progress + '/10';
            progress = selectedView.get(88509);
        }
        [...progress.children].forEach((mark, i) => {
            const color = i < state.progress ? '#2b333a' : '#dfe5eb';
            mark.style.background = color;
            for (const fill of mark.children) fill.style.background = color;
        });
        art.setAttribute('role', 'group');
        art.setAttribute('aria-label', prompt.badge + ' prompt, ' + state.progress + ' of 10');
        stage.replaceChildren(art);
    }

    function renderSearch() {
        const controls = { 109344: control('back', 'Back to prompt'), 109358: control('clear', 'Clear search') };
        contacts.forEach(([id, name]) => { controls[id] = control('search-peer', name); });
        const { art, layers } = frame(group, 109328, controls);
        const list = layers.get(109363);
        const results = contacts.map(([id, name]) => {
            const button = layers.get(id);
            button.dataset.peer = name;
            return [button, name];
        });
        for (const child of [...list.children]) if (!child.dataset.action) child.remove();
        list.classList.add('nl-search-results');
        const field = node('input', { class: 'nl-search-field', type: 'text', 'aria-label': 'Search connections',
            placeholder: 'Search connections', autocomplete: 'off', spellcheck: 'false' });
        const clear = layers.get(109358);
        const empty = node('div', { class: 'nl-no-matches', role: 'status' }, 'No matching connections');
        function filter() {
            const query = field.value.trim().toLowerCase();
            let count = 0;
            for (const [button, name] of results) {
                button.hidden = !name.toLowerCase().includes(query);
                if (!button.hidden) offset(button, 0, count++ * 52);
            }
            empty.hidden = count > 0;
            clear.hidden = !field.value;
        }
        clear.onclick = event => {
            event.stopPropagation();
            field.value = '';
            filter();
            field.focus();
        };
        field.oninput = filter;
        field.onkeydown = event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                leaveSearch();
            }
        };
        layers.get(109357)?.remove();
        art.append(field, empty);
        stage.replaceChildren(art);
        filter();
        field.focus({ preventScroll: true });
    }

    function leaveSearch() {
        state.search = false;
        renderPrompt();
        focus('[data-action="search"]');
    }

    function stopCountdown() {
        countdown?.cancel();
        countdown = null;
    }

    function send() {
        const { selected, prompt } = state;
        if (!selected || state.search) return;
        stopCountdown();
        state.progress++;
        state.prompt = (prompt + 1) % prompts.length;
        state.selected = null;
        state.shuffled = false;
        if (state.progress > 10) {
            stage.replaceChildren(frame(group, 93916).art);
            ui.report(`${prompts[prompt].badge} sent to ${selected}. Daily Kudos used.`, true);
            return;
        }
        renderPrompt();
        ui.report(`${prompts[prompt].badge} sent to ${selected}.`);
        focus('[data-action="peer"]');
    }

    function startCountdown() {
        const fill = stage.querySelector('.nl-send-fill');
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const animation = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { duration: countdownDuration, easing: reduced ? 'steps(4, end)' : 'linear', fill: 'forwards' });
        countdown = animation;
        animation.finished.then(() => {
            if (countdown === animation) send();
        }, () => {});
    }

    stage.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;
        ui.start();
        const { action, peer } = button.dataset;
        if (action === 'search') {
            state.search = true;
            renderSearch();
            return;
        }
        if (action === 'back') { leaveSearch(); return; }
        if (action === 'send') {
            send();
            return;
        }
        if (action === 'peer' && state.selected === peer) return;
        stopCountdown();
        if (action === 'skip') {
            state.prompt = (state.prompt + 1) % prompts.length;
            state.shuffled = false;
            state.selected = null;
            ui.report(prompts[state.prompt].badge + ' prompt.');
        } else if (action === 'shuffle') {
            state.shuffled = !state.shuffled;
            state.selected = null;
            ui.report('Suggestions changed.');
        } else if (action === 'peer' || action === 'search-peer') {
            state.selected = peer;
            state.search = false;
            ui.report('');
        }
        renderPrompt();
        if (state.selected) startCountdown();
        const remaining = [...stage.querySelectorAll('button[data-action]')];
        (peer ? remaining.find(button => button.dataset.peer === peer)
            : remaining.find(button => button.dataset.action === action))?.focus({ preventScroll: true });
    }, { signal });

    ui.replay.addEventListener('click', () => {
        stopCountdown();
        state = fresh();
        renderPrompt();
        ui.report('');
        focus('[data-action="peer"]');
    }, { signal });
    signal.addEventListener('abort', stopCountdown, { once: true });
    renderPrompt();
}

export const sourceURL = new URL('../../../../img/elsa/figcraft/', import.meta.url);
export const planetURL = new URL('../../../../img/elsa/planet-avatar.png', import.meta.url);
export const statusIcons = {
    cellular: new URL('../../../../img/elsa/status-cellular.png', import.meta.url).href,
    wifi: new URL('../../../../img/elsa/status-wifi.png', import.meta.url).href,
    battery: new URL('../../../../img/elsa/status-battery.png', import.meta.url).href
};
export const sparklePath = 'img/elsa/JSONs/Sparkle data.json';
export const confettiPath = 'img/elsa/JSONs/mini-confetti.json';
export const summaryConfettiPath = 'img/elsa/JSONs/Confetti.json';
export const ftueAnimations = {
    29342: 'img/elsa/JSONs/Matching FTUE (2).json',
    28651: 'img/elsa/JSONs/Transform FTUE (4).json',
    34530: 'img/elsa/JSONs/Create a Sentence (3).json',
    34710: 'img/elsa/JSONs/Tap and Speak FTUE (2).json',
    34890: 'img/elsa/JSONs/Odd One Out FTUE (1).json',
    35070: 'img/elsa/JSONs/Speak in the Blank ftue (3).json'
};
export const tapHintPath = 'img/tap-animation.json';

const sequences = {
    click: [440],
    listening: [440, 660],
    correct: [523.25, 659.25, 783.99],
    wrong: [329.63, 261.63],
    toast: [659.25, 880]
};

export const audio = {
    sequences, volume: .055, interval: .075, attack: .012, release: .13, floor: .001, duration: .15,
    cues: { click: 'click', correct: 'correct', wrong: 'wrong', listening: 'listening' }
};

export const screens = {
    hero: { label: 'What’s the Match? · FigCraft prototype', group: 'cover', start: 29342, prompt: 'match', frames: 'hero' },
    before: { label: 'Voice-first', start: 45552, group: 'games' },
    after: { label: 'Tap-to-answer', start: 45376, group: 'games' },
    completed: { label: 'Lesson completed', start: 48124, group: 'games' },
    summary: { label: 'Lesson summary', start: 34314, group: 'games' },
    introduction: { label: 'Introduction', group: 'games', start: 35070, prompt: 'intro', routeIndex: 3 },
    examples: [
        { selector: '#unscramble-sentence', start: 91001, label: 'Unscramble Sentence · FigCraft screen', group: 'unscramble' },
        { selector: '#unscramble-word', start: 91002, label: 'Unscramble Word · FigCraft screen', group: 'unscramble' }
    ],
    disabledMic: [36038, 37495]
};

export const behavior = {
    verticalStories: '(max-width: 760px)',
    mobile: '(max-width: 760px), (max-height: 660px)', desktopSnap: true, mobilePicker: true,
    compactComparison: '(max-width: 499px) and (max-height: 700px), (max-width: 660px) and (max-height: 400px)',
    previews: [
        { selector: '.feedback-phones', label: 'Lesson feedback', choices: ['Completed', 'Summary'] },
        { selector: '.unscramble-showcase', label: 'Unscramble', choices: ['Sentence', 'Word'] }
    ],
    sliderKeys: { ArrowLeft: -.04, ArrowRight: .04 },
    reveal: { start: .95, distance: .29, stagger: .12, offset: 20 },
    counterDuration: 900, sceneThreshold: .55, lazyMargin: '50% 0px',
    snap: { min: 360, max: 620, factor: .45, lock: 560, threshold: 4, margin: 40, tolerance: 24 }
};

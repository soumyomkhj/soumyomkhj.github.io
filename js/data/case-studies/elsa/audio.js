import { audio } from './options.js';

let context;
let speechInProgress = false;
function unlock() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    if (!context) context = new AudioEngine();
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
}

export function cue(name) {
    if (speechInProgress) return;
    const engine = unlock();
    if (!engine) return;
    const now = engine.currentTime;
    audio.sequences[audio.cues[name]].forEach((frequency, index) => {
        const start = now + index * audio.interval;
        const oscillator = engine.createOscillator();
        const gain = engine.createGain();
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(audio.volume, start + audio.attack);
        gain.gain.exponentialRampToValueAtTime(audio.floor, start + audio.release);
        oscillator.connect(gain);
        gain.connect(engine.destination);
        oscillator.start(start);
        oscillator.stop(start + audio.duration);
    });
}

let speechOwner;
export function setSpeechActive(owner, active) {
    if (active) {
        speechOwner = owner;
    } else if (speechOwner !== owner) {
        return;
    } else {
        speechOwner = undefined;
    }
    speechInProgress = active;
}

export function observeAudio() {}

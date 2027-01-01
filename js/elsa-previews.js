import { loadFrames, frameMarkup } from './data/case-studies/elsa/figcraft.js?v=align';

// Frame IDs and answer geometry come from the case study's lesson routes.
const games = [
    { title: 'Select & Speak', start: 45376, box: [152, 607, 195, 44], correct: true },
    { title: 'Speak in the Blanks', start: 48442, box: [166, 554, 82, 44], correct: true },
    { title: 'Odd One Out', start: 46769, box: [28, 555, 155.5, 44], correct: false }
];

export async function mountElsaPreview(host, signal) {
    await loadFrames('games');
    host.classList.add('elsa-preview');
    const row = document.createElement('div');
    row.className = 'elsa-preview-row';
    host.append(row);
    const animations = [];
    games.forEach((game, index) => {
        const phone = document.createElement('div');
        phone.className = 'elsa-preview-phone';
        phone.dataset.game = game.title;
        const { art, motion } = frameMarkup(game.start);
        art.style.top = '-190px';
        phone.append(art);
        row.append(phone);
        const drift = art.animate([
            { translate: '0 0' },
            { translate: `0 ${index === 1 ? 24 : -24}px` }
        ], { duration: 10000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
        drift.pause();
        animations.push(drift);
        const [x, y, width, height] = game.box;
        // Highlight the authored answer tile itself; never layer another screen
        // or a separate feedback panel over the game.
        const tile = [...motion.values()].find(element => {
            const transform = element.style.transform.match(/matrix\(([^)]+)\)/);
            const matrix = transform ? transform[1].split(',').map(Number) : [1, 0, 0, 1, 0, 0];
            return Math.abs(parseFloat(element.style.width) - width) < 1 &&
                Math.abs(parseFloat(element.style.height) - height) < 1 &&
                Math.abs(matrix[4] - x) < 1 && Math.abs(matrix[5] - y) < 1;
        });
        if (tile) {
            const color = game.correct ? '#64dfb0' : '#ff9298';
            tile.style.outline = `2px solid ${color}`;
            tile.style.outlineOffset = '-2px';
            const animation = tile.animate([
                { translate: '0 0' }, { translate: '0 -1.5px' }, { translate: '0 0' }
            ], { duration: 4200, delay: -index * 400, iterations: Infinity, easing: 'ease-in-out' });
            animation.pause();
            animations.push(animation);
        }
        const planet = art.querySelector('.fig-planet');
        if (planet) {
            const animation = planet.animate([{ translate: '0 0' }, { translate: '0 -3px' },
                { translate: '0 0' }], { duration: 3600, iterations: Infinity, easing: 'ease-in-out' });
            animation.pause();
            animations.push(animation);
        }
    });
    const resize = new ResizeObserver(([entry]) => {
        row.style.setProperty('--elsa-scale', Math.min(entry.contentRect.width / 1210, entry.contentRect.height / 500));
    });
    resize.observe(host);
    signal.addEventListener('abort', () => {
        resize.disconnect();
        animations.forEach(animation => animation.cancel());
    }, { once: true });
    return animations;
}

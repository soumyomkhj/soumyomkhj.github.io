const gotIt = (next, label = 'Got it') => ({ label, box: [16, 710, 343, 59], next });
const mic = () => ({ label: 'Tap to speak', box: [133, 704, 109, 69], disabled: true });
const wrong = (label, box, message = 'Try another answer.') => ({
    label, box, run: ({ announce, mark }) => { mark(box, 'is-wrong is-pill'); announce(message); }
});
const option = (label, box, next, tone = '') => ({ label, box, next, tone });
const intro = next => [
    gotIt(next),
    option('Close introduction', [12, 60, 40, 40], next),
    option('Close introduction', [16, 246, 343, 300], next)
];

export function matchRoutes(open) {
    const labels = ['Gardener', 'Cook', 'Painter', 'paints pictures', 'looks after garden', 'cooks food'];
    const coordinates = [[28,407,147.5,70],[28,493,147.5,70],[28,579,147.5,70],[199.5,407,147.5,70],[199.5,493,147.5,70],[199.5,579,147.5,70]];
    const completed = new Set();
    let selected = 0;
    const pairs = [4, 5, 3];
    const correctFrames = [null, 32633, 31009];
    const choices = labels.map((label, index) => ({
        label, box: coordinates[index], run: ({ show, announce, mark, clearMark, follow, setMatchTiles }) => {
            const isLeft = index < 3;
            const term = isLeft ? index : pairs.indexOf(index);
            if (completed.has(term)) {
                announce('That pair is already complete. Try one of the remaining words.');
                return;
            }
            if (selected === index) {
                selected = undefined;
                clearMark();
                setMatchTiles(labels, selected);
                return;
            }
            if (selected === undefined || (selected < 3) === isLeft) {
                selected = index;
                setMatchTiles(labels, selected);
                announce(isLeft ? `Match ${label} with a phrase.` : `Match “${label}” with a word on the left.`);
                return;
            }
            const leftIndex = isLeft ? index : selected;
            const rightIndex = isLeft ? selected : index;
            if (pairs[leftIndex] !== rightIndex) {
                mark(coordinates[index], 'is-wrong');
                announce('Try another match.');
                return;
            }
            const next = correctFrames[leftIndex];
            mark(coordinates[index], 'is-correct');
            selected = undefined;
            setMatchTiles(labels, selected);
            setTimeout(() => {
                if (next) show(next, { duration_ms: 180, easing: 'easeOut' });
                else follow();
            }, 320);
        }
    }));
    const spoken = index => mic(`${labels[index]} ${labels[pairs[index]]}`, () => {
        completed.add(index);
        if (completed.size === labels.length / 2) return 33610;
        return completed.has(0) ? 37495 : 36038;
    });
    const startMatch = ({ show, announce }) => {
        announce('Loading the match activity…');
        open().then(() => { completed.clear(); selected = 0; show(36038, { duration_ms: 180, easing: 'easeOut' }); })
            .catch(() => announce('The match activity could not load.'));
    };
    return {
        29342: [
            { ...gotIt(), run: startMatch },
            { label: 'Close introduction', box: [12, 60, 40, 40], run: startMatch },
            { label: 'Close introduction', box: [16, 246, 343, 300], run: startMatch }
        ],
        36038: [{ onEnter: ({ setMatchTiles }) => setMatchTiles(labels, selected) }, ...choices],
        37334: [spoken(0)],
        37495: [{ onEnter: ({ setMatchTiles }) => setMatchTiles(labels, selected) }, ...choices],
        32633: [spoken(1)],
        31009: [spoken(2)],
        33610: [option('Restart the activity', [22, 696, 330, 75], 29342)]
    };
}

export const lessonScenes = [
    { key: 'match', title: 'What’s the Match?', detail: 'Associate a word with its meaning, then speak the full sentence.', group: 'cover', start: 29342, practiceFrame: 36038, nextBeat: 'Choose one word from each column.' },
    {
        key: 'transform', title: 'Transform the Sentence', detail: 'Compare similar forms and say the transformed sentence.', group: 'games', start: 41614, practiceFrame: 41614, controls: false, nextBeat: 'Change the subject from one fish to more than one.',
        routes: {}
    },
    {
        key: 'select', title: 'Select & Speak', detail: 'Choose a response that fits the time expression, then practice saying it.', group: 'games', start: 34710, practiceFrame: 45376, nextBeat: 'Listen for “at the moment,” then choose the tense.',
        routes: {
            34710: intro(45376),
            45376: [wrong('He plays the guitar', [152, 503, 195, 44]), wrong('He played the guitar', [152, 555, 195, 44]), option('He is playing the guitar', [152, 607, 195, 44], 45936, 'is-correct is-pill')],
            45936: [mic('He is playing the guitar', 47493)]
        }
    },
    {
        key: 'blanks', title: 'Speak in the Blanks', detail: 'Choose the missing word and practice the complete sentence.', group: 'games', start: 35070, practiceFrame: 48442, nextBeat: 'Use the rest of the sentence to decide what fits in the blank.',
        routes: {
            35070: intro(48442),
            48442: [
                wrong('carpenter', [160, 502, 100, 44]), wrong('school', [268, 502, 77, 44]),
                option('market', [166, 554, 82, 44], 48623, 'is-correct is-pill'), wrong('cinema', [256, 554, 83, 44]),
                wrong('doctor', [213.5, 606, 78, 44])
            ],
            48623: [mic('Yesterday I went to the market to buy some fruits', 48124)]
        }
    },
    {
        key: 'odd', title: 'Odd One Out', detail: 'Identify the word that belongs to a different category.', group: 'games', start: 34890, practiceFrame: 46769, nextBeat: 'Look for a word that is not a job.',
        routes: {
            34890: intro(46769),
            46769: [wrong('painter', [28, 555, 155.5, 44]), wrong('doctor', [191.5, 555, 155.5, 44]), option('banana', [28, 607, 155.5, 44], 46946, 'is-correct is-pill'), wrong('teacher', [191.5, 607, 155.5, 44])],
            46946: [mic('banana', 47135)]
        }
    },
    {
        key: 'create', title: 'Create a Sentence', detail: 'Use a newly learned word in a sentence of your own.', group: 'games', start: 44594, controls: false,
        routes: {}
    }
];

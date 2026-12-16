import sections from './elsa/sections.js';
import { tokens, light, fonts } from './elsa/theme.js';

export default {
    meta: {
        name: 'Games on ELSA',
        title: 'Games on ELSA | Soumyo Mukherjee',
        description: 'How ELSA designed interactive grammar and vocabulary games inside a familiar chat interface.',
        og: { description: 'Interactive in-chat gamified learning.', image: 'img/elsa.png' },
        role: 'Product designer',
        timeline: 'Roughly two months',
        tags: ['Grammar', 'Vocabulary', 'Gamified learning']
    },
    year: '2026',
    theme: {
        tokens, light, fonts,
        colors: { dark: tokens['--bg-canvas'], light: '#F8FAFC' },
        storageKey: 'elsa-theme',
        stylesheet: new URL('./elsa/layout.css', import.meta.url),
        reminderAt: 80
    },
    sections,
    footer: {
        title: 'Thank you',
        previous: { href: 'detail.html?id=nextlevel', label: '← Previous case study: NextLevel' }
    },
    smoothScroll: true,
    // The original prototype uses synthesized tones only. Its routes own cue timing.
    mount: () => import('./elsa/interactions.js')
};

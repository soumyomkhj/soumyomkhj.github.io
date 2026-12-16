import sections from './nextlevel/sections.js';
import theme from './nextlevel/theme.js';

export default {
    meta: {
        name: 'NextLevel Kudos',
        title: 'NextLevel Kudos | Soumyo Mukherjee',
        description: 'How NextLevel used peer recognition to bring people back between job searches.',
        timeline: 'One month',
        tags: ['Professional networking', 'Peer recognition', 'Retention'],
        og: { image: 'img/nextlevel.png' }
    },
    theme, sections, smoothScroll: true,
    footer: {
        title: 'Thank you',
        next: { href: 'caseStudies.html?id=elsa', label: 'Next case study: Games on ELSA →' }
    },
    mount: ({ main }) => import('./nextlevel/interactions.js')
        .then(({ enhance }) => enhance(main)).catch(console.warn)
};

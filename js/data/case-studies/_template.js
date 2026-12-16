// Copy as new-project.js and add ['new-project', () => import('./new-project.js')] to index.js.
// Preview caseStudies.html?id=new-project over HTTP. Only meta.name and sections are required.
// Use document-relative asset paths or new URL(path, import.meta.url) for module-relative assets.
import { h } from '../../case-blocks.js';

const name = 'Project name';
const mobile = '(max-width: 720px)';
const showDemo = false;
const hasIntroAudio = false;

export default {
    meta: {
        name, title: name, description: 'One sentence overview.',
        role: 'Designer', timeline: '2026', tags: ['Design'],
        og: { title: name, description: 'Social preview' /*, image: 'img/preview.png' */ }
    },
    year: '2026', // Fixed bottom-right, opposite the shared social links.
    smoothScroll: false,
    theme: {
        // Any CSS variable can be used. Light inherits the base values.
        // storageKey: 'new-project-theme', // defaults to the slug plus -theme
        colors: { dark: '#151515', light: '#ffffff' },
        fonts: [], // CSS font URLs
        // stylesheet: new URL('./layout.css', import.meta.url),
        reminderAt: 80, // scroll distance before .scroll-reminder gets .is-hidden
        tokens: {
            '--canvas': '#151515', '--surface': '#242424', '--ink': '#fff', '--accent': '#ffd58b',
            '--wash': 'linear-gradient(135deg, var(--surface), var(--canvas))',
            '--font': 'system-ui, sans-serif', '--radius': '1rem', '--shadow': '0 6px 24px #0002',
            '--space': '5rem', '--compact-space': '1rem', '--progress-edge': '0 auto auto 0',
            '--progress-size': '3px'
        },
        light: { '--canvas': '#fff', '--surface': '#eee', '--ink': '#151515', '--accent': '#844700' },
        // Inline CSS keeps small projects in one file. --scroll-pos is a live percentage.
        css: `
            body { margin: var(--space); background: var(--canvas); color: var(--ink); font-family: var(--font) }
            body::before { content: ""; position: fixed; inset: var(--progress-edge); width: var(--scroll-pos);
                height: var(--progress-size); background: var(--accent) }
            a { color: var(--accent) }
            .gradual-blur, .icon-sun, [data-theme=light] .icon-moon { display: none }
            @media (max-width: 760px), (max-height: 660px) {
                .gradual-blur--bottom {
                    display: block; position: fixed; inset: auto 0 0; height: var(--nav-blur-height);
                    z-index: 5; pointer-events: none;
                    -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
                    mask-image: linear-gradient(transparent, black 75%);
                }
            }
            [data-theme=light] .icon-sun, .icon-moon { display: block; width: 1.5rem }
            .corner-tl, .corner-tr { display: inline-block; margin-right: 1rem }
            .cover { padding: var(--space); background: var(--wash); border-radius: var(--radius); box-shadow: var(--shadow) }
            @media ${mobile} { body, .cover { padding: var(--compact-space); margin: 0 } }
        `
    },
    // Each section requires type and blocks. layout defaults to type. attrs and enabled are optional.
    // h(tag, attributes, ...children) accepts text, numbers, HTML or SVG blocks and false/null to omit.
    sections: [
        { type: 'intro', layout: 'cover', attrs: { id: 'intro' }, blocks: [
            h('h1', {}, name), h('p', {}, 'Overview'),
            hasIntroAudio && h('button', { type: 'button', id: 'play' }, 'Play introduction')
        ] },
        { type: 'demo', enabled: showDemo, blocks: [
            h('iframe', { src: 'demo.html', title: 'Interactive preview', loading: 'lazy' })
        ] }
    ],
    footer: {
        title: 'More work',
        previous: { href: 'index.html#case-studies', label: 'All case studies' },
        // next: { href: 'caseStudies.html?id=another', label: 'Next project' }
    },
    // Optional named tracks and trigger bindings. Use a button for browser audio permission.
    audio: {
        tracks: {
            // intro: { src: 'audio/intro.mp3', volume: 1 },
            // tap: { src: 'audio/tap.wav', volume: 0.6 },
            // music: { src: 'audio/music.mp3', volume: 0.25, loop: true }
        },
        cues: [
            // { selector: '#play', event: 'click', tracks: ['intro', 'music'] },
            // { selector: '#intro', event: 'enter', threshold: 0.5, tracks: ['tap'] }
        ]
    },
    // Optional per-project hook for frame states, animation, scroll and keyboard handlers.
    // It can also return import('./new-project/interactions.js') for larger projects.
    mount({ main, study, id, play }) {
        const compact = matchMedia(mobile);
        main.dataset.layout = compact.matches ? 'compact' : 'wide';
        // main.addEventListener('keydown', e => { if (e.key === 'ArrowRight') play('tap'); });
    }
};

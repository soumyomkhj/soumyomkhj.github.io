import { bindAudio } from './case-audio.js';
import { studies } from './data/case-studies/index.js';
import { h, render } from './case-blocks.js';
import { setupTheme } from './case-theme.js';

const main = document.querySelector('main');
const id = new URLSearchParams(location.search).get('id');

function fallback(message) {
    document.title = message;
    document.body.replaceChildren(render(h('main', {},
        h('h1', {}, message), h('a', { href: 'index.html#case-studies' }, 'Back to case studies'))));
    document.body.hidden = false;
}

function metadata({ name, title = name, description, og, tags, role, timeline }, footer) {
    document.title = title;
    const fields = { description, keywords: tags?.join(', '), 'project-role': role,
        'project-timeline': timeline, 'theme-color': '', 'og:title': title, 'og:description': description };
    for (const [key, value] of Object.entries(og ?? {})) {
        fields['og:' + key] = key === 'image' ? new URL(value, document.baseURI).href : value;
    }
    for (const [key, content] of Object.entries(fields)) {
        if (content != null) document.head.append(render(h('meta', {
            [key.startsWith('og:') ? 'property' : 'name']: key, content
        })));
    }
    for (const [rel, link] of [['prev', footer?.previous], ['next', footer?.next]]) {
        if (link) document.head.append(render(h('link', { rel, href: link.href })));
    }
}

function stylesheet(href) {
    return new Promise((resolve, reject) => {
        const link = render(h('link', { rel: 'stylesheet', href }));
        link.onload = resolve;
        link.onerror = () => reject(new Error('Cannot load ' + href));
        document.head.append(link);
    });
}

async function start() {
    const load = studies.get(id);
    if (!load) return fallback('Case study not found');
    const { default: study } = await load();
    const { meta, theme = {}, sections, footer, year } = study;
    metadata(meta, footer);
    if (year) main.before(render(h('div', { class: 'corner-nav corner-br' }, year)));
    for (const { type, layout, attrs, blocks, enabled = true } of sections) {
        if (enabled) main.append(render(h('section', { 'data-type': type, class: layout ?? type, ...attrs }, ...blocks)));
    }
    if (footer) {
        const links = [footer.previous, footer.next].filter(Boolean)
            .map(({ href, label }) => h('a', { href }, label));
        main.append(render(h('footer', { class: footer.layout ?? 'section closing' },
            footer.title && h('h2', {}, footer.title), ...links)));
    }
    for (const url of theme.fonts ?? []) stylesheet(url).catch(console.warn);
    if (theme.stylesheet) await stylesheet(theme.stylesheet);
    if (theme.css) document.head.append(render(h('style', {}, theme.css)));
    setupTheme({ storageKey: id + '-theme', ...theme });
    if (study.smoothScroll) await import('./smooth-scroll.js');
    document.body.hidden = false;
    await study.mount?.({ main, study, id, play: bindAudio(study.audio) });
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
}

start().catch(error => {
    console.error(error);
    fallback('Unable to load this case study');
});

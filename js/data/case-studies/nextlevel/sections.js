import { h } from '../../../case-blocks.js';
import sizes from './sizes.js';

const div = (name, ...children) => h('div', { class: name }, ...children);
const p = (...content) => h('p', {}, ...content);
const heading = (label, title, lead, ...more) => div('copy',
    h('p', { class: 'eyebrow' }, label), h('h2', {}, ...[title].flat()),
    h('p', { class: 'lead' }, lead), ...more);
const scene = (type, layout, ...blocks) => ({
    type, layout: 'section ' + layout, attrs: { id: type }, blocks
});
function image(key, alt, eager = false) {
    const [width, height] = sizes[key];
    return h('img', { src: 'img/nextlevel/kudos/' + key + '.webp', width, height, alt,
        loading: eager ? 'eager' : 'lazy', decoding: 'async', class: 'art-' + key });
}
function evidence(key, label, alt, note) {
    return h('figure', { class: 'view ' + key },
        image(key, alt),
        h('figcaption', {}, h('strong', {}, label), note && p(note)));
}
const illustration = (file, width, height, alt, eager = false) => h('img', {
    class: 'nl-editorial-art', src: 'img/nextlevel/demo/' + file, width, height, alt,
    loading: eager ? 'eager' : 'lazy', decoding: 'async'
});
const host = (group, attrs = {}) => h('div', { class: 'nl-host', 'data-group': group, ...attrs });
const app = (group, id, label, height = 720) => h('figure', { class: 'view nl-example' },
    host(group, { 'data-frame': id, role: 'img', 'aria-label': label, style: '--frame-height:' + height }),
    h('figcaption', {}, label));
const demo = (group, kind, label, id) => host(group, {
    ...(id ? { id } : {}), tabindex: '-1', role: 'group', 'aria-label': label, 'data-demo': kind
});
const badgeCluster = () => host('badge-cluster', {
    class: 'nl-host nl-badge-cluster', 'data-frame': 10762, 'data-motion': 'badge-cluster',
    role: 'img', 'aria-label': 'Kudos badges: Customer Care Creator, Growth Gladiator, Balance Beacon, Idea Igniter, Wellness Warrior, Punctual Pioneer and Trend Tracker',
    style: '--frame-height:360'
});
const row = (...views) => div('views count-' + views.length, ...views);
const item = (title, text) => h('article', {}, h('h3', {}, title), p(text));
const person = (key, title, text) => h('article', { class: 'persona-pair' },
    image(key, ''), div('persona-copy', h('h3', {}, title), p(text)));
const reminder = h('p', { class: 'scroll-reminder', 'aria-hidden': 'true' },
    h('span', { class: 'scroll-pill' }, h('span', { class: 'scroll-dot' })),
    h('span', { class: 'scroll-text' }, ...Array.from('Scroll to explore', (c, i) =>
        h('span', { style: '--i:' + i }, c === ' ' ? '\u00a0' : c))));
const metrics = rows => h('dl', { class: 'numbers' }, ...rows.map(([name, value, note]) =>
    h('div', {}, h('dt', {}, name), h('dd', {}, h('strong', {}, value), note && p(note)))));

export default [
    scene('hero', 'hero portfolio-glow',
        div('hero-copy', h('img', { class: 'art-mark', src: 'img/nextlevel/demo/nextlevel-mark.png',
            alt: 'NextLevel', width: '384', height: '192' }),
            h('p', { class: 'eyebrow' }, 'Case study'),
            h('h1', {}, 'NextLevel', h('br'), 'Kudos'),
            h('p', { class: 'lead' }, 'People came to find a job. Could a small gesture from a colleague give them a reason to return?')),
        h('div', { class: 'spotlight', 'aria-hidden': 'true' }), reminder),

    scene('about', 'scope',
        heading('One month · Product design', 'Recognition between job searches',
            'We gave colleagues a quick way to recognise each other’s work. A badge could live on a profile and travel beyond NextLevel through an optional LinkedIn share.',
            p(h('a', { href: '#profiles' }, 'View the profile comparison'), ' · ',
                h('a', { href: '#results' }, 'See reported outcomes'))),
        metrics([['Product managers', '2'], ['Stakeholders', '2'], ['Developers', '7'], ['Designers', '4'], ['Data analyst', '1']])),

    scene('context', 'split',
        heading('The original product', 'What could a recruiter trust?',
            'NextLevel wanted to help people around the world advance their careers through demonstrated skills. Its professional network combined a jobs board, skill contests and AI interviews.',
            p('Recruiters had to verify résumé claims by hand. Job titles alone said little about niche expertise, collaboration or everyday contributions.'),
            p('NextLevel turned an uploaded résumé into structured profile sections. That saved typing, but the claims still came from the applicant. A colleague could add context about work they had seen.')),
        row(app('context', 210247, 'Original Jobs · 55% profile completion'),
            app('profile', 'before', 'Earlier profile structure · Kanwal Ghoshal'))),

    scene('audiences', 'audience-scene', div('persona-stage portfolio-glow',
        heading('Three audiences', 'Who needed that context?',
            'The same contribution meant something different to each person reading the profile.'),
        h('div', { class: 'persona-viewport', role: 'region', 'aria-label': 'Audience personas', tabindex: '0' },
            div('persona-track',
                person('seeker', 'Active job seekers', 'Candidates in tech and non-tech roles needed a way to show expertise beyond their résumé.'),
                person('curious', 'Curious professionals', 'People building a network and a personal brand wanted to keep appreciation for future opportunities.'),
                person('manager', 'Hiring managers', 'Recruiters needed credible signals from peers alongside performance in skill contests.'))))),

    scene('problem', 'diagnosis',
        heading('Estimated baseline', 'The job search ended. So did the visit.',
            'People had little reason to open a jobs board after finding work. By day seven, retention was in single digits.'),
        metrics([['K-factor', '0.01'], ['Day-one retention', '10.2%'], ['Day-seven retention', '2.8%']]),
        div('notes',
            item('Hard to spot merit', 'Profiles looked alike. Recruiters spent time checking skills and still struggled to identify people whose daily work stood out.'),
            item('Few reasons to return', 'The static jobs feed gave people vacancies to browse and little to do with one another.'),
            item('Costly acquisition', 'Weak organic growth left the team paying to attract people whose visits could be short-lived.'),
            item('Few peer invitations', 'Without familiar faces or friends of friends to discover, people felt isolated. Few brought colleagues into the network.'))),

    scene('alternatives', '', heading('Exploration', 'How much would a colleague do?',
        'We compared three ways to bring peers into the experience. Each asked for a different kind of effort.'),
        row(evidence('testimonial', 'Testimonials for Friends', 'Written recommendations on a professional profile',
                'A story could explain someone’s impact. Writing one every time a colleague helped was a big ask.'),
            evidence('referral', 'Incentivized Referrals', 'Refer a Friend reward and invitation link',
                'A reward could bring a friend in. Once they arrived, the same isolation remained.'),
            evidence('endorsement', 'Skill Endorsements', 'Profile with individual skills and endorsement counts',
                'A tap was easy. The result was another number on a static profile.'))),

    scene('decision', 'split', heading('Design criterion', 'Easy to give. Worth sharing.',
        'A short question gave colleagues a starting point. To answer, they could choose someone and send them a Kudos badge.',
        p('We worked with ', h('strong', {}, 'Nikita Bier'), ', founder of Gas and tbh, to test how playful prompts could help colleagues recognise each other’s work.')),
        row(evidence('gas', 'Inspiration · Gas', 'A compliment with four possible recipients'),
            evidence('inspiration', 'Inspiration · selection', 'A school-themed question with one answer highlighted'))),

    scene('solution', 'split portfolio-glow', heading('The idea', 'What is Kudos?',
        'A Kudos badge turns a peer’s appreciation into something other people can see on a professional profile.',
        p('Think of the teammate who always spots a new technology first. Trend Tracker gives that habit a name. The person giving it adds context that a list of skills can’t supply.')),
        badgeCluster()),

    scene('overview', '', heading('Product overview', 'From a prompt to a profile',
        'The Kudos tab sat within reach of Jobs. People could recognise peers, receive cards and keep their collection on their profile.',
        p('When the daily supply ran out, a countdown showed the next refill. Taking a profile from 40% to 50% complete offered five more Kudos.'),
        h('a', { class: 'nl-demo-link', href: '#try-send' }, 'Try sending Kudos ↓'), ' ',
        h('a', { class: 'nl-demo-link', href: '#try-receive' }, 'Try receiving Kudos ↓')),
        row(app('context', 120613, 'Jobs · Kudos in the bottom navigation'),
            app('send', 93916, 'Daily limit · countdown and profile completion reward'))),

    scene('sending', 'split', heading('Giving Kudos', [h('span', { class: 'hanging-quote' }, '“'), 'Who is the master of thinking outside the box?”'],
        'Creative Crusader supplied the badge. The sender chose a person from their network or trusted contacts.',
        p('Tap a peer to start the countdown. Tap Next to send early, or let the timer finish. Skip opens the Trend Tracker prompt, where you can search connections.'),
        p('The handoff also uses Creative Crusader for a question about going above and beyond. It uses the same selection-first Next action.')),
        demo('send', 'send', 'Send Kudos demo', 'try-send')),

    scene('receiving', 'split', heading('Receiving Kudos', 'A compliment with a name attached',
        'In this example, Garima Dhar gives Anil a Trend Tracker. Seeing who noticed the work was meant to make recognition feel personal and build confidence.',
        p('Swipe left to reveal the next card. Swipe right or choose Add to your LinkedIn to preview the current card.'),
        p('Garima’s card places Anil in the top 1% for following technology trends. The case study artwork also shows a version addressed to Soumyo. The top 3% for punctuality belongs to a separate example. The original card also offered download and delete actions.')),
        demo('receive', 'receive', 'Receive Kudos demo', 'try-receive')),

    scene('profiles', 'split', heading('Profile comparison', 'What changed for Kanwal?',
        'A high-contrast header put Kanwal’s identity, connection and follower totals, mutual peers and messaging action together.',
        p('The original profile led with About and work experience. The redesign kept work history and brought Kudos forward. Repeated badges could show which soft skills colleagues noticed most often.'),
        p('For hiring managers, a badge gives you something specific to ask about in an interview. Compare what a colleague noticed with work history and skill assessments.')),
        row(app('profile', 21010, 'After · Kanwal Ghoshal'), app('profile', 'before', 'Before · reconstructed from handoff layers'))),

    scene('customisation', 'split', heading('Personalisation', 'A profile people could make their own',
        'One transparent PNG supplied the shared header pattern across colours. The picker offered Rose, Mauve, Velvet, Azure, Mint, Emerald, Gold, Amber, Ruby and Noir.',
        p('The lighter profile used monthly changes and sparklines to show network growth in real time. The example shows +21 connections, +68 followers and badges earned 23, 19, 11 and 8 times. Pick a theme to try it on Kanwal’s profile.')),
        demo('profile', 'profile', 'Kanwal’s profile theme preview')),

    scene('onboarding', 'split', heading('The first visit', 'Who would I know here?',
        'Recognition only made sense if people could find a familiar face. Matching a phone number against existing peer data could give someone a preview before they finished joining.',
        p('In the example, 21 peers had received 124 Kudos. Five were already waiting for the newcomer. That gave them a reason to finish signing up.'),
        p('Tap Sync contacts to preview the next screen. The demo uses the handoff’s example data and runs entirely on this page.')),
        demo('onboarding', 'onboarding', 'Contact sync and notification preview')),

    scene('results', 'portfolio-glow', heading('Reported outcomes', 'Recognition travelled beyond NextLevel',
        'People exchanged Kudos and shared cards on LinkedIn. The posts show what they chose to share. The project reported three improvements.'),
        metrics([['K-factor', '0.01 → 0.11', '11× the baseline'],
            ['Google Play rating', '3.3 → 4', 'Within one month'],
            ['Day-one retention', '10.2% → 16.5%', '+6.3 percentage points']]),
        div('split evidence', div('copy', h('h3', {}, 'What the numbers tell us'),
            p('The team reported a relative increase of +61.7% in day-one retention. The rounded endpoints give a slightly different figure.'),
            p('Day-seven retention started at an estimated 2.8%. No follow-up figure was reported. Only the rating came with a one-month measurement window.'),
            p('These figures don’t isolate the effect of Kudos or tell us whether hiring decisions improved.')),
            illustration('portfolio-linkedin.webp', 900, 804, 'Overlapping LinkedIn posts featuring Resourceful Ranger, Team Captain and Multi-Skilled Ninja'))),

    scene('learnings', '', heading('What we learned', 'Start with something a colleague noticed.',
        'The prompt gave people something specific to recognise. The badge gave the recipient something they could keep on their profile or share.'))
];

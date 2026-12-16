import { h } from '../../../case-blocks.js';

const stats = [
    { label: 'English learners', value: 50, unit: 'million', primary: true },
    { label: 'Hours of speech training data', value: 1, suffix: 'B+' },
    { label: 'Accuracy of feedback', value: 95, suffix: '%' },
    { label: 'Rated app in the USA and Japan', value: 1, prefix: '#' }
];
const results = [
    ["Odd One Out","75,000","57,000","76.0%"],
    ["What’s the Match","86,000","65,000","75.6%"],
    ["Speak in the Blanks","67,000","46,000","68.7%"],
    ["Select & Speak","142,000","76,000","53.5%"],
    ["Create a Sentence","150,000","55,000","36.7%"]
];

const letters = text => Array.from(text, (letter, i) =>
    h('span', { style: '--i:' + i }, letter === ' ' ? '\u00a0' : letter));
const stat = ({ label, value, prefix, suffix, unit, primary }) =>
    h('div', primary ? { class: 'scale-primary' } : {}, h('dt', {}, label),
        h('dd', {}, prefix, h('span', { 'data-count': value }, value), suffix,
            unit && ' ', unit && h('span', {}, unit)));
const row = ([name, ...values]) => h('tr', {}, h('th', { scope: 'row' }, name),
    ...values.map(value => h('td', {}, value)));

export default [
    {
        type: "hero", layout: "section hero",
        attrs: {"aria-labelledby":"title"},
        blocks: [
            h("div", {class:"hero-copy"},
                h("img", {class:"mark","src":"img/elsa/mark.png","width":"84","height":"84","alt":"ELSA"}),
                h("p", {class:"eyebrow"}, "Case study"),
                h("h1", {"id":"title"},
                    "Games on ",
                    h("br", {}),
                    "ELSA"),
                h("p", {class:"lead"}, "Interactive in-chat gamified learning")),
            h("div", {"id":"hero-game","class":"demo-host"}),
            h("p", {class:"scroll-reminder","aria-hidden":"true"},
                h("span", {class:"scroll-pill"},
                    h("span", {class:"scroll-dot"})),
                h("span", {class:"scroll-text"}, ...letters("Scroll to explore")))
        ]
    },
    {
        type: "about", layout: "section",
        attrs: {"id":"about","aria-labelledby":"about-title"},
        blocks: [
            h("p", {class:"eyebrow"}, "About ELSA"),
            h("h2", {"id":"about-title"}, "English practice at scale"),
            h("p", {class:"lead"}, "ELSA helps learners build confidence in spoken English with personalized feedback on pronunciation and fluency."),
            h("p", {}, "Product design · Roughly two months · ", h("a", {href:"#results-title"}, "See reported outcomes")),
            h("dl", {class:"scale-data","data-reveal":""}, ...stats.map(stat)),
            h("div", {class:"intro-data","aria-label":"Five pillars of ELSA practice"},
                h("p", {class:"intro-data-statement"},
                    "Every conversation on ELSA builds fluency across ",
                    h("span", {class:"intro-data-word","data-skill":"0"}, "pronunciation"),
                    ", ",
                    h("span", {class:"intro-data-word","data-skill":"1"}, "grammar"),
                    ", ",
                    h("span", {class:"intro-data-word","data-skill":"2"}, "vocabulary"),
                    ", ",
                    h("span", {class:"intro-data-word","data-skill":"3"}, "listening"),
                    ", and ",
                    h("span", {class:"intro-data-word","data-skill":"4"}, "speaking"),
                    "."),
                h("div", {class:"intro-data-cards","aria-hidden":"true"},
                    h("div", {class:"intro-data-card","data-skill-card":"0"},
                        h("svg", {"viewBox":"0 0 44 32","fill":"none","stroke":"currentColor","stroke-width":"2","stroke-linecap":"round"},
                            h("path", {"data-draw":"","d":"M8 20v-8M15 24V8M22 28V4M29 24V8M36 20v-8"})),
                        h("span", {}, "Pronunciation")),
                    h("div", {class:"intro-data-card","data-skill-card":"1"},
                        h("svg", {"viewBox":"0 0 44 32","fill":"none","stroke":"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round"},
                            h("path", {"data-draw":"","d":"M7 11h12M13 11l3-3m-3 3l3 3M37 21H25m6 0l-3-3m3 3l-3 3"}),
                            h("rect", {"data-draw":"","x":"4","y":"17","width":"14","height":"9","rx":"3"}),
                            h("rect", {"data-draw":"","x":"26","y":"6","width":"14","height":"9","rx":"3"})),
                        h("span", {}, "Grammar")),
                    h("div", {class:"intro-data-card","data-skill-card":"2"},
                        h("svg", {"viewBox":"0 0 44 32","fill":"none","stroke":"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round"},
                            h("path", {"data-draw":"","d":"M22 8c-4-2.5-10-2.5-15 0v17c5-2.5 11-2.5 15 0m0-17c4-2.5 10-2.5 15 0v17c-5-2.5-11-2.5-15 0m0-17v17"}),
                            h("path", {"data-draw":"","d":"M11 13h6M11 18h5M27 13h6M27 18h5"})),
                        h("span", {}, "Vocabulary")),
                    h("div", {class:"intro-data-card","data-skill-card":"3"},
                        h("svg", {"viewBox":"0 0 44 32","fill":"none","stroke":"currentColor","stroke-width":"2","stroke-linecap":"round"},
                            h("path", {"data-draw":"","d":"M10 22a12 12 0 0 1 24 0"}),
                            h("rect", {"data-draw":"","x":"6","y":"18","width":"6","height":"10","rx":"2"}),
                            h("rect", {"data-draw":"","x":"32","y":"18","width":"6","height":"10","rx":"2"})),
                        h("span", {}, "Listening")),
                    h("div", {class:"intro-data-card","data-skill-card":"4"},
                        h("svg", {"viewBox":"0 0 44 32","fill":"none","stroke":"currentColor","stroke-width":"2","stroke-linecap":"round"},
                            h("rect", {"data-draw":"","x":"17","y":"4","width":"10","height":"16","rx":"5"}),
                            h("path", {"data-draw":"","d":"M11 16a11 11 0 0 0 22 0M22 27v3"})),
                        h("span", {}, "Speaking"))))
        ]
    },
    {
        type: "personas", layout: "section",
        attrs: {"aria-labelledby":"users-title"},
        blocks: [
            h("p", {class:"eyebrow"}, "Who are the users?"),
            h("h2", {"id":"users-title"}, "Three reasons to practice"),
            h("div", {class:"personas","data-reveal":""},
                h("article", {},
                    h("img", {"src":"img/elsa/job-seekers.webp","alt":"","width":"320","height":"232","loading":"lazy"}),
                    h("h3", {}, "Job seekers"),
                    h("p", {}, "Build confidence for interviews and everyday interactions at work.")),
                h("article", {},
                    h("img", {"src":"img/elsa/students.webp","alt":"","width":"280","height":"226","loading":"lazy"}),
                    h("h3", {}, "Students"),
                    h("p", {}, "Practice for English proficiency exams, classroom discussions, and presentations.")),
                h("article", {},
                    h("img", {"src":"img/elsa/travelers.webp","alt":"","width":"325","height":"225","loading":"lazy"}),
                    h("h3", {}, "Travelers"),
                    h("p", {}, "Get comfortable speaking English in unfamiliar places.")))
        ]
    },
    {
        type: "problem", layout: "section problem",
        attrs: {"aria-labelledby":"problem-title"},
        blocks: [
            h("div", {},
                h("p", {class:"eyebrow"}, "The problem"),
                h("h2", {"id":"problem-title"}, "Learners came for pronunciation. They went elsewhere for grammar."),
                h("p", {class:"lead"}, "Beginners found ELSA’s AI experience text-heavy and turned to other apps for grammar and vocabulary practice.")),
            h("aside", {class:"project-context"},
                h("h3", {}, "Project overview"),
                h("p", {}, "Over roughly two months and across four or more time zones, one product manager, two designers, four AI team members, one UX researcher, three pedagogy team members, and five developers collaborated on the games."))
        ]
    },
    {
        type: "pivot", layout: "section story-pivot",
        attrs: {"aria-label":"From pronunciation practice to chat games"},
        blocks: [
            h("div", {class:"pivot-stage"},
                h("h2", {class:"pivot-title"},
                    h("span", {}, "Beginners needed"),
                    h("span", {}, "more than"),
                    h("span", {class:"pivot-words"},
                        h("span", {class:"pivot-word","data-word":"0","style":"--go:1;--gy:0%"},
                            h("i", {}, "text-heavy UI."),
                            h("span", {class:"strike","aria-hidden":"true"})),
                        h("span", {class:"pivot-word","data-word":"1"},
                            h("i", {}, "voice-only drills."),
                            h("span", {class:"strike","aria-hidden":"true"})),
                        h("span", {class:"pivot-word","data-word":"2"},
                            h("i", {}, "separate apps."),
                            h("span", {class:"strike","aria-hidden":"true"})),
                        h("span", {class:"pivot-word pivot-word--last","data-word":"3"},
                            h("i", {}, "AI chat.")))),
                h("div", {class:"pivot-track","aria-hidden":"true"},
                    h("span", {class:"base"}),
                    h("span", {class:"tick tick--major","style":"--tick:0%"}),
                    h("span", {class:"tick tick--major","style":"--tick:25%"}),
                    h("span", {class:"tick tick--major","style":"--tick:50%"}),
                    h("span", {class:"tick tick--major","style":"--tick:75%"}),
                    h("span", {class:"fill"}),
                    h("span", {class:"knob"})),
                h("div", {class:"pivot-labels"},
                    h("div", {class:"pivot-label is-current","data-label":"0"},
                        h("b", {}, "01 · Friction"),
                        h("span", {}, "Text-heavy UI")),
                    h("div", {class:"pivot-label","data-label":"1"},
                        h("b", {}, "02 · Barrier"),
                        h("span", {}, "Voice-only drills")),
                    h("div", {class:"pivot-label","data-label":"2"},
                        h("b", {}, "03 · Drop-off"),
                        h("span", {}, "Separate apps")),
                    h("div", {class:"pivot-label","data-label":"3"},
                        h("b", {}, "04 · Insight"),
                        h("span", {}, "Beyond AI chat"))))
        ]
    },
    {
        type: "comparison", layout: "section comparison-story",
        attrs: {"id":"comparison","aria-labelledby":"ideation-title"},
        blocks: [
            h("div", {class:"comparison"},
                h("div", {class:"comparison-controls"},
                    h("p", {class:"eyebrow"}, "Ideation"),
                    h("h2", {"id":"ideation-title"}, "From voice-first to a familiar chat"),
                    h("button", {class:"compare-toggle", type:"button", hidden:"", "aria-controls":"comparison-notes"}, "Design rationale"),
                    h("p", {class:"lead", id:"comparison-notes"}, "The team tested voice-first navigation, focus mode, and a hybrid before choosing chat with clear action cards."),
                    h("p", {class:"compare-instruction"},
                        h("span", {class:"compare-full"}, "Scroll to reveal the change, or drag the divider."),
                        h("span", {class:"compare-short"}, "Drag the divider to compare."))),
                h("div", {class:"compare-host"},
                    h("div", {class:"compare-labels","aria-hidden":"true"},
                        h("span", {}, "Voice-first"),
                        h("span", {}, "Tap to answer")),
                    h("div", {class:"compare-viewport"},
                        h("div", {class:"compare-pane","id":"compare-after","aria-hidden":"true"}),
                        h("div", {class:"compare-mask"},
                            h("div", {class:"compare-pane","id":"compare-before","aria-hidden":"true"})),
                        h("div", {class:"compare-line"}),
                        h("div", {class:"compare-handle"},
                            h("button", {"type":"button","role":"slider","aria-label":"Voice-first and tap-to-answer comparison","aria-valuemin":"0","aria-valuemax":"100","aria-valuenow":"50"}, "‹ ›")))))
        ]
    },
    {
        type: "dock", layout: "dock",
        attrs: {"aria-labelledby":"dock-title"},
        blocks: [
            h("div", {class:"dock-stage"},
                h("h2", {class:"dock-title","id":"dock-title"},
                    h("span", {}, "Bring grammar"),
                    h("span", {}, "and vocabulary"),
                    h("span", {}, "into the chat.")),
                h("div", {class:"dock-draw","aria-hidden":"true"},
                    h("div", {class:"dock-box","data-box":"chat"},
                        h("em", {}, "Chat"),
                        h("div", {class:"dock-bars"},
                            ...[32, 58, 42, 74, 50, 86, 64, 80].map((size, index) =>
                                h("span", {style: `--bar-size:${size}%;--row-index:${index}`})))),
                    h("div", {class:"dock-box","data-box":"voice"},
                        h("em", {}, "Voice")),
                    h("div", {class:"dock-box","data-box":"quizzes"},
                        h("em", {}, "Quizzes")),
                    h("div", {class:"dock-box","data-box":"cards","data-wide":""},
                        h("em", {}, "Cards"))),
                h("div", {class:"dock-caption"},
                    h("span", {"data-cap":"before"}, "Before · Separate modes, text-heavy AI"),
                    h("span", {"data-cap":"after","style":"opacity:0"}, "After · Six interactive games built from reusable components")))
        ]
    },
    {
        type: "solution", layout: "section solution",
        attrs: {"aria-labelledby":"solution-title"},
        blocks: [
            h("p", {class:"eyebrow"}, "Solution"),
            h("h2", {"id":"solution-title"}, "Six games inside the conversation"),
            h("p", {class:"lead"}, "Action cards introduce each activity in context. Learners can review instructions, try an answer, and practice speaking."),
            h("div", {class:"game-story"},
                h("div", {class:"game-steps","id":"game-steps"}),
                h("div", {class:"game-stage"},
                    h("div", {class:"game-controls"},
                        h("label", {"for":"game-picker"}, "Choose a game"),
                        h("select", {"id":"game-picker","aria-describedby":"game-detail"}),
                        h("p", {"id":"game-detail","class":"mobile-game-detail"})),
                    h("div", {"id":"story-game","class":"demo-host","tabindex":"0"})))
        ]
    },
    {
        type: "feedback", layout: "section columns feedback-flow",
        attrs: {"id":"feedback-comparison","aria-labelledby":"feedback-title"},
        blocks: [
            h("div", {},
                h("p", {class:"eyebrow"}, "In-thread feedback"),
                h("h2", {"id":"feedback-title"}, "Feedback stays in the conversation"),
                h("p", {}, "Instead of resetting to a score sheet, every tap or spoken attempt lands as the next reply so learners keep their flow.")),
            h("div", {class:"feedback-phones"},
                h("div", {"id":"feedback-completed","class":"demo-host","aria-label":"Lesson completed"}),
                h("div", {"id":"feedback-summary","class":"demo-host","aria-label":"Lesson summary"}))
        ]
    },
    {
        type: "learning", layout: "section columns learning",
        attrs: {"aria-labelledby":"learning-title"},
        blocks: [
            h("div", {},
                h("p", {class:"eyebrow"}, "Introduction and learning"),
                h("h2", {"id":"learning-title"}, "Introduce the rules as learners play"),
                h("p", {}, "Instruction overlays teach each mechanic in context. Definition cards give learners the vocabulary they need before a challenge.")),
            h("div", {"id":"learning-game","class":"demo-host","tabindex":"0"})
        ]
    },
    {
        type: "results", layout: "section",
        attrs: {"aria-labelledby":"results-title"},
        blocks: [
            h("p", {class:"eyebrow"}, "Results · 90 days"),
            h("h2", {"id":"results-title"}, "More starts didn’t guarantee more completions"),
            h("div", {class:"metrics results","data-reveal":""},
                h("div", {},
                    h("strong", {}, "~76%"),
                    h("p", {}, "Completion for Odd One Out and What’s the Match. Roleplay was at 66.3%.")),
                h("div", {},
                    h("strong", {}, "150K"),
                    h("p", {}, "Starts for Create a Sentence, the most of any game listed. Completion was 36.7%."))),
            h("div", {class:"table-wrap"},
                h("table", {"id":"results"},
                    h("caption", {}, "Game starts and completions"),
                    h("thead", {},
                        h("tr", {},
                            h("th", {"scope":"col"}, "Game"),
                            h("th", {"scope":"col"}, "Starts"),
                            h("th", {"scope":"col"}, "Completed"),
                            h("th", {"scope":"col"}, "Rate"))),
                    h("tbody", {}, ...results.map(row))))
        ]
    },
    {
        type: "learnings", layout: "section",
        attrs: {"aria-labelledby":"learnings-title","id":"learnings"},
        blocks: [
            h("div", {class:"learnings-layout"},
                h("div", {},
                    h("p", {class:"eyebrow"}, "Learnings"),
                    h("h2", {"id":"learnings-title"}, "The right amount of challenge"),
                    h("div", {class:"learnings-list","data-reveal":""},
                        h("article", {},
                            h("h3", {}, "Intermediate resilience"),
                            h("p", {}, "B1 learners stayed engaged through more complex exercises, suggesting there is room for deeper challenges.")),
                        h("article", {},
                            h("h3", {}, "Beginner friction"),
                            h("p", {}, "Heavy speaking requirements reduced completion among beginners. Early-stage games benefit from simple tap interactions.")),
                        h("article", {},
                            h("h3", {}, "Strategic direction"),
                            h("p", {}, "Introduce tactile interaction games like Unscramble Word and Unscramble Sentence to scaffold engagement before mandating vocal output.")))),
                h("div", {class:"unscramble-showcase"},
                    h("div", {"id":"unscramble-sentence","class":"demo-host"}),
                    h("div", {"id":"unscramble-word","class":"demo-host"})))
        ]
    }
];

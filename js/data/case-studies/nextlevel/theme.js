const tokens = {
    '--bg-canvas': '#10102d',
    '--text-primary': '#fafbff',
    '--text-secondary': '#c3cce8',
    '--accent-primary': '#96c6ff',
    '--accent-metric': '#96c6ff',
    '--focus-ring': '#96c6ff',
    '--border-default': '#4564b8',
    '--border-subtle': '#35436e',
    '--noise-opacity': '.18'
};
const light = {
    '--bg-canvas': '#f8fafc',
    '--text-primary': '#101939',
    '--text-secondary': '#405070',
    '--accent-primary': '#123fbf',
    '--accent-metric': '#123fbf',
    '--focus-ring': '#123fbf',
    '--border-default': '#a4b6d4',
    '--border-subtle': '#ccd6e9',
    '--noise-opacity': '.08'
};
export default {
    tokens, light, storageKey: 'nextlevel-theme', reminderAt: 80,
    colors: { dark: tokens['--bg-canvas'], light: light['--bg-canvas'] },
    stylesheet: new URL('./layout.css', import.meta.url)
};

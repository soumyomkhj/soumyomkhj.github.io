export function bindAudio({ tracks = {}, cues = [] } = {}) {
    const players = new Map();
    function play(name) {
        const track = tracks[name];
        if (!track?.src) return;
        if (!players.has(name)) {
            const player = new Audio(track.src);
            player.volume = track.volume ?? 1;
            player.loop = track.loop ?? false;
            players.set(name, player);
        }
        const player = players.get(name);
        if (!player.loop) player.currentTime = 0;
        player.play().catch(error => {
            if (error.name !== 'NotAllowedError') console.warn(error);
        });
    }
    for (const { selector, event, tracks: names, threshold = 0.5 } of cues) {
        const trigger = () => names.forEach(play);
        for (const node of document.querySelectorAll(selector)) {
            if (event === 'enter') {
                new IntersectionObserver(([entry]) => {
                    if (entry.isIntersecting && entry.intersectionRatio >= threshold) trigger();
                }, { threshold }).observe(node);
            } else node.addEventListener(event, trigger);
        }
    }
    return play;
}

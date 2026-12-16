let playerPromise;

export function loadLottie() {
    if (window.lottie) return Promise.resolve(window.lottie);
    if (!playerPromise) {
        playerPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js';
            script.onload = () => resolve(window.lottie);
            script.onerror = () => {
                playerPromise = undefined;
                script.remove();
                reject(new Error('Could not load Lottie'));
            };
            document.head.append(script);
        });
    }
    return playerPromise;
}

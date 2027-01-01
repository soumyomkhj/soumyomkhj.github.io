import { mountHero } from './data/case-studies/nextlevel/hero.js?v=kudos-chat-10';
import { mountElsaPreview } from './elsa-previews.js?v=5';

export async function mountCasePreviews(container) {
    const controller = new AbortController();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const animations = [];
    const update = () => {
        animations.forEach(({ animation, card }) => {
            if (reduced.matches) animation.currentTime = 0;
            if (reduced.matches || document.hidden || card.dataset.previewVisible !== 'true') animation.pause();
            else animation.play();
        });
    };
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => { entry.target.dataset.previewVisible = String(entry.isIntersecting); });
        update();
    });
    document.addEventListener('visibilitychange', update, { signal: controller.signal });
    reduced.addEventListener('change', update, { signal: controller.signal });
    window.addEventListener('pagehide', () => {
        controller.abort();
        observer.disconnect();
        animations.forEach(({ animation }) => animation.cancel());
    }, { once: true });

    await Promise.allSettled([...container.querySelectorAll('.case-card')].map(async card => {
        const wrapper = card.querySelector('.case-image-wrapper');
        const preview = document.createElement('div');
        preview.className = 'case-live-preview';
        preview.setAttribute('aria-hidden', 'true');
        preview.inert = true;
        wrapper.append(preview);
        if (card.id === 'nextlevel') {
            preview.classList.add('nextlevel-preview');
            preview.innerHTML = '<div class="spotlight"></div>';
            await mountHero(preview, controller.signal);
            wrapper.addEventListener('pointerenter', event => {
                if (event.pointerType !== 'touch') preview.querySelector('.spotlight')
                    .dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
            }, { signal: controller.signal });
            wrapper.addEventListener('pointerleave', () => {
                preview.querySelector('.spotlight').dispatchEvent(new PointerEvent('pointerleave'));
            }, { signal: controller.signal });
            const images = [...preview.querySelectorAll('img')];
            await Promise.all(images.map(image => image.decode()));
        } else if (card.id === 'elsa') {
            const feedback = await mountElsaPreview(preview, controller.signal);
            animations.push(...feedback.map(animation => ({ animation, card })));
        } else { preview.remove(); return; }
        card.classList.add('has-live-preview');
        observer.observe(card);
        update();
    }));
}

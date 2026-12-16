export function mountCTAArrows() {
    const THREE = window.THREE;
    const buttons = [...document.querySelectorAll('.case-card .view-btn')];
    if (!THREE || !buttons.length) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:20;';
    document.body.append(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera();
    camera.position.z = 100;
    const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-9, 0, 0), new THREE.Vector3(8, 0, 0),
        new THREE.Vector3(2, 6, 0), new THREE.Vector3(8, 0, 0), new THREE.Vector3(2, -6, 0)
    ]);
    const arrows = buttons.map(button => {
        button.innerHTML = 'View Work <span class="cta-arrow-slot" aria-hidden="true">→</span>';
        const slot = button.querySelector('.cta-arrow-slot');
        const material = new THREE.LineBasicMaterial({ depthTest: false });
        const mesh = new THREE.Line(geometry, material);
        scene.add(mesh);
        const state = { button, slot, mesh, hover: false, amount: 0, pressed: 0 };
        const link = button.closest('a');
        button.addEventListener('pointerenter', () => { state.hover = true; request(); });
        button.addEventListener('pointerleave', () => { state.hover = false; request(); });
        link.addEventListener('focus', () => { state.hover = true; request(); });
        link.addEventListener('blur', () => { state.hover = false; request(); });
        const press = () => { state.pressed = performance.now(); request(); };
        button.addEventListener('pointerdown', press);
        link.addEventListener('keydown', event => { if (event.key === 'Enter') press(); });
        return state;
    });
    let frame = 0;
    function request() { if (!frame) frame = requestAnimationFrame(draw); }
    function draw(time) {
        frame = 0;
        const w = innerWidth, h = innerHeight;
        if (canvas.clientWidth !== w || canvas.clientHeight !== h || canvas.width !== Math.round(w * renderer.getPixelRatio())) {
            renderer.setSize(w, h);
        }
        camera.left = -w / 2; camera.right = w / 2;
        camera.top = h / 2; camera.bottom = -h / 2;
        camera.updateProjectionMatrix();
        const clip = document.getElementById('scroll-wrapper').getBoundingClientRect();
        let moving = false;
        for (const state of arrows) {
            const rect = state.slot.getBoundingClientRect();
            state.mesh.visible = rect.top >= clip.top && rect.bottom <= clip.bottom && rect.right <= clip.right;
            state.amount += ((state.hover ? 1 : 0) - state.amount) * .16;
            const pulse = !reduced.matches && state.pressed && time - state.pressed < 260 ? Math.sin((time - state.pressed) / 260 * Math.PI) : 0;
            const amount = reduced.matches ? 0 : state.amount;
            state.mesh.position.set(rect.left + rect.width / 2 - w / 2 + amount * 5 + pulse * 7,
                h / 2 - rect.top - rect.height / 2, 0);
            state.mesh.rotation.y = amount * .45;
            state.mesh.scale.setScalar(1 + pulse * .18);
            state.mesh.material.color.set(getComputedStyle(state.button).color);
            state.slot.style.color = 'transparent';
            if (Math.abs(state.amount - (state.hover ? 1 : 0)) > .001 || pulse) moving = true;
        }
        renderer.render(scene, camera);
        if (moving) request();
    }
    addEventListener('resize', request);
    document.getElementById('scroll-wrapper').addEventListener('scroll', request, { passive: true });
    reduced.addEventListener('change', request);
    addEventListener('pagehide', () => {
        cancelAnimationFrame(frame);
        geometry.dispose();
        arrows.forEach(state => state.mesh.material.dispose());
        renderer.dispose(); canvas.remove();
    }, { once: true });
    request();
}

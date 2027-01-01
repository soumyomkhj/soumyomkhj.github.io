export function createJourneyLayer(renderer) {
    const THREE = window.THREE;
    const section = document.getElementById('journey');
    const stage = section?.querySelector('.journey-stage');
    const wrapper = document.getElementById('scroll-wrapper');
    if (!THREE || !stage || !wrapper) return () => {};

    // One line sculpture changes from aperture to clay spiral to human/AI orbit.
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera();
    camera.position.z = 1000;
    scene.add(new THREE.AmbientLight(0xffffff, .8));
    const paperLight = new THREE.DirectionalLight(0xffffff, .65);
    paperLight.position.set(-300, 400, 700);
    scene.add(paperLight);
    const samples = 420;
    const positions = new Float32Array(samples * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({
        color: 0xebd9cd, transparent: true, opacity: .18,
        depthTest: false, depthWrite: false
    });
    const model = new THREE.Line(geometry, material);
    scene.add(model);
    const uiMaterial = new THREE.LineBasicMaterial({
        color: 0xebd9cd, transparent: true, opacity: .08,
        depthTest: false, depthWrite: false
    });
    const world = new THREE.Group();
    // Rectangle outlines are excluded from the journey backdrop.
    [
        [1.7, .55, .22, -.7, .3], [1.35, .34, .16, 2.1, -.2],
        [1.9, .24, .12, .2, 1.15], [1.15, .75, .12, 3.4, .7]
    ].forEach(([w, h, z, x, y], index) => {
        const panel = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), uiMaterial);
        panel.position.set(x, y, z);
        panel.rotation.z = index * .28 - .2;
        world.add(panel);
    });

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const compact = matchMedia('(max-width: 600px) and (max-height: 620px)');
    const size = new THREE.Vector2();
    let viewportWidth = 0;
    let viewportHeight = 0;
    let morph = 0;
    let turnX = 0;
    let turnY = 0;
    let lastTime;
    let idleTime = 0;
    const focus = { visible: false, x: 0, y: 0, phase: 0 };
    window.journeyFocus = focus;

    function shape(phase, t) {
        const a = Math.PI * 2 * t;
        if (phase === 0) {
            const r = 1 + .19 * Math.cos(6 * a);
            return [r * Math.cos(a), r * Math.sin(a), .28 * Math.sin(3 * a)];
        }
        if (phase === 1) {
            const spiral = 3.5 * a;
            const r = .12 + 1.13 * t;
            return [r * Math.cos(spiral), r * Math.sin(spiral), .32 * Math.sin(5 * a)];
        }
        const b = 3 * a;
        return [Math.cos(4 * a) * Math.cos(b), Math.sin(4 * a) * Math.cos(b), Math.sin(b)];
    }

    // Three.js vectors supply a spring with release momentum for every photo.
    const photos = [...section.querySelectorAll('[data-photo]')].map(element => {
        const paperGeometry = new THREE.PlaneGeometry(1, 1, 24, 24);
        const paperCanvas = document.createElement('canvas');
        const paperTexture = new THREE.CanvasTexture(paperCanvas);
        const paperMaterial = new THREE.MeshStandardMaterial({ map: paperTexture,
            roughness: .94, metalness: 0,
            transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
        const tint = { value: 0 };
        paperMaterial.onBeforeCompile = shader => {
            shader.uniforms.uPaperColor = tint;
            shader.fragmentShader = 'uniform float uPaperColor;\n' + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
                `#include <map_fragment>
                 float luminance = dot(diffuseColor.rgb, vec3(.299,.587,.114));
                 vec3 mono = mix(vec3(.102,.157,.173), vec3(.922,.851,.804), luminance);
                 diffuseColor.rgb = mix(mono, diffuseColor.rgb, uPaperColor);`);
        };
        const paper = new THREE.Mesh(paperGeometry, paperMaterial);
        paper.visible = false;
        scene.add(paper);
        const motion = {
            element, position: new THREE.Vector2(), velocity: new THREE.Vector2(),
            target: new THREE.Vector2(), pointerId: null, start: new THREE.Vector2(),
            paper, paperGeometry, tint, hover: 0, bend: 0, ready: false,
            grab: new THREE.Vector2(), hoverPoint: new THREE.Vector2(), sheet: new Float32Array(625), sheetVelocity: new Float32Array(625)
        };
        const image = element.querySelector('img');
        image.decode().then(() => {
            const caption = element.querySelector('figcaption');
            const paintPaper = () => {
                const width = element.offsetWidth;
                const height = element.offsetHeight;
                if (!width || !height) return;
                // Match the DOM dimensions so differently sized photographs
                // retain the same caption size and the same 30px caption band.
                const scale = 3;
                paperCanvas.width = Math.ceil(width * scale);
                paperCanvas.height = Math.ceil(height * scale);
                const ctx = paperCanvas.getContext('2d');
                ctx.scale(scale, scale);
                ctx.fillStyle = '#ebd9cd';
                ctx.fillRect(0, 0, width, height);
                const current = element.querySelector('img');
                ctx.drawImage(current, current.offsetLeft, current.offsetTop, current.offsetWidth, current.offsetHeight);
                const type = getComputedStyle(caption);
                ctx.fillStyle = '#1a282c';
                ctx.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(caption.textContent, width / 2, caption.offsetTop + caption.offsetHeight / 2,
                    width - 16);
                paperTexture.needsUpdate = true;
                motion.ready = true;
            };
            paintPaper();
            element.addEventListener('photochange', paintPaper);
            new ResizeObserver(paintPaper).observe(element);
            document.fonts?.ready.then(paintPaper);
        }).catch(() => {});
        element.addEventListener('pointerenter', () => { motion.hovered = true; });
        element.addEventListener('pointerleave', () => { motion.hovered = false; });
        element.addEventListener('pointerdown', event => {
            if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
            motion.pointerId = event.pointerId;
            const grabRect = element.getBoundingClientRect();
            motion.grab.set((event.clientX - grabRect.left) / grabRect.width - .5,
                .5 - (event.clientY - grabRect.top) / grabRect.height);
            motion.start.set(event.clientX - motion.target.x, event.clientY - motion.target.y);
            element.setPointerCapture(event.pointerId);
        });
        element.addEventListener('pointermove', event => {
            if (event.pointerType !== 'touch' && motion.pointerId === null) {
                // Convert the pointer into the card's rotated local coordinates.
                const rect = element.getBoundingClientRect();
                const angle = -(parseFloat(element.style.getPropertyValue('--base-rotation')) || 0) * Math.PI / 180;
                const px = event.clientX - (rect.left + rect.width / 2);
                const py = event.clientY - (rect.top + rect.height / 2);
                motion.hoverPoint.set(
                    THREE.MathUtils.clamp((px*Math.cos(angle)-py*Math.sin(angle))/element.offsetWidth, -.5, .5),
                    THREE.MathUtils.clamp(-(px*Math.sin(angle)+py*Math.cos(angle))/element.offsetHeight, -.5, .5));
            }
            if (motion.pointerId !== event.pointerId) return;
            const dx = event.clientX - motion.start.x;
            const dy = event.clientY - motion.start.y;
            motion.target.set(dx, dy);
        });
        const release = event => {
            if (motion.pointerId !== event.pointerId) return;
            motion.pointerId = null;
            motion.velocity.multiplyScalar(.25);
        };
        element.addEventListener('pointerup', release);
        element.addEventListener('pointercancel', release);
        return motion;
    });

    function updatePhotos(dt) {
        const step = Math.min(2, dt * 60);
        for (const photo of photos) {
            if (reduced.matches) {
                photo.position.copy(photo.target);
                photo.velocity.set(0, 0);
            } else {
                photo.velocity.add(photo.target.clone().sub(photo.position).multiplyScalar(.075 * step));
                photo.velocity.multiplyScalar(Math.pow(.81, step));
                photo.position.add(photo.velocity.clone().multiplyScalar(step));
            }
            photo.element.style.setProperty('--drag-x', `${photo.position.x.toFixed(1)}px`);
            photo.element.style.setProperty('--drag-y', `${photo.position.y.toFixed(1)}px`);
            photo.element.style.setProperty('--tilt-x', `${THREE.MathUtils.clamp(photo.position.x * .055, -12, 12).toFixed(2)}deg`);
            photo.element.style.setProperty('--tilt-y', `${THREE.MathUtils.clamp(-photo.position.y * .045, -10, 10).toFixed(2)}deg`);
            // Bound the rotated, tilted silhouette rather than its unrotated box.
            if (window.journeyState?.active === 0) {
                const bounds = photo.element.closest('.journey-panel').getBoundingClientRect();
                const card = photo.element.getBoundingClientRect();
                const inset = 18;
                const correctX = card.left < bounds.left + inset ? bounds.left + inset - card.left :
                    card.right > bounds.right - inset ? bounds.right - inset - card.right : 0;
                const correctY = card.top < bounds.top + inset ? bounds.top + inset - card.top :
                    card.bottom > bounds.bottom - inset ? bounds.bottom - inset - card.bottom : 0;
                if (correctX || correctY) {
                    photo.position.x += correctX;
                    photo.position.y += correctY;
                    photo.target.x += correctX;
                    photo.target.y += correctY;
                    photo.velocity.set(0, 0);
                    photo.element.style.setProperty('--drag-x', `${photo.position.x.toFixed(1)}px`);
                    photo.element.style.setProperty('--drag-y', `${photo.position.y.toFixed(1)}px`);
                }
            }
        }
    }

    return function renderJourney(time) {
        const dt = lastTime === undefined ? 1 / 60 : Math.min(.05, Math.max(0, time - lastTime));
        lastTime = time;
        focus.visible = false;
        updatePhotos(dt);
        if (!section.classList.contains('is-enhanced') || compact.matches) return;
        const bounds = stage.getBoundingClientRect();
        const clip = wrapper.getBoundingClientRect();
        const view = renderer.domElement.getBoundingClientRect();
        const left = Math.max(bounds.left, clip.left);
        const right = Math.min(bounds.right, clip.right);
        const top = Math.max(bounds.top, clip.top);
        const bottom = Math.min(bounds.bottom, clip.bottom);
        if (right <= left || bottom <= top || !view.width || !view.height) return;
        const resting = reduced.matches;
        if (!resting) idleTime += dt;

        if (viewportWidth !== view.width || viewportHeight !== view.height) {
            viewportWidth = view.width;
            viewportHeight = view.height;
            camera.left = -view.width / 2;
            camera.right = view.width / 2;
            camera.top = view.height / 2;
            camera.bottom = -view.height / 2;
            camera.updateProjectionMatrix();
        }
        const state = window.journeyState || { active: 0, x: 0, y: 0, converged: false };
        photos.forEach(photo => {
            const rect = photo.element.getBoundingClientRect();
            const visible = state.active === 0 && photo.ready;
            photo.paper.visible = visible;
            photo.paper.material.opacity = photo.element.hasAttribute('data-changing')
                ? Number(getComputedStyle(photo.element).opacity) : 1;
            photo.element.classList.toggle('has-paper-mesh', visible);
            if (!visible) return;
            photo.hover += ((photo.hovered || photo.pointerId !== null ? 1 : 0) - photo.hover) * .12;
            const bendTarget = reduced.matches ? 0 : photo.velocity.x * .009 + photo.hover * .065;
            photo.bend += (bendTarget - photo.bend) * .12;
            const vertices = photo.paperGeometry.attributes.position;
            const sheetStep = Math.min(1.5, dt * 60);
            for (let i = 0; i < vertices.count; i++) {
                const x = vertices.getX(i), y = vertices.getY(i);
                const row = Math.floor(i / 25), col = i % 25;
                let neighbors = 0, count = 0;
                for (const j of [col > 0 ? i-1 : -1, col < 24 ? i+1 : -1,
                    row > 0 ? i-25 : -1, row < 24 ? i+25 : -1]) {
                    if (j >= 0) { neighbors += photo.sheet[j]; count++; }
                }
                const dragging = photo.pointerId !== null;
                const anchor = dragging ? photo.grab : photo.hoverPoint;
                const distance = Math.hypot(x-anchor.x, y-anchor.y);
                const edge = Math.max(Math.abs(anchor.x), Math.abs(anchor.y)) * 2;
                const corner = Math.abs(anchor.x * anchor.y) * 4;
                const hoverPull = photo.hover * (.018 + edge*.07 + corner*.13);
                const pull = Math.exp(-distance * distance * (dragging ? 12 : 15)) * rect.width *
                    (dragging ? .15 : hoverPull);
                const inertia = (photo.velocity.x * (x-photo.grab.x) + photo.velocity.y * (y-photo.grab.y)) * -1.5;
                const twist = (x-photo.grab.x)*(y-photo.grab.y)*photo.bend*rect.width*3;
                const corners = Math.pow(Math.abs(x*y)*4, 2);
                const flutter = Math.sin(time*9 + x*5 + y*4) * corners *
                    Math.min(15, photo.velocity.length()*.9 + (dragging ? 4 : 0));
                const curl = corners * rect.width * (.012 + photo.hover*.025);
                const target = reduced.matches ? 0 : pull + inertia + twist + curl + flutter;
                const force = (target-photo.sheet[i])*.055 + (neighbors/Math.max(1,count)-photo.sheet[i])*.12;
                photo.sheetVelocity[i] = (photo.sheetVelocity[i]+force*sheetStep)*Math.pow(.87,sheetStep);
                photo.sheet[i] += photo.sheetVelocity[i]*sheetStep;
                vertices.setZ(i, photo.sheet[i]);
            }
            vertices.needsUpdate = true;
            photo.paperGeometry.computeVertexNormals();
            photo.paper.position.set(rect.left - view.left + rect.width / 2 - view.width / 2,
                view.height / 2 - (rect.top - view.top + rect.height / 2) + photo.hover * 5, 20);
            photo.paper.scale.set(photo.element.offsetWidth, photo.element.offsetHeight, 1);
            const rotation = parseFloat(photo.element.style.getPropertyValue('--base-rotation')) || 0;
            photo.paper.rotation.set(photo.bend * .75, photo.bend * 1.6, -rotation * Math.PI / 180 + photo.velocity.y * .003);
            photo.paper.renderOrder = 30 + Number(photo.element.style.zIndex || 0);
            photo.tint.value = photo.hover;
        });
        const scrollMorph = Math.min(2, (state.progress || 0) * 2);
        morph += (scrollMorph - morph) * (reduced.matches ? 1 : .07);
        const from = Math.floor(morph);
        const to = Math.min(2, from + 1);
        const blend = morph - from;
        photos.forEach((photo, index) => {
            const travel = reduced.matches ? 0 : (state.progress || 0) * 100;
            const directions = [[-.12, -.3], [.18, -.18], [-.12, -1], [.35, .5]];
            const [dx, dy] = directions[index % directions.length];
            photo.element.style.setProperty('--scroll-drift', `${travel * dy}px`);
            photo.element.style.setProperty('--scroll-drift-x', `${travel * dx}px`);
        });
        for (let i = 0; i < samples; i++) {
            const t = i / (samples - 1);
            const a = shape(from, t);
            const b = shape(to, t);
            for (let axis = 0; axis < 3; axis++) positions[i * 3 + axis] = a[axis] * (1 - blend) + b[axis] * blend;
        }
        geometry.attributes.position.needsUpdate = true;
        turnX += ((reduced.matches ? 0 : state.y) - turnX) * .08;
        turnY += ((reduced.matches ? 0 : state.x) - turnY) * .08;
        const radius = Math.min(bounds.width * .25, bounds.height * .3, 220);
        model.scale.setScalar(radius * (1 + (reduced.matches ? 0 : Math.sin(idleTime * .7) * .025)));
        model.position.set(left - view.left + bounds.width * .73 - view.width / 2,
            view.top - top + (view.height - bounds.height) / 2 + Math.min(70, bounds.height * .08), 0);
        // The central form stays anchored; the surrounding interface fragments
        // revolve around it as the journey progresses.
        model.rotation.set(turnX * .12 + (reduced.matches ? 0 : Math.sin(idleTime * .31) * .22),
            turnY * .14 + (reduced.matches ? 0 : idleTime * .14),
            state.active * .08 + (reduced.matches ? 0 : Math.sin(idleTime * .23) * .12));
        // Publish the sculpture's screen-space pivot for the particle camera.
        focus.visible = !resting;
        focus.x = model.position.x / (view.width / 2);
        focus.y = model.position.y / (view.height / 2);
        focus.phase = idleTime;
        world.rotation.set(0, 0, reduced.matches ? state.active * .08 : time * .08 + state.active * .16);
        world.scale.setScalar(1 + state.active * .06);
        material.opacity = state.converged ? .12 : state.active === 2 ? .2 : .15;
        world.position.copy(model.position);
        world.scale.setScalar(radius);
        uiMaterial.opacity = state.active === 2 ? .16 : .1;

        renderer.getSize(size);
        const scaleX = size.x / view.width;
        const scaleY = size.y / view.height;
        renderer.setScissor((left - view.left) * scaleX,
            (view.bottom - bottom) * scaleY,
            (right - left) * scaleX, (bottom - top) * scaleY);
        renderer.setScissorTest(true);
        renderer.autoClear = false;
        renderer.render(scene, camera);
        renderer.autoClear = true;
        renderer.setScissorTest(false);
    };
}

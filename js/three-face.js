export async function createPortraitLayer(renderer, state) {
    const { element, caption, frames } = state;
    const portrait = element.querySelector('.face-base');
    await portrait.decode();
    await frames[state.selected].decode().catch(() => {});

    const THREE = window.THREE;
    const canvas = renderer.domElement;
    const scrollWrapper = element.closest('#scroll-wrapper');
    const container = element.closest('.hero-image-container');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera();
    camera.position.z = 1000;
    const group = new THREE.Group();
    scene.add(group);

    // A shallow relief keeps the illustration intact while the nose, brow,
    // cheeks and chin move at different depths as the head turns.
    const geometry = new THREE.PlaneGeometry(1, 1, 48, 48);
    const positions = geometry.attributes.position;
    const gaussian = (x, y, cx, cy, rx, ry) =>
        Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) * 2);
    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const head = gaussian(x, y, -.04, -.025, .37, .45);
        // Landmarks follow the illustration: slanted eye line, a left-of-center
        // bridge, a lower nose tip, and a chin below the moustache.
        const depth = 7 * head
            + 5 * gaussian(x, y, -.02, .31, .34, .16) // hair
            + 7 * gaussian(x, y, -.10, .17, .22, .16) // forehead
            + 4 * gaussian(x, y, -.23, .075, .12, .06) // brows
            + 4 * gaussian(x, y, .11, .04, .12, .06)
            - 5 * gaussian(x, y, -.23, .01, .09, .06) // eye sockets
            - 5 * gaussian(x, y, .11, -.025, .09, .06)
            + 13 * gaussian(x, y, -.12, -.07, .055, .16) // nose bridge
            + 11 * gaussian(x, y, -.14, -.21, .075, .065) // nose tip
            + 7 * gaussian(x, y, -.27, -.15, .13, .12) // cheeks
            + 7 * gaussian(x, y, .15, -.15, .14, .12)
            + 5 * gaussian(x, y, -.08, -.36, .19, .09); // chin
        positions.setZ(i, depth);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    const flatGeometry = new THREE.PlaneGeometry(1, 1);
    function layer(parent, z, surface = geometry) {
        const texture = new THREE.Texture();
        const material = new THREE.MeshBasicMaterial({
            map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false
        });
        const mesh = new THREE.Mesh(surface, material);
        mesh.renderOrder = z;
        mesh.position.z = z;
        parent.add(mesh);
        return mesh;
    }

    function setImage(mesh, image) {
        mesh.material.map.image = image;
        mesh.material.map.needsUpdate = true;
    }

    const face = layer(group, 0);
    setImage(face, portrait);
    const highlight = {
        center: { value: new THREE.Vector2(.5, .5) },
        strength: { value: 0 }
    };
    // The supplied portrait has an abrupt alpha edge under the beard.
    // Feather that edge on the rendered face so it reads as a silhouette.
    face.material.onBeforeCompile = shader => {
        shader.uniforms.uHighlightCenter = highlight.center;
        shader.uniforms.uHighlightStrength = highlight.strength;
        shader.fragmentShader = shader.fragmentShader.replace(
            'void main() {',
            'uniform vec2 uHighlightCenter;\n uniform float uHighlightStrength;\n void main() {'
        );
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             diffuseColor.a *= smoothstep(0.095, 0.17, vUv.y);
             vec2 glowUV = (vUv - uHighlightCenter) / vec2(0.29, 0.34);
             float ripple = sin(vUv.x * 19.0 + vUv.y * 11.0) * 0.07
                 + sin(vUv.x * 37.0 - vUv.y * 23.0) * 0.035;
             float glow = exp(-dot(glowUV, glowUV) * (1.9 + ripple));
             diffuseColor.rgb = mix(diffuseColor.rgb,
                 diffuseColor.rgb + vec3(0.22, 0.17, 0.105),
                 glow * uHighlightStrength * 0.7);
             // The glint is a specular point, so it drifts opposite the light.
             // It is deliberately tiny and slightly elliptical rather than an eye tracker.
             vec2 glintShift = -(uHighlightCenter - vec2(0.5)) * 0.018
                 + vec2(-0.003, 0.004);
             vec2 leftGlint = vec2(0.35, 0.535) + glintShift;
             vec2 rightGlint = vec2(0.55, 0.505) + glintShift;
             vec2 leftDelta = (vUv - leftGlint) / vec2(0.004, 0.0027);
             vec2 rightDelta = (vUv - rightGlint) / vec2(0.004, 0.0027);
             float glint = 1.0 - smoothstep(0.55, 1.0, length(leftDelta));
             glint += 1.0 - smoothstep(0.55, 1.0, length(rightDelta));
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.78),
                 min(glint, 1.0) * (0.65 + 0.35 * uHighlightStrength));`
        );
    };
    let current = layer(group, 1);
    let previous = layer(group, 2);
    current.visible = previous.visible = false;

    const lettering = document.createElement('canvas');
    lettering.width = 720;
    lettering.height = 96;
    const context = lettering.getContext('2d');
    const fontFamily = getComputedStyle(caption).fontFamily;
    const copy = layer(scene, 3, flatGeometry);
    setImage(copy, lettering);
    copy.scale.set(240, 32, 1);

    const size = new THREE.Vector2();
    let viewportWidth = 0;
    let viewportHeight = 0;
    let displayed = -1;
    let displayedCopy;
    let changeTime = 0;
    let lastTime;
    let aimX = 0;
    let aimY = 0;
    let glowAmount = 0;
    let contextLost = false;

    canvas.addEventListener('webglcontextlost', () => {
        contextLost = true;
        container.classList.remove('has-three-portrait');
    });
    canvas.addEventListener('webglcontextrestored', () => { contextLost = false; });
    document.fonts?.addEventListener('loadingdone', () => { displayedCopy = undefined; });

    return function renderPortrait(now) {
        if (contextLost) return;
        const bounds = element.getBoundingClientRect();
        const view = canvas.getBoundingClientRect();
        const clip = scrollWrapper.getBoundingClientRect();
        if (bounds.bottom < clip.top || caption.getBoundingClientRect().top > clip.bottom ||
            !view.width || !view.height) return;

        if (viewportWidth !== view.width || viewportHeight !== view.height) {
            viewportWidth = view.width;
            viewportHeight = view.height;
            camera.left = -view.width / 2;
            camera.right = view.width / 2;
            camera.top = view.height / 2;
            camera.bottom = -view.height / 2;
            camera.updateProjectionMatrix();
        }

        const dt = lastTime === undefined ? 0 : Math.min(now - lastTime, .05);
        lastTime = now;
        const ease = reduced.matches ? 1 : 1 - Math.exp(-13 * dt);
        aimX += ((reduced.matches ? 0 : state.x) - aimX) * ease;
        aimY += ((reduced.matches ? 0 : state.y) - aimY) * ease;
        const glowEase = reduced.matches ? 1 : 1 - Math.exp(-8 * dt);
        glowAmount += ((state.hovered && !reduced.matches ? 1 : 0) - glowAmount) * glowEase;
        highlight.center.value.set((aimX + 1) / 2, (1 - aimY) / 2);
        highlight.strength.value = glowAmount;
        group.position.set(bounds.left - view.left + (bounds.width - view.width) / 2,
            view.top - bounds.top + (view.height - bounds.height) / 2, 0);
        group.scale.set(bounds.width, bounds.height, 1);
        group.rotation.set(aimY * -.14, aimX * .19, aimX * -.025);
        face.position.set(0, 0, 0);

        const frame = frames[state.selected];
        if (displayed !== state.selected && frame.naturalWidth) {
            [current, previous] = [previous, current];
            setImage(current, frame);
            current.visible = true;
            current.renderOrder = 2;
            previous.renderOrder = 1;
            changeTime = now;
            displayed = state.selected;
        }
        const amount = !previous.visible || reduced.matches ? 1 : Math.min(1, (now - changeTime) / .07);
        const blend = THREE.MathUtils.smoothstep(amount, 0, 1);
        current.material.opacity = blend;
        previous.material.opacity = 1 - blend;
        previous.visible = previous.visible && blend < 1;
        current.position.set(0, 0, 5);
        previous.position.copy(current.position);

        if (displayedCopy !== caption.textContent) {
            displayedCopy = caption.textContent;
            context.clearRect(0, 0, lettering.width, lettering.height);
            context.font = `400 43px ${fontFamily}`;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillStyle = '#ebd9cd';
            context.fillText(displayedCopy, lettering.width / 2, lettering.height / 2, lettering.width);
            copy.material.map.needsUpdate = true;
        }
        const label = caption.getBoundingClientRect();
        copy.position.set(label.left - view.left + (label.width - view.width) / 2,
            view.top - label.top + view.height / 2 - 24, 0);
        copy.rotation.z = aimX * -.025;

        renderer.getSize(size);
        const scaleX = size.x / view.width;
        const scaleY = size.y / view.height;
        renderer.setScissor(
            (clip.left - view.left) * scaleX,
            (view.bottom - clip.bottom) * scaleY,
            clip.width * scaleX,
            clip.height * scaleY
        );
        renderer.setScissorTest(true);
        renderer.autoClear = false;
        renderer.render(scene, camera);
        renderer.autoClear = true;
        renderer.setScissorTest(false);
        container.classList.add('has-three-portrait');
    };
}

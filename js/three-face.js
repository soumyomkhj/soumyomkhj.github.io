import { createFaceRelief, reliefShader } from './face-relief.js?v=3';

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
    const relief = createFaceRelief(THREE);
    for (let i = 0; i < positions.count; i++) {
        positions.setZ(i, relief.heightAt(positions.getX(i) + .5, positions.getY(i) + .5) * 439);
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
        gaze: { value: new THREE.Vector2() },
        strength: { value: 0 }
    };
    // The supplied portrait has an abrupt alpha edge under the beard.
    // Feather that edge on the rendered face so it reads as a silhouette.
    face.material.onBeforeCompile = shader => {
        shader.uniforms.uHighlightCenter = highlight.center;
        shader.uniforms.uFaceRelief = { value: relief.texture };
        shader.uniforms.uGaze = highlight.gaze;
        shader.uniforms.uHighlightStrength = highlight.strength;
        shader.fragmentShader = shader.fragmentShader.replace(
            'void main() {',
            reliefShader + '\n uniform vec2 uHighlightCenter;\n uniform vec2 uGaze;\n uniform float uHighlightStrength;\n void main() {'
        );
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             diffuseColor.a *= smoothstep(0.095, 0.17, vUv.y);
             float surfaceHeight = faceHeight(vUv);
             vec3 surfaceNormal = faceNormal(vUv);
             vec3 lightPosition = vec3(0.46 + uGaze.x * 0.95, 0.56 - uGaze.y * 0.95, 0.30);
             vec3 lightDirection = normalize(lightPosition - vec3(vUv, surfaceHeight));
             float diffuse = max(dot(surfaceNormal, lightDirection), 0.0);
             float visibility = faceShadow(vUv, lightDirection, surfaceHeight);
             float fill = 0.58 + 0.06 * max(surfaceNormal.y, 0.0);
             float key = diffuse * visibility * 0.53;
             vec3 halfVector = normalize(lightDirection + vec3(0.0, 0.0, 1.0));
             float specular = pow(max(dot(surfaceNormal, halfVector), 0.0), 32.0)
                 * visibility * diffuse * 0.035;
             vec3 litColor = diffuseColor.rgb * (fill + key)
                 + vec3(1.0, 0.95, 0.87) * specular;
             diffuseColor.rgb = mix(diffuseColor.rgb, litColor, uHighlightStrength);
             // Track the page-wide pointer independently of the portrait hover light.
             vec2 glintShift = uGaze * vec2(0.012, -0.009)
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
        highlight.gaze.value.lerp(new THREE.Vector2(
            reduced.matches ? 0 : state.gazeX || 0,
            reduced.matches ? 0 : state.gazeY || 0), ease);
        aimX += ((reduced.matches ? 0 : state.x) - aimX) * ease;
        aimY += ((reduced.matches ? 0 : state.y) - aimY) * ease;
        const glowEase = reduced.matches ? 1 : 1 - Math.exp(-8 * dt);
        glowAmount += ((reduced.matches ? 0 : .55) - glowAmount) * glowEase;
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

export function mountContactGlow() {
    const host = document.querySelector('#talk-to-me .contact-content');
    if (!host) return;
    const scroll = document.getElementById('scroll-wrapper');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer, scene, camera, uniforms, frame, started;
    let active = false;

    function init() {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
        const canvas = renderer.domElement;
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1';
        host.prepend(canvas);
        scene = new THREE.Scene();
        camera = new THREE.Camera();
        uniforms = { size: { value: new THREE.Vector2() }, phase: { value: 0 } };
        const material = new THREE.ShaderMaterial({
            uniforms, transparent: true,
            vertexShader: `
                varying vec2 st;
                void main() {
                    st = uv;
                    gl_Position = vec4(position.xy, 0., 1.);
                }`,
            fragmentShader: `
                varying vec2 st;
                uniform vec2 size;
                uniform float phase;
                float hash(vec2 p) {
                    vec3 q = fract(p.xyx * .1031);
                    q += dot(q, q.yzx + 33.33);
                    return fract((q.x + q.y) * q.z);
                }
                float noise(vec2 p) {
                    vec2 i = floor(p), f = fract(p);
                    f = f*f*(3.-2.*f);
                    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                               mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
                }
                float field(vec2 p) {
                    return .58*noise(p)+.29*noise(p*2.13+5.)+.13*noise(p*4.3);
                }
                void main() {
                    // Time affects only the light sampled at each fixed grid point.
                    vec2 grid = (st-.5)*size/9.;
                    float radius = length(fract(grid+.5)-.5)*9.;
                    float dotMask = 1.-smoothstep(.95,1.65,radius);
                    if (dotMask == 0.) discard;
                    vec2 cell = floor(grid+.5)*9./size+.5;
                    vec2 p = cell*vec2(3.4,2.1);
                    float warp = field(p+vec2(-phase*1.7, phase*1.3));
                    float n = field(p+2.4*warp-vec2(phase*2.,0.));
                    float d = cell.x + .34*(cell.y-.5) + .82*(n-.5) - mix(-.65,1.65,phase);
                    float glow = exp(-9.*d*d);
                    vec3 tint = mix(vec3(.25,.76,.73), vec3(.99,.81,.64), smoothstep(-.17,.14,d));
                    float edge = smoothstep(.04,.46,abs(cell.y-.5));
                    gl_FragColor = vec4(tint, dotMask*glow*(.24+.58*edge));
                }`
        });
        scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    }

    function draw(now) {
        uniforms.phase.value = Math.min(1, (now-started)/5200);
        renderer.render(scene, camera);
        if (uniforms.phase.value < 1) frame = requestAnimationFrame(draw);
        else renderer.domElement.hidden = true;
    }

    function check() {
        const remaining = scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop;
        const end = remaining <= 1 && scroll.scrollTop > 0 && !motion.matches;
        if (end === active) return;
        active = end;
        if (!end) {
            cancelAnimationFrame(frame);
            if (renderer) renderer.domElement.hidden = true;
            return;
        }
        if (!renderer) init();
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(host.clientWidth, host.clientHeight, false);
        uniforms.size.value.set(host.clientWidth, host.clientHeight);
        renderer.domElement.hidden = false;
        started = performance.now();
        frame = requestAnimationFrame(draw);
    }
    scroll.addEventListener('scroll', check, { passive: true });
    motion.addEventListener('change', check);
    new ResizeObserver(check).observe(scroll);
    check();
}

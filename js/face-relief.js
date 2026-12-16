// Portrait-specific relief landmarks, in the image's UV coordinates.
// This is an approximate sculpted map, not depth inferred from image brightness.
const landmarks = [
    [.47, .48, .29, .37, .035], // head volume
    [.48, .76, .27, .15, .022], // hair
    [.48, .63, .21, .13, .025], // forehead
    [.35, .565, .11, .045, .012], [.55, .54, .11, .045, .012], // brows
    [.35, .535, .07, .045, -.016], [.55, .505, .07, .045, -.016], // eye sockets
    [.425, .49, .038, .11, .041], // bridge
    [.415, .425, .052, .045, .050], // nose tip
    [.33, .425, .095, .09, .026], [.60, .40, .095, .10, .028], // cheeks
    [.43, .35, .10, .035, .008], // lips
    [.43, .22, .14, .09, .024] // chin
];

export function createFaceRelief(THREE) {
    const heightAt = (u, v) => Math.max(0, landmarks.reduce((height, [x, y, rx, ry, amplitude]) =>
        height + amplitude * Math.exp(-2 * (((u - x) / rx) ** 2 + ((v - y) / ry) ** 2)), 0));
    const resolution = 256;
    const data = new Uint8Array(resolution * resolution * 4);
    for (let y = 0; y < resolution; y++) {
        for (let x = 0; x < resolution; x++) {
            const i = (y * resolution + x) * 4;
            // Pack 16-bit height into two channels to avoid contour bands in normals.
            const height = Math.round(Math.min(1, heightAt(x / (resolution - 1), y / (resolution - 1)) / .15) * 65535);
            data[i] = height >> 8;
            data[i + 1] = height & 255;
            data[i + 2] = 0;
            data[i + 3] = 255;
        }
    }
    const texture = new THREE.DataTexture(data, resolution, resolution, THREE.RGBAFormat);
    texture.magFilter = texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return { texture, heightAt };
}

export const reliefShader = `
uniform sampler2D uFaceRelief;
float faceHeight(vec2 uv) {
    return dot(texture2D(uFaceRelief, uv).rg, vec2(256.0, 1.0)) * (255.0 * 0.15 / 65535.0);
}
vec3 faceNormal(vec2 uv) {
    float e = 0.009;
    float dx = faceHeight(uv + vec2(e, 0.0)) - faceHeight(uv - vec2(e, 0.0));
    float dy = faceHeight(uv + vec2(0.0, e)) - faceHeight(uv - vec2(0.0, e));
    return normalize(vec3(-dx / (2.0 * e), -dy / (2.0 * e), 1.0));
}
float faceShadow(vec2 uv, vec3 lightDirection, float height) {
    float visibility = 1.0;
    // Trace toward the light through the same relief used by the mesh.
    // A raised nose or brow blocks the light on lower neighboring surfaces.
    vec3 ray = vec3(uv, height + 0.004);
    for (int i = 1; i <= 20; i++) {
        ray += lightDirection * 0.012;
        float gap = ray.z - faceHeight(ray.xy);
        // A broad area light gives more penumbra as the blocker gets farther
        // from the cheek, rather than projecting a hard nose silhouette.
        float softness = 0.008 + float(i) * 0.0018;
        float occlusion = 1.0 - smoothstep(-softness, softness, gap);
        float proximity = exp(-float(i) * 0.10);
        visibility = min(visibility, 1.0 - occlusion * proximity);
    }
    return mix(0.78, 1.0, visibility);
}
`;

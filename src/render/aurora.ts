import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, type Object3D } from 'three';

/**
 * Aurora (R10 Frostfjord, issue #161): three soft ribbon curtains hung low over the northern sky of the dome, green at the foot fading to violet, rays running up them, drifting slowly.
 * One draw call each (3 in all); the shape and the animation are all in the vertex and fragment shaders (no per-frame work on the CPU but one uniform). A theme opts in with `sky.aurora`;
 * a theme without it never builds this, so the Bay's scene is untouched. The scene calls `setNight` from `setTime` (0 by day, 1 deep in the night) and moves the group with the camera.
 */
const VERT = `uniform float uT, uA0, uSpan, uR, uH; varying vec2 vUv;
void main() {
  vUv = uv;
  float a = uA0 + uv.x * uSpan + 0.12 * sin(uv.x * 5.0 + uT * 0.11);
  float h = (0.03 + uv.y * uH) * (1.0 + 0.18 * sin(uv.x * 6.0 + uT * 0.17 + uv.y * 1.5));
  float r = uR * (1.0 + 0.04 * sin(uv.x * 9.0 + uT * 0.23));
  vec3 p = vec3(sin(a) * r, h * uR, -cos(a) * r);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FRAG = `uniform float uT, uInt, uSeed; varying vec2 vUv;
void main() {
  float x = vUv.x, y = vUv.y;
  float rays = 0.5 + 0.5 * sin(x * 90.0 + 5.0 * sin(x * 17.0 + uT * 0.3 + uSeed) + uT * 0.25 + y * 6.0 * sin(x * 9.0 + uSeed));
  rays = mix(0.62, 1.0, rays);
  float body = 0.7 + 0.3 * sin(x * 7.0 + uT * 0.12 + uSeed * 3.0);
  float fade = smoothstep(0.0, 0.2 + 0.08 * sin(x * 23.0 + uT * 0.2), y) * (0.3 + 0.7 * exp(-y * 3.2)) * pow(1.0 - y, 1.3) * pow(sin(3.14159 * x), 0.6);
  vec3 c = mix(vec3(0.18, 1.0, 0.55), vec3(0.55, 0.28, 0.95), smoothstep(0.3, 0.95, y));
  gl_FragColor = vec4(c * 0.9, fade * rays * body * uInt * 0.55);
}`;

export interface Aurora { object: Object3D; setNight(k: number): void }

export function createAurora(R: number): Aurora {
  const N = 72, M = 10, pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { pos.push(0, 0, 0); uvs.push(i / N, j / M); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  const mats: ShaderMaterial[] = [];
  const group = new Mesh(); // (an empty parent that follows the camera)
  // (azimuth start, span, radius, height, phase) in radians, fractions of the dome radius
  for (const [a0, span, rf, hh, seed] of [[-0.9, 1.9, 0.82, 0.3, 0.0], [0.7, 1.7, 0.78, 0.22, 2.1], [-2.5, 1.6, 0.8, 0.26, 4.2]] as const) {
    const m = new ShaderMaterial({
      uniforms: { uT: { value: 0 }, uInt: { value: 0 }, uA0: { value: a0 }, uSpan: { value: span }, uR: { value: R * rf }, uH: { value: hh }, uSeed: { value: seed } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false,
    });
    mats.push(m);
    const mesh = new Mesh(geo, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 0;
    mesh.onBeforeRender = () => { m.uniforms.uT!.value = performance.now() / 1000; };
    group.add(mesh);
  }
  group.visible = false;
  return { object: group, setNight(k) { group.visible = k > 0.02; for (const m of mats) m.uniforms.uInt!.value = k; } };
}

import { BufferGeometry, CanvasTexture, DoubleSide, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, Color, type Camera, type Scene } from 'three';
import { theme } from '../theme';
import { Builder, blob, col, mixc, smooth, type RGB, type V } from '../theme/geo';
import { MAX_BIRDS, MAX_DUCKS, MAX_FISH, type Wildlife } from '../town/wildlife';
import { withSkyOcc } from './skyocc';

/** Draw distances (world units from the camera): beyond them an animal is not drawn at all (it would be a speck). */
const BIRD_R = 70, DUCK_R = 50, FISH_R = 35;

const BIRD = { back: col(0x8b7766), belly: col(0xf0dfc6), wing: col(0x6f5c4e), beak: col(0xf0a030), tail: col(0x5a4a40) };
const DUCK = { body: col(0xb08a5e), belly: col(0xe9dcc2), head: col(0x2f8a64), wing: col(0x7c5e3e), beak: col(0xf2b230), feet: col(0xe88a2a), ring: col(0xf4f0e6) };
/** Instance tints (multiply the baked colours): a little variety per animal. */
const BIRD_TINT = [0xffffff, 0xf4d9c0, 0xd6e0f4, 0xe9e2c6].map((h) => new Color(h));
const DUCK_TINT = [0xffffff, 0xf2e2cc, 0xe0ecd8].map((h) => new Color(h));

/** One bird in local space (facing +x, y up, about 0.2 long). `wing`: lift in radians (positive raises the tip), or 0 with `fold` for wings tucked in. */
function birdGeo(wing: number, fold = false): BufferGeometry {
  const b = new Builder(), C = BIRD;
  blob(b, [0, 0.05, 0], [0.07, 0.045, 0.04], (_i, _j, p) => mixc(C.belly, C.back, smooth(0.035, 0.065, p[1])), { rows: 4, cols: 7 });
  blob(b, [0.065, 0.098, 0], [0.036, 0.034, 0.033], (_i, _j, p) => mixc(C.belly, C.back, smooth(0.085, 0.115, p[1])), { rows: 4, cols: 7 });
  blob(b, [0.107, 0.094, 0], [0.022, 0.009, 0.011], () => C.beak, { rows: 2, cols: 5 });
  blob(b, [-0.085, 0.058, 0], [0.05, 0.008, 0.02], () => C.tail, { rows: 2, cols: 6 });
  for (const side of [1, -1]) {
    if (fold) { blob(b, [-0.005, 0.06, side * 0.04], [0.05, 0.026, 0.012], () => C.wing, { rows: 3, cols: 6 }); continue; }
    const xf = b.xf, th = -side * wing, c = Math.cos(th), s = Math.sin(th), y0 = 0.075, z0 = side * 0.03;
    b.xf = (p: V) => xf([p[0], y0 + (p[1] - y0) * c - (p[2] - z0) * s, z0 + (p[1] - y0) * s + (p[2] - z0) * c]);
    try { blob(b, [0, 0.075, side * 0.1], [0.045, 0.008, 0.075], () => C.wing, { rows: 3, cols: 7 }); } finally { b.xf = xf; }
  }
  return b.geometry();
}

/** One duck in local space (facing +x, body centre at y 0.05, feet at 0). */
function duckGeo(): BufferGeometry {
  const b = new Builder(), C = DUCK, k = (c: RGB) => () => c;
  blob(b, [0, 0.055, 0], [0.105, 0.058, 0.066], (_i, _j, p) => mixc(C.belly, C.body, smooth(0.04, 0.075, p[1])), { rows: 4, cols: 8 });
  blob(b, [0.07, 0.1, 0], [0.032, 0.045, 0.028], (_i, _j, p) => mixc(C.ring, C.head, smooth(0.1, 0.115, p[1])), { rows: 3, cols: 6 });
  blob(b, [0.098, 0.13, 0], [0.038, 0.036, 0.034], k(C.head), { rows: 4, cols: 7 });
  blob(b, [0.14, 0.123, 0], [0.03, 0.01, 0.017], k(C.beak), { rows: 2, cols: 6 });
  blob(b, [-0.11, 0.075, 0], [0.04, 0.022, 0.03], k(C.body), { rows: 3, cols: 6 });
  for (const s of [1, -1]) {
    blob(b, [-0.01, 0.065, s * 0.06], [0.07, 0.03, 0.014], k(C.wing), { rows: 3, cols: 6 });
    blob(b, [0, 0.008, s * 0.03], [0.026, 0.01, 0.013], k(C.feet), { rows: 2, cols: 5 });
  }
  return b.geometry();
}

/** Soft dark fish shadow (head to +x), alpha in the texture. */
function fishTexture(): CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d')!;
  const blobAt = (cx: number, cy: number, rx: number, ry: number, a: number) => {
    g.save(); g.translate(cx, cy); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  blobAt(70, 32, 40, 17, 1); blobAt(40, 32, 22, 11, 0.8); blobAt(16, 32, 14, 14, 0.7);
  return new CanvasTexture(c);
}

/**
 * Wildlife drawing: birds (three instanced meshes: wings up, down, folded), ducks (one) and fish shadows (one), 5 draw calls at most, no shadows cast.
 * `draw` writes the instances of the animals within draw distance of the camera each frame.
 */
export function createWildlife(scene: Scene, camera: Camera) {
  // A theme without birds, ducks and fish shadows (R9-TS-06) draws none. (The sim in town/wildlife.ts does not run either.)
  if (!theme().openSea.wildlife) return { draw(_w: Wildlife) {}, drawCalls: () => 0, group: new Object3D(), dispose() {} };
  const mat = withSkyOcc(new MeshLambertMaterial({ vertexColors: true })), o = new Object3D(), group = new Object3D();
  scene.add(group);
  const mk = (geo: BufferGeometry, cap: number) => {
    const m = new InstancedMesh(geo, mat, cap);
    m.frustumCulled = false; m.count = 0; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {};
    m.setColorAt(0, new Color(1, 1, 1));
    group.add(m);
    return m;
  };
  const birds = [birdGeo(0.85), birdGeo(-0.55), birdGeo(0, true)].map((g) => mk(g, MAX_BIRDS)), duck = mk(duckGeo(), MAX_DUCKS);
  // Fish: flat quads on the water, fading by a per-instance alpha.
  const fishGeo = new PlaneGeometry(0.5, 0.24).rotateX(-Math.PI / 2), alpha = new InstancedBufferAttribute(new Float32Array(MAX_FISH), 1);
  fishGeo.setAttribute('aA', alpha);
  const fishMat = new ShaderMaterial({
    uniforms: { map: { value: fishTexture() }, tint: { value: new Color(0x0c3340) } }, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float aA; varying vec2 vUv; varying float vA; void main() { vUv = uv; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vA; void main() { gl_FragColor = vec4(tint, texture2D(map, vUv).a * vA * 0.5); }',
  });
  const fish = new InstancedMesh(fishGeo, fishMat, MAX_FISH);
  fish.frustumCulled = false; fish.count = 0; fish.raycast = () => {}; fish.renderOrder = 2;
  group.add(fish);

  const put = (m: InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, s: number, tint?: Color) => {
    o.position.set(x, z, -y); o.rotation.set(0, yaw, 0); o.scale.setScalar(s); o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (tint) m.setColorAt(i, tint);
  };
  const finish = (m: InstancedMesh, n: number) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };

  function draw(w: Wildlife): void {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, near = (x: number, y: number, z: number, r: number) => Math.hypot(cx - x, cy - z, cz + y) < r;
    const n = [0, 0, 0];
    for (const b of w.birds) {
      if (!near(b.x, b.y, b.z, BIRD_R)) continue;
      const k = b.flying ? (Math.sin(b.flap) > 0 ? 0 : 1) : 2;
      put(birds[k]!, n[k]!++, b.x, b.y, b.z, b.yaw, 1, BIRD_TINT[b.id % BIRD_TINT.length]);
    }
    birds.forEach((m, k) => finish(m, n[k]!));
    let d = 0;
    for (const u of w.ducks) if (near(u.x, u.y, u.z, DUCK_R)) put(duck, d++, u.x, u.y, u.z, u.yaw, 1, DUCK_TINT[u.id % DUCK_TINT.length]);
    finish(duck, d);
    let f = 0;
    for (const s of w.fish) if (s.alpha > 0.01 && near(s.x, s.y, s.z, FISH_R)) { alpha.setX(f, s.alpha); put(fish, f++, s.x, s.y, s.z + 0.006, s.yaw, s.size); }
    alpha.needsUpdate = true;
    finish(fish, f);
  }
  const drawCalls = () => group.children.filter((c) => (c as InstancedMesh).count > 0).length;
  return { draw, drawCalls, group, dispose: () => scene.remove(group) };
}

import { BufferGeometry, CanvasTexture, DoubleSide, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, Color, type Camera, type Scene } from 'three';
import { theme } from '../theme';
import { Builder } from '../theme/geo';
import { CREATURES, placeCreature, type CreatureName } from '../theme/creatures';
import { rigAttributes, tickRig, withRig } from './rig';
import { MAX_BIRDS, MAX_DUCKS, MAX_FISH, type Duck, type Wildlife } from '../town/wildlife';
import { withSkyOcc } from './skyocc';

/** Draw distances (world units from the camera): beyond them an animal is not drawn at all (it would be a speck). */
const BIRD_R = 70, DUCK_R = 50, FISH_R = 35;

/** Instance tints (multiply the baked colours): a little variety per bird. */
const BIRD_TINT = [0xffffff, 0xffc8a8, 0xd8f0d0, 0xf0e0b0].map((h) => new Color(h));
/** Ducks and birds are drawn a little larger than life, so they read from the play view. */
const BIRD_SIZE = 1.15, DUCK_SIZE = 1.1;
/** How deep a swimming duck sits (its legs and belly under water). */
const DRAUGHT = 0.042;

/** Above this camera height (the play view) they are drawn light. */
const LIGHT_ABOVE = 9;
/** The near model and the light one (no legs: a pixel at that height); one draw call either way (the mesh swaps between them). */
const animalGeos = (name: CreatureName, k: number, cap: number): BufferGeometry[] => [1, 2].map((lod) => { const b = new Builder(), c = CREATURES[name](); if (lod === 2) c.legs = undefined; placeCreature(b, c, lod, { k }); return rigAttributes(b.geometry(), cap); });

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
 * Wildlife drawing: birds (two instanced meshes: perched and flying), ducks (drakes, ducks and ducklings) and fish shadows, 6 draw calls at most, no shadows cast.
 * `draw` writes the instances of the animals within draw distance of the camera each frame.
 */
export function createWildlife(scene: Scene, camera: Camera) {
  // A theme without birds, ducks and fish shadows (R9-TS-06) draws none. (The sim in town/wildlife.ts does not run either.)
  if (!theme().openSea.wildlife) return { draw(_w: Wildlife) {}, drawCalls: () => 0, group: new Object3D(), dispose() {} };
  const mat = withSkyOcc(withRig(new MeshLambertMaterial({ vertexColors: true }))), o = new Object3D(), group = new Object3D();
  scene.add(group);
  const mk = (geo: BufferGeometry, cap: number) => {
    const m = new InstancedMesh(geo, mat, cap);
    m.frustumCulled = false; m.count = 0; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {};
    m.setColorAt(0, new Color(1, 1, 1));
    group.add(m);
    return m;
  };
  const birdGeos = (['bird', 'bird-flying'] as const).map((n) => animalGeos(n, BIRD_SIZE, MAX_BIRDS)), duckGeos = (['drake', 'duck', 'duckling'] as const).map((n) => animalGeos(n, DUCK_SIZE, MAX_DUCKS));
  const birds = (['bird', 'bird-flying'] as const).map((n) => mk(birdGeos[n === 'bird' ? 0 : 1]![0]!, MAX_BIRDS));
  const ducks = (['drake', 'duck', 'duckling'] as const).map((n) => mk(duckGeos[n === 'drake' ? 0 : n === 'duck' ? 1 : 2]![0]!, MAX_DUCKS));
  // Where each duck was last frame and how far it has walked, for its legs ashore.
  const trod = new WeakMap<Duck, { x: number; y: number; d: number }>();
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
    tickRig();
    const lod = cy > LIGHT_ABOVE ? 1 : 0;
    birds.forEach((m, k) => { m.geometry = birdGeos[k]![lod]!; });
    ducks.forEach((m, k) => { m.geometry = duckGeos[k]![lod]!; });
    const n = [0, 0];
    for (const b of w.birds) {
      if (!near(b.x, b.y, b.z, BIRD_R)) continue;
      const k = b.flying ? 1 : 0;
      // (the models face +z, the sim's heading is measured from +x)
      put(birds[k]!, n[k]!++, b.x, b.y, b.z, b.yaw + Math.PI / 2, 1, BIRD_TINT[b.id % BIRD_TINT.length]);
    }
    birds.forEach((m, k) => finish(m, n[k]!));
    const d = [0, 0, 0];
    for (const flock of w.flocks) flock.forEach((u, at) => {
      if (!near(u.x, u.y, u.z, DUCK_R)) return;
      const k = at === 0 ? 0 : at === 1 ? 1 : 2; // a pair and their ducklings
      let t = trod.get(u);
      if (!t) trod.set(u, (t = { x: u.x, y: u.y, d: 0 }));
      const step = Math.hypot(u.x - t.x, u.y - t.y);
      t.d += step; t.x = u.x; t.y = u.y;
      const m = ducks[k]!, i = d[k]!++;
      m.geometry.getAttribute('aPhase').setX(i, u.ashore && step > 1e-4 ? t.d * 14 : 0);
      put(m, i, u.x, u.y, u.z - (u.ashore ? 0 : DRAUGHT * (k === 2 ? 0.75 : 1)), u.yaw + Math.PI / 2, 1);
    });
    ducks.forEach((m, k) => { finish(m, d[k]!); m.geometry.getAttribute('aPhase').needsUpdate = true; });
    let f = 0;
    for (const s of w.fish) if (s.alpha > 0.01 && near(s.x, s.y, s.z, FISH_R)) { alpha.setX(f, s.alpha); put(fish, f++, s.x, s.y, s.z + 0.006, s.yaw, s.size); }
    alpha.needsUpdate = true;
    finish(fish, f);
  }
  const drawCalls = () => group.children.filter((c) => (c as InstancedMesh).count > 0).length;
  return { draw, drawCalls, group, dispose: () => scene.remove(group) };
}

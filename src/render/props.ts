import { AdditiveBlending, BatchedMesh, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, InstancedMesh, type Material, MeshBasicMaterial, MeshLambertMaterial, Object3D, Points, PointsMaterial, type Scene } from 'three';
import { PROP_RINGS } from '../config';
import { ANCHOR_H } from '../town/decor';
import { theme } from '../theme';
import { RIVER_TINT } from './town/shader';
import { withPools } from './pools';
import { withSeason, type SeasonKind } from './season';
import { withSway } from './underwater';
import { createVents } from './vents';
import { Builder, V, blob, circleSec, sweep } from '../theme/geo';
import type { TreeKind } from '../theme/types';
import type { PlacedString, PlacedTree, PropSet } from '../town/props';
import type { DecorKind } from '../theme/types';
import { withSkyOcc } from './skyocc';
import { withLeaves } from './foliage';
import { createBatch } from './batch';
import { yardModel, YARD } from '../theme/yard';

/** Tree detail rings (world units from the camera) with a little hysteresis, and the garden detail ring. Beyond the last ring a tree is the 100 triangle blob; the changes are about a pixel at the default camera. */
const TREE_LOD = PROP_RINGS.tree, GARDEN_LOD = PROP_RINGS.garden, GARDEN_FAR = PROP_RINGS.gardenFar, HYST = PROP_RINGS.hyst;
const KINDS: TreeKind[] = ['round', 'conifer', 'blossom'];
const DECOR_KINDS: DecorKind[] = ['bench', 'planter', 'trough', 'pot', 'chair', 'mailbox', 'bike'], DECOR_RING = PROP_RINGS.decor, STRING_RING = PROP_RINGS.strings, DECOR_CAP = 200, STRING_CAP = 80;
/** Shop trades (#70): stands by the door (small: two levels, nothing beyond 14) and hanging signs. */
const STAND_RING = PROP_RINGS.stand, SIGN_RING = PROP_RINGS.sign, TRADE_CAP = 80;
const TREE_CAP = 1200, GARDEN_CAP = 300, YARD_CAP = 12000, YARD_NEAR = 13, YARD_SMALL = 55, LAMP_CAP = 300, PATH_CAP = 400, FEATURE_CAP = 60;
/** Courtyard paths, ponds and fountains are tiny: drawn only this close to the camera (world units); courtyard trees and gardens use the usual rings. */
const COURT_RING = 34;

/** Run `fn` with the builder's local frame rotated by yaw about y (+z stays "towards the house"). */
function turned(b: Builder, yaw: number, fn: () => void): void {
  const xf = b.xf, c = Math.cos(yaw), s = Math.sin(yaw);
  b.xf = (p: V) => xf([p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]);
  try { fn(); } finally { b.xf = xf; }
}

/** Low fence round a bed of w x d centred at (0, z0): the front (away from the house) has a gap, the back and sides are closed. */
function fenceBed(b: Builder, z0: number, w: number, d: number, lod = 0): void {
  const hx = w / 2 + 0.07, hz = d / 2 + 0.07;
  theme().props.fence(b, -hx, hx, z0 - hz, -0.14, 0.14, lod);
  theme().props.fence(b, -hx, hx, z0 + hz, 0, 0, lod);
  for (const sg of [-1, 1]) turned(b, Math.PI / 2, () => theme().props.fence(b, z0 - hz, z0 + hz, -sg * hx, 0, 0, lod));
}

/** One garden plot in the local frame: origin at the free vertex, +z towards the home (whose wall is about 0.95 away). */
function garden(kind: number, lod: number, seed: number): { main: Builder } {
  const b = new Builder(), far = lod >= 2;
  if (kind === 0) {
    theme().props.vegBed(b, 0, 0.15, 0.62, 0.4, lod); fenceBed(b, 0.15, 0.62, 0.4, lod);
    theme().props.barrel(b, 0.62, -0.05, lod); theme().props.flowers(b, -0.62, -0.02, lod ? 4 : 8, seed, 0.35, far);
  } else if (kind === 1) {
    fenceBed(b, 0.1, 0.9, 0.36, lod);
    theme().props.flowers(b, -0.28, 0.1, lod ? 4 : 9, seed, 0.14, far); theme().props.flowers(b, 0.28, 0.1, lod ? 4 : 9, seed + 1, 0.14, far); theme().props.flowers(b, 0.0, 0.12, lod ? 3 : 6, seed + 2, 0.1, far);
    turned(b, Math.PI, () => theme().props.bench(b, 0, -0.74, lod));
  } else {
    theme().props.crate(b, -0.5, 0, 0.42, 0.16); theme().props.crate(b, -0.7, 0, 0.36, 0.13); if (!lod) theme().props.crate(b, -0.55, 0.16, 0.4, 0.12);
    theme().props.barrel(b, 0.5, 0.3, lod); theme().props.barrel(b, 0.68, 0.18, lod);
    theme().props.vegBed(b, 0.0, -0.1, 0.5, 0.3, lod); fenceBed(b, -0.1, 0.5, 0.3, lod);
    turned(b, Math.PI, () => theme().props.bench(b, -0.1, -0.74, lod));
  }
  return { main: b };
}

const radial = (): CanvasTexture => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,200,120,1)'); gr.addColorStop(0.35, 'rgba(255,170,80,0.45)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
};

/**
 * Props: trees (3 types, 3 sizes, 3 detail levels), home gardens and street lamps from `placeProps`, all instanced (one InstancedMesh per type and detail level;
 * empty ones cost no draw call). `set` takes a new prop set after an edit; `update` re-buckets the detail levels from the camera; `setNight` lights the lamps.
 */
export function createProps(scene: Scene) {
  const lambert = (kind: SeasonKind) => withSkyOcc(withSeason(withPools(new MeshLambertMaterial({ vertexColors: true })), kind));
  const sway = !!theme().props.sway; // (Kelp Hollow: the stalks and fans sway)
  const mat = lambert('prop'), treeMats = { round: withLeaves(lambert('leaf')), conifer: withLeaves(lambert('conifer')), blossom: withLeaves(lambert('blossom')) }, glowMat = new MeshBasicMaterial({ vertexColors: true });
  const o = new Object3D(), group = new Object3D();
  scene.add(group);
  const mk = (geo: BufferGeometry, cap: number, cast: boolean, material: MeshLambertMaterial | MeshBasicMaterial = mat) => {
    const m = new InstancedMesh(geo, material, cap);
    m.castShadow = cast; m.receiveShadow = material !== glowMat; m.frustumCulled = false; m.count = 0;
    group.add(m);
    return m;
  };
  // Trees: one batch per kind (its own season tint) holding every shape at every level of detail: models[lod * NV + variant]. A tree takes one shape by its seed.
  const white = new Color(1, 1, 1), tint = new Color();
  if (sway) { withSway(treeMats.conifer); withSway(treeMats.blossom); }
  const NV = theme().props.treeVariants ?? 1;
  const lods = theme().props.leanTrees ? [0, 1, 2, 3] : [0, 1, 2]; // (3: the lean far shape of a packed picture)
  const models = KINDS.map((k) => lods.flatMap((lod) => Array.from({ length: NV }, (_, v) => { const b = new Builder(); theme().props.tree(b, k, 0, 0, 1, lod, 1 + v); return b.geometry(); })));
  const batch = (geos: BufferGeometry[], material: Material, cap: number, cast: boolean) => { const p = createBatch(geos, material, cap); p.mesh.castShadow = cast; p.mesh.receiveShadow = material !== glowMat; group.add(p.mesh); return p; };
  const trees = KINDS.map((k, i) => batch(models[i]!, treeMats[k], TREE_CAP, false));
  // Tree shadows: one low-poly stand-in per kind, sized from the far model, instead of a shadow pass over every tree. It sits inside the crown and draws no pixels of its own.
  const proxy = batch(KINDS.map((_, k) => {
    const g = models[k]![2 * NV]!; g.computeBoundingBox();
    const bb = g.boundingBox!, h = bb.max.y, r = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, b = new Builder();
    if (k === 1 && r < h * 0.45) sweep(b, [[0, h * 0.15, 0], [0, h * 0.95, 0]], circleSec(r * 0.8, 7), () => [1, 1, 1], { up: [1, 0, 0], round: 0.1, scale: (t) => Math.max(0.05, 1 - t) });
    else { blob(b, [0, h * 0.68, 0], [r * 0.72, h * 0.24, r * 0.72], () => [1, 1, 1], theme().props.wild ? { rows: 6, cols: 14 } : { rows: 4, cols: 8 }); /* (a forest's shadows lie on open ground: rounder there) */ sweep(b, [[0, 0, 0], [0, h * 0.55, 0]], circleSec(0.06, 4), () => [1, 1, 1], { up: [1, 0, 0] }); }
    return b.geometry();
  }), new MeshLambertMaterial({ colorWrite: false, depthWrite: false }), TREE_CAP, true);
  proxy.mesh.receiveShadow = false;
  // It draws nothing in the picture, so it is left out of the colour pass (up to 0.1M triangles in a wood, #247); the shadow pass calls this with no scene.
  const fill = proxy.mesh.onBeforeRender;
  proxy.mesh.onBeforeRender = function (this: BatchedMesh, ...a) { fill.apply(this, a); if (a[1]) (this as unknown as { _multiDrawCount: number })._multiDrawCount = 0; };
  // Night glow shells of a theme's trees (Red Dust pods): additive, opacity follows the night; the same placement as the trees.
  const glowTreeMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false });
  const glowModels = theme().props.treeGlow ? KINDS.map((k) => [0, 1, 2].flatMap((lod) => Array.from({ length: NV }, () => { const b = new Builder(); return theme().props.treeGlow!(b, k, lod) ? b.geometry() : null; }))) : null;
  const glows = glowModels?.map((m) => (m.every((g) => g) ? batch(m as BufferGeometry[], glowTreeMat, TREE_CAP, false) : null)) ?? [];
  let night = 0;
  // Soft contact shade under trees and gardens: one instanced disc whose alpha fades to the rim.
  const contactDisc = (hex: number, alpha: number, cap: number) => {
    const N = 8, c = new Color(hex).toArray(), pos: number[] = [], rgba: number[] = [];
    const v = (r: number, i: number, a: number) => { const t = (i / N) * Math.PI * 2; pos.push(Math.cos(t) * r, 0.012, -Math.sin(t) * r); rgba.push(c[0]!, c[1]!, c[2]!, a); };
    for (let i = 0; i < N; i++) { v(0, i, alpha); v(1, i, 0); v(1, i + 1, 0); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(rgba, 4));
    const m = new InstancedMesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cap);
    m.frustumCulled = false; m.count = 0; m.renderOrder = 1; group.add(m);
    return m;
  };
  const ink = theme().props.groundShade;
  const shade = ink === undefined ? null : contactDisc(ink, 0.55, TREE_CAP + GARDEN_CAP);
  // Gardens: [kind][lod]
  const gardens = [0, 1, 2].map((k) => [0, 1, 2].map((lod) => mk(garden(k, lod, 3).main.geometry(), GARDEN_CAP, false)));
  // Yards and undergrowth (theme/yard.ts): [kind][variant][lod], the small ones are not drawn once they are under a few pixels. A soft contact disc sits under the solid ones.
  const ys = theme().props.yard, yardMat = withLeaves(lambert('prop'));
  if (theme().props.sway) withSway(yardMat);
  // models: two per kind that has two looks, near then far
  const yardGeo: BufferGeometry[] = [], yardAt = ys ? Object.values(YARD).map((k) => Array.from({ length: k === YARD.bush || k === YARD.flowers || k === YARD.store ? 2 : 1 }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); yardModel(b, theme().props, ys, k, v, lod); return yardGeo.push(b.geometry()) - 1; }))) : [];
  const yard = ys ? batch(yardGeo, yardMat, YARD_CAP, false) : null;
  const yardShade = ys ? contactDisc(0x14200c, 0.42, YARD_CAP) : null;
  const vk = theme().props.vents, vents = vk ? createVents(group, vk, radial()) : null;
  // Courtyards: paths, flagstone rounds, ponds and fountains (stone and water meshes; the water carries the river shader: same tint, glints and swell).
  const stripB = new Builder(); theme().props.pathStrip(stripB);
  const roundB = new Builder(); theme().props.pathRound(roundB);
  const waterUniforms = { uWater: { value: new Color(theme().palette.water) }, uTime: { value: 0 } };
  const waterMat = new MeshLambertMaterial({ vertexColors: true });
  waterMat.customProgramCacheKey = () => 'pondwater';
  waterMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, waterUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + RIVER_TINT + 'varying vec3 vWp;\nuniform float uTime;\nuniform vec3 uWater;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = riverFx(uWater, vColor.r, vWp, uTime);');
  };
  const pondB = new Builder(), pondW = new Builder(), fountB = new Builder(), fountW = new Builder();
  theme().props.pond(pondB, pondW); theme().props.fountain(fountB, fountW);
  const shaftB = new Builder(), gateB = new Builder(); theme().props.shaft?.(shaftB); theme().props.gate?.(gateB);
  const gateMesh = theme().props.gate ? mk(gateB.geometry(), FEATURE_CAP * 3, true) : null;
  const shaftMesh = theme().props.shaft ? mk(shaftB.geometry(), FEATURE_CAP * 3, true) : null;
  const moored = (theme().props.moored ?? []).map((fn) => { const b = new Builder(); fn(b); return mk(b.geometry(), FEATURE_CAP * 2, true); });
  const pathStripMesh = mk(stripB.geometry(), PATH_CAP, false), pathRoundMesh = mk(roundB.geometry(), PATH_CAP, false);
  const pondStone = mk(pondB.geometry(), FEATURE_CAP, true), pondWater = mk(pondW.geometry(), FEATURE_CAP, false, waterMat as unknown as MeshLambertMaterial);
  const fountStone = mk(fountB.geometry(), FEATURE_CAP, true), fountWater = mk(fountW.geometry(), FEATURE_CAP, false, waterMat as unknown as MeshLambertMaterial);
  // Lamps
  const lb = new Builder(), lg = new Builder();
  theme().props.lamp(lb, lg, 0, 0);
  const lampBody = mk(lb.geometry(), LAMP_CAP, false), lampGlow = mk(lg.geometry(), LAMP_CAP, false, glowMat);
  const halo = new Points(new BufferGeometry(), new PointsMaterial({ map: radial(), color: 0xffb860, size: 0.7, sizeAttenuation: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));
  halo.frustumCulled = false; group.add(halo);

  // Street decor (#73): wall props [kind][variant][lod] (mid detail within DECOR_RING[1], nothing beyond), and strings across streets [bunting | lights][variant][lod], stretched to their span.
  const dk = theme().props.decor;
  const decor = DECOR_KINDS.map((k) => Array.from({ length: dk.variants[k] }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); dk.build(b, k, v, lod); return mk(b.geometry(), DECOR_CAP, false); })));
  const bunting = Array.from({ length: 3 }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); dk.bunting(b, v, lod); return mk(b.geometry(), STRING_CAP, false); }));
  // Shop trades (#70): signs [trade][lod] and stands [trade][variant][lod]; a mesh with no instance is hidden, so a trade nobody has costs nothing.
  const tk = theme().trades;
  const signs = tk.trades.map((_, t) => [0, 1].map((lod) => { const b = new Builder(); tk.sign(b, t, lod); return mk(b.geometry(), TRADE_CAP, false); }));
  const stands = tk.trades.map((_, t) => Array.from({ length: tk.standVariants }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); tk.stand(b, t, v, lod); return mk(b.geometry(), TRADE_CAP, false); })));
  const bulbs: V[][] = [[], []];
  const lights = [0, 1].map((lod) => { const b = new Builder(), g = new Builder(); bulbs[lod] = dk.lights(b, g, lod); return [mk(b.geometry(), STRING_CAP, false), mk(g.geometry(), STRING_CAP, false, glowMat)]; });
  const stringHalo = new Points(new BufferGeometry(), new PointsMaterial({ map: radial(), color: 0xffb860, size: 0.26, sizeAttenuation: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));
  stringHalo.frustumCulled = false; group.add(stringHalo);

  let set_: PropSet = { trees: [], gardens: [], lamps: [], paths: [], features: [], courtyards: [], plazas: [], decor: [], strings: [], trades: [], yard: [], vents: [], seams: [] };
  let treeLod = new Uint8Array(0), gardenLod = new Uint8Array(0), decorLod = new Uint8Array(0), tradeLod = new Uint8Array(0), stringLod = new Uint8Array(0), dirty = true, lastCam: [number, number, number] = [1e9, 0, 0];

  const place = (m: InstancedMesh, i: number, x: number, y: number, yaw: number, sx: number, sy = sx, z = 0) => {
    o.position.set(x, z, -y); o.rotation.set(0, yaw, 0); o.scale.set(sx, sy, sx); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  };
  const jit = (t: PlacedTree) => { const s = theme().props.treeSizes[t.size]! * (t.scale ?? 1), r = ((t.seed * 7919) % 1000) / 1000; return { yaw: r * Math.PI * 2, sx: s * (0.93 + 0.14 * ((t.seed * 31) % 100) / 100), sy: s * (0.9 + 0.2 * ((t.seed * 17) % 100) / 100) }; };

  /** A string's local point (x along the span, y below the anchors) in the world: [x, y, height] with y the grid y. */
  const stringPoint = (t: PlacedString, c: V): [number, number, number] => {
    const dx = t.bx - t.ax, dy = t.by - t.ay, L = Math.hypot(dx, dy) || 1, k = c[0] * L / theme().props.decor.stringSpan;
    return [(t.ax + t.bx) / 2 + (dx / L) * k, (t.ay + t.by) / 2 + (dy / L) * k, (t.z ?? 0) + ANCHOR_H + c[1]];
  };
  /** New prop set (after an edit): the detail levels are recomputed on the next `update`. */
  function set(p: PropSet) {
    set_ = p; dirty = true;
    treeLod = new Uint8Array(p.trees.length).fill(255); gardenLod = new Uint8Array(p.gardens.length).fill(255); decorLod = new Uint8Array(p.decor.length).fill(255); stringLod = new Uint8Array(p.strings.length).fill(255); tradeLod = new Uint8Array(p.trades.length).fill(255);
    const lit = p.strings.filter((t) => t.kind === 'lights').slice(0, STRING_CAP), hp: number[] = [];
    for (const t of lit) for (const c of bulbs[0]!) { const [x, y, z] = stringPoint(t, c); hp.push(x, z, -y); }
    stringHalo.geometry.dispose(); stringHalo.geometry = new BufferGeometry(); stringHalo.geometry.setAttribute('position', new Float32BufferAttribute(hp, 3));
    const lamps = p.lamps.slice(0, LAMP_CAP);
    lamps.forEach((l, i) => { place(lampBody, i, l.x, l.y, 0, 1, 1, l.z); place(lampGlow, i, l.x, l.y, 0, 1, 1, l.z); });
    lampBody.count = lampGlow.count = lamps.length;
    lampBody.instanceMatrix.needsUpdate = lampGlow.instanceMatrix.needsUpdate = true;
    const pos = new Float32Array(lamps.length * 3);
    lamps.forEach((l, i) => { pos[i * 3] = l.x; pos[i * 3 + 1] = 0.66 + (l.z ?? 0); pos[i * 3 + 2] = -l.y; });
    halo.geometry.dispose(); halo.geometry = new BufferGeometry(); halo.geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    lightHalos();
    vents?.set(p.vents, p.seams);
  }
  /** A halo is unseen by day and, with no point in it, empty at night: either way it is not drawn (a draw call each, and Android warns of empty ones). */
  function lightHalos() { for (const h of [halo, stringHalo]) h.visible = night > 0 && (h.geometry.getAttribute('position')?.count ?? 0) > 0; }

  /** Re-bucket trees and gardens by distance from the camera (only when it moved or the set changed). `rings` pulls every detail ring in (a packed picture, #247). */
  let ringK = 1, leanK = false;
  function update(cx: number, cy: number, cz: number, rings = 1, lean = false) {
    if (rings !== ringK || lean !== leanK) { ringK = rings; leanK = lean; dirty = true; }
    if (!dirty && Math.hypot(cx - lastCam[0], cy - lastCam[1], cz - lastCam[2]) < 0.3) return;
    dirty = false; lastCam = [cx, cy, cz];
    const d = (x: number, y: number, hh: number) => Math.hypot(cx - x, cy - hh, cz + y) / ringK;
    vents?.update(cx, cy, cz);
    for (const p of [...trees, ...glows, proxy]) p?.begin();
    set_.trees.forEach((t, i) => {
      const dist = d(t.x, t.y, 0.7 * theme().props.treeSizes[t.size]! * (t.scale ?? 1) + (t.z ?? 0)) / (t.scale ?? 1), prev = treeLod[i]!; // a small tree (clump member) drops detail sooner: its rings shrink with its scale
      let lod = dist < TREE_LOD[0]! ? 0 : dist < TREE_LOD[1]! ? 1 : 2;
      if (prev !== 255 && Math.abs(lod - prev) === 1) { const edge = TREE_LOD[Math.min(lod, prev)]!; if (Math.abs(dist - edge) < HYST) lod = prev; } // hysteresis at the ring edge
      treeLod[i] = lod;
      const model = (lod === 2 && leanK && lods.length > 3 ? 3 : lod) * NV + (Math.abs(t.seed) % NV), j = jit(t), w = ((t.seed * 53) % 100) / 100 - 0.5, l = 1 + (((t.seed * 29) % 100) / 100 - 0.5) * 0.24;
      o.position.set(t.x, t.z ?? 0, -t.y); o.rotation.set(0, j.yaw, 0); o.scale.set(j.sx, j.sy, j.sx); o.updateMatrix();
      trees[t.kind]!.put(model, o.matrix, models[t.kind]![model]!.getAttribute('aLeaf') ? tint.setRGB(l * (1 + w * 0.2), l, l * (1 - w * 0.16)) : white);
      glows[t.kind]?.put(model, o.matrix);
      proxy.put(t.kind, o.matrix);
    });
    for (const p of [...trees, ...glows, proxy]) p?.end();
    for (const p of glows) if (p) p.mesh.visible &&= night > 0.02;
    const g = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    set_.gardens.forEach((p, i) => {
      const dg = d(p.x, p.y, 0.1 + (p.z ?? 0)), prev = gardenLod[i]!;
      const lod = dg < GARDEN_LOD + (prev === 0 ? HYST : 0) ? 0 : dg < GARDEN_FAR + (prev === 1 ? HYST : 0) ? 1 : 2;
      gardenLod[i] = lod;
      const c = g[p.kind]![lod]!++;
      if (c < GARDEN_CAP) place(gardens[p.kind]![lod]!, c, p.x, p.y, Math.atan2(p.dx, -p.dy), 1.15, 1.25, p.z);
    });
    [0, 1, 2].forEach((k) => [0, 1, 2].forEach((l) => { const m = gardens[k]![l]!; m.count = Math.min(GARDEN_CAP, g[k]![l]!); m.instanceMatrix.needsUpdate = true; }));
    if (shade) {
      let k = 0;
      for (const t of set_.trees.slice(0, TREE_CAP)) place(shade, k++, t.x, t.y, 0, jit(t).sx * (KINDS[t.kind] === 'conifer' ? 0.58 : 0.5), 1, t.z);
      for (const p of set_.gardens.slice(0, GARDEN_CAP)) place(shade, k++, p.x, p.y, 0, 0.55, 1, p.z);
      shade.count = k; shade.instanceMatrix.needsUpdate = true;
    }
    if (yard && yardShade) {
      let ns = 0;
      yard.begin();
      for (const p of set_.yard) {
        const dy = d(p.x, p.y, p.z ?? 0), small = p.kind === YARD.tuft || p.kind === YARD.flowers || p.kind === YARD.stones;
        if (small && dy > YARD_SMALL) continue;
        o.position.set(p.x, p.z ?? 0, -p.y); o.rotation.set(0, p.yaw, 0); o.scale.setScalar(p.s); o.updateMatrix();
        yard.put(yardAt[p.kind]![p.variant % yardAt[p.kind]!.length]![dy < YARD_NEAR ? 0 : 1]!, o.matrix);
        if (!small && p.kind !== YARD.fence && ns < YARD_CAP) place(yardShade, ns++, p.x, p.y, 0, (p.kind === YARD.hedge ? 0.45 : 0.3) * p.s, 1, p.z);
      }
      yard.end();
      yardShade.count = ns; yardShade.instanceMatrix.needsUpdate = true;
    }
    // Street decor: wall props in two detail levels and nothing beyond; strings the same with their own rings.
    const dn = DECOR_KINDS.map((k) => Array.from({ length: dk.variants[k] }, () => [0, 0]));
    set_.decor.forEach((p, i) => {
      const dd = d(p.x, p.y, 0.1 + (p.z ?? 0)), prev = decorLod[i]!;
      const lod = dd < DECOR_RING[0] + (prev === 0 ? HYST : 0) ? 0 : dd < DECOR_RING[1] + (prev === 1 ? HYST : 0) ? 1 : 2;
      decorLod[i] = lod;
      if (lod > 1) return;
      const ki = DECOR_KINDS.indexOf(p.kind), c = dn[ki]![p.variant]![lod]!++;
      if (c < DECOR_CAP) place(decor[ki]![p.variant]![lod]!, c, p.x, p.y, Math.atan2(p.nx, -p.ny) + (p.kind === 'chair' ? ((p.seed % 21) - 10) * 0.025 : 0), 1, 1, p.z);
    });
    decor.forEach((vs, ki) => vs.forEach((ls, v) => ls.forEach((m, l) => { m.count = Math.min(DECOR_CAP, dn[ki]![v]![l]!); m.instanceMatrix.needsUpdate = true; })));
    // Shop trades: the sign and the stand of each shop, two detail levels and nothing beyond.
    const sn = tk.trades.map(() => [0, 0]), tn = tk.trades.map(() => Array.from({ length: tk.standVariants }, () => [0, 0]));
    set_.trades.forEach((p, i) => {
      const ring = p.kind === 'sign' ? SIGN_RING : STAND_RING, dd = d(p.x, p.y, 0.2 + (p.z ?? 0)), prev = tradeLod[i]!;
      const lod = dd < ring[0] + (prev === 0 ? HYST : 0) ? 0 : dd < ring[1] + (prev === 1 ? HYST : 0) ? 1 : 2;
      tradeLod[i] = lod;
      if (lod > 1) return;
      const yaw = Math.atan2(p.nx, -p.ny), c = p.kind === 'sign' ? sn[p.trade]![lod]!++ : tn[p.trade]![p.variant]![lod]!++;
      if (c < TRADE_CAP) place(p.kind === 'sign' ? signs[p.trade]![lod]! : stands[p.trade]![p.variant]![lod]!, c, p.x, p.y, yaw, 1, 1, p.z);
    });
    const show = (m: InstancedMesh, n: number) => { m.count = Math.min(TRADE_CAP, n); m.visible = n > 0; m.instanceMatrix.needsUpdate = true; };
    signs.forEach((ls, t) => ls.forEach((m, l) => show(m, sn[t]![l]!)));
    stands.forEach((vs, t) => vs.forEach((ls, v) => ls.forEach((m, l) => show(m, tn[t]![v]![l]!))));
    const bn = Array.from({ length: 3 }, () => [0, 0]), ln = [0, 0];
    set_.strings.forEach((t, i) => {
      const mx = (t.ax + t.bx) / 2, my = (t.ay + t.by) / 2, dd = d(mx, my, ANCHOR_H + (t.z ?? 0)), prev = stringLod[i]!;
      const lod = dd < STRING_RING[0] + (prev === 0 ? HYST : 0) ? 0 : dd < STRING_RING[1] + (prev === 1 ? HYST : 0) ? 1 : 2;
      stringLod[i] = lod;
      if (lod > 1) return;
      const L = Math.hypot(t.bx - t.ax, t.by - t.ay), yaw = Math.atan2(t.by - t.ay, t.bx - t.ax), sx = L / dk.stringSpan, put = (m: InstancedMesh, c: number) => {
        o.position.set(mx, (t.z ?? 0) + ANCHOR_H, -my); o.rotation.set(0, yaw, 0); o.scale.set(sx, 1, 1); o.updateMatrix(); m.setMatrixAt(c, o.matrix);
      };
      if (t.kind === 'bunting') { const c = bn[t.variant]![lod]!++; if (c < STRING_CAP) put(bunting[t.variant]![lod]!, c); }
      else { const c = ln[lod]!++; if (c < STRING_CAP) { put(lights[lod]![0]!, c); put(lights[lod]![1]!, c); } }
    });
    bunting.forEach((ls, v) => ls.forEach((m, l) => { m.count = Math.min(STRING_CAP, bn[v]![l]!); m.instanceMatrix.needsUpdate = true; }));
    lights.forEach((pair, l) => pair.forEach((m) => { m.count = Math.min(STRING_CAP, ln[l]!); m.instanceMatrix.needsUpdate = true; }));
    // Courtyard paths and features, only near the camera.
    let ns = 0, nr = 0, np = 0, nf = 0, ns2 = 0, ng = 0;
    const nm = new Map<InstancedMesh, number>();
    for (const p of set_.paths) {
      if (d(p.x, p.y, p.z ?? 0) > COURT_RING) continue;
      if (p.len > 0) { if (ns < PATH_CAP) { o.position.set(p.x, p.z ?? 0, -p.y); o.rotation.set(0, p.yaw, 0); o.scale.set(p.len, 1, 1); o.updateMatrix(); pathStripMesh.setMatrixAt(ns++, o.matrix); } } else if (nr < PATH_CAP) place(pathRoundMesh, nr++, p.x, p.y, 0, 1, 1, p.z);
    }
    for (const f of set_.features) {
      if (d(f.x, f.y, f.z ?? 0) > COURT_RING) continue;
      if (f.kind === 'gate') { if (gateMesh && ng < gateMesh.instanceMatrix.count) place(gateMesh, ng++, f.x, f.y, f.seed, 0.7, 1, f.z); continue; }
      if (f.kind === 'moored') { const m = moored[f.model!]!, n = nm.get(m) ?? 0; if (n < FEATURE_CAP * 2) { place(m, n, f.x, f.y, f.seed, 1, 1, f.z); nm.set(m, n + 1); } continue; }
      if (f.kind === 'shaft') { if (shaftMesh && ns2 < shaftMesh.instanceMatrix.count) place(shaftMesh, ns2++, f.x, f.y, f.seed, 1, 1, f.z); continue; }
      const stone = f.kind === 'pond' ? pondStone : fountStone, water = f.kind === 'pond' ? pondWater : fountWater, i = f.kind === 'pond' ? np++ : nf++;
      if (i < FEATURE_CAP) { place(stone, i, f.x, f.y, f.seed, 1, 1, f.z); place(water, i, f.x, f.y, f.seed, 1, 1, f.z); }
    }
    pathStripMesh.count = ns; pathRoundMesh.count = nr; pondStone.count = pondWater.count = Math.min(FEATURE_CAP, np); fountStone.count = fountWater.count = Math.min(FEATURE_CAP, nf);
    if (gateMesh) { gateMesh.count = ng; gateMesh.instanceMatrix.needsUpdate = true; }
    for (const m of moored) { m.count = nm.get(m) ?? 0; m.instanceMatrix.needsUpdate = true; }
    if (shaftMesh) { shaftMesh.count = ns2; shaftMesh.instanceMatrix.needsUpdate = true; }
    for (const m of [pathStripMesh, pathRoundMesh, pondStone, pondWater, fountStone, fountWater]) m.instanceMatrix.needsUpdate = true;
  }

  /** The water of ponds and fountains follows the sea and the river: tint of the hour and time. */
  function setWater(c: Color, seconds: number) { waterUniforms.uWater.value.copy(c); waterUniforms.uTime.value = seconds; }

  /** Night level 0..1: lamp glass brightens and the halos fade in. */
  function setNight(v: number) {
    (halo.material as PointsMaterial).opacity = 0.9 * v;
    (stringHalo.material as PointsMaterial).opacity = 0.8 * v;
    night = v; lightHalos();
    glowMat.color.setScalar(0.55 + 0.45 * v);
    vents?.setNight(v);
    glowTreeMat.opacity = 0.5 * v; for (const p of glows) if (p) p.mesh.visible = v > 0.02 && trees.some((t) => t.mesh.visible);
  }
  const meshes = () => group.children.filter((c): c is InstancedMesh => (c as InstancedMesh).isInstancedMesh);
  const triangles = () => meshes().reduce((s, m) => s + (m.geometry.index ? m.geometry.index.count / 3 : 0) * m.count, 0);
  return { set, update, setNight, setWater, triangles, standIns: () => trees.map((t) => t.standIn()), group, get items() { return set_; }, dispose: () => { scene.remove(group); } };
}

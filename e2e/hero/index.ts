// Hero prototype entry: mounts hero houses, trees, people, cars and street furniture on small dioramas into the game's own
// scene, renderer and day cycle. Style showcase only (the game never imports it): loaded by e2e/style-shots.mjs.
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight, LineSegments,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PCFSoftShadowMap, PointLight, Sprite, SpriteMaterial, type Scene, type WebGLRenderer,
} from 'three';
import { Builder, V, col, mulc, mixc, smooth, rnd, roundPoly, extrudeX, blob, dome, sweep, roundRect } from '../../src/theme/geo';
import { cottage, hall, townhouse, Built } from './houses';
import { ROOFS, LOD } from './parts';
import { theme } from '../../src/theme';
import type { TreeKind, PersonKind } from '../../src/theme/types';

const { tree, lamp, fence, barrel, crate, vegBed, flowers, treeSizes: TREE_SIZES } = theme().props;

const { figure: person } = theme().residents;
const car = (b: Builder, g: Builder, kind: string, ...a: [number, number, number, number, number?]) => theme().mobility.vehicles.find((v) => v.id === kind)!.build(b, g, ...a);

export interface HeroCtx { scene: Scene; renderer: WebGLRenderer; view: { setTime: (h: number) => unknown }; hide: Object3D[] }

const GRASS = col(0x86c640), GRASS_DARK = col(0x58a038), GRASS_LIGHT = col(0xa6d85a), SOIL = col(0x6b4a34), SOIL_DARK = col(0x4a3226);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Diorama slab: lush grass top with soil sides, x in [cx - hw, cx + hw], z in [back, front]. */
function base(cx: number, hw: number, back: number, front: number): Builder {
  const b = new Builder();
  b.xf = (p) => [p[0] + cx, p[1], p[2]];
  const prof = roundPoly([[back, -0.62], [front, -0.62], [front, 0], [back, 0]], [0.5, 0.5, 0.3, 0.3], 6, 0.5);
  extrudeX(b, prof, hw, 0.28, 0, Array.from({ length: Math.round(hw * 2) }, (_, i) => -hw + 0.5 + i), (u, v, x) => {
    const edge = 1 - Math.min(1, Math.min(front - u, u - back) / 0.3);
    const n = 0.5 + 0.5 * Math.sin((x + cx) * 1.1 + u * 1.7), m = 0.5 + 0.5 * Math.cos(u * 2.3 - (x + cx) * 0.7), tuft = 0.5 + 0.5 * Math.sin((x + cx) * 3.1) * Math.sin(u * 3.7);
    const grass = mixc(mixc(GRASS, GRASS_LIGHT, 0.35 * tuft + 0.3 * n * m), GRASS_DARK, 0.3 * (1 - n) + 0.3 * edge);
    const soil = mixc(SOIL, SOIL_DARK, clamp01(-v / 0.62));
    return v > -0.1 ? grass : mixc(grass, soil, clamp01((-0.1 - v) / 0.1));
  }, 'base');
  return b;
}

/** Street along x at depth z: raised sidewalk, asphalt with a dashed centre line, curb. */
function street(b: Builder, x0: number, x1: number, zWalk: number, zRoad: number): void {
  sweep(b, [[x0, 0, zWalk], [x1, 0, zWalk]], roundRect(0.62, 0.11, 0.035, 1), (_t, m) => mulc(col(0xe8dcc8), m % 4 === 0 ? 0.92 : 1), { up: [0, 1, 0], round: 0.1 });
  sweep(b, [[x0, 0, zRoad], [x1, 0, zRoad]], roundRect(1.5, 0.05, 0.02, 1), (_t, m) => mulc(col(0x8d8794), m % 4 === 0 ? 0.9 : 1), { up: [0, 1, 0], round: 0.1 });
  for (let x = x0 + 0.3; x < x1 - 0.3; x += 0.7) sweep(b, [[x, 0.022, zRoad], [x + 0.32, 0.022, zRoad]], roundRect(0.05, 0.012, 0.004, 0), () => col(0xf3dca0), { up: [0, 1, 0], round: 0.1 });
}

function nightOf(day: Float32Array): Float32Array {
  const out = new Float32Array(day.length);
  for (let i = 0; i < day.length; i += 3) {
    const r = day[i]!, g = day[i + 1]!, bl = day[i + 2]!, l = (r + g + bl) / 3;
    if (r > 0.55 && g < 0.25 && bl < 0.25) { out[i] = 0.9; out[i + 1] = 0.1; out[i + 2] = 0.08; continue; } // tail lights stay red
    out[i] = 1.0 * (0.8 + 0.5 * l); out[i + 1] = 0.7 * (0.8 + 0.5 * l); out[i + 2] = 0.34 * (0.8 + 0.5 * l);
  }
  return out;
}

export function mountHero(ctx: HeroCtx) {
  const { scene, renderer } = ctx;
  for (const o of ctx.hide) o.visible = false;
  let dome_: Object3D | null = null, water: Object3D | null = null;
  scene.traverse((o) => {
    if ((o as LineSegments).isLineSegments) o.visible = false;
    const m = o as Mesh;
    if (m.isMesh && (m.material as MeshBasicMaterial)?.side === BackSide) dome_ = o;
    if (m.isMesh && m.position.y === -0.3 && (m.material as MeshBasicMaterial)?.type === 'MeshBasicMaterial') water = o;
  });
  void water;
  const root = new Group();
  scene.add(root);

  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 });
  const glowMat = new MeshBasicMaterial({ vertexColors: true });
  const dir = scene.children.find((o) => (o as DirectionalLight).isDirectionalLight) as DirectionalLight, hemi = scene.children.find((o) => (o as HemisphereLight).isHemisphereLight) as HemisphereLight;
  scene.add(dir.target);

  const glows: { geo: BufferGeometry; day: Float32Array; night: Float32Array }[] = [];
  const addMesh = (main: Builder, glow: Builder | null, group: Group, cast = true) => {
    const m = new Mesh(main.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; group.add(m);
    if (glow && glow.triangles) {
      const gg = glow.geometry();
      group.add(new Mesh(gg, glowMat));
      const day = Float32Array.from(gg.getAttribute('color').array as Float32Array);
      glows.push({ geo: gg, day, night: nightOf(day) });
    }
  };

  // halo sprites and lantern lights
  const hc = document.createElement('canvas'); hc.width = hc.height = 64;
  { const x = hc.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
  const haloTex = new CanvasTexture(hc);
  const halos: Sprite[] = [], lights: PointLight[] = [];
  const addHalo = (h: V, withLight: boolean) => {
    const s = new Sprite(new SpriteMaterial({ map: haloTex, color: 0xffb860, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(0.75, 0.75, 1); s.position.set(...h); root.add(s); halos.push(s);
    if (withLight) { const pl = new PointLight(0xff8a40, 0, 4, 1.6); pl.position.set(h[0], h[1], h[2] + 0.15); root.add(pl); lights.push(pl); }
  };

  // ---- houses at three levels of detail
  const spots: V[] = [[-4.4, 0, 0.2], [0, 0, 0.2], [4.4, 0, 0.2]];
  const lodZ = [0, -5.2, -10.4];
  const makers = [cottage, townhouse, hall] as const;
  const tones = [ROOFS.slate, ROOFS.terracotta, ROOFS.brown];
  const houses: { built: Built; group: Group }[] = [];
  const builds: Built[] = [];
  const stats: Record<string, Record<number, unknown>> = {};
  const decals: { x: number; z: number; w: number; d: number }[] = [];
  for (let lod = 0; lod < 3; lod++) {
    makers.forEach((make, i) => {
      const at: V = [spots[i]![0], 0, spots[i]![2] + lodZ[lod]!];
      const built = make(at, tones[i], lod);
      builds.push(built);
      const group = new Group(); root.add(group);
      addMesh(built.main, built.glow, group);
      houses.push({ built, group });
      if (lod === 0) for (const h of built.halos) addHalo(h, true);
      (stats[built.name] ??= {})[lod] = { triangles: built.main.triangles + built.glow.triangles, parts: built.parts };
      decals.push(i === 1 ? { x: at[0], z: at[2], w: 3.1, d: 4.2 } : { x: at[0], z: at[2], w: 4.3, d: 3.1 });
    });
  }

  // ---- main diorama: base, street, garden bits, trees, people, cars
  const set = base(0, 8.6, -11.8, 5.2), setGlow = new Builder();
  street(set, -8.6, 8.6, 2.85, 4.0);
  for (const h of builds.filter((x) => x.lod === 0)) {
    const [dx, , dz] = h.door;
    for (let k = 0; k < 6; k++) { const z = dz + 0.2 + k * 0.24; dome(set, [dx + (k % 2 ? 0.08 : -0.08), 0, z], [0, 1, 0], [1, 0, 0], 0.14, 0.11, 0.04, (i) => mulc(mixc(col(0xcfc3b3), col(0xe6dccc), rnd(k, 5)), i === 0 ? 1.04 : 0.86), 2, 10); }
  }
  const envTrees: [TreeKind, number, number, number, number][] = [
    ['round', -7.0, -0.8, 1.3, 1], ['conifer', 7.0, 0.3, 1.3, 2], ['blossom', -2.2, -2.3, 1.0, 3], ['round', 2.3, -2.4, 0.8, 4], ['conifer', -6.0, -2.8, 0.9, 5], ['blossom', 6.0, -2.4, 1.0, 6],
    ['conifer', -2.2, -5.5, 1.3, 7], ['round', 2.2, -5.4, 1.2, 8], ['blossom', -6.8, -6, 1.0, 9], ['conifer', 6.8, -6.2, 0.9, 10],
  ];
  for (const [k, x, z, s, sd] of envTrees) { tree(set, k, x, z, s, 0, sd); decals.push({ x, z, w: 1.4 * s, d: 1.4 * s }); }
  fence(set, -6.2, -2.5, 2.0, -4.55, -4.25); fence(set, -1.7, 1.7, 2.0, -0.25, 0.25); fence(set, 2.6, 6.2, 2.0, 4.5, 4.8);
  vegBed(set, -6.0, 1.15, 0.9, 0.6); flowers(set, -2.9, 1.3, 12, 3); flowers(set, 1.6, 1.4, 12, 5); flowers(set, 6.3, 1.2, 10, 7);
  barrel(set, 2.65, 1.2); crate(set, 6.15, 0.0, 1.0, 0.16); crate(set, 6.35, 0.0, 0.9, 0.13); crate(set, 6.22, 0.16, 0.97, 0.12);
  for (const [bx, bz, s] of [[-5.9, 1.9, 1], [-3.0, 1.55, 0.8], [1.9, 1.7, 0.8], [3.1, 1.6, 0.9], [5.4, 1.8, 1.1]] as [number, number, number][]) {
    for (let k = 0; k < 3; k++) blob(set, [bx + (k - 1) * 0.16 * s, 0.1 * s, bz + (rnd(Math.round(bx * 7), k) - 0.5) * 0.1], [0.19 * s, 0.15 * s, 0.17 * s], (i) => mulc(mixc(col(0x5aa24a), col(0x82c85a), rnd(k, 3)), 0.8 + 0.25 * (1 - i / 5)), { rows: 5, cols: 10 });
  }
  const lampHalos: V[] = [[-2.3, 0, 2.45], [2.2, 0, 2.45], [6.8, 0, 2.45], [-6.8, 0, 2.45]].map(([x, y, z]) => lamp(set, setGlow, x!, z!) && ([x!, 0.65 + y!, z!] as V));
  for (const h of lampHalos) addHalo(h, false);
  const people: [PersonKind, number, number, number, number][] = [['adult', -3.4, 2.85, Math.PI / 2, 0], ['kid', -3.0, 2.9, Math.PI / 2, 2], ['dress', 1.1, 2.75, -Math.PI / 2, 5], ['adult', 3.4, 2.8, Math.PI / 2, 1], ['kid', -0.4, 1.55, 0, 3], ['dress', 4.3, 1.5, 0.4, 4]];
  for (const [k, x, z, yaw, sd] of people) person(set, k, x, z, yaw, 0, sd);
  car(set, setGlow, 'hatch', -2.6, 3.58, 0, 0, 0); car(set, setGlow, 'van', 2.0, 4.28, Math.PI, 0, 2); car(set, setGlow, 'hatch', 5.6, 3.58, 0, 0, 1);
  const setGroup = new Group(); root.add(setGroup);
  decals.push({ x: -2.6, z: 3.58, w: 0.9, d: 0.5 }, { x: 2.0, z: 4.28, w: 1.0, d: 0.5 }, { x: 5.6, z: 3.58, w: 0.9, d: 0.5 });

  // ---- lineups: trees (x = 30) and people and cars (x = 60), three levels of detail each
  const lineStats: Record<string, number> = {};
  const lt = base(30, 8, -6.2, 5.6), ltG = new Builder();
  const kinds: TreeKind[] = ['round', 'conifer', 'blossom'];
  for (let l = 0; l < 3; l++) for (let ki = 0; ki < 3; ki++) for (let si = 0; si < 3; si++) {
    const x = 30 + (ki * 3 + si - 4) * 1.6 + (si === 2 ? 0.3 : 0), z = 2.2 - l * 3.2;
    tree(lt, kinds[ki]!, x - 30, z, TREE_SIZES[si]!, l, ki * 7 + si);
    decals.push({ x, z, w: 1.2 * TREE_SIZES[si]!, d: 1.2 * TREE_SIZES[si]! });
  }
  for (const k of kinds) for (let l = 0; l < 3; l++) { const t = new Builder(); tree(t, k, 0, 0, 1, l, 1); lineStats[`tree ${k} lod${l}`] = t.triangles; }
  const lp = base(60, 8, -1.5, 6.6), lpG = new Builder();
  const pk: PersonKind[] = ['adult', 'kid', 'dress'];
  for (let l = 0; l < 3; l++) {
    for (let i = 0; i < 6; i++) person(lp, pk[i % 3]!, -6 + i * 0.6, 4.6 - l * 0.7, 0.5 * (i % 2 ? 1 : -1), l, i);
    for (let i = 0; i < 4; i++) car(lp, lpG, i % 2 ? 'van' : 'hatch', -4.2 + i * 1.6, 1.0 - l * 1.4, 0.3, l, i);
  }
  for (const k of pk) for (let l = 0; l < 3; l++) { const t = new Builder(); person(t, k, 0, 0, 0, l, 1); lineStats[`person ${k} lod${l}`] = t.triangles; }
  for (const k of ['hatch', 'van'] as ('hatch' | 'van')[]) for (let l = 0; l < 3; l++) { const t = new Builder(), tg = new Builder(); car(t, tg, k, 0, 0, 0, l, 0); lineStats[`car ${k} lod${l}`] = t.triangles + tg.triangles; }

  for (const [m, g, grp] of [[set, setGlow, setGroup], [lt, ltG, new Group()], [lp, lpG, new Group()]] as [Builder, Builder, Group][]) { if (grp !== setGroup) root.add(grp); addMesh(m, g, grp); }
  void LOD;

  // contact shadows: one merged textured mesh (production: baked into the ground vertex colours of the quad cells)
  {
    const dc = document.createElement('canvas'); dc.width = dc.height = 64;
    const x = dc.getContext('2d')!, gr = x.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const pos: number[] = [], uv: number[] = [];
    for (const d of decals) {
      const x0 = d.x - d.w / 2, x1 = d.x + d.w / 2, z0 = d.z - d.d / 2, z1 = d.z + d.d / 2, y = 0.007;
      pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
      uv.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    const dm = new Mesh(g, new MeshBasicMaterial({ map: new CanvasTexture(dc), color: 0x1d3a10, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
    dm.renderOrder = 1; root.add(dm);
  }

  // ---- look: tone mapping, golden key, cool fill; the game loop calls view.setTime every frame, so the grade wraps it
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const sh = dir.shadow;
  sh.camera.left = sh.camera.bottom = -11; sh.camera.right = sh.camera.top = 11; sh.camera.near = 1; sh.camera.far = 70;
  sh.camera.updateProjectionMatrix();
  sh.mapSize.set(4096, 4096); sh.bias = -0.0003; sh.normalBias = 0.012; sh.radius = 3;
  let night: boolean | null = null;
  const orig = ctx.view.setTime.bind(ctx.view);
  const c1 = new Color(), c2 = new Color(), horizon = new Color(), topC = new Color();
  const domeGeo = dome_ ? ((dome_ as Mesh).geometry as BufferGeometry) : null;
  let domeR = 1;
  if (domeGeo) { const pa = domeGeo.getAttribute('position')!; for (let i = 0; i < pa.count; i++) domeR = Math.max(domeR, pa.getY(i)); }
  function grade(hour: number) {
    const isNight = hour >= 19.6 || hour < 5.5, gold = smooth(14.5, 17.2, hour);
    renderer.toneMappingExposure = isNight ? 1.15 : 1.05;
    if (!isNight) {
      dir.color.copy(c1.set(0xffe2bc).lerp(c2.set(0xffb06e), gold)); dir.intensity = 2.5 + 0.5 * gold;
      hemi.color.copy(c1.set(0xbcd2f0).lerp(c2.set(0xb4ccf2), gold)); hemi.groundColor.copy(c1.set(0xf6dcc0).lerp(c2.set(0xf2b88c), gold)); hemi.intensity = 1.6;
      dir.position.set(-9 - 3 * gold, 11 - 5 * gold, 10 - 1 * gold);
      horizon.copy(c1.set(0xcfe3e6).lerp(c2.set(0xf6d4aa), gold)); topC.copy(c1.set(0x9cc5e4).lerp(c2.set(0x8fb4e0), gold));
    } else {
      dir.color.set(0x8fa2d8); dir.intensity = 1.0; hemi.color.set(0x56648c); hemi.groundColor.set(0x5a4a5e); hemi.intensity = 1.15;
      dir.position.set(-8, 11, 9);
      horizon.set(0x2a3558); topC.set(0x141b36);
    }
    dir.position.add(dir.target.position);
    (scene.background as Color).copy(horizon);
    if (scene.fog) { scene.fog.color.copy(horizon); const f = scene.fog as unknown as { near: number; far: number }; f.near = 28; f.far = 95; }
    if (domeGeo) {
      const pa = domeGeo.getAttribute('position')!, ca = domeGeo.getAttribute('color') as Float32BufferAttribute;
      for (let i = 0; i < pa.count; i++) { c1.copy(horizon).lerp(topC, Math.pow(Math.max(0, pa.getY(i) / domeR), 0.7)); ca.setXYZ(i, c1.r, c1.g, c1.b); }
      ca.needsUpdate = true;
    }
    if (isNight === night) return;
    night = isNight;
    for (const gl of glows) { const a = gl.geo.getAttribute('color') as Float32BufferAttribute; (a.array as Float32Array).set(night ? gl.night : gl.day); a.needsUpdate = true; }
    for (const l of lights) l.intensity = night ? 0.95 : 0;
    for (const h of halos) (h.material as SpriteMaterial).opacity = night ? 0.85 : 0;
  }
  ctx.view.setTime = (h: number) => { const r = orig(h); grade(h); return r; };
  return {
    show: (names: string[], lods: number[] = [0]) => houses.forEach((h) => { h.group.visible = names.includes(h.built.name) && lods.includes(h.built.lod); }),
    /** Aim the key light and its shadow frustum at (x, z): the lineups sit far from the houses. */
    focus: (x: number, z: number) => { dir.target.position.set(x, 0, z); dir.target.updateMatrixWorld(); },
    stats,
    lineStats,
    spots,
    root,
  };
}

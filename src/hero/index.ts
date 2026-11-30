// Hero prototype entry: mounts three hero houses on a small diorama into the game's own scene, renderer and sky.
// Nothing imports this module except e2e/style-shots.mjs (dynamic import in `hero` mode), so the game is unchanged.
import {
  AdditiveBlending, CanvasTexture, Sprite, SpriteMaterial, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight, LineSegments, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NeutralToneMapping, Object3D, PCFSoftShadowMap, PointLight, type Scene, type WebGLRenderer,
} from 'three';
import { Builder, dome, V, col, mulc, mixc, rnd, roundPoly, extrudeX, blob, sweep, circleSec } from './geo';
import { cottage, hall, townhouse, Built } from './houses';
import { ROOFS } from './parts';

export interface HeroCtx { scene: Scene; renderer: WebGLRenderer; view: { setTime: (h: number) => unknown }; hide: Object3D[] }

const GRASS = col(0x7fc04f), GRASS_DARK = col(0x5da23d), SOIL = col(0x6b4a34), SOIL_DARK = col(0x4a3226);

function base(): Builder {
  const b = new Builder();
  const hw = 7.4, hd = 3.4, top = 0, bot = -0.62;
  const back = -11.8;
  const prof = roundPoly([[back, bot], [hd, bot], [hd, top], [back, top]], [0.5, 0.5, 0.3, 0.3], 6, 0.5);
  extrudeX(b, prof, hw, 0.28, 0.0, Array.from({ length: 15 }, (_, i) => -hw + 0.5 + i), (u, v, x) => {
    const edge = 1 - Math.min(1, Math.min(hd - u, u - back) / 0.3);
    const grass = mixc(GRASS, GRASS_DARK, 0.5 * (0.5 + 0.5 * Math.sin(x * 1.3 + u * 1.7)) * (0.5 + 0.5 * Math.cos(u * 2.1 - x * 0.8)) + 0.35 * edge);
    const soil = mixc(SOIL, SOIL_DARK, clamp01(-v / 0.62));
    return v > -0.1 ? grass : mixc(grass, soil, clamp01((-0.1 - v) / 0.1));
  }, 'base');
  return b;
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

function tree(b: Builder, x: number, z: number, s: number, seed: number) {
  sweep(b, [[x, -0.02, z], [x + 0.02 * s, 0.35 * s, z], [x, 0.7 * s, z]], circleSec(0.07 * s, 8), (t) => mulc(col(0x7a5234), 1 - 0.2 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.3 * t });
  const greens = [col(0x4f9a3f), col(0x69b34a), col(0x86c95a)];
  const lumps: [number, number, number, number][] = [[0, 0.9, 0, 0.5], [-0.28, 1.1, 0.12, 0.38], [0.3, 1.15, -0.08, 0.36], [0.02, 1.4, 0.05, 0.38], [0.05, 1.05, 0.34, 0.33]];
  lumps.forEach(([dx, dy, dz, r], k) => blob(b, [x + dx * s, dy * s, z + dz * s], [r * s, r * 0.85 * s, r * s], (i) => mulc(greens[k % 3]!, 0.78 + 0.28 * (1 - i / 5)), { rows: 7, cols: 12 }));
  void seed;
}
function bush(b: Builder, x: number, z: number, s: number, seed: number) {
  for (let k = 0; k < 3; k++) blob(b, [x + (k - 1) * 0.16 * s, 0.1 * s, z + (rnd(seed, k) - 0.5) * 0.1], [0.19 * s, 0.15 * s, 0.17 * s], (i) => mulc(mixc(col(0x5aa24a), col(0x82c85a), rnd(seed, k)), 0.8 + 0.25 * (1 - i / 4)), { rows: 6, cols: 12 });
}

export function mountHero(ctx: HeroCtx) {
  const { scene, renderer } = ctx;
  for (const o of ctx.hide) o.visible = false;
  scene.traverse((o) => { if ((o as LineSegments).isLineSegments) o.visible = false; });
  const root = new Group();
  scene.add(root);

  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  const glowMat = new MeshBasicMaterial({ vertexColors: true });
  const dir = scene.children.find((o) => (o as DirectionalLight).isDirectionalLight) as DirectionalLight, hemi = scene.children.find((o) => (o as HemisphereLight).isHemisphereLight) as HemisphereLight;

  const houses: { built: Built; group: Group; glowGeo: BufferGeometry; day: Float32Array; night: Float32Array }[] = [];
  const spots: V[] = [[-4.4, 0, 0.2], [0, 0, 0.2], [4.4, 0, 0.2]];
  const lodZ = [0, -5.2, -10.4];
  const makers = [cottage, townhouse, hall] as const;
  const tones = [ROOFS.slate, ROOFS.terracotta, ROOFS.brown];
  const lights: PointLight[] = [], halos: Sprite[] = [];
  const hc = document.createElement('canvas'); hc.width = hc.height = 64;
  { const x = hc.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
  const haloTex = new CanvasTexture(hc);
  const stats: Record<string, Record<number, unknown>> = {};
  const builds: Built[] = [];
  for (let lod = 0; lod < 3; lod++) {
    makers.forEach((make, i) => {
      const at: V = [spots[i]![0], 0, spots[i]![2] + lodZ[lod]!];
      const built = make(at, tones[i], lod);
      builds.push(built);
      const group = new Group();
      const mg = built.main.geometry(), gg = built.glow.geometry();
      const m = new Mesh(mg, mat); m.castShadow = true; m.receiveShadow = true;
      group.add(m, new Mesh(gg, glowMat));
      root.add(group);
      const day = Float32Array.from(gg.getAttribute('color').array as Float32Array), night = new Float32Array(day.length);
      for (let k = 0; k < day.length; k += 3) { const l = (day[k]! + day[k + 1]! + day[k + 2]!) / 3; night[k] = 1.0 * (0.8 + 0.5 * l); night[k + 1] = 0.7 * (0.8 + 0.5 * l); night[k + 2] = 0.34 * (0.8 + 0.5 * l); }
      houses.push({ built, group, glowGeo: gg, day, night });
      if (lod === 0) for (const h of built.halos) {
        const halo = new Sprite(new SpriteMaterial({ map: haloTex, color: 0xffb860, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));
        halo.scale.set(0.75, 0.75, 1); halo.position.set(...h); root.add(halo); halos.push(halo);
        const pl = new PointLight(0xff8a40, 0, 4, 1.6); pl.position.set(h[0], h[1], h[2] + 0.15); root.add(pl); lights.push(pl);
      }
      (stats[built.name] ??= {})[lod] = { triangles: built.main.triangles + built.glow.triangles, parts: built.parts };
    });
  }

  // diorama: grass slab, paths, trees and bushes
  const set = base();
  for (const h of builds.filter((x) => x.lod === 0)) {
    const [dx, , dz] = h.door;
    for (let k = 0; k < 10; k++) { const z = dz + 0.18 + k * 0.26, x = dx + (rnd(k, 3) - 0.5) * 0.12; dome(set, [x + (k % 2 ? 0.1 : -0.1), 0.0, z], [0, 1, 0], [1, 0, 0], 0.14, 0.115, 0.04, (i) => mulc(mixc(col(0xcfc3b3), col(0xe6dccc), rnd(k, 5)), i === 0 ? 1.04 : 0.86), 2, 10); }
  }
  tree(set, -6.6, -0.8, 1.15, 1); tree(set, 6.6, 0.4, 1.0, 2); tree(set, -2.2, -2.4, 1.3, 3); tree(set, 2.3, -2.3, 1.2, 4);
  for (const [x, z, s] of [[-5.9, 1.9, 1], [-3.0, 1.55, 0.8], [-1.55, 1.7, 0.9], [1.7, 1.75, 0.8], [3.1, 1.6, 0.9], [6.0, 1.8, 1.1], [-5.6, -1.6, 1]] as [number, number, number][]) bush(set, x, z, s, Math.round(x * 7));
  const sg = set.geometry();
  const sm = new Mesh(sg, mat); sm.receiveShadow = true; sm.castShadow = true;
  root.add(sm);
  const setTriangles = set.triangles;

  // look: tone mapping, key and fill (spec 2.6). The game loop calls view.setTime every frame, so the grade wraps it.
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const sh = dir.shadow;
  sh.camera.left = sh.camera.bottom = -11; sh.camera.right = sh.camera.top = 11; sh.camera.near = 1; sh.camera.far = 60;
  sh.camera.updateProjectionMatrix();
  sh.mapSize.set(4096, 4096); sh.bias = -0.0003; sh.normalBias = 0.012; sh.radius = 3;
  let night: boolean | null = null;
  const orig = ctx.view.setTime.bind(ctx.view);
  function grade(hour: number) {
    const isNight = hour >= 19.6 || hour < 5.5, isDay = hour > 7 && hour < 17.5;
    renderer.toneMappingExposure = isDay ? 1.0 : 1.15;
    if (isDay) {
      dir.color.set(0xffe2bc); dir.intensity = 2.5;
      hemi.color.set(0xbcd2f0); hemi.groundColor.set(0xf6dcc0); hemi.intensity = 1.6;
      dir.position.set(-9, 11, 10);
    } else if (isNight) {
      dir.color.set(0x8fa2d8); dir.intensity = 1.0; hemi.color.set(0x56648c); hemi.groundColor.set(0x5a4a5e); hemi.intensity = 1.15;
      dir.position.set(-8, 11, 9);
    } else { dir.intensity *= 1.1; }
    if (isNight === night) return;
    night = isNight;
    for (const h of houses) {
      const a = h.glowGeo.getAttribute('color') as Float32BufferAttribute;
      (a.array as Float32Array).set(night ? h.night : h.day); a.needsUpdate = true;
    }
    for (const l of lights) l.intensity = night ? 0.95 : 0;
    for (const h of halos) (h.material as SpriteMaterial).opacity = night ? 0.85 : 0;
  }
  ctx.view.setTime = (h: number) => { const r = orig(h); grade(h); return r; };
  return {
    show: (names: string[], lods: number[] = [0]) => houses.forEach((h) => { h.group.visible = names.includes(h.built.name) && lods.includes(h.built.lod); }),
    stats,
    setTriangles,
    spots,
    root,
    Color,
  };
}

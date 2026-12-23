// R15 #219: the world map, one three.js scene (development only; rendered by scripts/worldmap.mjs). Positions are written in pixels of the 1344x756 picture
// and unprojected onto the ground, so the composition can be read straight off the reference.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { setTheme, type Theme } from '../../src/theme';
import { Builder, col } from '../../src/theme/geo';
import { bayTheme } from '../../src/theme/bay';
import { hearthmoorTheme } from '../../src/theme/hearthmoor';
import { lanternTheme } from '../../src/theme/lantern';
import { frostfjordTheme } from '../../src/theme/frostfjord';
import { oasisTheme } from '../../src/theme/oasis';
import { kelpTheme } from '../../src/theme/kelp';
import { reddustTheme } from '../../src/theme/reddust';
import { cloudTheme } from '../../src/theme/cloud';
import { wildwoodTheme } from '../../src/theme/wildwood';
import { windmill, mooring } from '../../src/theme/cloud/landmarks';
import { kelpStand, staghorn, seaFan } from '../../src/theme/kelp/reef';
import { animal } from '../../src/theme/wildwood/animals';
import { BEASTS, placeCreature } from '../../src/theme/creatures';
import { boatGeometry, lighthouse } from '../../src/render/opensea';

const W = 1344, H = 756, V3 = THREE.Vector3;
type P2 = [number, number];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const SS = Number(new URLSearchParams(location.search).get('ss') ?? 2);
renderer.setPixelRatio(SS);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const PITCH = (50 * Math.PI) / 180, FOV = 20, HALF = 50;
const camera = new THREE.PerspectiveCamera(FOV, W / H, 10, 600);
const dist = HALF / (Math.tan((FOV * Math.PI) / 360) * (W / H));
camera.position.set(0, Math.sin(PITCH) * dist, Math.cos(PITCH) * dist);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
/** The world point at height y under picture pixel (px, py). */
const at = (px: number, py: number, y = 0): THREE.Vector3 => {
  const d = new V3((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(camera).sub(camera.position);
  return d.multiplyScalar((y - camera.position.y) / d.y).add(camera.position);
};
const toPx = (p: THREE.Vector3): P2 => { const q = p.clone().project(camera); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H]; };
/** World units per picture pixel at the middle. */
const U = (HALF * 2) / W;

const sun = new THREE.DirectionalLight(0xffe9c4, 2.3);
sun.position.set(-45, 70, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 70, bottom: -70, near: 1, far: 220 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.08; sun.shadow.radius = 3;
scene.add(sun, new THREE.HemisphereLight(0xd8ecff, 0xb8a47e, 1.5));

// ---------------------------------------------------------------- noise and shapes (picture pixels)
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
const fbm = (x: number, y: number) => 0.6 * vnoise(x, y) + 0.3 * vnoise(x * 2.2 + 7, y * 2.2) + 0.1 * vnoise(x * 4.7, y * 4.7 + 3);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const segDist = (x: number, y: number, a: P2, b: P2) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const lineDist = (x: number, y: number, l: P2[]) => Math.min(...l.slice(1).map((b, i) => segDist(x, y, l[i]!, b)));
/** Signed distance to a polygon, positive inside. */
const inside = (x: number, y: number, p: P2[]) => {
  let odd = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i]![1] > y !== p[j]![1] > y && x < ((p[j]![0] - p[i]![0]) * (y - p[i]![1])) / (p[j]![1] - p[i]![1]) + p[i]![0]) odd = !odd;
  return (odd ? 1 : -1) * lineDist(x, y, [...p, p[0]!]);
};

const FROST: P2[] = [[-150, -80], [530, -80], [505, 40], [462, 62], [505, 112], [455, 148], [385, 140], [330, 190], [285, 222], [225, 245], [150, 236], [95, 258], [40, 230], [-150, 238]];
const MAIN: P2[] = [[395, 268], [450, 228], [520, 232], [600, 212], [700, 214], [790, 250], [860, 300], [955, 292], [1080, 302], [1185, 322], [1205, 380], [1140, 442], [1095, 490], [1180, 515], [1232, 570], [1190, 610], [1215, 665], [1195, 740], [1150, 800], [850, 800], [806, 700], [816, 640], [775, 570], [730, 525], [660, 505], [595, 522], [540, 530], [495, 505], [470, 470], [420, 492], [330, 505], [235, 490], [196, 455], [135, 415], [155, 370], [225, 318], [300, 290]];
const BAY: P2[] = [[165, 610], [225, 555], [300, 520], [385, 515], [460, 522], [520, 562], [545, 622], [522, 700], [492, 760], [430, 800], [250, 800], [205, 720], [150, 665]];
const COVE: P2[] = [[378, 640], [425, 618], [485, 628], [520, 650], [560, 660], [545, 700], [465, 705], [400, 695]];
const FJORDS: [P2[], number][] = [[[[385, -40], [370, 45], [330, 95], [360, 140], [300, 200], [250, 260]], 17], [[[60, 270], [140, 215], [215, 205], [240, 165], [320, 135], [335, 95]], 11]];
const RIVERS: [P2[], number][] = [
  [[[505, 262], [468, 300], [400, 330], [412, 375], [455, 395], [430, 440], [455, 500]], 8],
  [[[600, 275], [565, 310], [530, 345], [545, 400], [520, 440], [500, 480], [478, 520]], 9],
  [[[1000, 540], [985, 600], [1005, 650], [945, 690], [915, 740], [925, 800]], 7],
];
const PATHS: P2[][] = [
  [[590, 300], [640, 335], [668, 390], [640, 450], [665, 500], [720, 525]], [[668, 390], [730, 375], [780, 330], [860, 345], [930, 430], [1000, 440]],
  [[250, 690], [330, 665], [370, 640], [360, 605], [440, 590]], [[300, 455], [355, 420], [360, 375]], [[120, 195], [200, 190], [270, 196], [340, 175]],
];
const FIELDS: [number, number, number, number][] = [[588, 466, 38, 17], [752, 414, 34, 14], [640, 318, 30, 12], [745, 300, 24, 10], [540, 395, 24, 14]];
/** Ridge peaks: x, y, radius (px), height (units). */
const PEAKS: [number, number, number, number][] = [
  [45, 70, 75, 7], [130, 45, 90, 8], [225, 85, 72, 6.6], [300, 55, 66, 5.6], [455, 35, 55, 5.4], [-10, 130, 60, 5],
  [465, 265, 55, 4.2], [520, 245, 80, 8.5], [580, 262, 62, 5.6], [628, 280, 46, 3.4], [430, 290, 40, 2.6],
  [305, 543, 40, 3], [348, 538, 48, 4.4],
];
const HILLS: [number, number, number, number][] = [[200, 350, 70, 2.4], [285, 372, 75, 3], [475, 405, 58, 2], [300, 300, 60, 2.2], [420, 290, 60, 1.8], [720, 260, 60, 1.6], [830, 300, 45, 1.2], [590, 300, 45, 1]];
const LAGOON: [number, number, number, number] = [650, 645, 122, 108];
const POOL: P2 = [925, 388];
const lagoonR = (x: number, y: number) => Math.hypot((x - LAGOON[0]) / LAGOON[2], (y - LAGOON[1]) / LAGOON[3]) + (fbm(x / 22, y / 22) - 0.5) * 0.22;

// ---------------------------------------------------------------- the ground: one height field with painted regions
const C = (h: number) => new THREE.Color(h);
const SNOW = C(0xf4f8ff), SNOWSH = C(0xd3e2f2), ROCK = C(0x8d8f98), CLIFF = C(0x9a7e66), GRASS = C(0x8cc25a), GRASS2 = C(0xa9d066), VALLEY = C(0x62a860), TERR = C(0x7cc4a0), FOREST = C(0x477a38),
  SAND = C(0xf4d38c), SAND2 = C(0xe9bd70), BEACH = C(0xf0dca6), BED = C(0x2f8fa0), REEF = C(0x6cc2b4), PATH = C(0xdcc091), WHEAT = C(0xe8c14e), WHEAT2 = C(0xd5a838), BAYG = C(0x93c455);
/** Height (units) and colour of the ground under picture pixel (x, y). */
function ground(x: number, y: number, out: THREE.Color): number {
  const wx = x + (fbm(x / 34, y / 34) - 0.5) * 26, wy = y + (fbm(x / 34 + 9, y / 34) - 0.5) * 22;
  const frost = inside(wx, wy, FROST), main = inside(wx, wy, MAIN), bay = Math.min(inside(wx, wy, BAY), -inside(wx, wy, COVE));
  let d = Math.max(frost, main, bay);
  for (const [l, w] of FJORDS) if (frost >= main) d = Math.min(d, lineDist(wx, wy, l) - w);
  const lr = lagoonR(x, y);
  d = Math.min(d, (lr - 1) * 100);
  // small islets and floes
  for (const [ix, iy, r] of [[80, 505, 16], [62, 596, 11], [1262, 470, 22], [1240, 640, 14], [125, 320, 9], [560, 740, 9], [180, 505, 8]] as const) d = Math.max(d, r - Math.hypot(wx - ix, (wy - iy) * 1.6));
  if (d < 0) {
    const depth = Math.min(3, 0.15 + -d / 22);
    out.copy(BEACH).lerp(BED, smooth(2, 45, -d));
    if (lr < 1.15) { out.copy(REEF).lerp(C(0x14637e), smooth(1, 0.45, lr)); if (fbm(x / 9, y / 9) > 0.62) out.lerp(C(0x4fb59a), 0.6); return -0.25 - smooth(1.02, 0.55, lr) * 2.6 + fbm(x / 10, y / 10) * 0.35; }
    return -depth;
  }
  // regions, softly blended
  const snowy = frost >= main && frost >= bay ? 1 : Math.max(0, smooth(330, 225, wy + (fbm(x / 20, y / 20) - 0.5) * 50) * smooth(720, 560, wx));
  const dune = smooth(-45, 45, (wx - 800) * 0.8 - Math.max(0, wy - 440) * 1.5) * smooth(270, 330, wy) * smooth(775, 835, wx);
  const forest = smooth(775, 850, wx + (wy - 640) * 0.2) * smooth(455, 525, wy - (wx - 1000) * 0.1);
  const valley = smooth(560, 470, wx) * smooth(230, 300, wy) * smooth(520, 490, wy);
  out.copy(GRASS).lerp(GRASS2, smooth(0.35, 0.7, fbm(x / 45, y / 45)));
  if (bay > main) out.copy(BAYG).lerp(GRASS2, smooth(0.4, 0.7, fbm(x / 30, y / 30)));
  out.lerp(VALLEY, valley).lerp(FOREST, forest).lerp(C(0xf4d796).lerp(SAND2, smooth(0.35, 0.75, fbm(x / 60, y / 30))), dune);
  let h = 0.75 + (fbm(x / 60, y / 60) - 0.5) * 0.3;
  // dunes
  if (dune > 0) {
    const rim = smooth(40, 110, Math.hypot(x - 955, (y - 400) * 1.5));
    const crest = Math.pow(1 - Math.abs(Math.sin((x * 0.55 - y) / 34 + fbm(x / 70, y / 70) * 5)), 2);
    h += dune * rim * (0.3 + crest * 2.1 * smooth(440, 330, y));
    out.lerp(SAND2, dune * rim * crest * 0.5);
  }
  // hills and terraces
  let hill = 0;
  for (const [hx, hy, r, a] of HILLS) hill = Math.max(hill, a * smooth(1, 0.15, Math.hypot(wx - hx, (wy - hy) * 1.5) / r));
  if (valley > 0.5 && hill > 0.15) {
    const step = 0.42, k = hill / step, f = k - Math.floor(k);
    h += (Math.floor(k) + smooth(0.75, 1, f)) * step;
    out.copy((Math.floor(k) & 1) ? TERR : GRASS2);
    if (f > 0.72) out.set(0x4d8a45);
  } else h += hill * (1 - dune);
  // mountains
  let peak = 0;
  for (const [px, py, r, a] of PEAKS) {
    const rr = Math.hypot(x - px, (y - py) * 1.45) / r * (1 + (fbm(x / 14 + px, y / 14) - 0.5) * 0.6);
    peak = Math.max(peak, a * Math.pow(clamp(1 - rr), 1.15));
  }
  if (peak > 0.02) {
    h += peak;
    out.lerp(ROCK, smooth(0.3, 1.6, peak));
    if (peak + fbm(x / 8, y / 8) * 2.2 > 3.3) out.copy(SNOW);
  }
  // snow
  if (snowy > 0) {
    const s = SNOW.clone().lerp(SNOWSH, smooth(0.4, 0.75, fbm(x / 28, y / 28)));
    if (peak > 0.6) s.lerp(ROCK, smooth(0.5, 0.75, fbm(x / 7, y / 22)) * (y < 320 ? 0.85 : 0));
    out.lerp(s, snowy);
  }
  for (const p of PATHS) { const dd = lineDist(wx, wy, p); if (dd < 5 && peak < 0.3) out.lerp(snowy > 0.5 ? C(0xb9c6d6) : PATH, smooth(5, 2.5, dd)); }
  for (const [fx, fy, a, b] of FIELDS) { const u = (x - fx) + (y - fy) * 0.5, v = y - fy - (x - fx) * 0.12; if (Math.abs(u) < a && Math.abs(v) < b) out.copy(Math.floor((u + v * 0.4) / 5) & 1 ? WHEAT : WHEAT2); }
  // rivers and the oasis pool cut below the water
  let cut = 0;
  for (const [l, w] of RIVERS) { const dd = lineDist(wx, wy, l); cut = Math.max(cut, smooth(w + 7, w - 2, dd)); }
  cut = Math.max(cut, smooth(1.18, 0.85, Math.hypot((x - POOL[0]) / 48, (y - POOL[1]) / 27) + (fbm(x / 14, y / 14) - 0.5) * 0.7));
  if (cut > 0) { h = h * (1 - cut) - 0.5 * cut; if (cut > 0.25) out.copy(dune > 0.5 ? BEACH : REEF); }
  if (Math.hypot((x - POOL[0]) / 70, (y - POOL[1]) / 40) < 1 && cut <= 0.25) out.lerp(C(0x8fbd58), smooth(1, 0.7, Math.hypot((x - POOL[0]) / 70, (y - POOL[1]) / 40)));
  // rounded cliffs at the coast, a beach on the sand and lagoon shores
  const beach = Math.max(dune, smooth(1.3, 1.05, lr), smooth(55, 20, Math.hypot(wx - 440, wy - 660)));
  const edge = Math.sqrt(clamp(d / 12));
  h = h > 0 ? h * (edge * (1 - beach) + smooth(0, 45, d) * beach) : h;
  if (d < 11 && cut < 0.25) out.lerp(snowy > 0.5 ? C(0xbfd2e4) : CLIFF.clone().offsetHSL(0, 0, (fbm(x / 5, y / 5) - 0.5) * 0.16), smooth(11, 6, d) * (1 - beach) * smooth(0.5, 1, snowy > 0.5 ? smooth(8, 3, d) + 0.5 : 1));
  if (beach > 0.4 && d < 9) out.lerp(BEACH, smooth(9, 3, d));
  return h + (peak > 0.3 ? (fbm(x / 7, y / 7) - 0.5) * 0.5 : 0);
}
const height = (px: number, py: number) => ground(px, py, new THREE.Color());
/** The point on the ground seen at pixel (px, py) (on water: the surface). */
const on = (px: number, py: number, lift = 0): THREE.Vector3 => {
  const flat = at(px, py), [x, y] = toPx(flat), h = Math.max(0, height(x, y));
  flat.y = h + lift;
  return flat;
};

function terrain(): void {
  const NX = 560, NZ = 430, x0 = -72, x1 = 72, z0 = -62, z1 = 48;
  const g = new THREE.PlaneGeometry(1, 1, NX, NZ), p = g.attributes.position as THREE.BufferAttribute, colors = new Float32Array(p.count * 3), c = new THREE.Color();
  const wp = new Float32Array(p.count * 3), wc = new Float32Array(p.count * 4), w = new THREE.Color();
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, x = x0 + ((x1 - x0) * i) / NX, z = z0 + ((z1 - z0) * j) / NZ, [px, py] = toPx(new V3(x, 0, z));
    const h = ground(px, py, c);
    p.setXYZ(k, x, h, z);
    c.toArray(colors, k * 3);
    // water: a sheet at y = 0, clearer and greener in the shallows and the lagoon, a foam line where the ground comes up
    const depth = Math.max(0, -h), lr = lagoonR(px, py);
    w.set(0x86d6d4).lerp(C(0x4ba9c6), smooth(0.2, 1.3, depth)).lerp(C(0x3f8fba), smooth(1.4, 3, depth));
    w.lerp(C(0x7fb2d4), 0.5 * smooth(640, 440, px) * smooth(360, 240, py));
    let alpha = 0.55 + smooth(0, 1.6, depth) * 0.45;
    if (lr < 1.15) { w.set(0x7fe0d8).lerp(C(0x2596b4), smooth(0.4, 2.4, depth)); alpha = 0.22 + smooth(0, 3, depth) * 0.3; }
    w.lerp(C(0xffffff), smooth(0.55, 0.9, vnoise(px / 30, py / 11)) * 0.05);
    if (depth < 0.32 && h < 0.02) { w.lerp(C(0xffffff), 0.85); alpha = 0.95; }
    else if (depth > 0.55 && depth < 0.8 && lr > 1.15 && vnoise(px / 12, py / 12) > 0.45) w.lerp(C(0xffffff), 0.4);
    wp.set([x, 0, z], k * 3); wc.set([w.r, w.g, w.b, alpha], k * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  land.receiveShadow = land.castShadow = true;
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
  wg.setAttribute('color', new THREE.BufferAttribute(wc, 4));
  wg.setIndex(g.index);
  wg.computeVertexNormals();
  const water = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  water.receiveShadow = true;
  scene.add(land, water);
}

// ---------------------------------------------------------------- things
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
function add(g: THREE.BufferGeometry, pos: THREE.Vector3, scale: number, yaw = 0, to: THREE.Object3D = scene): THREE.Mesh {
  const m = new THREE.Mesh(g, mat);
  m.position.copy(pos); m.scale.setScalar(scale); m.rotation.y = yaw;
  m.castShadow = m.receiveShadow = true;
  to.add(m);
  return m;
}
/** Run a theme builder under its own theme and place the result. */
function make(theme: Theme, fn: (b: Builder, glow: Builder) => void, pos: THREE.Vector3, scale: number, yaw = 0): THREE.Mesh | null {
  setTheme(theme);
  const b = new Builder(), glow = new Builder();
  fn(b, glow);
  return b.triangles ? add(b.geometry(), pos, scale, yaw) : null;
}

/** The buildings captured from the running game (capture.mjs), each recentred on its own footprint, base at y = 0. */
async function load(id: string): Promise<{ g: THREE.BufferGeometry; w: number }[]> {
  const f = new Float32Array(await (await fetch(`/wm/${id}.bin`)).arrayBuffer());
  let o = 1 + f[0]!;
  return Array.from({ length: f[0]! }, (_, i) => i).filter((i) => f[1 + i]! > 0).map((i) => {
    const d = f.subarray(o, (o += f[1 + i]!)), pos = new Float32Array(d.length / 2), color = new Float32Array(d.length / 2);
    for (let k = 0; k < d.length / 6; k++) { pos.set(d.subarray(k * 6, k * 6 + 3), k * 3); color.set(d.subarray(k * 6 + 3, k * 6 + 6), k * 3); }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g = toCreasedNormals(g, 0.8);
    g.computeBoundingBox();
    const bb = g.boundingBox!, mid = bb.getCenter(new V3());
    g.translate(-mid.x, -bb.min.y, -mid.z);
    return { g, w: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) };
  });
}
/** Place a world's buildings at picture pixels; `size` is the width in pixels of its middle-sized building. The first is the hero. */
async function town(id: string, size: number, spots: (P2 | [number, number, number])[], lift = 0): Promise<void> {
  const list = await load(id), sorted = list.map((b) => b.w).sort((a, b) => a - b), k = (size * U) / sorted[sorted.length >> 1]!;
  spots.forEach(([px, py, s], i) => {
    const b = list[i % list.length]!;
    add(b.g, on(px, py, lift), k * (s ?? 1), (hash(px, py) - 0.5) * 0.7).scale.y *= 1.3; // (storybook: taller, so walls show under the eaves from this high)
  });
}

function trees(theme: Theme, list: [number, number][], kind: 'round' | 'conifer' | 'blossom', size: number, seedBase = 0): void {
  setTheme(theme);
  const models = [1, 2, 3].map((seed) => { const b = new Builder(); theme.props.tree(b, kind, 0, 0, 1, 0, seed + seedBase); return b.geometry(); });
  for (const [px, py] of list) add(models[Math.floor(hash(px, py) * 3)]!, on(px, py), size * (0.75 + hash(py, px) * 0.5), hash(px, 3) * 6.3);
}
/** Scattered points in an ellipse, at least `gap` apart, on dry ground, clear of the `keep` spots. */
function scatter(cx: number, cy: number, rx: number, ry: number, n: number, gap: number, keep: [number, number, number][] = []): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < n * 30 && out.length < n; i++) {
    const a = hash(i, cx) * 6.283, r = Math.sqrt(hash(cy, i)), x = cx + Math.cos(a) * r * rx, y = cy + Math.sin(a) * r * ry;
    if (height(x, y) < 0.45 || out.some(([u, v]) => Math.hypot(u - x, (v - y) * 1.4) < gap) || keep.some(([u, v, d]) => Math.hypot(u - x, (v - y) * 1.4) < d)) continue;
    out.push([x, y]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
const rock = (px: number, py: number, s: number, hex = 0x8f9096) => {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1), new THREE.MeshLambertMaterial({ color: hex, flatShading: true }));
  m.position.copy(on(px, py)); m.scale.set(s, s * 0.6, s * 0.8); m.rotation.set(hash(px, py), hash(py, px) * 3, 0); m.castShadow = true; scene.add(m);
};
const box = (a: THREE.Vector3, z: THREE.Vector3, w: number, hex: number) => {
  const g = new THREE.BoxGeometry(w, w * 0.4, a.distanceTo(z)), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: hex }));
  m.position.copy(a).add(z).multiplyScalar(0.5); m.lookAt(z); m.castShadow = true; scene.add(m);
};
/** A plank way between two pixels: deck and posts. */
function pier(a: P2, z: P2): void {
  const A = at(...a, 0.35), Z = at(...z, 0.35);
  box(A, Z, 0.9, 0xa8743f);
  for (let i = 0; i <= 4; i++) { const p = A.clone().lerp(Z, i / 4); box(new V3(p.x, -0.6, p.z), new V3(p.x, 0.55, p.z + 0.001), 0.3, 0x6e4a2a); }
}

// ---------------------------------------------------------------- floating islands, clouds
const white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8ea3b8, emissiveIntensity: 0.45 });
function cloud(px: number, py: number, y: number, s: number, seed: number): void {
  const parts = Array.from({ length: 7 }, (_, i) => { const g = new THREE.SphereGeometry(1, 20, 14), k = (i - 3) / 3, r = (1 - Math.abs(k) * 0.55) * (0.75 + hash(seed, i) * 0.45); g.scale(r, r * 0.66, r * 0.75); g.translate(k * 2.4, r * 0.18, (hash(i, seed) - 0.5) * 1.1); return g; });
  const m = new THREE.Mesh(mergeGeometries(parts), white);
  m.position.copy(at(px, py, y)); m.scale.setScalar(s); scene.add(m);
}
/** A sky island: grass top at height `y` seen at pixel (px, py), half width `r` pixels, a jagged rock keel under it. */
function island(px: number, py: number, y: number, r: number, seed: number, fall: boolean): THREE.Vector3 {
  const c = at(px, py, y), R = r * U * 0.9, rings = [[0, 0.04], [0.72, 0.14], [1, 0], [1.04, -0.18], [0.86, -0.42], [0.66, -0.85], [0.42, -1.15], [0.2, -1.5], [0, -1.75]] as const, N = 26;
  const pos: number[] = [], color: number[] = [], rows = rings.map(([rr, hh], i) => Array.from({ length: N }, (_, j) => {
    const a = (j / N) * 6.283, k = 1 + (vnoise(j * 0.55 + seed, i * 0.4) - 0.5) * 0.45 + (i > 3 ? (hash(i, j + seed) - 0.5) * 0.3 : 0);
    return new V3(Math.cos(a) * R * rr * k, hh * R * (i > 3 ? 0.85 + hash(j, i) * 0.3 : 1), Math.sin(a) * R * rr * k * 0.72);
  }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = rows[i]![j]!, b = rows[i]![(j + 1) % N]!, d = rows[i + 1]![j]!, e = rows[i + 1]![(j + 1) % N]!;
    const t = C(i < 2 ? 0x8fc65c : i === 2 ? 0x6fa548 : hash(i, j) > 0.5 ? 0xa5785a : 0x8a6250);
    for (const v of [a, b, e, a, e, d]) { pos.push(v.x, v.y, v.z); color.push(t.r, t.g, t.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  add(g, c, 1);
  if (fall) {
    const fx = c.x - R * 0.25, fz = c.z + R * 0.72, len = y * 0.75;
    for (const [w, o, hex] of [[R * 0.22, 0.75, 0x9fdcf2], [R * 0.08, 0.9, 0xffffff]] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len, 1, 1), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: o }));
      m.position.set(fx, c.y - len / 2 - 0.05, fz + o * 0.1); scene.add(m);
    }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45 + hash(i, seed) * 0.35, 12, 10), white); m.position.set(fx + (i - 1.5) * 0.55, c.y - len, fz + 0.2); scene.add(m); }
  }
  return c;
}
function ropeBridge(a: THREE.Vector3, z: THREE.Vector3): void {
  const d = z.clone().sub(a).setY(0).normalize(), A = a.clone().addScaledVector(d, 3), Z = z.clone().addScaledVector(d, -3);
  for (let i = 0; i < 14; i++) {
    const p = (k: number) => A.clone().lerp(Z, k).add(new V3(0, 0.15 - Math.sin(k * Math.PI) * 0.9, 0));
    box(p(i / 14), p((i + 0.85) / 14), 0.75, 0xa9794a);
    box(p(i / 14).add(new V3(0, 0.6, -0.35)), p((i + 1) / 14).add(new V3(0, 0.6, -0.35)), 0.12, 0x6e4a2a);
  }
}

// ---------------------------------------------------------------- composition
terrain();

// Cloudrest
const ISLES: [number, number, number, number, boolean][] = [[612, 84, 9, 66, true], [716, 100, 8, 44, false], [628, 160, 6.5, 46, true], [735, 172, 7, 56, true], [838, 140, 7.5, 46, true]];
const tops = ISLES.map(([px, py, y, r, fall], i) => island(px, py, y, r, i + 2, fall));
ropeBridge(tops[0]!, tops[1]!); ropeBridge(tops[0]!, tops[2]!); ropeBridge(tops[2]!, tops[3]!); ropeBridge(tops[1]!, tops[3]!);
setTheme(cloudTheme);
{
  const list = await load('cloudrest'), k = (52 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  list.slice(0, 4).forEach((b, i) => add(b.g, tops[i]!.clone().add(new V3(i ? 0 : -1.2, 0.2, -0.3)), k * (i ? 1 : 1.2), (i - 2) * 0.25));
  make(cloudTheme, (b) => windmill(b, 0), tops[0]!.clone().add(new V3(2.4, 0.1, -0.8)), 2.2, 0.3);
  make(cloudTheme, (b) => windmill(b, 0), tops[1]!.clone().add(new V3(1.4, 0.1, -0.4)), 1.7, -0.3);
  make(cloudTheme, (b) => mooring(b, 0), tops[3]!.clone().add(new V3(2.4, 0.1, 0.4)), 1.3);
  make(cloudTheme, (b) => cloudTheme.surround.skyShip!(b, 0), at(760, 52, 13), 3.6, -0.3);
  setTheme(cloudTheme);
  const t = new Builder(); cloudTheme.props.tree(t, 'round', 0, 0, 1, 0, 1);
  const tg = t.geometry();
  tops.forEach((p, i) => { for (let j = 0; j < (i === 4 ? 2 : 3); j++) add(tg, p.clone().add(new V3(Math.cos(j * 1.9 + i) * ISLES[i]![3] * U * 0.62, 0.1, Math.sin(j * 1.9 + i) * ISLES[i]![3] * U * 0.4)), 0.9 + hash(i, j) * 0.5); });
  const peak = new THREE.Mesh(new THREE.ConeGeometry(2, 4.5, 7), new THREE.MeshLambertMaterial({ color: 0x8f8478, flatShading: true }));
  peak.position.copy(tops[4]!).add(new V3(0.2, 2.2, -0.4)); peak.castShadow = true; scene.add(peak);
}
for (const [px, py, y, s] of [[560, 165, 6, 1.5], [668, 135, 3.5, 1.3], [690, 205, 4.5, 1.7], [790, 190, 5, 1.6], [890, 185, 5.5, 1.3], [868, 100, 8, 1], [545, 75, 8.5, 0.9], [665, 45, 10, 0.8], [590, 200, 4, 1]] as const) cloud(px, py, y, s, px);

// Frostfjord
await town('frostfjord', 40, [[268, 188, 1.35], [110, 196], [178, 172], [345, 168], [80, 150, 0.85], [462, 96, 0.9], [478, 130, 0.8], [424, 70, 0.75]]);
trees(frostfjordTheme, [...scatter(150, 150, 140, 75, 34, 17, [[268, 188, 44], [110, 196, 30], [178, 172, 30]]), ...scatter(465, 90, 40, 55, 7, 15, [[462, 96, 24], [478, 130, 22]]), ...scatter(530, 298, 90, 22, 16, 14)], 'conifer', 1.7);
for (const [px, py, yaw, s] of [[330, 72, 1.2, 1], [212, 222, 0.3, 1.15], [395, 186, -0.5, 1]] as const) { setTheme(frostfjordTheme); add(frostfjordTheme.openSea.boat!({ kind: 0, hull: 0x7a4a2c, trim: 0xd8c8a8, coat: 0x9a3b30 }), at(px, py, 0.25), 1.15 * s, yaw); }
pier([140, 228], [165, 252]);
for (const [px, py, r] of [[30, 262, 1.6], [105, 272, 1], [278, 262, 1.3], [430, 172, 1], [392, 228, 0.7], [20, 300, 0.6], [520, 130, 1.2]] as const) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, 0.35, 7), new THREE.MeshLambertMaterial({ color: 0xf0f7ff, flatShading: true }));
  m.position.copy(at(px, py, 0.1)); m.rotation.y = px; m.castShadow = true; scene.add(m);
}

// Lantern Valley
await town('lantern', 44, [[466, 352, 1.8], [352, 340, 1.1], [352, 440, 1.2], [265, 395, 0.85], [305, 462, 0.8], [405, 300, 0.75], [230, 430, 0.75]]);
trees(lanternTheme, [[310, 330], [325, 322], [205, 385], [190, 400], [432, 325], [445, 318], [505, 385], [258, 448], [240, 460], [312, 478], [330, 485], [388, 462], [500, 352], [372, 300]], 'blossom', 2.1);
trees(lanternTheme, [...scatter(215, 440, 70, 40, 14, 14, [[265, 395, 36], [230, 430, 26]]), ...scatter(330, 290, 90, 20, 10, 16), ...scatter(175, 395, 35, 40, 8, 13)], 'conifer', 1.6);
pier([436, 437], [458, 424]);

// Hearthmoor
await town('hearthmoor', 37, [[700, 372, 1.45], [598, 346], [642, 372], [603, 418], [655, 440, 1.1], [690, 300, 0.85], [745, 338, 0.9], [565, 362, 0.85]]);
trees(hearthmoorTheme, [...scatter(560, 320, 35, 40, 7, 14), ...scatter(790, 345, 30, 45, 8, 14), ...scatter(700, 480, 80, 30, 9, 22, [[655, 440, 40]]), ...scatter(555, 450, 35, 45, 6, 16, [[588, 466, 40]])], 'round', 1.6);
for (let i = 0; i < 9; i++) { const px = 700 + hash(i, 1) * 70, py = 438 + hash(1, i) * 34; const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshLambertMaterial({ color: 0xf6f1e6 })); s.position.copy(on(px, py, 0.4)); s.scale.z = 0.75; s.castShadow = true; scene.add(s); const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshLambertMaterial({ color: 0x3a3230 })); h.position.copy(s.position).add(new V3(0.42, 0.1, 0)); scene.add(h); }

// Palm Oasis
await town('oasis', 42, [[998, 352, 1.3], [1025, 405, 1.15], [985, 432], [1040, 362, 0.8], [1060, 410, 0.8], [850, 350, 0.75], [955, 322, 0.8]]);
trees(oasisTheme, [[872, 368], [884, 350], [890, 400], [866, 392], [915, 350], [940, 350], [962, 378], [950, 410], [925, 424], [900, 420], [885, 432], [1078, 385], [1070, 432], [855, 420], [900, 340]], 'round', 2);
for (const [px, py, yaw] of [[992, 470, 1.6], [1030, 466, 1.6], [1095, 460, -1.4]] as const) make(oasisTheme, (b) => placeCreature(b, BEASTS.camel({ coat: col(0xb98a54) }), 0, { fwd: 0 }), on(px, py), 4.4, yaw);

// Porchlight Bay
await town('bay', 43, [[300, 612, 1.1], [342, 585], [385, 570], [438, 576], [322, 660], [305, 708, 1.1], [262, 726], [245, 640, 0.9]]);
setTheme(bayTheme);
{
  const parts: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [];
  lighthouse(parts, glass, 0, 0, 0);
  for (const g of [...parts, ...glass]) add(g, on(490, 708), 0.8);
  for (const [px, py, yaw, kind, hullC] of [[425, 662, 0.4, 1, 0xd9534a], [470, 678, -0.8, 1, 0x3f7fb5], [398, 686, 1.2, 2, 0xd9a23c], [95, 540, 0.2, 1, 0xd9534a]] as const)
    add(boatGeometry({ kind, hull: hullC, trim: 0xfdf3df, coat: 0x3f7fb5, r0: 0, harm: [], dir: 1, theta0: 0, speed: 0, bob: 0 }), at(px, py, 0.2), 1.2, yaw);
}
pier([372, 636], [432, 648]); pier([420, 700], [462, 684]);
trees(bayTheme, [...scatter(215, 655, 45, 70, 12, 15, [[245, 640, 28], [262, 726, 28]]), ...scatter(400, 735, 65, 30, 9, 18, [[490, 708, 30]]), ...scatter(478, 560, 38, 30, 5, 15, [[438, 576, 30]])], 'round', 1.45);
trees(bayTheme, scatter(300, 552, 80, 24, 14, 13, [[342, 585, 22], [385, 570, 22]]), 'conifer', 1.4);

// Kelp Hollow: glass bubbles joined by tubes in the lagoon, reef round them
{
  const list = await load('kelp'), k = (44 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  const spots: [number, number, number][] = [[655, 645, 1.25], [608, 608, 1], [712, 610, 1], [625, 692, 0.95], [705, 686, 0.95]];
  const at3 = spots.map(([px, py]) => at(px, py, 0.05));
  setTheme(kelpTheme);
  spots.forEach(([, , s], i) => add(list[i % list.length]!.g, at3[i]!, k * s));
  // the glass bubble over each habitat, with its bright rim
  spots.forEach(([, , s], i) => {
    const R = 30 * U * s, glass = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshPhongMaterial({ color: 0xbff2ff, transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, depthWrite: false }));
    glass.position.copy(at3[i]!).add(new V3(0, R * 0.55, 0));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.86, 0.28, 10, 40), new THREE.MeshLambertMaterial({ color: 0xf08a6c }));
    rim.position.copy(at3[i]!).add(new V3(0, 0.55 * R - R * 0.51, 0)); rim.rotation.x = Math.PI / 2;
    scene.add(glass, rim);
  });
  for (const p of at3.slice(1)) {
    const d = p.clone().sub(at3[0]!), m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, d.length(), 16, 1, true), new THREE.MeshPhongMaterial({ color: 0xcdf6ff, transparent: true, opacity: 0.55, shininess: 90 }));
    m.position.copy(at3[0]!).addScaledVector(d, 0.5).add(new V3(0, 0.8, 0)); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); scene.add(m);
  }
  for (let i = 0; i < 90; i++) {
    const a = hash(i, 5) * 6.283, r = 0.66 + hash(5, i) * 0.4, px = LAGOON[0] + Math.cos(a) * LAGOON[2] * r, py = LAGOON[1] + Math.sin(a) * LAGOON[3] * r, base = at(px, py);
    base.y = Math.min(-0.1, height(px, py)) - 0.05;
    const c = col([0xf08a6c, 0xe86f9a, 0xf4c35a, 0x9b7fd4, 0x52c2a8][i % 5]!);
    make(kelpTheme, (b) => (i % 3 === 0 ? kelpStand(b, 0.9, i, 0) : i % 3 === 1 ? staghorn(b, 0, 0, 1, c, i, 0) : seaFan(b, 0, 0, 1, c, i, 0)), base, 2.1);
  }
}

// Wildwood: giant trees round the dens and the stream, animals in the clearings
{
  const clear: [number, number, number][] = [[955, 705, 52], [1010, 645, 52], [1075, 712, 48], [885, 660, 46], [1035, 560, 34], [1035, 690, 34], [945, 645, 30]];
  await town('wildwood', 30, [[955, 690], [1075, 700], [885, 640], [1040, 560]]);
  const big = scatter(1010, 620, 190, 125, 34, 34, clear);
  trees(wildwoodTheme, big.filter((_, i) => i % 3 !== 2), 'round', 2.4);
  trees(wildwoodTheme, [...big.filter((_, i) => i % 3 === 2), ...scatter(1010, 630, 210, 150, 46, 17, clear)], 'conifer', 1.6);
  for (const [name, px, py, yaw] of [['deer', 1010, 640, 0.7], ['bear', 962, 718, -0.6], ['fox', 1072, 724, 2.2], ['boar', 892, 668, 0.4], ['rabbit', 1028, 662, 1], ['deer', 1038, 624, -2]] as const) make(wildwoodTheme, (b) => animal(b, name, 0), on(px, py), 7.5, yaw);
}
for (const [px, py, s] of [[75, 505, 1.3], [96, 515, 0.7], [62, 600, 0.9], [1262, 468, 1.2], [1245, 500, 0.6], [1236, 642, 1], [560, 738, 0.8], [180, 506, 0.6], [138, 690, 0.8], [765, 545, 0.9], [590, 545, 0.6], [805, 735, 0.9]] as const) rock(px, py, s);

// ---------------------------------------------------------------- night corner and Red Dust, drawn over the finished ground
const night = new THREE.Scene(), ortho = new THREE.OrthographicCamera(0, W, H, 0, -10, 10);
{
  const m = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 p;
      float n(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5453), c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5453), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5453); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      void main(){ vec2 q = vec2(p.x, ${H}.0 - p.y);
        float d = length((q - vec2(1344.0, -10.0)) / vec2(560.0, 345.0)) + (n(q/60.0) - 0.5) * 0.22 + (n(q/19.0) - 0.5) * 0.07;
        float a = 1.0 - smoothstep(0.55, 1.12, d);
        vec3 c = mix(vec3(0.33,0.30,0.55), vec3(0.055,0.065,0.17), 1.0 - smoothstep(0.35, 0.95, d));
        c += vec3(0.16,0.07,0.22) * smoothstep(0.45, 0.8, n(q/85.0)) * a;
        float g = length(q - vec2(1186.0, 130.0));
        c += vec3(0.75,0.36,0.22) * (1.0 - smoothstep(96.0, 165.0, g)) * 0.75;
        gl_FragColor = vec4(c, a); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m);
  quad.position.set(W / 2, H / 2, 0); night.add(quad);
  for (let i = 0; i < 260; i++) {
    const x = 800 + hash(i, 11) * 544, y = hash(11, i) * 300;
    if (Math.hypot((x - 1344) / 520, y / 300) > 0.95 || Math.hypot(x - 1186, y - 130) < 118) continue;
    const s = new THREE.Mesh(new THREE.CircleGeometry(i % 23 === 0 ? 2.2 : 0.4 + hash(i, i) * 0.9, i % 23 === 0 ? 4 : 8), new THREE.MeshBasicMaterial({ color: 0xfff4de, depthTest: false, transparent: true, opacity: 0.5 + hash(3, i) * 0.5 }));
    s.position.set(x, H - y, 1); s.renderOrder = 2; night.add(s);
  }
}
const space = new THREE.Scene();
{
  const R = 108 * U, centre = camera.position.clone().add(at(1186, 130).sub(camera.position).multiplyScalar(0.8)), r = R * 0.8;
  const key = new THREE.DirectionalLight(0xfff0dd, 2.4);
  key.position.set(-30, 40, 30);
  space.add(key, new THREE.HemisphereLight(0xffd8c0, 0x4a2a4a, 0.9));
  const planet = new THREE.Group();
  planet.position.copy(centre); planet.scale.setScalar(r / R); space.add(planet);
  const g = new THREE.IcosahedronGeometry(R, 40), p = g.attributes.position as THREE.BufferAttribute, color = new Float32Array(p.count * 3), v = new V3(), c = new THREE.Color();
  const craters = Array.from({ length: 16 }, (_, i) => ({ d: new V3(hash(i, 21) - 0.5, hash(21, i) - 0.5, hash(i, i + 4) - 0.35).normalize(), r: 0.08 + hash(i, 8) * 0.14 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = fbm(v.x * 3 + v.z * 1.7 + 5, v.y * 3 - v.z);
    let h = (n - 0.5) * 0.07;
    c.set(0xc8673f).lerp(C(0xe08a55), smooth(0.4, 0.75, n)).lerp(C(0x9c4a32), smooth(0.5, 0.25, n));
    for (const k of craters) { const d = v.distanceTo(k.d) / k.r; if (d < 1.3) { h += d < 0.85 ? -0.035 * (1 - d / 0.85) : 0.03 * (1 - Math.abs(d - 1) / 0.3); if (d < 0.8) c.lerp(C(0x9c4a32), 0.6); else if (d < 1.15) c.lerp(C(0xeaa06c), 0.6); } }
    v.multiplyScalar(R * (1 + h));
    p.setXYZ(i, v.x, v.y, v.z); c.toArray(color, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.computeVertexNormals();
  planet.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  // things stand on the side that faces the camera: (u, v) across the visible disc
  const toCam = camera.position.clone().sub(centre).normalize(), right = new V3(1, 0, 0), upv = toCam.clone().cross(right).normalize();
  const stand = (o: THREE.Object3D, u: number, w: number, lift = 0) => {
    const n = right.clone().multiplyScalar(u).addScaledVector(upv, w).addScaledVector(toCam, Math.sqrt(Math.max(0, 1 - u * u - w * w))).normalize();
    o.position.copy(n).multiplyScalar(R * (1 + lift));
    o.quaternion.setFromUnitVectors(new V3(0, 1, 0), n);
    planet.add(o);
  };
  setTheme(reddustTheme);
  const list = await load('reddust'), k = (56 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  const spots: [number, number, number][] = [[-0.08, 0.5, 1.25], [-0.52, 0.2, 1], [0.4, 0.38, 1], [0.12, 0.05, 0.9], [-0.3, 0.7, 0.75]];
  spots.forEach(([u, w, s], i) => { const m = new THREE.Mesh(list[i % list.length]!.g, mat); m.scale.setScalar(k * s); stand(m, u, w, 0.01); });
  for (const [u, w] of [[0.34, -0.3], [0.5, -0.34], [0.66, -0.38], [0.36, -0.48], [0.52, -0.52]] as const) {
    const o = new THREE.Group(), pan = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.1), new THREE.MeshLambertMaterial({ color: 0x3d5fb0, emissive: 0x16285a }));
    pan.position.y = 0.55; pan.rotation.x = 0.5; o.add(pan); stand(o, u, w);
  }
  const rb = new Builder(), glow = new Builder();
  reddustTheme.mobility.vehicles[0]!.build(rb, glow, 0, 0, 0.5, 0, 2);
  const rover = new THREE.Mesh(rb.geometry(), mat); rover.scale.setScalar(5); stand(rover, -0.36, -0.3, 0.02);
  for (let i = 0; i <= 40; i++) { const t = i / 40, o = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshLambertMaterial({ color: 0xeab07e })); o.scale.y = 0.2; stand(o, -0.36 + Math.sin(t * 5) * 0.14 + t * 0.4, -0.75 + t * 1.05, 0.012); }
}

renderer.clear();
renderer.render(scene, camera);
renderer.render(night, ortho);
renderer.clearDepth();
renderer.render(space, camera);
document.title = 'done';

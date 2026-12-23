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

const sun = new THREE.DirectionalLight(0xffe6bc, 1.9);
sun.position.set(-45, 70, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 70, bottom: -70, near: 1, far: 220 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.08; sun.shadow.radius = 5; sun.shadow.intensity = 0.5;
scene.add(sun, new THREE.HemisphereLight(0xe6f3ff, 0xd6c4a0, 2.0));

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
const COVE: P2[] = [...Array.from({ length: 17 }, (_, i): P2 => { const a = 0.45 + (i / 16) * (Math.PI * 2 - 0.9); return [438 + Math.cos(a) * 68, 662 + Math.sin(a) * 52]; }), [580, 672], [580, 700]];
const FJORDS: [P2[], number][] = [[[[385, -40], [370, 45], [330, 95], [360, 140], [300, 200], [250, 260]], 17], [[[60, 270], [140, 215], [215, 205], [240, 165], [320, 135], [335, 95]], 11]];
const RIVERS: [P2[], number][] = [
  [[[505, 262], [468, 300], [400, 330], [412, 375], [455, 395], [430, 440], [455, 500]], 8],
  [[[600, 275], [565, 310], [530, 345], [545, 400], [520, 440], [500, 480], [478, 520]], 9],
  [[[1000, 540], [985, 600], [1005, 645], [1000, 690], [925, 735], [915, 800]], 11],
];
const PATHS: P2[][] = [
  [[590, 300], [640, 335], [668, 390], [640, 450], [665, 500], [720, 525]], [[668, 390], [730, 375], [780, 330], [860, 345], [930, 430], [1000, 440]],
  [[250, 690], [330, 665], [370, 640], [360, 605], [440, 590]], [[300, 455], [355, 420], [360, 375]], [[120, 195], [200, 190], [270, 196], [340, 175]],
];
const FIELDS: [number, number, number, number][] = [[588, 466, 38, 17], [752, 414, 34, 14], [640, 318, 30, 12], [745, 300, 24, 10], [540, 395, 24, 14]];
/** Ridge peaks: x, y, radius (px), height (units). */
const PEAKS: [number, number, number, number][] = [
  [50, 98, 66, 8], [150, 68, 72, 9], [315, 72, 55, 7], [455, 40, 46, 5.5],
  [465, 265, 55, 4.2], [520, 245, 80, 8.5], [580, 262, 62, 5.6], [628, 280, 46, 3.4], [430, 290, 40, 2.6],
  [305, 543, 40, 3], [348, 538, 48, 4.4],
];
const HILLS: [number, number, number, number][] = [[225, 95, 80, 1.8], [30, 180, 90, 2], [345, 120, 60, 1.2], [90, 100, 70, 1.6], [200, 350, 70, 2.4], [285, 372, 75, 3], [475, 405, 58, 2], [300, 300, 60, 2.2], [420, 290, 60, 1.8], [720, 260, 60, 1.6], [830, 300, 45, 1.2], [590, 300, 45, 1]];
const LAGOON: [number, number, number, number] = [650, 645, 122, 108];
const POOL: P2 = [925, 388];
const lagoonR = (x: number, y: number) => Math.hypot((x - LAGOON[0]) / LAGOON[2], (y - LAGOON[1]) / LAGOON[3]) + (fbm(x / 45, y / 45) - 0.5) * 0.14;

// ---------------------------------------------------------------- the ground: one height field with painted regions
const C = (h: number) => new THREE.Color(h);
const SNOW = C(0xf4f8ff), SNOWSH = C(0xd3e2f2), ROCK = C(0x8d8f98), CLIFF = C(0xbfa688), GRASS = C(0x93bc6c), GRASS2 = C(0xacc97a), VALLEY = C(0x62a860), TERR = C(0x7cc4a0), FOREST = C(0x477a38),
  SAND = C(0xf4d38c), SAND2 = C(0xe9bd70), BEACH = C(0xf0dca6), BED = C(0x2f8fa0), REEF = C(0x6cc2b4), PATH = C(0xdcc091), WHEAT = C(0xe6c566), WHEAT2 = C(0xd6b152), BAYG = C(0x9abf6a);
/** Height (units) and colour of the ground under picture pixel (x, y). */
let shore = 0; // (signed distance to the coast of the last ground() call, picture pixels)
function ground(x: number, y: number, out: THREE.Color): number {
  const wx = x + (fbm(x / 34, y / 34) - 0.5) * 26, wy = y + (fbm(x / 34 + 9, y / 34) - 0.5) * 22;
  const frost = inside(wx, wy, FROST), main = inside(wx, wy, MAIN), bay = Math.min(inside(wx, wy, BAY), -inside(wx, wy, COVE));
  let d = Math.max(frost, main, bay);
  for (const [l, w] of FJORDS) if (frost >= main) d = Math.min(d, lineDist(wx, wy, l) - w);
  const lr = lagoonR(x, y);
  d = Math.min(d, (lr - 1) * 100);
  // small islets and floes
  for (const [ix, iy, r] of [[80, 505, 16], [62, 596, 11], [1262, 470, 22], [1240, 640, 14], [125, 320, 9], [560, 740, 9], [180, 505, 8]] as const) d = Math.max(d, r - Math.hypot(wx - ix, (wy - iy) * 1.6));
  shore = d;
  if (d < 0) {
    const depth = Math.min(3, 0.15 + -d / 22);
    out.copy(BEACH).lerp(BED, smooth(2, 45, -d));
    if (lr < 1.15) { out.copy(BEACH).lerp(C(0x2a9c9c), smooth(0.98, 0.84, lr)).lerp(C(0x0c4560), smooth(0.85, 0.5, lr)); return -0.12 - smooth(0.98, 0.55, lr) * 2.6; }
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
    const t = ((x * 0.55 - y) / 100 + fbm(x / 90, y / 90) * 1.6) % 1, f = (t + 1) % 1, crest = f < 0.72 ? smooth(0, 0.72, f) : 1 - smooth(0.72, 1, f); // (long windward side, short slip face)
    h += dune * rim * (0.3 + crest * 2.3 * smooth(480, 360, y));
    out.lerp(C(0xffeab6), dune * rim * crest * 0.8).lerp(C(0xd29450), dune * rim * smooth(0.72, 0.82, f) * (1 - smooth(0.92, 1, f)) * 0.85);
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
    const rr = Math.hypot(x - px, (y - py) * 1.45) / r * (1 + (fbm(x / 14 + px, y / 14) - 0.5) * (py < 220 ? 0.3 : 0.6));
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
    if (peak > 1) s.lerp(C(0x66718a), smooth(0.8, 1.8, peak) * (1 - smooth(5.8, 6.6, peak + fbm(x / 9, y / 9) * 2.4)) * (y < 220 ? 0.9 : 0));
    out.lerp(s, snowy);
  }
  for (const p of PATHS) { const dd = lineDist(wx, wy, p); if (dd < 5 && peak < 0.3) out.lerp(snowy > 0.5 ? C(0xb9c6d6) : PATH, smooth(5, 2.5, dd)); }
  for (const [fx, fy, a, b] of FIELDS) { const u = (x - fx) + (y - fy) * 0.5, v = y - fy - (x - fx) * 0.12; if (Math.abs(u) < a && Math.abs(v) < b) out.copy(Math.floor((u + v * 0.4) / 5) & 1 ? WHEAT : WHEAT2); }
  // rivers and the oasis pool cut below the water
  let cut = 0;
  for (const [l, w] of RIVERS) { const dd = lineDist(wx, wy, l); cut = Math.max(cut, smooth(w + 7, w - 2, dd)); }
  cut = Math.max(cut, smooth(1.18, 0.85, Math.hypot((x - POOL[0]) / 66, (y - POOL[1]) / 39) + (fbm(x / 30, y / 30) - 0.5) * 0.4));
  if (cut > 0) { h = h * (1 - cut) - 0.5 * cut; if (cut > 0.25) out.copy(dune > 0.5 ? BEACH : REEF); }
  if (Math.hypot((x - POOL[0]) / 90, (y - POOL[1]) / 55) < 1 && cut <= 0.25) out.lerp(C(0x8fbd58), smooth(1, 0.7, Math.hypot((x - POOL[0]) / 90, (y - POOL[1]) / 55)));
  { const r = Math.hypot(wx - 438, (wy - 662) * 1.25); if (r < 92) out.lerp(BEACH, smooth(92, 80, r)); }
  if (lr < 1.3) out.lerp(BEACH, smooth(1.3, 1.16, lr));
  { const g = Math.hypot(wx - 1000, (wy - 690) * 1.5); if (g < 130 && cut < 0.1) out.lerp(C(0xa6c66a), smooth(130, 80, g)); }
  // rounded cliffs at the coast, a beach on the sand and lagoon shores
  const beach = Math.max(dune, smooth(1.4, 1.15, lr), smooth(100, 78, Math.hypot(wx - 438, (wy - 662) * 1.25)));
  const edge = Math.sqrt(clamp(d / 12));
  h = h > 0 ? h * (edge * (1 - beach) + smooth(0, 45, d) * beach) : h;
  if (d < 11 && cut < 0.25) out.lerp(snowy > 0.5 ? C(0xbfd2e4) : CLIFF.clone().offsetHSL(0, 0, (fbm(x / 5, y / 5) - 0.5) * 0.16), smooth(11, 6, d) * (1 - beach) * smooth(0.5, 1, snowy > 0.5 ? smooth(8, 3, d) + 0.5 : 1));
  if (beach > 0.4 && d < 9) out.lerp(BEACH, smooth(9, 3, d));
  return h + (peak > 0.3 ? (fbm(x / 7, y / 7) - 0.5) * (y < 220 ? 0.15 : 0.5) : 0);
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
    w.set(0x8fe0d6).lerp(C(0x3fb2c8), smooth(0.2, 1.3, depth)).lerp(C(0x2f8cbc), smooth(1.4, 3, depth));
    w.lerp(C(0x55c2c8), 0.55 * smooth(0.45, 0.75, fbm(px / 130, py / 70))).lerp(C(0x8ab8d8), 0.6 * smooth(380, 120, py));
    let alpha = 0.6 + smooth(0, 1.6, depth) * 0.4;
    if (lr < 1.15) { w.set(0x6fe6dc).lerp(C(0x0f9ab0), smooth(0.3, 1.6, depth)).lerp(C(0x0b6486), smooth(1.6, 2.8, depth)); alpha = 0.35 + smooth(0, 3, depth) * 0.35; }
    w.lerp(C(0xffffff), smooth(0.6, 0.9, vnoise(px / 40, py / 12)) * 0.05);
    const off = -shore;
    if (h < 0.02 && off >= 0 && off < 3.5) /* coast only: rivers and pools keep their colour */ { w.lerp(C(0xffffff), 0.85); alpha = 0.9; }
    else if (off > 7 && off < 9.5 && lr > 1.2) w.lerp(C(0xffffff), 0.28 * smooth(0.35, 0.65, vnoise(px / 30, py / 30)));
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
  water.renderOrder = -1; // (first of the see-through things, or it paints over clouds and glass)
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
/** Recolour a captured building, vertex by vertex (ny: how far the face looks up; t: height as a share of the building's). */
function paint(g: THREE.BufferGeometry, fn: (c: THREE.Color, ny: number, t: number) => void): void {
  const n = g.attributes.normal as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute, k = g.attributes.color as THREE.BufferAttribute, c = new THREE.Color();
  g.computeBoundingBox();
  for (let i = 0; i < p.count; i++) { c.fromBufferAttribute(k, i); fn(c, n.getY(i), p.getY(i) / g.boundingBox!.max.y); k.setXYZ(i, c.r, c.g, c.b); }
  k.needsUpdate = true;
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
const puff = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0.95)'); r.addColorStop(0.55, 'rgba(250,252,255,0.6)'); r.addColorStop(1, 'rgba(240,247,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function cloud(px: number, py: number, y: number, s: number, seed: number): void {
  for (let i = 0; i < 16; i++) {
    const k = i / 15 - 0.5, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.95 }));
    const w = (1 - Math.abs(k) * 1.1) * (2.2 + hash(seed, i) * 1.6) * s;
    m.position.copy(at(px, py, y)).add(new V3(k * 5.5 * s, hash(i, seed) * 0.8 * s, (hash(seed + 1, i) - 0.5) * 1.6 * s));
    m.scale.set(w * 1.35, w * 0.8, 1); scene.add(m);
  }
}
/** A sky island: grass top at height `y` seen at pixel (px, py), half width `r` pixels, a jagged rock keel under it. */
function island(px: number, py: number, y: number, r: number, seed: number, fall: boolean): THREE.Vector3 {
  const c = at(px, py, y), R = r * U * 0.9, rings = [[0, 0.04], [0.72, 0.14], [1, 0], [1.03, -0.14], [1.02, -0.6], [0.93, -0.95], [0.6, -1.05], [0.4, -1.45], [0, -1.9]] as const, N = 26;
  const pos: number[] = [], color: number[] = [], rows = rings.map(([rr, hh], i) => Array.from({ length: N }, (_, j) => {
    const a = (j / N) * 6.283, k = 1 + (vnoise(j * 0.55 + seed, i * 0.4) - 0.5) * 0.45 + (i > 3 ? (hash(i, j + seed) - 0.5) * 0.3 : 0);
    return new V3(Math.cos(a) * R * rr * k, hh * R * (i > 3 ? 0.85 + hash(j, i) * 0.3 : 1), Math.sin(a) * R * rr * k * 0.72);
  }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = rows[i]![j]!, b = rows[i]![(j + 1) % N]!, d = rows[i + 1]![j]!, e = rows[i + 1]![(j + 1) % N]!;
    const t = C(i < 2 ? 0x98c46c : i === 2 ? 0x78a552 : [0xa9896a, 0x8f735c, 0xb89a78, 0x84766c][Math.floor(hash(i * 3, j) * 4)]!);
    for (const v of [a, b, e, a, e, d]) { pos.push(v.x, v.y, v.z); color.push(t.r, t.g, t.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  add(g, c, 1);
  for (let j = 0; j < 9; j++) { const a = 0.15 + (j / 8) * 2.85, m = new THREE.Mesh(new THREE.DodecahedronGeometry(R * (0.09 + hash(j, seed) * 0.07)), new THREE.MeshLambertMaterial({ color: j % 2 ? 0x9a8a7a : 0xb59c7e, flatShading: true })); m.position.set(c.x + Math.cos(a) * R * 0.93, c.y - R * (0.3 + hash(seed, j) * 0.4), c.z + Math.sin(a) * R * 0.67); m.scale.y = 1.5; scene.add(m); }
  if (fall) {
    const fx = c.x - R * 0.25, fz = c.z + R * 0.8, len = y * 0.8;
    for (const [w, o, hex] of [[R * 0.34, 0.85, 0x8fd6f4], [R * 0.13, 0.95, 0xffffff]] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len, 1, 1), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: o }));
      m.position.set(fx, c.y - len / 2 - 0.05, fz + o * 0.1); scene.add(m);
    }
    for (let i = 0; i < 5; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false })); m.scale.setScalar(1.2 + hash(i, seed)); m.position.set(fx + (i - 2) * 0.45, c.y - len, fz + 0.4); scene.add(m); }
  }
  return c;
}
function ropeBridge(a: THREE.Vector3, z: THREE.Vector3): void {
  const d = z.clone().sub(a).setY(0).normalize(), A = a.clone().addScaledVector(d, 3), Z = z.clone().addScaledVector(d, -3);
  const side = new V3(-d.z, 0, d.x).multiplyScalar(0.55);
  for (let i = 0; i < 16; i++) {
    const p = (k: number) => A.clone().lerp(Z, k).add(new V3(0, 0.25 - Math.sin(k * Math.PI) * 0.8, 0));
    box(p(i / 16), p((i + 0.8) / 16), 1.15, 0xc09058);
    for (const e of [-1, 1]) {
      const o = side.clone().multiplyScalar(e).add(new V3(0, 0.75, 0));
      box(p(i / 16).add(o), p((i + 1) / 16).add(o), 0.16, 0x74502e);
      if (i % 3 === 0) box(p(i / 16).add(o), p(i / 16).add(o).add(new V3(0, -0.75, 0.001)), 0.14, 0x74502e);
    }
  }
}

// ---------------------------------------------------------------- composition
terrain();

// Cloudrest
const ISLES: [number, number, number, number, boolean][] = [[598, 94, 9, 55, true], [728, 94, 8.5, 38, false], [612, 190, 7, 39, true], [742, 184, 7.5, 47, true], [852, 142, 8, 40, true]];
const tops = ISLES.map(([px, py, y, r, fall], i) => island(px, py, y, r, i + 2, fall));
ropeBridge(tops[0]!, tops[1]!); ropeBridge(tops[0]!, tops[2]!); ropeBridge(tops[2]!, tops[3]!); ropeBridge(tops[1]!, tops[3]!);
setTheme(cloudTheme);
{
  const list = await load('cloudrest'), k = (52 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  list.slice(0, 4).forEach((b, i) => add(b.g, tops[i]!.clone().add(new V3(i ? 0 : -1.2, 0.2, -0.3)), k * (i ? 1 : 1.2), (i - 2) * 0.25));
  make(cloudTheme, (b) => windmill(b, 0), tops[0]!.clone().add(new V3(2.4, 0.1, -0.8)), 2.2, 0.3);
  make(cloudTheme, (b) => windmill(b, 0), tops[1]!.clone().add(new V3(1.4, 0.1, -0.4)), 1.7, -0.3);
  make(cloudTheme, (b) => mooring(b, 0), tops[3]!.clone().add(new V3(0.8, 0.1, 0.3)), 1.1);
  make(cloudTheme, (b) => cloudTheme.surround.skyShip!(b, 0), at(760, 52, 13), 3.6, -0.3);
  setTheme(cloudTheme);
  const t = new Builder(); cloudTheme.props.tree(t, 'round', 0, 0, 1, 0, 1);
  const tg = t.geometry();
  tops.forEach((p, i) => { for (let j = 0; j < (i === 4 ? 2 : 3); j++) add(tg, p.clone().add(new V3(Math.cos(j * 1.9 + i) * ISLES[i]![3] * U * 0.62, 0.1, Math.sin(j * 1.9 + i) * ISLES[i]![3] * U * 0.4)), 0.9 + hash(i, j) * 0.5); });
  for (const [dx, dz, r, hh, hex] of [[0, -0.3, 1.5, 4.6, 0x948a80], [-1.3, 0.2, 1, 2.8, 0x857a70], [1.3, 0, 0.9, 3.3, 0x9d9286], [0.4, 0.9, 0.7, 1.6, 0x8c8177]] as const) {
    const g = new THREE.CylinderGeometry(r * 0.18, r, hh, 8, 5), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const k = 1 + (hash(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9) + Math.round(p.getZ(i) * 7)) - 0.5) * 0.55; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    const m = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshLambertMaterial({ color: hex, flatShading: true }));
    m.position.copy(tops[4]!).add(new V3(dx, hh / 2, dz)); m.castShadow = true; scene.add(m);
  }
}
for (const [px, py, y, s] of [[560, 165, 6, 1.5], [668, 135, 3.5, 1.3], [690, 205, 4.5, 1.7], [790, 190, 5, 1.6], [890, 185, 5.5, 1.3], [868, 100, 8, 1], [545, 75, 8.5, 0.9], [665, 45, 10, 0.8], [590, 200, 4, 1]] as const) cloud(px, py, y, s, px);

// Frostfjord
{
  const list = (await load('frostfjord')).sort((a, b) => b.w - a.w), houses = list.slice(0, 4);
  for (const h of houses) paint(h.g, (c, ny, t) => { if (ny > 0.25 && t > 0.32) c.lerp(SNOW, 0.82); else c.lerp(C(0x9c5a34), 0.4); });
  const k = (78 * U) / houses[1]!.w;
  ([[262, 192, 1.3, 0.25], [128, 186, 1, -0.3], [356, 160, 0.95, 0.4], [180, 122, 0.85, 0.15], [462, 100, 0.95, -0.25], [86, 236, 0.8, 0.5]] as const).forEach(([px, py, s, yaw], i) => {
    const m = add(houses[i % 4]!.g, on(px, py), k * s, yaw);
    m.scale.y *= 1.5;
    m.updateMatrixWorld(true);
    // warm windows: look from the camera at points round the foot of the house and light the walls that are in view
    const ray = new THREE.Raycaster(), size = 78 * U * s, lit: THREE.Vector3[] = [];
    for (let a = 0; a < 40 && lit.length < 4; a++) {
      const to = m.position.clone().add(new V3((hash(a, i) - 0.5) * size * 0.9, size * (0.06 + hash(i, a) * 0.14), (hash(a, a + i) - 0.3) * size * 0.6));
      ray.set(camera.position, to.sub(camera.position).normalize());
      const hit = ray.intersectObject(m)[0];
      if (!hit?.face || Math.abs(hit.face.normal.y) > 0.3 || lit.some((v) => v.distanceTo(hit.point) < size * 0.2)) continue;
      lit.push(hit.point);
      const w = new THREE.Mesh(new THREE.BoxGeometry(size * 0.085, size * 0.11, 0.12), new THREE.MeshBasicMaterial({ color: 0xffc85c }));
      w.position.copy(hit.point); w.rotation.y = yaw + Math.atan2(hit.face.normal.x, hit.face.normal.z); scene.add(w);
    }
  });
}
trees(frostfjordTheme, [...scatter(70, 170, 70, 50, 7, 46, [[128, 186, 50], [86, 236, 44]]), ...scatter(230, 140, 80, 30, 3, 40, [[180, 122, 46], [262, 192, 70]]), ...scatter(465, 62, 40, 25, 3, 26, [[462, 100, 45]]), ...scatter(530, 298, 90, 22, 10, 20)], 'conifer', 2.8);
for (const [px, py, yaw, s] of [[330, 72, 1.2, 1], [232, 244, 0.25, 1.1], [392, 226, -0.5, 1]] as const) { setTheme(frostfjordTheme); add(frostfjordTheme.openSea.boat!({ kind: 0, hull: 0x7a4a2c, trim: 0xd8c8a8, coat: 0x9a3b30 }), at(px, py, 0.25), 1.15 * s, yaw); }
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
{
  const cots = (await load('hearthmoor')).slice(1); // (the first capture is the game's tower house)
  for (const c of cots) paint(c.g, (col, ny, t) => { if (ny > 0.2 && t > 0.3) col.lerp(C(0xf2b83c), 0.18); });
  {
    // the one stone keep: square tower with corner turrets, crenellations, slit windows and a banner
    const g = new THREE.Group(), stone = new THREE.MeshLambertMaterial({ color: 0xb4ada0, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x3b332c }), red = new THREE.MeshLambertMaterial({ color: 0xc4483a, side: THREE.DoubleSide });
    const part = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const merlons = (x: number, z: number, y: number, r: number, n: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; part(new THREE.BoxGeometry(0.42, 0.55, 0.42), stone, x + Math.cos(a) * r, y + 0.25, z + Math.sin(a) * r).rotation.y = -a; } };
    part(new THREE.BoxGeometry(3, 5.4, 3), stone, 0, 2.7, 0);
    part(new THREE.BoxGeometry(3.4, 0.35, 3.4), stone, 0, 5.4, 0);
    for (let i = -2; i <= 2; i++) for (const e of [-1.5, 1.5]) { part(new THREE.BoxGeometry(0.4, 0.55, 0.35), stone, i * 0.7, 5.85, e); part(new THREE.BoxGeometry(0.35, 0.55, 0.4), stone, e, 5.85, i * 0.7); }
    for (const [x, z] of [[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]] as const) { part(new THREE.CylinderGeometry(0.72, 0.8, 6.4, 10), stone, x, 3.2, z); part(new THREE.CylinderGeometry(0.9, 0.72, 0.4, 10), stone, x, 6.5, z); merlons(x, z, 6.65, 0.72, 6); }
    part(new THREE.BoxGeometry(0.85, 1.3, 0.1), dark, 0, 0.65, 1.52);
    for (const [x, y] of [[-0.55, 2.4], [0.55, 2.4], [-0.55, 4], [0.55, 4]] as const) part(new THREE.BoxGeometry(0.22, 0.7, 0.1), dark, x, y, 1.52);
    part(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), dark, 0, 6.8, 0);
    part(new THREE.PlaneGeometry(1.4, 0.8), red, 0.75, 7.6, 0);
    g.position.copy(on(690, 358)); g.rotation.y = 0.35; g.scale.setScalar(1.05); scene.add(g);
  }
  const mid = cots.map((c) => c.w).sort((a, b) => a - b)[cots.length >> 1]!;
  ([[604, 330, 1], [585, 392, 1.1], [650, 420, 1], [745, 345, 1], [768, 398, 0.9], [672, 290, 0.8], [622, 460, 1.05], [562, 425, 0.9]] as const).forEach(([px, py, s], i) => add(cots[i % cots.length]!.g, on(px, py), (52 * U * s) / mid, (hash(px, py) - 0.5) * 2.2).scale.y *= 1.65);
  // wattle fences round the fields and the sheep pen
  const fence = (pts: P2[]) => pts.slice(1).forEach((b, i) => {
    const a = pts[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9);
    for (let j = 0; j < n; j++) {
      const q = (t: number, y: number) => on(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y);
      box(q(j / n, 0), q(j / n, 0.8).add(new V3(0.001, 0, 0)), 0.22, 0x7a5330);
      for (const y of [0.3, 0.6]) box(q(j / n, y), q((j + 1) / n, y), 0.14, 0xa8834f);
    }
  });
  fence([[680, 448], [735, 430], [790, 452], [770, 500], [700, 508]]);
  fence([[545, 452], [590, 440], [630, 455]]);
  fence([[718, 300], [770, 292], [780, 312]]);
}
trees(hearthmoorTheme, [...scatter(555, 320, 30, 40, 5, 16), ...scatter(800, 340, 25, 45, 6, 16, [[768, 398, 40]]), ...scatter(555, 440, 30, 45, 4, 18, [[588, 466, 45], [585, 392, 40]])], 'round', 1.7);
for (let i = 0; i < 9; i++) {
  const px = 700 + hash(i, 1) * 70, py = 450 + hash(1, i) * 40, s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 2), new THREE.MeshLambertMaterial({ color: 0xf8f3e8 }));
  s.position.copy(on(px, py, 0.55)); s.scale.z = 0.75; s.castShadow = true; scene.add(s);
  const dir = i % 2 ? 1 : -1, h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), new THREE.MeshLambertMaterial({ color: 0x3a3230 })); h.position.copy(s.position).add(new V3(0.55 * dir, 0.15, 0.1)); scene.add(h);
  for (const [lx, lz] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]] as const) box(s.position.clone().add(new V3(lx, -0.55, lz)), s.position.clone().add(new V3(lx + 0.001, -0.15, lz)), 0.13, 0x3a3230);
}

// Palm Oasis
{
  const list = await load('oasis');
  for (const h of list) paint(h.g, (c) => { c.lerp(C(0xfff1d8), 0.38); });
  const k = (58 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  ([[1022, 345, 1.15], [1052, 408, 1.1], [996, 440, 1], [1095, 368, 0.8], [838, 352, 0.85], [940, 308, 0.85]] as const).forEach(([px, py, s], i) => add(list[i % list.length]!.g, on(px, py), k * s, (hash(px, py) - 0.5) * 0.7).scale.y *= 1.2);
}
trees(oasisTheme, [[848, 392], [868, 368], [856, 420], [885, 350], [912, 336], [950, 340], [984, 362], [995, 396], [870, 440], [900, 450], [1090, 420], [1100, 436], [966, 328]], 'round', 2.1);
for (const [px, py, yaw] of [[938, 462, 1.6], [978, 466, 1.6], [1125, 438, -1.4]] as const) make(oasisTheme, (b) => placeCreature(b, BEASTS.camel({ coat: col(0xb98a54) }), 0, { fwd: 0 }), on(px, py), 4.4, yaw);

// Porchlight Bay
{
  const list = await load('bay');
  for (const h of list) paint(h.g, (c) => { const hsl = c.getHSL({ h: 0, s: 0, l: 0 }); c.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), Math.min(0.92, hsl.l * 1.12 + 0.02)); });
  const k = (44 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  ([[320, 640, 1.05], [330, 598, 1], [378, 578, 1], [432, 570, 1.05], [488, 586, 0.95], [305, 690, 1.05], [340, 730, 1], [265, 615, 0.9]] as const).forEach(([px, py, s], i) => add(list[i % list.length]!.g, on(px, py), k * s, (hash(px, py) - 0.5) * 0.6).scale.y *= 1.3);
}
setTheme(bayTheme);
{
  const parts: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [];
  lighthouse(parts, glass, 0, 0, 0);
  for (const g of [parts[0]!, ...glass]) add(g, on(505, 722), 0.85); // (the first part is the tower; the rest are its foot rocks)
  for (const [px, py, yaw, kind, hullC] of [[432, 652, 0.5, 1, 0xd9534a], [468, 678, -0.7, 1, 0x3f7fb5], [95, 540, 0.2, 1, 0xd9534a]] as const)
    add(boatGeometry({ kind, hull: hullC, trim: 0xfdf3df, coat: 0x3f7fb5, r0: 0, harm: [], dir: 1, theta0: 0, speed: 0, bob: 0 }), at(px, py, 0.2), 1.35, yaw);
}
pier([366, 646], [408, 652]); pier([420, 604], [426, 640]); pier([420, 722], [430, 690]);
trees(bayTheme, [...scatter(215, 655, 45, 70, 12, 15, [[265, 615, 34], [305, 690, 34]]), ...scatter(400, 745, 70, 25, 7, 18, [[505, 722, 34], [340, 730, 36]]), ...scatter(500, 548, 30, 24, 3, 15, [[488, 586, 34]])], 'round', 1.45);
trees(bayTheme, scatter(300, 552, 80, 24, 12, 13, [[330, 598, 28], [378, 578, 28]]), 'conifer', 1.4);

// Kelp Hollow: glass bubbles joined by tubes in the lagoon, reef round them
{
  const list = await load('kelp'), k = (44 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  const spots: [number, number, number][] = [[652, 645, 1.25], [596, 604, 1], [712, 602, 1], [604, 692, 0.95], [708, 692, 0.95]];
  const at3 = spots.map(([px, py]) => at(px, py, 0.35));
  setTheme(kelpTheme);
  const glass = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 n, v; void main(){ n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 n, v;
      void main(){ vec3 N = normalize(n); float f = pow(1.0 - abs(dot(N, normalize(v))), 1.4), h = pow(max(dot(N, normalize(vec3(-0.4, 0.85, 0.35))), 0.0), 45.0);
        gl_FragColor = vec4(mix(vec3(0.55, 0.93, 1.0), vec3(1.0), max(f, h)), clamp(0.2 + 0.95 * f + h, 0.0, 0.95));
        float arc = smoothstep(0.05, 0.0, abs(dot(N, normalize(vec3(-0.55, 0.62, 0.55))) - 0.9)) * step(N.x, -0.1); gl_FragColor = mix(gl_FragColor, vec4(1.0), arc * 0.85); }`,
  });
  const solid = (hex: number, glow = 0) => new THREE.MeshPhongMaterial({ color: hex, emissive: hex, emissiveIntensity: glow, shininess: 60 });
  const put = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Vector3) => { const o = new THREE.Mesh(g, m); o.position.copy(p); scene.add(o); return o; };
  spots.forEach(([, , s], i) => {
    const R = 32 * U * s, c = at3[i]!;
    add(list[i % list.length]!.g, c.clone().add(new V3(0, 0.3, 0)), k * s * 0.85);
    put(new THREE.CylinderGeometry(R * 1.02, R * 0.78, 1.3, 36), solid(0x1f9c98, 0.15), c.clone().add(new V3(0, -0.35, 0)));
    put(new THREE.TorusGeometry(R, 0.3, 10, 44), solid(0xf7866a, 0.25), c.clone().add(new V3(0, 0.35, 0))).rotation.x = Math.PI / 2;
    for (let j = 0; j < 9; j++) { const a = (j / 8) * Math.PI; put(new THREE.SphereGeometry(0.2, 10, 8), solid(0xffe6a0, 0.9), c.clone().add(new V3(Math.cos(a) * R * 0.95, -0.3, Math.sin(a) * R * 0.95))); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 0.99, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.position.copy(c).add(new V3(0, 0.35, 0)); dome.renderOrder = 3; scene.add(dome);
  });
  spots.slice(1).forEach(([, , s], i) => {
    const d = at3[i + 1]!.clone().sub(at3[0]!), len = d.length(), a = 32 * U * 1.25, b = len - 32 * U * s;
    d.normalize();
    const mid = at3[0]!.clone().addScaledVector(d, (a + b) / 2).add(new V3(0, 0.9, 0)), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d);
    put(new THREE.CylinderGeometry(0.65, 0.65, b - a + 0.4, 18, 1, true), new THREE.MeshPhongMaterial({ color: 0xd6fbff, transparent: true, opacity: 0.6, shininess: 120, specular: 0xffffff, depthWrite: false }), mid).quaternion.copy(q);
    for (const e of [a, (a + b) / 2, b]) { const o = put(new THREE.TorusGeometry(0.72, 0.17, 8, 20), solid(0x1f9c98, 0.2), at3[0]!.clone().addScaledVector(d, e).add(new V3(0, 0.9, 0))); o.quaternion.setFromUnitVectors(new V3(0, 0, 1), d); }
  });
  for (let i = 0; i < 90; i++) {
    const a = hash(i, 5) * 6.283, r = 0.7 + hash(5, i) * 0.22, px = LAGOON[0] + Math.cos(a) * LAGOON[2] * r, py = LAGOON[1] + Math.sin(a) * LAGOON[3] * r, base = at(px, py);
    base.y = Math.min(-0.1, height(px, py)) - 0.05;
    const c = col([0xf08a6c, 0xe86f9a, 0xf4c35a, 0x9b7fd4, 0x52c2a8][i % 5]!);
    if (spots.some(([u, v]) => Math.hypot(u - px, (v - py) * 1.3) < 46)) continue;
    make(kelpTheme, (b) => (i % 3 === 0 ? kelpStand(b, 0.9, i, 0) : i % 3 === 1 ? staghorn(b, 0, 0, 1, c, i, 0) : seaFan(b, 0, 0, 1, c, i, 0)), base, 3.1);
  }
}

/** A giant old tree: a flared trunk on spreading roots and a high crown of leaf clumps. */
function oldTree(p: THREE.Vector3, seed: number): void {
  const from = scene.children.length;
  const bark = new THREE.MeshLambertMaterial({ color: 0x7d5a3c, flatShading: true }), part = (g: THREE.BufferGeometry, m: THREE.Material, at_: THREE.Vector3) => { const o = new THREE.Mesh(g, m); o.position.copy(at_); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const limb = (a: THREE.Vector3, z: THREE.Vector3, r0: number, r1: number) => part(new THREE.CylinderGeometry(r1, r0, a.distanceTo(z), 9), bark, a.clone().add(z).multiplyScalar(0.5)).quaternion.setFromUnitVectors(new V3(0, 1, 0), z.clone().sub(a).normalize());
  const top = p.clone().add(new V3(0, 4.6, 0));
  limb(p, top, 1.15, 0.6);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed; limb(p.clone().add(new V3(Math.cos(a) * 2.1, -0.1, Math.sin(a) * 2.1)), p.clone().add(new V3(0, 1.3, 0)), 0.22, 0.55); }
  [[0, 2.1, 0, 2.2], [-2.3, 0.6, 0.4, 1.6], [2.3, 0.7, -0.2, 1.6], [0.2, 0.9, -1.9, 1.6], [-1, 2, -0.9, 1.5], [1.4, 1.9, 0.7, 1.3]].forEach(([x, y, z, r], i) => {
    const c = top.clone().add(new V3(x!, y!, z!));
    if (i) limb(top.clone().add(new V3(0, -0.8, 0)), c, 0.4, 0.2);
    part(new THREE.IcosahedronGeometry(r!, 1), new THREE.MeshLambertMaterial({ color: [0x86ab3e, 0x9bbd4a, 0x769c38][i % 3]!, flatShading: true }), c).scale.y = 0.75;
  });
  for (const o of scene.children.slice(from)) { o.position.sub(p).multiplyScalar(1.2).add(p); o.scale.multiplyScalar(1.2); }
}
// Wildwood: an open glade by the stream with the animals well apart, two giant old trees as the heroes
{
  const clear: [number, number, number][] = [[960, 690, 75], [1020, 670, 80], [1090, 695, 68], [960, 630, 62], [1050, 630, 62], [920, 728, 60], [1020, 735, 62], [1070, 735, 55], [872, 650, 80], [1118, 655, 80], [952, 478, 50], [995, 482, 50], [1125, 445, 45]];
  const free = (l: P2[]) => l.filter(([x, y]) => lineDist(x, y, RIVERS[2]![0]) > 34 && (y > (x < 1080 ? 540 : 505) || x < 900)); // (clear of the stream and the camels)
  const big = free(scatter(1010, 620, 190, 125, 34, 34, clear));
  trees(wildwoodTheme, big.filter((_, i) => i % 3 !== 2), 'round', 2.4);
  trees(wildwoodTheme, free([...big.filter((_, i) => i % 3 === 2), ...scatter(1010, 630, 210, 150, 46, 17, clear)]), 'conifer', 1.6);
  for (const [px, py] of [[872, 660], [1118, 668]] as const) oldTree(on(px, py), px);
  for (const [name, px, py, yaw] of [['deer', 955, 668, 0.7], ['deer', 1050, 622, -2], ['bear', 952, 722, -0.3], ['fox', 1085, 705, 2.4], ['rabbit', 1030, 668, 1], ['rabbit', 1052, 682, -0.6]] as const) make(wildwoodTheme, (b) => animal(b, name, 0), on(px, py), name === 'rabbit' ? 9 : 8.5, yaw);
}
for (const [px, py, s] of [[75, 505, 1.3], [96, 515, 0.7], [62, 600, 0.9], [1262, 468, 1.2], [1245, 500, 0.6], [1236, 642, 1], [560, 738, 0.8], [180, 506, 0.6], [138, 690, 0.8], [765, 545, 0.9], [590, 545, 0.6], [805, 735, 0.9]] as const) rock(px, py, s);

// ---------------------------------------------------------------- night corner and Red Dust, drawn over the finished ground
const night = new THREE.Scene(), ortho = new THREE.OrthographicCamera(0, W, H, 0, -10, 10);
{
  const m = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec2 p; void main(){ p = (modelMatrix * vec4(position,1.0)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 p;
      float n(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5453), c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5453), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5453); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      void main(){ vec2 q = vec2(p.x, ${H}.0 - p.y);
        float d = length((q - vec2(1344.0, -10.0)) / vec2(480.0, 325.0)) + (n(q/60.0) - 0.5) * 0.22 + (n(q/19.0) - 0.5) * 0.07;
        float a = 1.0 - smoothstep(0.6, 1.15, d);
        vec3 c = mix(vec3(0.33,0.30,0.55), vec3(0.055,0.065,0.17), 1.0 - smoothstep(0.35, 0.95, d));
        c += vec3(0.09,0.05,0.16) * smoothstep(0.45, 0.8, n(q/85.0)) * a;
        float g = length(q - vec2(1186.0, 140.0));
        c += vec3(0.5,0.24,0.2) * (1.0 - smoothstep(122.0, 170.0, g)) * 0.45;
        gl_FragColor = vec4(c, a); }`,
  });
  const haze = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p = (modelMatrix * vec4(position,1.0)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 p; void main(){ gl_FragColor = vec4(1.0, 0.9, 0.76, 0.34 * smoothstep(${H}.0 - 300.0, ${H}.0, p.y)); }` });
  [haze, m].forEach((mm, i) => { const quad = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mm); quad.position.set(W / 2, H / 2, 0); quad.renderOrder = i; night.add(quad); });
  for (let i = 0; i < 260; i++) {
    const x = 800 + hash(i, 11) * 544, y = hash(11, i) * 300;
    if (Math.hypot((x - 1344) / 520, y / 300) > 0.95 || Math.hypot(x - 1186, y - 140) < 136) continue;
    const s = new THREE.Mesh(new THREE.CircleGeometry(i % 23 === 0 ? 2.2 : 0.4 + hash(i, i) * 0.9, i % 23 === 0 ? 4 : 8), new THREE.MeshBasicMaterial({ color: 0xfff4de, depthTest: false, transparent: true, opacity: 0.5 + hash(3, i) * 0.5 }));
    s.position.set(x, H - y, 1); s.renderOrder = 2; night.add(s);
  }
}
const space = new THREE.Scene();
{
  const R = 126 * U, centre = camera.position.clone().add(at(1186, 140).sub(camera.position).multiplyScalar(0.8)), r = R * 0.8;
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
  const list = await load('reddust'), k = (96 * U) / list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  const metal = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 70, specular: 0xaab4c4, emissive: 0x1c2230 });
  for (const h of list) paint(h.g, (c) => { c.lerp(C(0xdfe7f0), 0.5); });
  ([[-0.1, 0.42, 1], [-0.55, 0.08, 0.8], [0.45, 0.3, 0.8]] as const).forEach(([u, w, s], i) => { const m = new THREE.Mesh(list[i % list.length]!.g, metal); m.scale.setScalar(k * s); stand(m, u, w, 0.01); });
  const shell = new THREE.MeshPhongMaterial({ color: 0xe4ebf4, shininess: 90, specular: 0xffffff, emissive: 0x232a3a }), lit = new THREE.MeshBasicMaterial({ color: 0xffd978 });
  for (const [u, w, r] of [[0.08, 0.0, 2.1], [-0.42, 0.55, 1.5], [0.3, 0.68, 1.2]] as const) {
    const o = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), shell), base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.1, r * 0.35, 28), shell);
    base.position.y = r * 0.1; dome.position.y = r * 0.25; o.add(base, dome);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, win = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 8, 6), lit); win.position.set(Math.cos(a) * r * 0.93, r * 0.6, Math.sin(a) * r * 0.93); o.add(win); }
    stand(o, u, w);
  }
  {
    const o = new THREE.Group(), mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2, 8), shell), dish = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 10, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.32), new THREE.MeshPhongMaterial({ color: 0xf2f6fb, side: THREE.DoubleSide, emissive: 0x303848 }));
    mast.position.y = 1; dish.position.y = 3.3; dish.rotation.x = 0.95; const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 6), lit);
    feed.position.set(0, 2.5, 0.65); feed.rotation.x = 0.95; o.add(mast, dish, feed); stand(o, -0.66, 0.4);
  }
  for (const [u, w] of [[0.3, -0.26], [0.52, -0.3], [0.72, -0.3], [0.32, -0.5], [0.54, -0.55]] as const) {
    const o = new THREE.Group(), pan = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.15, 1.45), new THREE.MeshPhongMaterial({ color: 0x4572c8, emissive: 0x16285a, shininess: 100, specular: 0xffffff })), rim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 1.65), shell);
    pan.position.y = 0.8; pan.rotation.x = rim.rotation.x = 0.5; rim.position.y = 0.72; o.add(pan, rim); stand(o, u, w);
  }
  const rb = new Builder(), glow = new Builder();
  reddustTheme.mobility.vehicles[0]!.build(rb, glow, 0, 0, 0.5, 0, 2);
  const rover = new THREE.Mesh(rb.geometry(), mat); rover.scale.setScalar(8); stand(rover, -0.3, -0.34, 0.02);
  for (let i = 0; i <= 40; i++) { const t = i / 40, o = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshLambertMaterial({ color: 0xeab07e })); o.scale.y = 0.2; stand(o, -0.36 + Math.sin(t * 5) * 0.14 + t * 0.4, -0.75 + t * 1.05, 0.012); }
}

renderer.clear();
renderer.render(scene, camera);
renderer.render(night, ortho);
renderer.clearDepth();
renderer.render(space, camera);
document.title = 'done';

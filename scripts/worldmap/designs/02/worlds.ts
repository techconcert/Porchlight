// The composition: nine places, set out by hand.
import * as THREE from 'three';
import type { Theme } from '../../../../src/theme';
import { Builder, col } from '../../../../src/theme/geo';
import { bayTheme } from '../../../../src/theme/bay';
import { hearthmoorTheme } from '../../../../src/theme/hearthmoor';
import { lanternTheme } from '../../../../src/theme/lantern';
import { frostfjordTheme } from '../../../../src/theme/frostfjord';
import { oasisTheme } from '../../../../src/theme/oasis';
import { kelpTheme } from '../../../../src/theme/kelp';
import { reddustTheme } from '../../../../src/theme/reddust';
import { cloudTheme } from '../../../../src/theme/cloud';
import { wildwoodTheme } from '../../../../src/theme/wildwood';
import { windmill, mooring } from '../../../../src/theme/cloud/landmarks';
import { kelpStand, staghorn, seaFan } from '../../../../src/theme/kelp/reef';
import { CREATURES, BEASTS, placeCreature, type CreatureName } from '../../../../src/theme/creatures';
import { boatGeometry, lighthouse } from '../../../../src/render/opensea';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const crease = (g: THREE.BufferGeometry) => toCreasedNormals(g, 0.9);
import { SS, sprite, build, load, paint, type Sprite, type Opts } from './sprites';
import { W, H, type P, type G, hash, vnoise, rand, rgba, INK, curve, blobPts, shape, poly, line, ellipse, glow, wash, ground, land, sky, mountain, tuft, flower, stone, river, path, cloud, LAGOON } from './paint';

// ---------------------------------------------------------------- sprite placing
interface Item { y: number; draw: (g: G) => void }
let items: Item[] = [];
function stamp(g: G, s: Sprite, x: number, y: number, k = 1, flip = false): void {
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(s.c, -s.ax * k, -s.ay * k, s.w * k, s.h * k); g.restore();
}
/** Queue a sprite standing at (x, y), with its soft contact shadow. */
function put(s: Sprite, x: number, y: number, o: { k?: number; shadow?: number; flip?: boolean; z?: number } = {}): void {
  const k = o.k ?? 1;
  items.push({ y: o.z ?? y, draw: (g) => {
    const sw = (s.w * k - 8) * (o.shadow ?? 0.5);
    if (sw > 0) { ellipse(g, x + sw * 0.28, y - 1, sw * 0.92, sw * 0.26, 'rgba(62,44,70,0.2)'); ellipse(g, x + sw * 0.1, y - 1, sw * 0.6, sw * 0.17, 'rgba(62,44,70,0.16)'); }
    stamp(g, s, x, y, k, o.flip);
  } });
}
const deco = (y: number, draw: (g: G) => void) => items.push({ y, draw });
function flush(g: G): void { items.sort((a, b) => a.y - b.y).forEach((i) => i.draw(g)); items = []; }

function treeSet(theme: Theme, kind: 'round' | 'conifer' | 'blossom', h: number, seeds = [1, 2, 3], yaws = [0.3, 2.4]): Sprite[] {
  return seeds.flatMap((seed) => { const geo = build(theme, (b) => theme.props.tree(b, kind, 0, 0, 1, 0, seed)); return yaws.map((yaw) => sprite(geo, { h, yaw, line: 1.9, inner: 0.5 })); });
}
function grove(set: Sprite[], spots: P[], k = 1): void {
  for (const [x, y] of spots) put(set[Math.floor(hash(x, y) * set.length)]!, x, y, { k: k * (0.78 + hash(y, x) * 0.42), shadow: 0.55 });
}
/** Loose clusters: n trees in an ellipse, a minimum gap apart. */
function cluster(x: number, y: number, rx: number, ry: number, n: number, gap = 17): P[] {
  const out: P[] = [];
  for (let i = 0; i < n * 40 && out.length < n; i++) {
    const a = rand(0, 6.283), r = Math.sqrt(rand()), px = x + Math.cos(a) * r * rx, py = y + Math.sin(a) * r * ry;
    if (land(px, py) < 12 || out.some(([u, v]) => Math.hypot(u - px, (v - py) * 1.5) < gap)) continue;
    out.push([px, py]);
  }
  return out;
}
const beast = (theme: Theme, name: CreatureName, h: number, yaw: number) => sprite(build(theme, (b) => placeCreature(b, CREATURES[name](), 0, { fwd: 2 })), { h, yaw, line: 2, inner: 0.6 });
const folk = (theme: Theme, seed: number, kind: 'adult' | 'kid' | 'dress' = 'adult', yaw = 0.3) => sprite(build(theme, (b) => theme.residents.figure(b, kind, 0, 0, yaw, 0, seed)), { h: kind === 'kid' ? 15 : 20, yaw: 0, line: 1.7, inner: 0.4 });
function people(theme: Theme, spots: [number, number, number?][]): void {
  spots.forEach(([x, y, yaw], i) => put(folk(theme, i + 1, i % 4 === 3 ? 'kid' : i % 3 === 1 ? 'dress' : 'adult', yaw ?? (i % 2 ? -0.5 : 0.5)), x, y, { shadow: 0.7 }));
}
/** Sprites for a town's captured buildings, all to one scale: `size` is the width in pixels of the middle one. */
async function houses(id: string, size: number, yaws: number[], fn?: (c: THREE.Color, ny: number, t: number, i: number) => void, squash = 1.12, strip = 0): Promise<((i: number, v?: number, k?: number) => Sprite)> {
  const list = (await load(id)).map((b) => (strip ? { g: above(b.g, strip), w: b.w } : b)), mid = list.map((b) => b.w).sort((a, b) => a - b)[list.length >> 1]!;
  const cache = new Map<string, Sprite>();
  return (i, v = i, k = 1) => {
    const n = i % list.length, yaw = yaws[v % yaws.length]!, key = `${n}:${yaw}:${k}:${v % 3}`;
    if (!cache.has(key)) {
      const geo = fn ? paint(list[n]!.g, (c, ny, t) => fn(c, ny, t, v)) : list[n]!.g;
      cache.set(key, sprite(geo, { ppu: (size / mid) * k, yaw, squash, line: 2.3 }));
    }
    return cache.get(key)!;
  };
}

/** Without the flat ground pads: only triangles that reach above `t` of the model's height. */
function above(g: THREE.BufferGeometry, t: number): THREE.BufferGeometry {
  g.computeBoundingBox();
  const cut = g.boundingBox!.max.y * t, p = g.attributes.position!, keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > cut) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) { const a = g.attributes[name]!; out.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(keep.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)])), 3)); }
  return out;
}

// ---------------------------------------------------------------- small painted things
const fence = (pts: P[]) => pts.slice(1).forEach((b, i) => {
  const a = pts[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11);
  deco(Math.max(a[1], b[1]), (g) => {
    for (const h of [4, 8]) line(g, [[a[0], a[1] - h], [b[0], b[1] - h]], '#8a6238', 1.8);
    for (let j = 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; line(g, [[x, y], [x, y - 11]], '#5e3f24', 2.4); }
  });
});
function lantern(g: G, x: number, y: number, r = 4.2, c = '#e8503c'): void {
  glow(g, x, y, r * 3.2, '#ffbe60', 0.55);
  ellipse(g, x, y, r, r * 1.18, c); ellipse(g, x - r * 0.3, y - r * 0.25, r * 0.35, r * 0.6, '#ffc06a');
  g.fillStyle = '#4a2c20'; g.fillRect(x - r * 0.5, y - r * 1.45, r, r * 0.45); g.fillRect(x - r * 0.5, y + r * 1.05, r, r * 0.4);
  line(g, [[x, y + r * 1.4], [x, y + r * 2.1]], '#d9a43a', 1.2);
}
function lanternString(a: P, b: P, n: number, z: number): void {
  deco(z, (g) => {
    for (const p of [a, b]) line(g, [[p[0], p[1] + 26], [p[0], p[1] - 3]], '#5e3f2c', 3);
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 13];
    line(g, [a, m, b], '#4a3428', 1.2);
    for (let i = 1; i <= n; i++) { const t = i / (n + 1); lantern(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 13 + 5, 3.4); }
  });
}
/** A plank jetty with posts and their reflections. */
function jetty(g: G, a: P, b: P, w = 11): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = (-dy / l) * w / 2, ny = (dx / l) * w / 2;
  for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) { const x = a[0] + (dx * i) / 4 + nx * e, y = a[1] + (dy * i) / 4 + ny * e; line(g, [[x, y], [x, y + 8]], '#5a3c26', 3); ellipse(g, x, y + 9, 3.5, 1.4, 'rgba(255,255,255,0.5)'); }
  poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], '#b98a55', rgba(INK, 0.9), 1.5);
  for (let i = 1; i < l / 7; i++) { const t = i / (l / 7); line(g, [[a[0] + dx * t + nx, a[1] + dy * t + ny], [a[0] + dx * t - nx, a[1] + dy * t - ny]], 'rgba(90,58,36,0.55)', 1); }
}
function wake(g: G, x: number, y: number, w: number): void {
  ellipse(g, x, y + 1, w * 0.55, w * 0.1, 'rgba(30,80,110,0.25)');
  for (let i = 0; i < 3; i++) line(g, [[x - w * (0.55 - i * 0.1), y + 3 + i * 4], [x, y + 6 + i * 4], [x + w * (0.55 - i * 0.1), y + 3 + i * 4]], `rgba(255,255,255,${0.75 - i * 0.22})`, 1.4);
}
function birds(g: G, x: number, y: number, n: number, color = '#4a3a50'): void {
  for (let i = 0; i < n; i++) { const bx = x + i * 17 + hash(i, x) * 9, by = y + (i % 2) * 9 + hash(x, i) * 7, s = 4 + hash(i, y) * 2.5; line(g, [[bx - s, by - 2], [bx - s * 0.4, by - 3], [bx, by], [bx + s * 0.4, by - 3], [bx + s, by - 2]], color, 1.4); }
}
function smoke(g: G, x: number, y: number, s: number): void {
  for (let i = 0; i < 5; i++) ellipse(g, x + i * 3.4 + Math.sin(i + s) * 3, y - i * 8, 3 + i * 1.4, 2.6 + i * 1.1, `rgba(255,252,248,${0.6 - i * 0.1})`);
}

// ---------------------------------------------------------------- the nine places
async function frost(g: G): Promise<void> {
  // the fjord: deep water winding in from the west sea into the mountains
  river(g, [[-40, 318], [90, 300], [190, 332], [285, 318], [340, 282], [420, 262], [446, 238]], 74, 18, '#4f9dc0', '#f4f8ff');
  for (const [x, y, r] of [[40, 322, 9], [70, 290, 5], [215, 340, 7], [130, 318, 4]] as const) shape(g, blobPts(x, y, r, r * 0.45, x, 0.3, 9), '#f4fbff', rgba('#6a8cb0', 0.8), 1);
  path(g, [[96, 262], [160, 270], [236, 282], [300, 262], [380, 232]], 6, '#c9d6e8');
  path(g, [[90, 372], [190, 385], [300, 372], [390, 345], [520, 355]], 6, '#d6dfec');
  stone(g, 512, 334, 12, 5); stone(g, 494, 328, 9, 6); stone(g, 522, 346, 8, 7);
  const h = await houses('frostfjord', 62, [0.55, -0.5, 0.95, -0.9, 0.3], (c, ny, t) => { if (ny > 0.25 && t > 0.34) c.lerp(new THREE.Color(0xe8f0fc), 0.62); else c.lerp(new THREE.Color(0x9c5a34), 0.3); }, 1.2);
  const spots: [number, number, number, number][] = [[80, 262, 0, 1], [172, 250, 1, 1.15], [268, 262, 2, 0.95], [356, 238, 3, 0.82], [66, 378, 4, 0.95], [160, 374, 5, 1.2], [262, 380, 6, 0.9], [368, 350, 2, 1], [506, 312, 1, 0.82]];
  spots.forEach(([x, y, i, k], n) => { put(h(i, n, k), x, y, { shadow: 0.42 }); if (n % 3 === 1) deco(y + 1, (q) => smoke(q, x + 8, y - 48 * k, n));
    deco(y + 0.5, (q) => { glow(q, x, y - 9, 17 * k, '#ffb24a', 0.5); poly(q, [[x - 4, y - 2], [x - 4, y - 11], [x, y - 14], [x + 4, y - 11], [x + 4, y - 2]], '#ffd36a', INK, 1.4); line(q, [[x, y - 13], [x, y - 2]], INK, 1); for (const dx of [-12, 11]) { poly(q, [[x + dx * k - 2.5, y - 12], [x + dx * k + 2.5, y - 12], [x + dx * k + 2.5, y - 7], [x + dx * k - 2.5, y - 7]], '#ffd36a', INK, 1.1); } }); });
  const fir = treeSet(frostfjordTheme, 'conifer', 44);
  grove(fir, [...cluster(30, 252, 34, 26, 7, 14), ...cluster(410, 300, 34, 28, 8, 15), ...cluster(545, 300, 55, 30, 12, 15), ...cluster(22, 385, 26, 24, 4), ...cluster(322, 390, 26, 14, 4), ...cluster(112, 405, 36, 12, 5), ...cluster(215, 412, 36, 10, 4), [122, 236], [222, 240], [318, 232], [578, 345], [470, 372]]);
  // drying racks with stockfish
  for (const [x, y] of [[215, 412], [556, 360]] as const) deco(y, (q) => {
    for (const dx of [-18, 18]) { line(q, [[x + dx - 6, y], [x + dx, y - 22]], '#6a4a30', 2.4); line(q, [[x + dx + 6, y], [x + dx, y - 22]], '#6a4a30', 2.4); }
    line(q, [[x - 22, y - 21], [x + 22, y - 21]], '#6a4a30', 2.4);
    for (let i = -3; i <= 3; i++) { ellipse(q, x + i * 5.2, y - 14, 1.9, 6, '#d9c3a0'); line(q, [[x + i * 5.2 - 2, y - 7], [x + i * 5.2, y - 10], [x + i * 5.2 + 2, y - 7]], '#a08060', 1); }
  });
  const ship = frostfjordTheme.openSea.boat!;
  for (const [x, y, w, yaw, hull] of [[64, 316, 90, 0.2, 0x7a4a2c], [212, 332, 76, -0.3, 0x8a5a34], [326, 300, 54, 0.6, 0x6e4228]] as const) {
    build(frostfjordTheme, () => {});
    const geo = ship({ kind: 0, hull, trim: 0xf1e6cc, coat: 0xb0453a, r0: 0, harm: [], dir: 1, theta0: 0, speed: 0, bob: 0 } as never) as THREE.BufferGeometry;
    const sp = sprite(geo, { w, yaw, line: 2 });
    deco(y - 2, (q) => wake(q, x, y, w)); put(sp, x, y, { shadow: 0 });
  }
  jetty(g, [128, 362], [138, 336], 9);
  people(frostfjordTheme, [[118, 270], [206, 268], [112, 382], [212, 376], [318, 362], [142, 340]]);
}

async function lanternValley(g: G): Promise<void> {
  // terraced paddies: stacked contour steps with water between the banks
  const terrace = (x: number, y: number, rx: number, ry: number, n: number, s: number) => {
    for (let i = 0; i < n; i++) {
      const k = 1 - i / (n + 0.4), yy = y - i * 9, pts = blobPts(x + Math.sin(i * 2 + s) * 7, yy, rx * k, ry * k, s + i, 0.14, 20), wet = i % 2 === 0;
      shape(g, pts.map(([u, v]): P => [u, v + 10]), '#9a7a50', rgba(INK, 0.75), 1.3);
      shape(g, pts.map(([u, v]): P => [u, v + 3]), '#5f8a40');
      shape(g, pts, wet ? '#86c6c4' : '#b6d26a', '#6f9a46', 4);
      g.save(); g.beginPath(); curve(g, pts, true); g.clip();
      for (let j = -6; j <= 6; j++) {
        const row: P[] = [[x - rx, yy + j * 7 + 5], [x, yy + j * 7 - 4], [x + rx, yy + j * 7 + 5]];
        if (wet) for (let u = -rx; u < rx; u += 9) { const px = x + u + (j % 2) * 4, py = yy + j * 7 + 5 - 9 * (1 - Math.abs(u) / rx); line(g, [[px - 2, py - 3], [px, py], [px + 2, py - 3]], '#4f8a3c', 1.2); }
        else line(g, row, '#7fa83c', 2.2, [5, 3]);
        if (wet && j % 3 === 0) line(g, [[x - rx * 0.4, yy + j * 7 + 1], [x - rx * 0.15, yy + j * 7 - 1]], 'rgba(240,255,255,0.9)', 1.5);
      }
      g.restore();
    }
  };
  terrace(125, 500, 96, 50, 4, 3); terrace(525, 466, 80, 40, 3, 8); terrace(115, 674, 74, 36, 3, 12);
  river(g, [[505, 338], [468, 362], [430, 392], [452, 440], [398, 505], [412, 578], [352, 635], [392, 700], [462, 735], [490, 800], [462, 858]], 9, 26);
  path(g, [[150, 640], [230, 612], [310, 590], [405, 562], [470, 545], [560, 562], [640, 560], [700, 585]], 9);
  path(g, [[250, 608], [240, 540], [280, 482], [350, 455]], 7);
  const h = await houses('lantern', 62, [0.5, -0.55, 0.85, -0.8, 0.25]);
  put(h(0, 4, 1.5), 306, 534, { shadow: 0.45 });
  ([[196, 540, 1, 1], [170, 602, 2, 0.92], [258, 648, 3, 1.05], [212, 482, 4, 0.82], [368, 500, 5, 0.85], [492, 535, 6, 0.95], [545, 612, 7, 0.9], [475, 640, 2, 1], [306, 694, 5, 0.85]] as const).forEach(([x, y, i, k], n) => put(h(i, n, k), x, y, { shadow: 0.45 }));
  // arched bridge over the canal
  deco(578, (q) => {
    const x = 408, y = 574;
    ellipse(q, x, y + 2, 34, 7, 'rgba(30,70,90,0.3)');
    q.beginPath(); q.moveTo(x - 46, y + 2); q.quadraticCurveTo(x, y - 38, x + 46, y - 6); q.lineTo(x + 46, y + 4); q.lineTo(x + 26, y + 4); q.quadraticCurveTo(x, y - 24, x - 26, y + 8); q.lineTo(x - 46, y + 8); q.closePath(); q.fillStyle = '#c9b8a0'; q.fill(); q.strokeStyle = INK; q.lineWidth = 1.8; q.stroke();
    line(q, [[x - 46, y - 8], [x, y - 33], [x + 46, y - 16]], '#a8362c', 3.4);
    for (let i = 0; i <= 6; i++) { const t = i / 6, px = x - 46 + 92 * t, py = y + 1 - Math.sin(t * Math.PI) * 20 - t * 6; line(q, [[px, py], [px, py - 11]], '#a8362c', 2.6); }
  });
  const blossom = treeSet(lanternTheme, 'blossom', 40), green = treeSet(lanternTheme, 'round', 34, [1, 2]), pine = treeSet(lanternTheme, 'conifer', 36, [1, 2]);
  grove(blossom, [[252, 530], [352, 545], [215, 608], [135, 570], [150, 548], [330, 640], [355, 668], [440, 605], [526, 660], [580, 600], [590, 575], [270, 455], [378, 462], [210, 690], [556, 520], [430, 520], [198, 640]]);
  grove(green, [...cluster(80, 590, 45, 45, 4, 24), ...cluster(575, 690, 55, 30, 7, 19), ...cluster(220, 725, 80, 20, 7, 20)]);
  grove(pine, [...cluster(150, 442, 50, 14, 5, 17), ...cluster(560, 395, 45, 30, 7)]);
  lanternString([206, 562], [280, 570], 4, 590); lanternString([466, 578], [540, 570], 4, 648);
  deco(700, (q) => { for (const [x, y] of [[386, 605], [378, 618], [396, 662], [432, 706]] as const) lantern(q, x, y, 3.2, '#ff9a4a'); });
  people(lanternTheme, [[228, 575], [330, 598], [452, 566], [505, 578], [272, 668], [396, 568]]);
  put(beast(lanternTheme, 'duck', 11, 1.2), 418, 645, { shadow: 0 }); put(beast(lanternTheme, 'duckling', 8, 1.2), 405, 655, { shadow: 0 });
}

/** The one stone keep: a square tower with corner turrets, crenellations, slit windows and a banner. */
function keep(): THREE.Group {
  const g = new THREE.Group(), stoneM = new THREE.MeshLambertMaterial({ color: 0xc4bbab }), stone2 = new THREE.MeshLambertMaterial({ color: 0xaaa192 }), dark = new THREE.MeshLambertMaterial({ color: 0x3b2c24 }), red = new THREE.MeshLambertMaterial({ color: 0xc4483a, side: THREE.DoubleSide });
  const part = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const merlons = (x: number, z: number, y: number, r: number, n: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; part(new THREE.BoxGeometry(0.36, 0.5, 0.36), stoneM, x + Math.cos(a) * r, y + 0.22, z + Math.sin(a) * r).rotation.y = -a; } };
  part(new THREE.BoxGeometry(3, 4.4, 3), stoneM, 0, 2.2, 0);
  part(new THREE.BoxGeometry(3.3, 0.3, 3.3), stone2, 0, 4.45, 0);
  for (let i = -2; i <= 2; i++) for (const e of [-1.45, 1.45]) { part(new THREE.BoxGeometry(0.4, 0.55, 0.35), stoneM, i * 0.68, 4.85, e); part(new THREE.BoxGeometry(0.35, 0.55, 0.4), stoneM, e, 4.85, i * 0.68); }
  for (let j = 0; j < 46; j++) { const y = 0.4 + (j % 9) * 0.44, u = -1.2 + hash(j, 3) * 2.4; part(new THREE.BoxGeometry(0.34, 0.16, 0.05), stone2, u, y, 1.51); part(new THREE.BoxGeometry(0.05, 0.16, 0.34), stone2, 1.51, y + 0.2, u); }
  for (const [x, z] of [[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]] as const) { part(new THREE.CylinderGeometry(0.66, 0.76, 5.4, 18), stoneM, x, 2.7, z); part(new THREE.CylinderGeometry(0.86, 0.68, 0.36, 18), stone2, x, 5.5, z); merlons(x, z, 5.66, 0.68, 7); part(new THREE.BoxGeometry(0.16, 0.56, 0.1), dark, x, 4.1, z + 0.7); part(new THREE.BoxGeometry(0.16, 0.56, 0.1), dark, x, 2.3, z + 0.72); }
  part(new THREE.BoxGeometry(0.9, 1.0, 0.1), dark, 0, 0.5, 1.53); part(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 18), dark, 0, 1.0, 1.53).rotation.x = Math.PI / 2;
  for (const [x, y] of [[-0.55, 2.2], [0.55, 2.2], [0, 3.4]] as const) part(new THREE.BoxGeometry(0.22, 0.66, 0.1), dark, x, y, 1.54);
  part(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), dark, 0, 5.8, 0);
  part(new THREE.PlaneGeometry(1.3, 0.75), red, 0.7, 6.6, 0);
  return g;
}

async function hearth(g: G): Promise<void> {
  // strip fields
  const field = (x: number, y: number, w: number, h: number, sk: number, n: number) => {
    const at = (u: number, v: number): P => [x + u * w + v * sk, y + v * h - u * sk * 0.25];
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, c = ['#e9c65c', '#a8b958', '#d9a94a', '#b98d5a', '#efd67c'][(i + Math.floor(x)) % 5]!;
      poly(g, [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], c);
      for (let j = 1; j < 3; j++) line(g, [at(a + (j / 3) / n, 0.04), at(a + (j / 3) / n, 0.96)], 'rgba(120,80,30,0.45)', 1.4, j % 2 ? [] : [2, 4]);
    }
    poly(g, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], 'rgba(0,0,0,0)', rgba('#5e7a30', 0.9), 2.5);
  };
  field(675, 632, 120, 62, 22, 6); field(815, 668, 105, 56, -18, 5); field(1078, 420, 92, 52, 20, 5); field(700, 412, 90, 46, -14, 4);
  const hay = (x: number, y: number, r: number) => deco(y, (q) => {
    ellipse(q, x + r * 0.3, y, r * 1.2, r * 0.32, 'rgba(60,44,60,0.22)');
    q.beginPath(); q.moveTo(x - r, y); q.bezierCurveTo(x - r, y - r, x - r * 0.4, y - r * 1.6, x, y - r * 1.7); q.bezierCurveTo(x + r * 0.4, y - r * 1.6, x + r, y - r, x + r, y); q.quadraticCurveTo(x, y + r * 0.3, x - r, y); q.fillStyle = '#e8b94a'; q.fill(); q.strokeStyle = INK; q.lineWidth = 1.4; q.stroke();
    for (let i = -3; i <= 3; i++) line(q, [[x + i * r * 0.08, y - r * 1.55], [x + i * r * 0.28, y - r * 0.15]], 'rgba(150,100,30,0.55)', 1);
  });
  for (const [x, y, r] of [[660, 700, 11], [682, 710, 9], [846, 655, 9], [1185, 440, 10], [1062, 488, 8], [790, 425, 9]] as const) hay(x, y, r);
  path(g, [[640, 560], [720, 582], [815, 570], [925, 560], [1000, 590], [1110, 575], [1200, 552], [1300, 540]], 10);
  path(g, [[925, 560], [942, 508]], 8); path(g, [[1000, 590], [985, 668], [1015, 730], [1035, 772]], 8); path(g, [[815, 570], [800, 500], [830, 440], [880, 418]], 6);
  const h = await houses('hearthmoor', 58, [0.6, -0.55, 0.9, -0.85, 0.3], (c, ny, t, v) => { if (ny > 0.2 && t > 0.3) c.lerp(new THREE.Color(v % 3 === 2 ? 0xc99438 : 0xf4bd42), 0.42); }, 1.18);
  put(sprite(keep(), { h: 148, yaw: 0.5, line: 2.4 }), 935, 522, { shadow: 0.55 });
  ([[780, 538, 1, 1.05], [736, 478, 2, 0.95], [825, 468, 3, 0.9], [1055, 520, 4, 1.05], [1128, 545, 5, 0.95], [1038, 455, 6, 0.85], [872, 610, 7, 1.05], [1085, 642, 2, 1.1], [1158, 610, 4, 0.85], [762, 612, 5, 0.9]] as const).forEach(([x, y, i, k], n) => { put(h(i, n, k), x, y, { shadow: 0.45 }); if (n % 4 === 0) deco(y + 1, (q) => smoke(q, x + 6, y - 46 * k, n)); });
  const oak = treeSet(hearthmoorTheme, 'round', 40);
  grove(oak, [...cluster(680, 505, 42, 60, 9, 22), ...cluster(1175, 500, 40, 40, 6, 21), ...cluster(960, 415, 90, 24, 9, 22), [705, 565], [905, 470], [1010, 540], [1190, 660], [1140, 690], [830, 738], [680, 610], [760, 735]]);
  fence([[920, 650], [1000, 640], [1050, 685], [1015, 728], [925, 718], [920, 650]]);
  const sheepA = beast(hearthmoorTheme, 'sheep', 22, 1.1), sheepB = beast(hearthmoorTheme, 'sheep', 22, -0.7), lamb = beast(hearthmoorTheme, 'lamb', 16, -1.2);
  ([[945, 672, sheepA], [978, 662, sheepB], [1015, 690, sheepA], [960, 705, sheepB], [995, 712, lamb], [938, 698, lamb], [1000, 682, sheepB]] as const).forEach(([x, y, s]) => put(s, x, y));
  fence([[670, 628], [800, 618]]); fence([[1075, 412], [1175, 405]]);
  people(hearthmoorTheme, [[900, 548], [970, 562], [800, 562], [1070, 572], [745, 665], [848, 690], [925, 605]]);
  put(beast(hearthmoorTheme, 'hen', 11, 0.9), 850, 556); put(beast(hearthmoorTheme, 'hen-brown', 11, -0.9), 864, 562); put(beast(hearthmoorTheme, 'dog', 16, -0.8), 955, 570);
}

async function oasis(g: G): Promise<void> {
  // dunes: long crescent ridges, lit one side, shaded the other
  const dune = (x: number, y: number, w: number, h: number) => {
    h *= 0.8;
    const top = y - h, lit = g.createLinearGradient(0, top, 0, y + h * 0.5);
    lit.addColorStop(0, '#ffe9b4'); lit.addColorStop(0.45, 'rgba(250,222,160,0.8)'); lit.addColorStop(0.82, 'rgba(246,214,148,0)');
    g.beginPath(); g.moveTo(x - w * 0.6, y + h * 0.1); g.bezierCurveTo(x - w * 0.25, y, x - w * 0.15, top, x + w * 0.08, top); g.bezierCurveTo(x + w * 0.22, top + h * 0.4, x + w * 0.35, y, x + w * 0.6, y + h * 0.1); g.quadraticCurveTo(x, y + h * 0.7, x - w * 0.6, y + h * 0.1); g.fillStyle = lit; g.fill();
    const sh = g.createLinearGradient(0, top, 0, y + h * 0.5); sh.addColorStop(0, 'rgba(196,134,72,0.9)'); sh.addColorStop(0.82, 'rgba(214,160,90,0)');
    g.beginPath(); g.moveTo(x + w * 0.08, top); g.bezierCurveTo(x - w * 0.02, top + h * 0.6, x + w * 0.16, y, x + w * 0.1, y + h * 0.45); g.quadraticCurveTo(x + w * 0.4, y + h * 0.4, x + w * 0.6, y + h * 0.1); g.bezierCurveTo(x + w * 0.35, y, x + w * 0.22, top + h * 0.4, x + w * 0.08, top); g.fillStyle = sh; g.fill();
    line(g, [[x - w * 0.3, y - h * 0.3], [x - w * 0.12, y - h * 0.84], [x + w * 0.08, top]], rgba('#a86c34', 0.7), 1.5);
    for (let i = 1; i < 4; i++) line(g, [[x - w * 0.36, y - h * 0.05 * i + 5], [x - w * 0.2, y - h * 0.16 * i], [x - w * 0.05, y - h * 0.11 * i]], 'rgba(184,122,62,0.45)', 1.2);
  };
  dune(1385, 405, 210, 42); dune(1560, 385, 170, 30); dune(1780, 420, 210, 52); dune(1820, 600, 150, 46); dune(1320, 672, 180, 34); dune(1700, 700, 260, 46); dune(1795, 505, 120, 30);
  path(g, [[1200, 552], [1300, 540], [1380, 575], [1470, 600], [1590, 602], [1690, 570], [1760, 575], [1860, 545]], 9, '#fbe8b8');
  // the pool in its ring of green
  wash(g, 1560, 522, 150, 82, '#8fb653', 0.85, 17);
  const pool = blobPts(1560, 524, 92, 42, 5, 0.2, 18);
  shape(g, blobPts(1560, 525, 101, 49, 5, 0.2, 18), '#d8c080', rgba(INK, 0.5), 1.2);
  const gr = g.createRadialGradient(1550, 520, 10, 1560, 524, 92); gr.addColorStop(0, '#21a6b4'); gr.addColorStop(0.7, '#52d2c8'); gr.addColorStop(1, '#b4f0da');
  shape(g, pool, gr, rgba('#2a7a78', 0.9), 1.6);
  for (let i = 0; i < 9; i++) { const x = 1500 + hash(i, 40) * 120, y = 505 + hash(40, i) * 40; line(g, [[x, y], [x + 7, y - 1.5], [x + 15, y]], 'rgba(255,255,255,0.75)', 1.4); }
  const h = await houses('oasis', 58, [0.55, -0.6, 0.85, -0.85, 0.35], (c) => { c.lerp(new THREE.Color(0xfff2d8), 0.5); }, 0.86);
  const h2 = await houses('oasis', 58, [-0.4, 0.7], (c) => { c.lerp(new THREE.Color(0xe59a62), 0.42); }, 0.86);
  ([[1420, 478, 0, 0.9], [1372, 530, 1, 1], [1430, 562, 2, 0.85], [1692, 500, 3, 1.05], [1748, 535, 4, 0.9], [1685, 455, 5, 0.85], [1520, 440, 6, 0.9], [1600, 438, 7, 0.8], [1645, 645, 1, 1], [1575, 662, 8, 0.9], [1352, 462, 4, 0.75]] as const).forEach(([x, y, i, k], n) => {
    const s = (n % 3 === 1 ? h2 : h)(i, n, k); put(s, x, y, { shadow: 0.5 });
    deco(y + 0.5, (q) => {
      const dx = x + (n % 2 ? 9 : -9);
      poly(q, [[dx - 5, y - 4], [dx - 5, y - 13], [dx - 2, y - 17], [dx + 2, y - 17], [dx + 5, y - 13], [dx + 5, y - 4]], n % 2 ? '#3f86a0' : '#8a5434', INK, 1.2);
      if (n % 3 === 0) for (let j = 0; j < 5; j++) poly(q, [[dx - 12 + j * 5, y - 24], [dx - 7 + j * 5, y - 24], [dx - 6 + j * 5, y - 17], [dx - 11 + j * 5, y - 17]], j % 2 ? '#fdf0d8' : ['#d9604a', '#3f8fb0', '#e0a030'][(n / 3) % 3]!, rgba(INK, 0.7), 0.9);
      if (n === 3 || n === 7) { const ty = y - s.ay + 17; q.beginPath(); q.ellipse(x, ty, 15, 14, 0, Math.PI, 0); q.closePath(); q.fillStyle = '#f6e6c4'; q.fill(); q.strokeStyle = INK; q.lineWidth = 1.5; q.stroke(); line(q, [[x, ty - 14], [x, ty - 21]], INK, 1.5); ellipse(q, x, ty - 22, 2.4, 2.4, '#d9a43a'); }
    });
  });
  const palm = treeSet(oasisTheme, 'round', 60);
  grove(palm, [[1462, 488], [1482, 470], [1565, 470], [1640, 488], [1660, 515], [1470, 560], [1500, 578], [1630, 566], [1662, 550], [1352, 572], [1785, 508], [1402, 440], [1724, 440], [1610, 578], [1535, 590], [1800, 640]]);
  const camel = (yaw: number) => sprite(build(oasisTheme, (b) => placeCreature(b, BEASTS.camel({ coat: col(0xc0905a) }), 0, { fwd: 2 })), { h: 40, yaw, line: 2 });
  const c1 = camel(1.35);
  put(c1, 1425, 632); put(c1, 1478, 640, { k: 0.95 }); put(c1, 1531, 634, { k: 0.9 }); put(camel(-1.3), 1730, 610);
  people(oasisTheme, [[1400, 640], [1712, 615], [1455, 525], [1668, 580], [1540, 455], [1615, 660]]);
  deco(585, (q) => { // market awnings
    for (const [x, y, c] of [[1712, 578, '#d9604a'], [1310, 505, '#3f8fb0']] as const) {
      for (const dx of [-18, 18]) line(q, [[x + dx, y], [x + dx, y - 22]], '#7a5330', 2.4);
      for (let i = 0; i < 6; i++) poly(q, [[x - 24 + i * 8, y - 30], [x - 16 + i * 8, y - 30], [x - 15 + i * 8, y - 18], [x - 23 + i * 8, y - 18]], i % 2 ? '#fdf0d8' : c, rgba(INK, 0.7), 1);
      for (let i = 0; i < 4; i++) ellipse(q, x - 12 + i * 8, y - 3, 4.5, 4.5, ['#c8803c', '#a8502c', '#d8a850'][i % 3]!);
    }
  });
}

async function bay(g: G): Promise<void> {
  path(g, [[80, 880], [150, 862], [215, 885], [268, 905], [300, 955], [310, 1010]], 10);
  path(g, [[215, 885], [250, 830], [330, 815], [420, 835], [520, 830], [640, 800]], 9);
  path(g, [[268, 905], [190, 955], [110, 960]], 7);
  // the quay round the harbour
  const quay: P[] = [[515, 896], [455, 851], [345, 865], [294, 938], [301, 1026]];
  const stretch: P[] = quay.slice(1, 5);
  line(g, stretch.map(([x, y]): P => [x, y + 5]), '#5a3a28', 15); line(g, stretch, '#5a3a28', 14); line(g, stretch, '#d8c6a8', 11); line(g, stretch, 'rgba(110,80,60,0.6)', 11, [1.2, 13]); line(g, stretch.map(([x, y]): P => [x, y - 3]), 'rgba(255,248,230,0.75)', 2);
  jetty(g, [298, 950], [370, 962]); jetty(g, [303, 1012], [356, 1032]); jetty(g, [420, 858], [416, 912]);
  const palette = [0xe8705c, 0x5f8fd0, 0xf2c14e, 0x76b48c, 0xf29a6a, 0x9a7cc0, 0xd9534a, 0x4fa6b8];
  const h = await houses('bay', 58, [0.55, -0.5, 0.9, -0.85, 0.3, 0.65, -0.65], (c, ny, t, v) => {
    const s = c.getHSL({ h: 0, s: 0, l: 0 }); c.setHSL(s.h, Math.min(1, s.s * 1.25), Math.min(0.92, s.l * 1.08 + 0.02));
    if (ny > 0.25 && t > 0.45) c.lerp(new THREE.Color(palette[v % 8]!).multiplyScalar(0.9), 0.55);
  });
  ([[140, 850, 0, 1], [222, 852, 1, 1.05], [300, 862, 2, 0.95], [378, 842, 3, 0.85], [105, 925, 4, 1.05], [190, 918, 5, 1.1], [242, 958, 6, 1], [150, 1002, 7, 1.05], [232, 1024, 2, 0.95], [505, 842, 5, 0.85], [82, 858, 6, 0.8]] as const).forEach(([x, y, i, k], n) => put(h(i, n, k), x, y, { shadow: 0.45 }));
  const lh = (() => { const parts: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = []; build(bayTheme, () => lighthouse(parts, glass, 0, 0, 0)); const gr = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); for (const p of [parts[0]!, ...glass]) gr.add(new THREE.Mesh(p, m)); return sprite(gr, { h: 138, yaw: 0.4, line: 2.3 }); })();
  put(lh, 562, 975, { shadow: 0.9 });
  deco(975.5, (q) => { const x = 562, t = 975 - 138; glow(q, x, t + 22, 46, '#ffe28a', 0.75);
    poly(q, [[x - 14, t + 12], [x + 14, t + 12], [x + 14, t + 33], [x - 14, t + 33]], '#ffe9a0', INK, 1.8); for (const dx of [-5, 5]) line(q, [[x + dx, t + 12], [x + dx, t + 33]], INK, 1.4);
    poly(q, [[x - 19, t + 13], [x - 10, t + 1], [x, t - 5], [x + 10, t + 1], [x + 19, t + 13]], '#d9503c', INK, 1.8); line(q, [[x, t - 5], [x, t - 15]], INK, 2);
    poly(q, [[x - 20, t + 33], [x + 20, t + 33], [x + 18, t + 39], [x - 18, t + 39]], '#4a3a44', INK, 1.4); for (let i = -3; i <= 3; i++) line(q, [[x + i * 6, t + 33], [x + i * 6, t + 27]], INK, 1.2); line(q, [[x - 20, t + 27], [x + 20, t + 27]], INK, 1.4); });
  deco(976, (q) => { for (let i = 0; i < 9; i++) stone(q, 535 + i * 7 + hash(i, 2) * 5, 978 + hash(2, i) * 9 + Math.sin((i / 8) * 3.14) * 6, 6 + hash(i, i) * 5, i + 3); });
  for (const [x, y, w, yaw, hull] of [[388, 940, 50, 0.6, 0xd9534a], [462, 988, 70, -0.5, 0x3f7fb5], [380, 1048, 48, 0.3, 0xf2b84a], [690, 1040, 44, -0.8, 0xd9534a]] as const) {
    build(bayTheme, () => {});
    const s = sprite(boatGeometry({ kind: 1, hull, trim: 0xfdf3df, coat: 0x3f7fb5, r0: 0, harm: [], dir: 1, theta0: 0, speed: 0, bob: 0 } as never), { w, yaw, line: 2 });
    deco(y - 2, (q) => wake(q, x, y, w)); put(s, x, y, { shadow: 0 });
  }
  const tree = treeSet(bayTheme, 'round', 34), fir = treeSet(bayTheme, 'conifer', 36, [1, 2]);
  grove(tree, [...cluster(68, 980, 32, 50, 7, 20), ...cluster(470, 800, 70, 22, 8, 22), ...cluster(150, 800, 80, 20, 8, 20), [330, 915], [198, 975], [210, 1048], [590, 870], [615, 895], [570, 838], [640, 852], [300, 1040], [545, 868]]);
  grove(fir, [...cluster(70, 770, 40, 30, 7), ...cluster(605, 790, 45, 25, 6)]);
  people(bayTheme, [[240, 885], [315, 905], [352, 959], [120, 960], [342, 890], [195, 862]]);
  put(beast(bayTheme, 'gull', 11, 0.9), 334, 956, { shadow: 0.3 }); put(beast(bayTheme, 'dog', 15, -0.8), 225, 940);
}

async function kelp(g: G): Promise<void> {
  const { x: X, y: Y, rx, ry } = LAGOON;
  const gr = g.createRadialGradient(X, Y - 6, 30, X, Y, rx);
  gr.addColorStop(0, 'rgba(14,78,118,0.95)'); gr.addColorStop(0.62, 'rgba(26,128,150,0.85)'); gr.addColorStop(0.85, 'rgba(90,200,190,0.5)'); gr.addColorStop(1, 'rgba(180,236,210,0)');
  shape(g, blobPts(X, Y, rx - 3, ry - 3, 21, 0.07, 30), gr);
  for (let i = 0; i < 26; i++) { const x = X + (hash(i, 50) - 0.5) * rx * 1.5, y = Y + (hash(50, i) - 0.5) * ry * 1.4; line(g, [[x - 14, y], [x - 5, y - 4], [x + 5, y], [x + 14, y - 4]], 'rgba(190,255,240,0.28)', 1.6); }
  for (let i = 0; i < 4; i++) poly(g, [[X - 120 + i * 68, Y - 112], [X - 98 + i * 68, Y - 112], [X - 130 + i * 74, Y + 60], [X - 176 + i * 74, Y + 60]], 'rgba(200,255,245,0.07)');
  // reef round the walls
  const reef = [0xf08a6c, 0xe86f9a, 0xf4c35a, 0x9b7fd4, 0x52c2a8];
  const plants = Array.from({ length: 12 }, (_, i) => sprite(build(kelpTheme, (b) => (i % 3 === 0 ? kelpStand(b, 0.9, i, 0) : i % 3 === 1 ? staghorn(b, 0, 0, 1, col(reef[i % 5]!), i, 0) : seaFan(b, 0, 0, 1, col(reef[(i + 2) % 5]!), i, 0))), { h: i % 3 === 0 ? 62 : 30, yaw: i, line: 1.7, inner: 0.4 }));
  const spots: P[] = [];
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + hash(i, 3) * 0.1, r = 0.8 + hash(3, i) * 0.13; spots.push([X + Math.cos(a) * rx * r, Y + Math.sin(a) * ry * r + 8]); }
  spots.sort((a, b) => a[1] - b[1]);
  const bubbleAt: [number, number, number][] = [[812, 868, 36], [1064, 862, 35], [940, 898, 50], [842, 975, 33], [1040, 978, 34]];
  const reefAt = (from: number, to: number) => spots.filter(([x, y]) => y >= from && y < to && !bubbleAt.some(([u, v, r]) => Math.hypot(x - u, y - 20 - v) < r + 14)).forEach(([x, y]) => stamp(g, plants[Math.floor(hash(x, y) * 12)]!, x, y, 0.7 + hash(y, x) * 0.45));
  reefAt(0, Y + 40);
  const h = await houses('kelp', 46, [0.4, -0.5, 0.2], undefined, 1.05);
  const bubbles = bubbleAt;
  const hub = bubbles[2]!;
  // tubes
  for (const [x, y, r] of bubbles) if (r !== 50) {
    const a: P = [hub[0], hub[1] + 8], b: P = [x, y + 8];
    line(g, [a, b], '#2a6f86', 18); line(g, [a, b], '#a9e8ee', 14); line(g, [a, b], 'rgba(30,110,140,0.55)', 6); line(g, [[a[0], a[1] - 4], [b[0], b[1] - 4]], 'rgba(255,255,255,0.8)', 2);
    for (const t of [0.36, 0.62]) ellipse(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 4, 9, '#2f9a9c', Math.atan2(b[1] - a[1], b[0] - a[0]));
    void r;
  }
  [0, 1, 2, 3, 4].sort((a, b) => bubbles[a]![1] - bubbles[b]![1]).forEach((i) => {
    const [x, y, r] = bubbles[i]!;
    ellipse(g, x, y + r * 0.5, r * 1.12, r * 0.45, '#1d6f7c'); ellipse(g, x, y + r * 0.4, r * 1.05, r * 0.4, '#f29272'); ellipse(g, x, y + r * 0.34, r * 0.92, r * 0.33, '#e7d9a8');
    const b = g.createRadialGradient(x, y - r * 0.3, 2, x, y - r * 0.1, r); b.addColorStop(0, 'rgba(255,242,190,0.75)'); b.addColorStop(1, 'rgba(150,230,240,0.35)');
    g.beginPath(); g.ellipse(x, y - r * 0.08, r, r * 0.98, 0, Math.PI * 0.86, Math.PI * 2.14); g.ellipse(x, y + r * 0.34, r * 0.92, r * 0.33, 0, 0.1, Math.PI - 0.1); g.fillStyle = b; g.fill();
    const pod = h(i === 2 ? 0 : i + 1, i, i === 2 ? 1.25 : 0.95);
    stamp(g, pod, x, y + r * 0.42, 1);
    const ty = y + r * 0.42 - pod.ay + pod.h * 0.34, rw = pod.w * 0.36, roof = ['#f08a6c', '#4fb8b0', '#f2b84a', '#b48ad0', '#e8708c'][i]!;
    g.beginPath(); g.ellipse(x, ty, rw, rw * 0.82, 0, Math.PI, 0); g.ellipse(x, ty, rw, rw * 0.3, 0, 0, Math.PI); g.fillStyle = roof; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
    ellipse(g, x - rw * 0.4, ty - rw * 0.42, rw * 0.22, rw * 0.13, 'rgba(255,255,255,0.7)', -0.6); ellipse(g, x, ty - rw * 0.3, rw * 0.2, rw * 0.2, '#fff0a8');
    for (const dx of [-0.45, 0.4]) { ellipse(g, x + dx * rw, y + r * 0.42 - 12, 4, 4.4, '#5a3a28'); ellipse(g, x + dx * rw, y + r * 0.42 - 12, 2.8, 3.2, '#ffe488'); }
    const rim = g.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.5, x, y - r * 0.08, r); rim.addColorStop(0, 'rgba(200,250,255,0)'); rim.addColorStop(1, 'rgba(220,252,255,0.55)');
    g.beginPath(); g.ellipse(x, y - r * 0.08, r, r * 0.98, 0, Math.PI * 0.86, Math.PI * 2.14); g.fillStyle = rim; g.fill(); g.strokeStyle = '#e8fdff'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.ellipse(x, y - r * 0.08, r * 0.8, r * 0.78, 0, Math.PI * 1.08, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
    ellipse(g, x + r * 0.52, y - r * 0.42, 3.4, 3.4, '#ffffff');
  });
  reefAt(Y + 40, 2000);
  const fishS = [beast(kelpTheme, 'fish', 14, 1.5), beast(kelpTheme, 'fish', 14, -1.5)];
  for (const [sx, sy, d] of [[795, 915, 0], [912, 815, 1], [1085, 905, 1], [930, 985, 0]] as const) for (let i = 0; i < 4; i++) stamp(g, fishS[d]!, sx + i * 15 * (d ? 1 : -1) + hash(i, sx) * 8, sy + (i % 2) * 10, 0.7 + hash(sy, i) * 0.35);
  stamp(g, beast(kelpTheme, 'turtle', 30, 1.1), 940, 1003);
  for (const [x, y, sd, rot] of [[885, 918, 2, 0.5], [1000, 915, 3, -0.6], [1000, 835, 5, 0.3]] as const) { const d = folk(kelpTheme, sd); g.save(); g.translate(x, y); g.rotate(rot); stamp(g, d, 0, 8, 1.1); g.restore(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 6 + i * 2, y - 14 - i * 7, 1.4 + i * 0.4, 0, 7); g.strokeStyle = '#e8ffff'; g.lineWidth = 1; g.stroke(); } }
  for (let i = 0; i < 40; i++) { const x = X + (hash(i, 60) - 0.5) * rx * 1.6, y = Y + (hash(60, i) - 0.5) * ry * 1.5, r = 1.2 + hash(i, i) * 2.4; g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = 'rgba(235,255,255,0.8)'; g.lineWidth = 0.9; g.stroke(); }
  const t = treeSet(bayTheme, 'round', 28, [1, 2], [0.5]);
  grove(t, [[740, 800], [762, 812], [1135, 790], [1162, 808], [712, 840]]);
}

async function wild(g: G): Promise<void> {
  wash(g, 1565, 905, 330, 165, '#46723a', 0.55, 30);
  wash(g, 1520, 930, 150, 70, '#b9d672', 0.95, 33);
  river(g, [[1738, 748], [1696, 778], [1665, 830], [1688, 895], [1640, 950], [1662, 1010], [1640, 1085]], 9, 34, '#5fbccb', '#b9a878');
  for (const [x, y, r] of [[1728, 744, 11], [1746, 752, 9], [1752, 738, 7], [1668, 835, 7], [1690, 888, 6], [1634, 955, 8], [1676, 1005, 6], [1662, 995, 4]] as const) stone(g, x, y, r, x);
  path(g, [[1215, 790], [1300, 815], [1370, 880], [1460, 920], [1560, 935], [1645, 930], [1720, 918], [1790, 940]], 6, '#c9b27c');
  const oak = treeSet(wildwoodTheme, 'round', 66), fir = treeSet(wildwoodTheme, 'conifer', 70), other = treeSet(wildwoodTheme, 'blossom', 56, [1, 2]);
  const clearing = (x: number, y: number) => Math.hypot((x - 1505) / 190, (y - 960) / 105) > 1 && Math.abs(x - (1665 - (y - 900) * 0.05)) > 38;
  const all = [...cluster(1400, 820, 170, 60, 30, 25), ...cluster(1780, 860, 110, 130, 30, 25), ...cluster(1270, 940, 80, 110, 16, 25), ...cluster(1580, 790, 110, 50, 14, 25), ...cluster(1600, 1040, 310, 30, 14, 36)].filter(([x, y]) => clearing(x, y));
  grove(oak, all.filter((_, i) => i % 3 === 0), 0.95); grove(fir, all.filter((_, i) => i % 3 === 1)); grove(other, all.filter((_, i) => i % 3 === 2), 0.9);
  // two ancient oaks, the landmarks
  const giant = (seed: number, hgt: number, yaw: number) => sprite(paint(crease(build(wildwoodTheme, (b) => wildwoodTheme.props.tree(b, 'round', 0, 0, 1, 0, seed))), (c, ny) => { if (c.g > c.r) c.lerp(new THREE.Color(0xc8d860), Math.max(0, ny) * 0.4); }), { h: hgt, yaw, line: 2.4, inner: 0.55 });
  put(giant(1, 190, 0.3), 1368, 925, { shadow: 0.6 }); put(giant(3, 168, 2.2), 1760, 985, { shadow: 0.6 });
  put(beast(wildwoodTheme, 'stag', 76, 0.9), 1470, 930); put(beast(wildwoodTheme, 'fawn', 38, 1.3), 1515, 945);
  put(beast(wildwoodTheme, 'deer', 56, -1.1), 1598, 905);
  put(beast(wildwoodTheme, 'bear', 62, 0.75), 1470, 1035);
  put(beast(wildwoodTheme, 'fox', 40, -0.9), 1590, 1012);
  put(beast(wildwoodTheme, 'rabbit', 26, 0.8), 1535, 995); put(beast(wildwoodTheme, 'rabbit', 22, -0.6), 1558, 1003);
  put(beast(wildwoodTheme, 'owl', 32, 0.3), 1420, 945); deco(944, (q) => { shape(q, [[1408, 946], [1410, 934], [1420, 932], [1432, 935], [1434, 948], [1420, 952]], '#8a6440', INK); ellipse(q, 1421, 935, 11, 4, '#d9b98a'); });
  put(beast(wildwoodTheme, 'badger', 24, 1.1), 1385, 1005); put(beast(wildwoodTheme, 'otter', 20, -1.2), 1652, 975, { shadow: 0 });
  deco(975.5, (q) => { for (let i = 0; i < 2; i++) { q.beginPath(); q.ellipse(1652, 973 + i * 3, 17 + i * 7, 4 + i * 2, 0, 0.15, 3); q.strokeStyle = 'rgba(235,255,255,0.85)'; q.lineWidth = 1.3; q.stroke(); } });
  put(beast(wildwoodTheme, 'hedgehog', 15, 0.8), 1440, 975); put(beast(wildwoodTheme, 'squirrel', 22, -0.7), 1335, 955); put(beast(wildwoodTheme, 'boar', 30, -1), 1718, 1035);
  deco(1060, (q) => { for (const [x, y] of [[1350, 1030], [1420, 1048], [1600, 975], [1545, 958]] as const) { line(q, [[x, y], [x, y - 7]], '#f4ead8', 3); ellipse(q, x, y - 8, 6, 3.6, '#d9503c'); ellipse(q, x - 2, y - 9, 1.2, 1, '#fff'); ellipse(q, x + 3, y - 7.5, 1, 0.8, '#fff'); } });
}

async function cloudrest(g: G): Promise<void> {
  cloud(g, 660, 210, 120, 3, 0.95); cloud(g, 1165, 225, 110, 5, 0.95); cloud(g, 905, 250, 190, 9, 0.9); cloud(g, 780, 70, 70, 2, 0.8); cloud(g, 1215, 70, 80, 4, 0.8);
  const isle = (x: number, y: number, r: number, s: number, fall: number) => {
    const d = r * 1.05;
    const water = () => { if (fall) {
      const fx = x - r * 0.42;
      const gr = g.createLinearGradient(0, y, 0, y + fall); gr.addColorStop(0, '#d8f6ff'); gr.addColorStop(0.55, '#55b4e6'); gr.addColorStop(1, 'rgba(120,200,240,0)');
      poly(g, [[fx - 7, y + 6], [fx + 7, y + 6], [fx + 13, y + fall], [fx - 13, y + fall]], gr);
      for (const e of [-1, 1]) line(g, [[fx + e * 7, y + 8], [fx + e * 11, y + fall * 0.7]], '#3f8cc0', 1.2);
      for (let i = -1; i <= 1; i++) line(g, [[fx + i * 4, y + 12], [fx + i * 7, y + fall * 0.7]], 'rgba(255,255,255,0.9)', 1.4, [9, 5]);
      for (let i = -2; i <= 2; i++) ellipse(g, fx + i * 8, y + fall - 4 + (i % 2) * 3, 9, 6, 'rgba(255,255,255,0.85)');
    } };
    const rock: P[] = [[x - r, y], [x - r * 0.93, y + d * 0.22], [x - r * 0.62, y + d * 0.38], [x - r * 0.5, y + d * 0.68], [x - r * 0.2, y + d * 0.62], [x + r * 0.02, y + d], [x + r * 0.22, y + d * 0.6], [x + r * 0.55, y + d * 0.66], [x + r * 0.66, y + d * 0.34], [x + r * 0.94, y + d * 0.2], [x + r, y]];
    poly(g, rock, '#b8957a', rgba(INK, 0.95), 1.8);
    poly(g, [[x + r * 0.1, y + 4], ...rock.slice(5)], '#97755f');
    g.save(); g.beginPath(); rock.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
    for (let j = 1; j < 6; j++) { const yy = y + d * j * 0.16; line(g, [[x - r, yy + 3], [x - r * 0.5, yy - 2 + hash(j, s) * 6], [x, yy + 4], [x + r * 0.5, yy - 3 + hash(s, j) * 6], [x + r, yy + 2]], j % 2 ? 'rgba(92,60,56,0.55)' : 'rgba(240,206,170,0.55)', j % 2 ? 1.3 : 2.4); }
    for (let i = 0; i < 12; i++) { const u = x + (hash(i, s + 9) - 0.5) * r * 1.7, v = y + d * (0.12 + hash(s + 9, i) * 0.65); poly(g, [[u - 5, v], [u - 1, v - 5], [u + 5, v - 2], [u + 3, v + 4]], i % 2 ? 'rgba(210,172,140,0.75)' : 'rgba(128,96,84,0.6)', rgba(INK, 0.45), 0.8); }
    g.restore();
    for (let i = 0; i < 9; i++) { const u = x + (i / 8 - 0.5) * r * 1.6, len = d * (0.18 + hash(s, i) * 0.3) * (1 - Math.abs(i / 8 - 0.5)); line(g, [[u, y + r * 0.12], [u + (hash(i, s) - 0.5) * 9, y + r * 0.14 + len * 0.6], [u + 2, y + r * 0.14 + len]], rgba('#5a3a30', 0.55), 1.4); }
    for (let i = 0; i < 4; i++) { const u = x - r * 0.6 + i * r * 0.4; line(g, [[u, y + r * 0.18], [u + 3, y + r * 0.34], [u - 1, y + r * 0.5 + hash(i, s) * 10]], '#5f8a40', 1.3); }
    shape(g, blobPts(x, y + 3, r * 1.04, r * 0.34, s, 0.08, 22), '#5f8a3c', rgba(INK, 0.8), 1.5);
    shape(g, blobPts(x, y - 2, r, r * 0.3, s, 0.08, 22), '#a3cc66');
    wash(g, x - r * 0.2, y - 4, r * 0.6, r * 0.18, '#d2e88a', 0.8, s);
    water();
    for (let i = 0; i < 8; i++) tuft(g, x + (hash(i, s + 1) - 0.5) * r * 1.5, y + (hash(s + 1, i) - 0.5) * r * 0.36, '#6e9a40');
  };
  const bridge = (a: P, b: P, sag: number) => {
    const at = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sag];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
    line(g, [a, at(0.25), at(0.5), at(0.75), b], '#5e3f28', 7);
    for (let i = 0; i < n; i++) line(g, [at((i + 0.15) / n), at((i + 0.85) / n)], '#d0a066', 4.5);
    for (let i = 0; i <= n; i += 2) line(g, [at(i / n), [at(i / n)[0], at(i / n)[1] - 11]], '#6a4a30', 1.4);
    line(g, [a, at(0.25), at(0.5), at(0.75), b].map(([u, v]): P => [u, v - 11]), '#7a5634', 1.6);
  };
  const L: [number, number, number, number, number] = [805, 138, 92, 3, 130], M: [number, number, number, number, number] = [975, 205, 80, 6, 105], R: [number, number, number, number, number] = [1108, 122, 74, 9, 120], T: [number, number, number, number, number] = [948, 68, 46, 12, 0], S: [number, number, number, number, number] = [690, 108, 40, 15, 60];
  isle(...T); isle(...S); isle(...L); isle(...R); isle(...M);
  bridge([878, 140], [915, 198], 10); bridge([1035, 196], [1058, 130], 14); bridge([725, 108], [730, 136], 6); bridge([878, 128], [916, 72], 9);
  const h = await houses('cloudrest', 58, [0.5, -0.55, 0.85, -0.8], undefined, 1.1);
  const mill = sprite(build(cloudTheme, (b) => windmill(b, 0)), { h: 96, yaw: 0.35 }), moor = sprite(build(cloudTheme, (b) => mooring(b, 0)), { h: 112, yaw: 0.25 });
  const tree = treeSet(cloudTheme, 'round', 28, [1, 2], [0.5]), fir = treeSet(cloudTheme, 'conifer', 32, [1], [0.5]);
  const on = (s: Sprite, x: number, y: number, k = 1) => put(s, x, y, { k, shadow: 0.4 });
  on(h(0, 0, 1.05), 778, 138); on(h(1, 1, 0.9), 842, 142); on(mill, 808, 122); on(tree[0]!, 735, 140); on(tree[1]!, 868, 132, 0.85);
  on(h(2, 2), 948, 212); on(h(3, 3, 0.85), 1005, 208); on(tree[0]!, 915, 208); on(fir[0]!, 1035, 204, 0.9); on(fir[0]!, 975, 190, 0.8);
  on(moor, 1122, 128); on(h(4, 0, 0.9), 1072, 126); on(tree[1]!, 1160, 126, 0.8);
  on(h(1, 2, 0.75), 935, 68); on(tree[0]!, 970, 68, 0.75); on(tree[1]!, 690, 108, 0.9); on(fir[0]!, 712, 110); on(fir[0]!, 668, 108, 0.8);
  flush(g);
  people(cloudTheme, [[805, 150], [968, 220], [1098, 134]]);
  const ship = sprite(build(cloudTheme, (b) => cloudTheme.surround.skyShip!(b, 0)), { w: 100, yaw: 0.35, line: 2 });
  put(ship, 1225, 190, { shadow: 0 });
  const balloon = sprite(build(cloudTheme, (b, gl) => cloudTheme.mobility.vehicles[2]!.build(b, gl, 0, 0, 0, 0, 2)), { h: 62, yaw: 0.4 });
  put(balloon, 1045, 92, { shadow: 0 });
  flush(g);
  birds(g, 622, 165, 4); birds(g, 1180, 270, 3);
  cloud(g, 860, 262, 80, 13, 0.85); cloud(g, 1090, 250, 66, 17, 0.8); cloud(g, 730, 218, 54, 19, 0.85);
}

async function redDust(g: G): Promise<void> {
  const X = 1655, Y = 172, R = 142;
  glow(g, X, Y, R * 1.55, '#ff9a6a', 0.4);
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip();
  const gr = g.createRadialGradient(X - 55, Y - 65, 10, X, Y, R * 1.12); gr.addColorStop(0, '#f6b078'); gr.addColorStop(0.5, '#d9764a'); gr.addColorStop(1, '#7e3438');
  g.fillStyle = gr; g.fillRect(X - R, Y - R, R * 2, R * 2);
  for (let i = 0; i < 24; i++) wash(g, X + (hash(i, 70) - 0.5) * R * 1.8, Y + (hash(70, i) - 0.5) * R * 1.8, 20 + hash(i, 1) * 30, 10 + hash(1, i) * 14, i % 2 ? '#a84a38' : '#f0a068', 0.5, i);
  for (let i = 0; i < 17; i++) { const a = hash(i, 71) * 6.283, d = 0.45 + hash(71, i) * 0.5, x = X + Math.cos(a) * R * d, y = Y + Math.sin(a) * R * d, r = 4 + hash(i, 72) * 11, sq = 0.62;
    ellipse(g, x, y, r, r * sq, '#a14a36'); ellipse(g, x + 1, y + 1.6, r * 0.82, r * sq * 0.72, '#c2643f'); g.beginPath(); g.ellipse(x, y + 0.5, r, r * sq, 0, 0.1, 3.05); g.strokeStyle = '#f7bd86'; g.lineWidth = 2; g.stroke(); }
  path(g, [[1540, 240], [1590, 214], [1640, 222], [1668, 190], [1710, 176], [1770, 196]], 9, '#eeb184'); path(g, [[1640, 222], [1660, 270], [1700, 300]], 7, '#eeb184');
  g.restore();
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip();
  const limb = g.createRadialGradient(X - 45, Y - 50, R * 0.8, X - 25, Y - 30, R * 1.35); limb.addColorStop(0, 'rgba(60,16,50,0)'); limb.addColorStop(1, 'rgba(60,16,50,0.7)');
  g.fillStyle = limb; g.fillRect(X - R, Y - R, R * 2, R * 2); g.restore();
  g.beginPath(); g.arc(X, Y, R, 0, 7); g.strokeStyle = rgba('#4a1e2a', 0.9); g.lineWidth = 2.2; g.stroke();
  g.beginPath(); g.arc(X, Y, R - 3, 3.5, 5.1); g.strokeStyle = 'rgba(255,224,190,0.85)'; g.lineWidth = 3; g.stroke();
  const h = await houses('reddust', 60, [0.5, -0.55, 0.2, 0.85], (c) => { c.lerp(new THREE.Color(0xe6eef8), 0.36); }, 1.12, 0.22);
  const dome = (x: number, y: number, r: number) => deco(y, (q) => {
    ellipse(q, x + r * 0.35, y + 2, r * 1.15, r * 0.34, 'rgba(70,20,30,0.35)');
    const d = q.createRadialGradient(x - r * 0.4, y - r * 0.7, 2, x, y - r * 0.2, r * 1.15); d.addColorStop(0, '#ffffff'); d.addColorStop(0.55, '#cdd8e8'); d.addColorStop(1, '#7f8cab');
    q.beginPath(); q.ellipse(x, y - 4, r, r * 0.92, 0, Math.PI, 0); q.ellipse(x, y - 4, r, r * 0.3, 0, 0, Math.PI); q.fillStyle = d; q.fill(); q.strokeStyle = '#4a2e3c'; q.lineWidth = 1.6; q.stroke();
    for (const k of [0.62, 0.22]) { q.beginPath(); q.ellipse(x, y - 4, r * k, r * 0.92, 0, Math.PI, 0); q.strokeStyle = 'rgba(80,96,130,0.6)'; q.lineWidth = 1; q.stroke(); }
    for (let i = -2; i <= 2; i++) { ellipse(q, x + i * r * 0.36, y - 3 + Math.cos(i * 0.6) * r * 0.16, r * 0.11, r * 0.13, '#ffd978'); }
    line(q, [[x, y - 4 - r * 0.92], [x, y - 12 - r * 0.92]], '#4a2e3c', 1.4); ellipse(q, x, y - 12 - r * 0.92, 2, 2, '#ff6a5a');
  });
  dome(1622, 188, 36); dome(1718, 150, 25); dome(1566, 160, 20); dome(1668, 92, 17);
  line(g, [[1650, 180], [1700, 150]], '#4a2e3c', 11); line(g, [[1650, 180], [1700, 150]], '#d5deec', 8);
  line(g, [[1590, 184], [1570, 162]], '#4a2e3c', 11); line(g, [[1590, 184], [1570, 162]], '#d5deec', 8);
  ([[1598, 122, 0, 1.3], [1718, 214, 1, 1.45], [1668, 130, 3, 1.1], [1744, 112, 2, 1.1]] as const).forEach(([x, y, i, k], n) => put(h(i, n, k), x, y, { shadow: 0.55 }));
  // the rocket on its pad
  deco(168, (q) => { const x = 1758, y = 168;
    ellipse(q, x + 2, y + 1, 19, 6, '#8d93ac'); ellipse(q, x + 2, y - 1, 15, 4.5, '#d5dcea');
    for (const d of [-1, 1]) poly(q, [[x + d * 6, y - 18], [x + d * 15, y - 2], [x + d * 6, y - 6]], '#d9503c', INK, 1.4);
    q.beginPath(); q.moveTo(x - 8, y - 5); q.bezierCurveTo(x - 11, y - 26, x - 7, y - 40, x, y - 50); q.bezierCurveTo(x + 7, y - 40, x + 11, y - 26, x + 8, y - 5); q.closePath(); q.fillStyle = '#eef2fa'; q.fill(); q.strokeStyle = INK; q.lineWidth = 1.6; q.stroke();
    poly(q, [[x - 6, y - 40], [x, y - 50], [x + 6, y - 40]], '#d9503c', INK, 1.2); ellipse(q, x, y - 27, 4.4, 4.4, '#4a3a44'); ellipse(q, x, y - 27, 3, 3, '#8fd8f0'); line(q, [[x, y - 14], [x, y - 3]], '#d9503c', 2.6); });
  // solar rows
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) { const x = 1566 + i * 30 + r * 16, y = 244 + r * 24; deco(y, (q) => { line(q, [[x + 12, y - 4], [x + 12, y + 5]], '#d8dee8', 3); poly(q, [[x, y - 14], [x + 24, y - 14], [x + 28, y], [x - 4, y]], '#3d68b8', '#e8eef8', 1.8); line(q, [[x + 8, y - 14], [x + 7, y]], '#a8c4f4', 1); line(q, [[x + 16, y - 14], [x + 18, y]], '#a8c4f4', 1); line(q, [[x - 2, y - 7], [x + 26, y - 7]], '#a8c4f4', 1); }); }
  const rover = sprite(build(reddustTheme, (b, gl) => reddustTheme.mobility.vehicles[0]!.build(b, gl, 0, 0, 0, 0, 2)), { w: 54, yaw: -0.5 });
  put(rover, 1712, 262);
  deco(176, (q) => { line(q, [[1545, 176], [1545, 128]], '#dfe5ee', 3); ellipse(q, 1545, 126, 17, 12, '#eef2f8', -0.5); ellipse(q, 1547, 124, 12, 8, '#b9c4d8', -0.5); line(q, [[1546, 125], [1560, 112]], '#dfe5ee', 1.6); ellipse(q, 1560, 112, 2.6, 2.6, '#ff6a5a'); });
  people(reddustTheme, [[1665, 232], [1690, 240], [1592, 205]]);
  flush(g);
}

export async function compose(g: G): Promise<void> {
  g.drawImage(ground(), 0, 0, W, H);
  sky(g);
  // the far range the whole north shares: blue behind, white over the fjord
  for (const [x, b, w, h, sd] of [[545, 258, 110, 50, 3], [590, 280, 170, 100, 21], [668, 318, 120, 56, 5], [735, 332, 105, 40, 23], [1150, 330, 120, 46, 9], [1215, 318, 170, 104, 7], [1282, 334, 130, 70, 25], [1360, 345, 100, 34, 27], [818, 340, 110, 32, 11], [1050, 342, 130, 40, 13]] as const)
    mountain(g, x, b, w, h, sd, { rock: '#99aec6', shade: '#7b8fb2', far: 0.18 });
  for (const [x, b, w, h, s] of [[50, 236, 220, 128, 2], [200, 214, 180, 92, 4], [360, 234, 230, 148, 6], [492, 254, 150, 92, 8]] as const) mountain(g, x, b, w, h, s);
  birds(g, 455, 80, 3, '#dfeaf8');
  // small things in the grass, flowers, stones and waves across the whole land
  for (let i = 0; i < 2600; i++) {
    const x = hash(i, 80) * W, y = 350 + hash(80, i) * 720;
    if (land(x, y) < 20) continue;
    if (x > 1250 && y < 700 + (x < 1400 ? -60 : 0)) { ellipse(g, x, y, 1.6, 0.9, 'rgba(165,110,55,0.45)'); continue; }
    if (vnoise(x / 60, y / 60) > 0.55 && i % 4 === 0) for (let j = 0; j < 4; j++) flower(g, x + hash(i, j) * 22, y + hash(j, i) * 12, ['#fff6f0', '#ff9ab8', '#ffd25a', '#c9a8f0'][i % 4 === 0 ? (i >> 2) % 4 : 0]!, 2);
    else tuft(g, x, y, 'rgba(62,100,40,0.55)');
  }
  for (let i = 0; i < 160; i++) { const x = hash(i, 90) * W, y = 340 + hash(90, i) * 740; const d = land(x, y); if (d < -30) line(g, [[x - 9, y], [x - 3, y - 3.5], [x + 3, y], [x + 9, y - 3.5]], 'rgba(235,252,255,0.55)', 1.5); else if (d > 4 && d < 14) stone(g, x, y, 3 + hash(i, 91) * 6, i); }
  for (const [x, y, r] of [[14, 760, 15], [34, 772, 8], [1900, 700, 13], [1180, 1055, 14], [750, 1020, 9], [24, 455, 11], [1896, 330, 10]] as const) stone(g, x, y, r, x + 1);
  await frost(g); flush(g);
  await lanternValley(g); await hearth(g); await oasis(g); flush(g);
  await bay(g); await kelp(g); await wild(g);
  // in-between: stories on the way from one land to the next
  const mixed = treeSet(hearthmoorTheme, 'round', 34, [1, 2], [1.1]), fir = treeSet(frostfjordTheme, 'conifer', 34, [1, 2], [1.1]);
  grove(fir, [...cluster(655, 355, 80, 24, 18, 13), ...cluster(1215, 352, 80, 22, 18, 13), ...cluster(775, 348, 45, 14, 6, 13), ...cluster(1105, 350, 40, 14, 5, 13), [690, 395], [620, 420]], 0.9);
  grove(mixed, [...cluster(630, 500, 30, 70, 6, 24), ...cluster(640, 725, 70, 40, 9, 24), ...cluster(1215, 690, 60, 60, 10, 22), ...cluster(880, 752, 60, 16, 4, 28), [1240, 470], [1262, 425]]);
  put(sprite(build(hearthmoorTheme, (b, gl) => hearthmoorTheme.mobility.vehicles[1]!.build(b, gl, 0, 0, 0, 0, 2)), { w: 62, yaw: -0.25 }), 665, 572);
  put(beast(bayTheme, 'fox', 18, 1.2), 650, 790);
  flush(g);
  await cloudrest(g);
  await redDust(g);
  birds(g, 1240, 880, 3); birds(g, 620, 960, 3); birds(g, 45, 690, 3);
  for (const [x, y, w, yaw] of [[712, 1012, 34, 0.9], [1895, 640, 26, -0.6]] as const) { const s = sprite(boatGeometry({ kind: 1, hull: 0xd9534a, trim: 0xfdf3df, coat: 0x3f7fb5, r0: 0, harm: [], dir: 1, theta0: 0, speed: 0, bob: 0 } as never), { w, yaw }); wake(g, x, y, w); stamp(g, s, x, y); }
  // one warm afternoon over everything
  g.save(); g.globalCompositeOperation = 'soft-light';
  const light = g.createLinearGradient(0, 0, W * 0.7, H); light.addColorStop(0, 'rgba(255,214,140,0.65)'); light.addColorStop(0.55, 'rgba(255,232,190,0.15)'); light.addColorStop(1, 'rgba(70,70,150,0.35)');
  g.fillStyle = light; g.fillRect(0, 0, W, H); g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.66); v.addColorStop(0, 'rgba(60,30,40,0)'); v.addColorStop(1, 'rgba(60,30,40,0.2)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  void SS;
}

// The composition: nine places, set out by hand.
import type { Theme } from '../../../../src/theme';
import { oasisTheme } from '../../../../src/theme/oasis';
import { wildwoodTheme } from '../../../../src/theme/wildwood';
import { CREATURES, placeCreature, type CreatureName } from '../../../../src/theme/creatures';
import { sprite, build, type Sprite } from './sprites';
import { W, H, type P, type G, hash, vnoise, rand, rgba, INK, curve, blobPts, shape, poly, line, ellipse, glow, wash, ground, land, sky, mountain, tuft, flower, stone, river, path, cloud, spline } from './paint';
import { paintPoly, smoke, thatch, keep, longhouse, longship, adobe } from './houses2d';
import * as F from './flat';
import { riverShine, wet, riverField, smooth } from './paint';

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
    if (sw > 0) { ellipse(g, x + sw * 0.3, y - 1, sw * 0.95, sw * 0.24, 'rgba(56,34,56,0.24)'); ellipse(g, x + sw * 0.1, y - 1, sw * 0.6, sw * 0.16, 'rgba(56,34,56,0.18)'); }
    stamp(g, s, x, y, k, o.flip);
  } });
}
const deco = (y: number, draw: (g: G) => void) => items.push({ y, draw });
function flush(g: G): void { items.sort((a, b) => a.y - b.y).forEach((i) => i.draw(g)); items = []; }

function treeSet(theme: Theme, kind: 'round' | 'conifer' | 'blossom', h: number, seeds = [1, 2, 3, 4], yaws = [0.1, 2.4]): Sprite[] {
  return seeds.flatMap((seed) => {
    let geo = build(theme, (b) => theme.props.tree(b, kind, 0, 0, 1, 0, seed));
    return yaws.map((yaw) => sprite(geo, { h, yaw, inner: 0.3 }));
  });
}
function grove(set: Sprite[], spots: P[], k = 1): void {
  for (const [x, y] of spots) put(set[Math.floor(hash(x, y) * set.length)]!, x, y, { k: k * (0.72 + hash(y, x) * 0.52), shadow: 0.55, flip: hash(x, y * 3) > 0.5 });
}
/** Loose clusters: n trees in an ellipse, a minimum gap apart. */
function cluster(x: number, y: number, rx: number, ry: number, n: number, gap = 12): P[] {
  const out: P[] = [];
  for (let i = 0; i < n * 40 && out.length < n; i++) {
    const a = rand(0, 6.283), r = Math.sqrt(rand()), px = x + Math.cos(a) * r * rx, py = y + Math.sin(a) * r * ry;
    if (land(px, py) < 9 || wet(px, py) < 11 || out.some(([u, v]) => Math.hypot(u - px, (v - py) * 1.5) < gap)) continue;
    out.push([px, py]);
  }
  return out;
}
const beast = (theme: Theme, name: CreatureName, h: number, yaw: number) => sprite(build(theme, (b) => placeCreature(b, CREATURES[name](), 0, { fwd: 2 })), { h, yaw, inner: 0.5 });
// ---------------------------------------------------------------- flat trees and folk
type Kind = [F.Tree, ('green' | 'autumn' | 'deep')?];
function woods(mix: Kind[], spots: P[], h: number): void {
  for (const [x, y] of spots) {
    if (wet(x, y) < 10) continue;
    const s = Math.floor(hash(x, y) * 997), [kind, tone] = mix[Math.floor(hash(y, x * 3) * mix.length)]!;
    deco(y, (g) => F.tree(g, x, y, h * (0.72 + hash(y, x) * 0.56) * (kind === 'bush' ? 0.5 : kind === 'poplar' ? 1.2 : 1), kind, s, tone ?? 'green'));
  }
}
const COUNTRY: Kind[] = [['oak'], ['oak'], ['oak', 'autumn'], ['poplar'], ['birch'], ['apple'], ['bush'], ['fir', 'deep']];
function folks(spots: [number, number][], base: number, h = 15): void { spots.forEach(([x, y], i) => deco(y, (g) => F.person(g, x, y, base + i, h))); }

// ---------------------------------------------------------------- small painted things
const fence = (pts: P[]) => pts.slice(1).forEach((b, i) => {
  const a = pts[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
  deco(Math.max(a[1], b[1]), (g) => {
    for (const h of [3, 6]) line(g, [[a[0], a[1] - h], [b[0], b[1] - h]], '#8a6238', 1.2);
    for (let j = 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; line(g, [[x, y], [x, y - 8]], '#5e3f24', 1.8); }
  });
});
function garden(x: number, y: number, w: number, h: number): void {
  deco(y - h, (g) => {
    poly(g, [[x + 3, y - h], [x + w + 3, y - h], [x + w, y], [x, y]], '#8a6842');
    for (let r = 0; r < 3; r++) { const v = y - h + 3 + r * (h / 3); line(g, [[x + 3, v], [x + w, v]], '#6a4c2e', 1.4); for (let u = x + 4; u < x + w; u += 5) tuft(g, u + hash(u, r), v, r % 2 ? '#62802e' : '#8a9a3c'); }
  });
}
function lantern(g: G, x: number, y: number, r = 3, c = '#d84a34'): void {
  glow(g, x, y, r * 3.6, '#ffbe60', 0.5);
  ellipse(g, x, y, r, r * 1.18, c); ellipse(g, x - r * 0.3, y - r * 0.25, r * 0.35, r * 0.6, '#ffc06a');
  g.fillStyle = '#4a2c20'; g.fillRect(x - r * 0.5, y - r * 1.45, r, r * 0.45); g.fillRect(x - r * 0.5, y + r * 1.05, r, r * 0.4);
}
function lanternString(a: P, b: P, n: number, z: number): void {
  deco(z, (g) => {
    for (const p of [a, b]) line(g, [[p[0], p[1] + 18], [p[0], p[1] - 2]], '#5e3f2c', 2);
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9];
    line(g, [a, m, b], '#4a3428', 0.8);
    for (let i = 1; i <= n; i++) { const t = i / (n + 1); lantern(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 9 + 3, 2.4); }
  });
}
/** A plank jetty with posts and their reflections. */
function jetty(g: G, a: P, b: P, w = 9): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = (-dy / l) * w / 2, ny = (dx / l) * w / 2;
  for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) { const x = a[0] + (dx * i) / 4 + nx * e, y = a[1] + (dy * i) / 4 + ny * e; line(g, [[x, y], [x, y + 7]], '#4e3422', 2.6); line(g, [[x - 2, y + 10], [x + 2, y + 10]], 'rgba(230,240,230,0.55)', 1); }
  poly(g, [[a[0] + nx, a[1] + ny + 3], [b[0] + nx, b[1] + ny + 3], [b[0] - nx, b[1] - ny + 3], [a[0] - nx, a[1] - ny + 3]], '#6e482a');
  poly(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], '#b98a55');
  for (let i = 1; i < l / 6; i++) { const t = i / (l / 6); line(g, [[a[0] + dx * t + nx, a[1] + dy * t + ny], [a[0] + dx * t - nx, a[1] + dy * t - ny]], 'rgba(90,58,36,0.55)', 1); }
}
function wake(g: G, x: number, y: number, w: number): void {
  ellipse(g, x, y + 2, w * 0.55, w * 0.1, 'rgba(20,56,80,0.28)');
  for (let i = 0; i < 3; i++) line(g, [[x - w * (0.45 - i * 0.1), y + 5 + i * 4], [x + w * (0.4 - i * 0.12), y + 5 + i * 4]], `rgba(238,246,232,${0.65 - i * 0.18})`, 1.3);
}
function birds(g: G, x: number, y: number, n: number, color = '#4a3a50'): void {
  for (let i = 0; i < n; i++) { const bx = x + i * 14 + hash(i, x) * 9, by = y + (i % 2) * 8 + hash(x, i) * 6, s = 3 + hash(i, y) * 2; line(g, [[bx - s, by - 2], [bx - s * 0.4, by - 3], [bx, by], [bx + s * 0.4, by - 3], [bx + s, by - 2]], color, 1.2); }
}

// ---------------------------------------------------------------- the nine places
async function frost(g: G): Promise<void> {
  for (const [x, y, r] of [[34, 322, 8], [52, 350, 5], [204, 346, 6], [120, 318, 4], [250, 340, 3]] as const) shape(g, blobPts(x, y, r, r * 0.45, x, 0.3, 9), '#f4fbff');
  path(g, [[70, 296], [150, 292], [240, 300], [330, 282], [372, 266]], 4, '#c6d0e0');
  path(g, [[70, 402], [150, 414], [250, 404], [340, 404], [430, 372], [520, 360]], 4, '#c6d0e0');
  const bowed = (x: number, y: number, w: number, s: number) => { deco(y, (q) => longhouse(q, x, y, w, s)); if (s % 3 === 1) deco(y + 1, (q) => smoke(q, x + w * 0.08, y - w * 0.42, s)); };
  const hall = (x: number, y: number, k: number, kind: number, s: number) => deco(y, (q) => F.nordic(q, x, y, k, kind, s));
  // upper bank: a tight group and a lone turf house
  hall(58, 270, 0.9, 3, 1); bowed(108, 290, 84, 1); hall(160, 272, 0.85, 1, 2); hall(262, 284, 1, 2, 5); hall(306, 268, 0.8, 4, 0);
  // lower bank: the great hall with its neighbours round a yard
  hall(52, 388, 1, 2, 3); bowed(108, 408, 70, 2); hall(166, 384, 1.05, 3, 0); bowed(192, 408, 96, 4); hall(268, 392, 1.1, 1, 1); hall(318, 404, 0.9, 4, 2); bowed(372, 378, 60, 5); hall(446, 350, 1, 1, 3); bowed(552, 354, 56, 8); hall(466, 316, 0.7, 2, 4);
  woods([['fir', 'deep'], ['fir', 'deep'], ['fir'], ['pine', 'deep']], [...cluster(22, 262, 22, 20, 5, 9), ...cluster(212, 254, 14, 10, 3, 10), ...cluster(352, 260, 16, 14, 4, 10), ...cluster(560, 300, 50, 26, 15, 11), ...cluster(16, 400, 14, 18, 3, 9), ...cluster(234, 428, 22, 8, 4, 10), ...cluster(410, 336, 14, 12, 3, 9), [590, 340], [482, 390]], 32);
  for (const [x, y] of [[138, 424], [350, 366]] as const) deco(y, (q) => { // stockfish racks
    line(q, [[x - 14, y], [x - 9, y - 17], [x - 4, y]], '#6a4426', 1.8); line(q, [[x + 4, y], [x + 9, y - 17], [x + 14, y]], '#6a4426', 1.8); line(q, [[x - 11, y - 15], [x + 11, y - 15]], '#6a4426', 1.8);
    for (let i = -3; i <= 3; i++) ellipse(q, x + i * 2.8, y - 10, 1.2, 4, '#d9d2bc');
  });
  folks([[132, 294], [206, 296], [138, 402], [232, 414], [296, 408], [406, 376]], 7);
 
  deco(330, (q) => longship(q, 86, 338, 54, '#a83a30'));
  deco(352, (q) => longship(q, 224, 345, 44, '#3f5f86', -1));
  deco(322, (q) => longship(q, 308, 330, 34, '#a83a30', -1));
}

/** One terraced hill: level curved paddies, wide at the foot and narrowing uphill, each a water mirror held by a standing earth bank. */
function paddies(g: G, x: number, y: number, w: number, h: number): void {
  const n = 5, step = h / (n + 0.6);
  ellipse(g, x + 10, y + 6, w * 0.56, 13, 'rgba(52,40,58,0.24)');
  for (let i = 0; i < n; i++) {
    const k = 1 - i * 0.15, cx = x - i * w * 0.028 + (i % 2 ? 5 : -3), cy = y - i * step - 13, rx = (w / 2) * k, ry = step * 1.05 * (0.6 + k * 0.4);
    const top = blobPts(cx, cy, rx, ry, 21 + i * 4, 0.2, 18);
    const band = (dy: number, c: string) => shape(g, top.map(([u, v]): P => [u, v + dy]), c);
    band(11, '#6a4828'); band(8, '#8a6034'); band(3.5, '#a47a42'); band(0, '#b8bc52');
    const water = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); water.addColorStop(0, '#dcebe0'); water.addColorStop(0.5, '#6ea8aa'); water.addColorStop(1, '#3f7884');
    shape(g, top.map(([u, v]): P => [cx + (u - cx) * 0.9, cy - 1 + (v - cy) * 0.74]), water);
    // grass lip hanging over the bank, rice rows and a few long reflections
    for (let j = 0; j < 22 * k; j++) { const a = 0.25 + hash(i, j) * 2.6, u = cx + Math.cos(a) * rx * 0.95, v = cy + Math.sin(a) * ry * 0.95; line(g, [[u, v - 1], [u + (hash(j, i) - 0.5) * 3, v + 4]], '#8c9a3c', 1.3); }
    for (let j = 0; j < 36 * k; j++) { const u = cx + (hash(i + 2, j) - 0.5) * rx * 1.5, v = cy + (hash(j, i + 2) - 0.2) * ry * 0.6; line(g, [[u, v], [u + 0.6, v - 3.4]], i % 2 ? '#d0bc48' : '#4e7c2c', 1.3); }
    for (let j = 0; j < 3; j++) { const u = cx - rx * 0.6 + j * rx * 0.4, v = cy - ry * 0.45 + (j % 2) * 3; line(g, [[u, v], [u + rx * 0.26, v]], 'rgba(246,250,236,0.85)', 1.3); }
  }
}

async function lanternValley(g: G): Promise<void> {
  deco(431, () => {});
  paddies(g, 150, 556, 196, 112);
  woods([['pine', 'deep'], ['bush'], ['oak'], ['blossom']], cluster(122, 462, 42, 6, 8, 10), 22);
  deco(336, (q) => { for (const [x, y, r] of [[496, 330, 9], [516, 332, 10], [506, 322, 8], [524, 340, 6], [490, 340, 5]] as const) { stone(q, x, y, r, x, '#9a9698'); ellipse(q, x, y - r * 0.45, r * 0.7, r * 0.25, '#f6f8fc'); } });
  path(g, [[76, 610], [170, 622], [250, 642], [340, 618], [408, 578], [470, 562], [560, 577], [640, 565]], 6);
  path(g, [[250, 642], [238, 585], [278, 538], [300, 530]], 4); path(g, [[170, 622], [190, 700], [300, 722], [384, 694], [450, 674], [540, 668]], 4); path(g, [[470, 562], [496, 520], [518, 498]], 4);
  const house = (x: number, y: number, kind: number, s: number, k = 1) => deco(y, (q) => F.minka(q, x, y, k, kind, s));
  deco(530, (q) => F.pagoda(q, 302, 530, 1.05));
  house(240, 538, 4, 1); house(352, 540, 2, 2, 0.95); house(372, 516, 0, 3, 0.8);
  house(120, 604, 0, 0, 0.9); house(166, 594, 1, 4, 0.95); house(212, 610, 2, 5); house(196, 572, 3, 1, 0.8);
  house(128, 662, 4, 2, 0.95); house(96, 702, 0, 3, 0.85);
  house(268, 662, 1, 6, 1.05); house(316, 654, 2, 7, 0.9); house(232, 700, 0, 2, 0.95);
  house(474, 526, 4, 3, 0.9); house(520, 546, 0, 5, 0.85); house(556, 520, 1, 1, 0.9); house(586, 552, 2, 8, 0.8);
  house(462, 632, 2, 3, 0.95); house(508, 644, 4, 6, 0.9); house(558, 628, 3, 2, 0.9); house(578, 692, 1, 9, 0.95); house(530, 700, 0, 4, 0.9);
  for (const [x, y] of [[130, 722], [322, 706], [592, 662]] as const) garden(x, y, 28, 14);
  const bridge = (x: number, y: number, w: number) => deco(y + 4, (q) => {
    ellipse(q, x, y + 6, w * 0.6, 5, 'rgba(20,50,66,0.3)');
    q.beginPath(); q.moveTo(x - w, y + 1); q.quadraticCurveTo(x, y - w * 0.8, x + w, y - 3); q.lineTo(x + w, y + 5); q.lineTo(x + w * 0.56, y + 5); q.quadraticCurveTo(x, y - w * 0.45, x - w * 0.56, y + 7); q.lineTo(x - w, y + 7); q.closePath(); q.fillStyle = '#c8b498'; q.fill();
    line(q, [[x - w, y - 7], [x, y - w * 0.4 - 10], [x + w, y - 11]], '#a83828', 2.4);
    for (let i = 0; i <= 6; i++) { const t = i / 6, px = x - w + 2 * w * t, py = y + 1 - Math.sin(t * Math.PI) * w * 0.4 - t * 4; line(q, [[px, py], [px, py - 9]], '#a83828', 1.8); }
  });
  bridge(406, 578, 30); bridge(384, 694, 28);
  woods([['blossom']], [[232, 560], [262, 572], [356, 566], [386, 558], [98, 586], [68, 592], [338, 668], [364, 684], [448, 546], [436, 590], [530, 590], [600, 598], [164, 676], [294, 604], [520, 724], [488, 462], [316, 452], [352, 466]], 30);
  woods([['pine'], ['oak'], ['willow'], ['bush'], ['poplar']], [...cluster(70, 650, 24, 30, 6, 14), ...cluster(586, 744, 40, 22, 7, 13), ...cluster(186, 748, 80, 14, 9, 14), ...cluster(360, 440, 30, 16, 5, 12), ...cluster(560, 440, 46, 36, 12, 15), ...cluster(330, 732, 30, 10, 3, 14)], 28);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(216, 448, 30, 14, 4, 11), ...cluster(605, 396, 34, 24, 7, 12)], 30);
  lanternString([150, 612], [206, 620], 4, 630); lanternString([472, 570], [540, 574], 5, 590);
  deco(730, (q) => { for (const [x, y] of [[388, 608], [368, 640], [400, 668], [456, 726], [488, 784]] as const) { F.lamp(q, x, y, 2.4); line(q, [[x - 4, y + 7], [x + 4, y + 7]], 'rgba(255,190,110,0.6)', 1.2); } });
  folks([[228, 630], [280, 640], [330, 626], [462, 564], [520, 572], [172, 634], [480, 668], [300, 718], [262, 556]], 1);
  deco(642, (q) => { F.hen(q, 420, 640, '#f8f0d8'); F.hen(q, 410, 646, '#f4d878'); });
}

async function hearth(g: G): Promise<void> {
  const field = (x: number, y: number, w: number, h: number, sk: number, n: number) => {
    const at = (u: number, v: number): P => [x + u * w + v * sk + (vnoise(v * 3 + u * 2, x) - 0.5) * 12, y + v * h - u * sk * 0.25 + (vnoise(u * 4, y + v) - 0.5) * 9 - Math.sin(u * Math.PI) * 6];
    const run = (a: number, v0 = 0, v1 = 1): P[] => Array.from({ length: 9 }, (_, j) => at(a, v0 + (v1 - v0) * (j / 8)));
    poly(g, [...run(0).map(([u, v]): P => [u - 2, v + 3]), ...run(1).reverse().map(([u, v]): P => [u + 2, v + 3])], 'rgba(110,80,36,0.45)');
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, kind = (i + Math.floor(x)) % 5, c = ['#d9b24c', '#a0a04c', '#c69038', '#a2764a', '#e2c266'][kind]!;
      poly(g, [...run(a), ...run(b).reverse()], c);
      for (let r = 1; r < 3; r++) for (let q = 0; q < h / 5; q++) {
        const [u, v] = at(a + (r / 3) / n, (q + 0.3 + hash(q, i + r) * 0.5) / (h / 5));
        if (kind === 3) line(g, [[u - 1, v], [u + 2, v + 2]], 'rgba(90,56,28,0.6)', 1.6);
        else { line(g, [[u, v], [u - 1.6, v - 3.4]], 'rgba(124,92,28,0.65)', 1); line(g, [[u, v], [u + 1.6, v - 3.6]], 'rgba(255,232,150,0.8)', 1); }
      }
      line(g, run(a), 'rgba(116,100,40,0.55)', 1.3);
    }
  };
  field(668, 640, 118, 62, 20, 7); field(806, 676, 100, 54, -16, 6); field(1104, 428, 92, 50, 18, 6); field(700, 410, 90, 46, -12, 5); field(1110, 640, 96, 54, -20, 6);
  const hay = (x: number, y: number, r: number) => deco(y, (q) => {
    ellipse(q, x + r * 0.3, y, r * 1.2, r * 0.32, 'rgba(60,40,56,0.25)');
    q.beginPath(); q.moveTo(x - r, y); q.bezierCurveTo(x - r, y - r, x - r * 0.4, y - r * 1.6, x, y - r * 1.7); q.bezierCurveTo(x + r * 0.4, y - r * 1.6, x + r, y - r, x + r, y); q.quadraticCurveTo(x, y + r * 0.3, x - r, y); q.fillStyle = '#dcaa40'; q.fill();
    for (let i = -3; i <= 3; i++) line(q, [[x + i * r * 0.08, y - r * 1.55], [x + i * r * 0.28, y - r * 0.15]], i % 2 ? 'rgba(130,86,30,0.6)' : 'rgba(255,230,160,0.7)', 1);
  });
  for (const [x, y, r] of [[660, 708, 7], [674, 714, 6], [925, 690, 6], [1190, 448, 7], [1093, 452, 5], [800, 420, 6]] as const) hay(x, y, r);
  // the village green with its pond and well
  wash(g, 935, 568, 92, 38, '#8c9a48', 0.9, 11);
  path(g, [[640, 565], [720, 582], [815, 570], [855, 558], [900, 540], [970, 540], [1020, 565], [1110, 578], [1200, 552], [1300, 540]], 7);
  path(g, [[855, 558], [880, 590], [940, 602], [1000, 592], [1020, 565]], 6); path(g, [[940, 602], [915, 640], [911, 690], [902, 734], [888, 756]], 6); path(g, [[935, 540], [942, 508]], 6); path(g, [[815, 570], [800, 500], [830, 440], [880, 418]], 4); path(g, [[1110, 578], [1100, 620], [1070, 645]], 4);
  shape(g, blobPts(965, 574, 24, 10, 8, 0.25, 12), '#5a8a8a'); line(g, [[952, 573], [968, 573]], 'rgba(240,226,190,0.8)', 1.3);
  deco(572, (q) => { q.fillStyle = '#a89c8a'; q.fillRect(904, 562, 14, 10); line(q, [[906, 563], [906, 548]], '#6a4426', 1.8); line(q, [[916, 563], [916, 548]], '#6a4426', 1.8); poly(q, [[900, 550], [911, 540], [922, 550]], '#b8862e'); });
  deco(505, (q) => keep(q, 930, 505));
  // groups round the green and along the lanes: [x, y, size, kind]
  const cots: [number, number, number, number][] = [
    [842, 520, 1, 0], [812, 540, 0.9, 2], [866, 538, 0.85, 3], [774, 528, 1.05, 1],
    [1022, 528, 0.95, 2], [1062, 520, 0.85, 0], [1090, 544, 1, 1], [1046, 556, 0.9, 3],
    [852, 612, 1.05, 0], [884, 634, 0.95, 3], [820, 640, 0.9, 2], [1010, 618, 0.95, 1], [1052, 640, 1.05, 0], [1082, 614, 0.8, 3],
    [736, 476, 0.9, 1], [774, 458, 0.8, 0], [806, 474, 0.85, 3], [724, 610, 0.95, 2], [756, 594, 0.8, 3], [1140, 520, 0.9, 0], [1168, 540, 0.75, 3], [1035, 448, 0.85, 1], [1068, 462, 0.75, 0]];
  cots.forEach(([x, y, k, kind], n) => { deco(y, (q) => thatch(q, x, y, k * 1.15, kind, n * 7 % 11 + kind)); if (n % 4 === 1) deco(y + 1, (q) => smoke(q, x + 9, y - 42 * k, n)); });
  garden(740, 540, 26, 14); garden(1110, 590, 30, 16); garden(905, 652, 24, 16); garden(1085, 490, 24, 12);
  fence([[736, 546], [800, 552]]); fence([[1108, 594], [1150, 592]]);
  woods(COUNTRY, [...cluster(668, 488, 30, 46, 10, 13), ...cluster(1180, 494, 28, 34, 7, 13), ...cluster(962, 420, 78, 16, 13, 13), [720, 560], [890, 480], [985, 488], [1002, 465], [1128, 570], [790, 645], [690, 596], [875, 452]], 32);
  fence([[920, 668], [990, 658], [1045, 696], [1012, 732], [925, 724], [920, 668]]);
  ([[945, 686], [972, 678], [1008, 698], [958, 712], [992, 718], [935, 706], [995, 688], [1022, 706]] as const).forEach(([x, y], i) => deco(y, (q) => F.sheep(q, x, y, i + 1, i % 4 === 3 ? 0.7 : 1)));
  fence([[668, 634], [786, 624]]); fence([[1102, 420], [1198, 414]]);
  folks([[900, 562], [978, 558], [800, 568], [1062, 576], [745, 668], [840, 700], [930, 612], [890, 580], [1020, 662]], 0);
  deco(570, (q) => { F.hen(q, 850, 566); F.hen(q, 862, 572, '#b06838', -1); F.hen(q, 956, 550, '#e8c070', -1); });
}

async function oasis(g: G): Promise<void> {
  // dunes: long crescent ridges, lit one side, shaded the other
  const dune = (x: number, y: number, w: number, h: number) => {
    h *= 0.8;
    const top = y - h, lit = g.createLinearGradient(0, top, 0, y + h * 0.5);
    lit.addColorStop(0, '#fbdc9c'); lit.addColorStop(0.45, 'rgba(250,222,160,0.8)'); lit.addColorStop(0.82, 'rgba(246,214,148,0)');
    g.beginPath(); g.moveTo(x - w * 0.6, y + h * 0.1); g.bezierCurveTo(x - w * 0.25, y, x - w * 0.15, top, x + w * 0.08, top); g.bezierCurveTo(x + w * 0.22, top + h * 0.4, x + w * 0.35, y, x + w * 0.6, y + h * 0.1); g.quadraticCurveTo(x, y + h * 0.7, x - w * 0.6, y + h * 0.1); g.fillStyle = lit; g.fill();
    const sh = g.createLinearGradient(0, top, 0, y + h * 0.5); sh.addColorStop(0, 'rgba(196,134,72,0.9)'); sh.addColorStop(0.82, 'rgba(214,160,90,0)');
    g.beginPath(); g.moveTo(x + w * 0.08, top); g.bezierCurveTo(x - w * 0.02, top + h * 0.6, x + w * 0.16, y, x + w * 0.1, y + h * 0.45); g.quadraticCurveTo(x + w * 0.4, y + h * 0.4, x + w * 0.6, y + h * 0.1); g.bezierCurveTo(x + w * 0.35, y, x + w * 0.22, top + h * 0.4, x + w * 0.08, top); g.fillStyle = sh; g.fill();
    line(g, [[x - w * 0.3, y - h * 0.3], [x - w * 0.12, y - h * 0.84], [x + w * 0.08, top]], rgba('#a86c34', 0.7), 1.5);
    for (let i = 1; i < 4; i++) line(g, [[x - w * 0.36, y - h * 0.05 * i + 5], [x - w * 0.2, y - h * 0.16 * i], [x - w * 0.05, y - h * 0.11 * i]], 'rgba(184,122,62,0.45)', 1.2);
  };

  dune(1385, 418, 190, 26); dune(1540, 436, 160, 22); dune(1800, 440, 190, 36); dune(1835, 600, 130, 34); dune(1320, 690, 170, 28); dune(1792, 510, 120, 24);
  path(g, [[1200, 552], [1300, 540], [1380, 560], [1450, 585], [1560, 590], [1670, 575], [1750, 590], [1850, 560]], 6, '#f4dca6');
  path(g, [[1450, 585], [1420, 520], [1470, 470], [1560, 468], [1660, 480], [1700, 530], [1670, 575]], 4, '#f4dca6');
  g.save(); g.translate(1562, 530); g.scale(1, 0.52); glow(g, 0, 0, 150, '#7c943c', 0.9); g.restore();
  for (let i = 0; i < 260; i++) { const a = hash(i, 41) * 6.283, r = 0.55 + hash(41, i) * 0.55; tuft(g, 1562 + Math.cos(a) * r * 112, 533 + Math.sin(a) * r * 56, i % 3 ? 'rgba(96,120,48,0.75)' : 'rgba(170,168,72,0.8)'); }
  const pool = blobPts(1562, 530, 80, 34, 5, 0.26, 18);
  shape(g, blobPts(1562, 531, 89, 41, 5, 0.26, 18), '#c8a468');
  const gr = g.createRadialGradient(1550, 526, 8, 1562, 530, 82); gr.addColorStop(0, '#1d8c96'); gr.addColorStop(0.7, '#3fb0a8'); gr.addColorStop(1, '#a4dcc0');
  shape(g, pool, gr);
  for (let i = 0; i < 12; i++) { const x = 1505 + hash(i, 40) * 105, y = 514 + hash(40, i) * 32; line(g, [[x, y], [x + 8, y]], i % 3 ? 'rgba(235,250,240,0.75)' : 'rgba(250,208,140,0.8)', 1.2); }
  const mud: [number, number, number, number][] = [
    [1386, 486, 1, 1], [1418, 498, 0.9, 0], [1372, 512, 0.95, 4], [1446, 470, 0.85, 2],
    [1520, 462, 0.9, 4], [1568, 452, 0.85, 3], [1612, 464, 0.95, 0], [1586, 476, 0.75, 2],
    [1682, 490, 1, 2], [1720, 504, 1, 1], [1758, 522, 0.85, 0], [1696, 530, 0.8, 0],
    [1394, 582, 0.9, 3], [1378, 610, 1, 0], [1440, 640, 0.95, 4], [1498, 626, 0.8, 2],
    [1634, 634, 1, 1], [1674, 650, 0.9, 0], [1602, 656, 0.85, 4], [1760, 626, 0.9, 3], [1800, 638, 0.8, 0]];
  mud.forEach(([x, y, k, kind], n) => deco(y, (q) => adobe(q, x, y, k * 1.12, kind, n * 3 % 13)));
  const palm = treeSet(oasisTheme, 'round', 42, [1, 2, 3, 4], [0.1, 2.4]);
  grove(palm, [[1474, 512], [1488, 496], [1540, 494], [1636, 506], [1652, 532], [1470, 552], [1500, 566], [1622, 564], [1650, 558], [1354, 560], [1800, 520], [1404, 456], [1732, 468], [1600, 572], [1535, 574], [1724, 640], [1466, 644], [1344, 500], [1780, 566]]);
  ([[1478, 664, 1, 1.1], [1516, 668, 1, 1.04], [1552, 664, 1, 0.96]] as const).forEach(([x, y, f, k], i) => deco(y, (q) => F.camel(q, x, y, f, k, i < 3)));
  folks([[1456, 668], [1412, 556], [1455, 590], [1660, 590], [1546, 476], [1650, 662], [1704, 550], [1430, 516]], 5);
  deco(585, (q) => {
    for (const [x, y, c] of [[1696, 588, '#b8503c'], [1346, 540, '#3f7890'], [1735, 556, '#cc8a2c']] as const) {
      for (const dx of [-11, 11]) line(q, [[x + dx, y], [x + dx, y - 14]], '#7a5330', 1.6);
      for (let i = 0; i < 5; i++) poly(q, [[x - 14 + i * 6, y - 19], [x - 8 + i * 6, y - 19], [x - 7 + i * 6, y - 12], [x - 13 + i * 6, y - 12]], i % 2 ? '#f8e8c8' : c);
      for (let i = 0; i < 4; i++) ellipse(q, x - 8 + i * 5.4, y - 3, 2.8, 2.8, ['#b8703c', '#8c4228', '#c89840'][i % 3]!);
    }
  });
}

async function bay(g: G): Promise<void> {
  // quay: a low stone wall with courses, following the shore
  const quay = spline([[296, 1040], [292, 940], [345, 866], [455, 854], [524, 900], [532, 940]], 20);
  for (let i = 0; i < quay.length - 1; i++) {
    const [ax, ay] = quay[i]!, [bx, by] = quay[i + 1]!;
    if (ax > 428 && ax < 488 && ay < 892) continue;
    poly(g, [[ax, ay - 4], [bx + 0.6, by - 4], [bx + 0.6, by + 6], [ax, ay + 6]], (i >> 2) % 2 ? '#a8987e' : '#96866e');
    poly(g, [[ax, ay - 6], [bx + 0.8, by - 6], [bx + 0.8, by - 2], [ax, ay - 2]], (i >> 3) % 2 ? '#dccaa4' : '#d0bc94');
  }
  path(g, [[82, 884], [150, 868], [215, 888], [268, 908], [286, 955], [280, 1028]], 7);
  path(g, [[215, 888], [250, 850], [330, 846], [420, 822], [466, 808]], 6);
  path(g, [[500, 806], [532, 828], [566, 884], [568, 950]], 6); path(g, [[500, 806], [560, 796], [640, 795]], 5);
  path(g, [[268, 908], [190, 950], [110, 958]], 5); path(g, [[284, 968], [200, 1014], [100, 1010]], 5);
  deco(826, (q) => { // the one bridge: the lane runs over it above the river mouth
    ellipse(q, 484, 814, 30, 6, 'rgba(20,50,66,0.35)');
    q.beginPath(); q.moveTo(450, 806); q.quadraticCurveTo(483, 788, 516, 803); q.lineTo(516, 815); q.lineTo(504, 815); q.quadraticCurveTo(483, 796, 462, 817); q.lineTo(450, 817); q.closePath(); q.fillStyle = '#c0ac90'; q.fill();
    line(q, [[450, 806], [483, 793], [516, 803]], '#e2cda4', 6);
    line(q, [[450, 798], [483, 785], [516, 795]], '#7a4a2c', 2); for (const [u, v] of [[450, 806], [466, 799], [483, 796], [500, 798], [516, 803]] as const) line(q, [[u, v], [u, v - 9]], '#7a4a2c', 1.6);
  });
  const home = (x: number, y: number, kind: number, s: number, k = 1) => deco(y, (q) => F.cottage(q, x, y, k, kind, s));
  // the quay street: joined, stepping, every front different
  home(252, 836, 2, 1, 0.95); home(281, 842, 0, 2); home(315, 834, 3, 0); home(344, 836, 5, 5, 0.9); home(375, 824, 1, 4, 0.9); home(403, 812, 2, 7, 0.85);
  home(534, 862, 0, 6, 0.9); home(520, 834, 4, 3, 0.8);
  // two lanes of houses behind, in loose groups
  home(108, 866, 1, 8); home(146, 848, 2, 3, 0.9); home(172, 870, 5, 9); home(198, 850, 4, 6, 0.85);
  home(104, 940, 5, 4, 1.05); home(134, 928, 0, 7); home(174, 946, 3, 2); home(214, 932, 1, 5, 0.9); home(246, 942, 2, 0, 0.9);
  home(96, 996, 4, 1); home(140, 1004, 1, 9, 1.05); home(176, 994, 0, 3); home(212, 1016, 5, 8, 0.9); home(246, 1000, 3, 4, 0.9);
  for (const [x, y] of [[258, 862], [344, 860], [120, 1030]] as const) garden(x, y, 20, 10);
  jetty(g, [296, 950], [364, 958]); jetty(g, [298, 1004], [348, 1014]); jetty(g, [392, 866], [394, 908]);
  deco(968, (q) => F.lighthouse(q, 572, 962));
  deco(969, (q) => { for (let i = 0; i < 11; i++) stone(q, 552 + i * 4 + hash(i, 2) * 5, 969 + hash(2, i) * 8, 3 + hash(i, i) * 4, i + 3, '#93897c'); });
  for (const [x, y, w, f, hull, sail] of [[392, 940, 34, 1, '#b84a3a', '#f8eeda'], [462, 990, 50, -1, '#3f6f98', '#f2d8a0'], [384, 1046, 36, 1, '#d9a43c', '#e8886a']] as const) deco(y, (q) => F.boat(q, x, y, w, hull, sail, f));
  woods(COUNTRY, [...cluster(68, 940, 12, 30, 4, 12), ...cluster(520, 776, 60, 8, 8, 13), ...cluster(150, 812, 80, 16, 10, 13), [152, 968], [66, 1030], [252, 1036], [600, 862], [612, 888], [590, 1010], [602, 1030], [62, 870]], 28);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(70, 778, 40, 26, 8, 11), ...cluster(615, 800, 40, 20, 6, 11)], 30);
  folks([[238, 886], [276, 920], [340, 958], [150, 972], [310, 854], [196, 874], [394, 884], [552, 900], [160, 1018]], 2);
}

// ---------------------------------------------------------------- Kelp Hollow: a reef town under clear water
function frond(g: G, x: number, y: number, h: number, s: number, color: string): void {
  const stem: P[] = Array.from({ length: 6 }, (_, i): P => [x + Math.sin(i * 1.25 + s) * 6 * (i / 5), y - (h * i) / 5]);
  line(g, stem, color, 2.2);
  for (let i = 1; i < 6; i++) for (const d of [-1, 1]) { const [u, v] = stem[i]!; ellipse(g, u + d * 4.5, v + (d > 0 ? 3 : 0), 6 - i * 0.4, 2.2, color, d * -0.7); }
}
function coral(g: G, x: number, y: number, s: number, r = 9): void {
  const c = ['#d9705a', '#c85c86', '#dca448', '#8a6cb0', '#44a492', '#e89068'][s % 6]!;
  if (s % 3 === 0) { for (let i = -2; i <= 2; i++) { line(g, [[x, y], [x + i * r * 0.3, y - r * 0.7], [x + i * r * 0.45, y - r * (1.3 - Math.abs(i) * 0.15)]], c, 2.6); ellipse(g, x + i * r * 0.45, y - r * (1.3 - Math.abs(i) * 0.15), 2, 2, '#f4d8b0'); } }
  else if (s % 3 === 1) { g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0); g.fillStyle = c; g.fill(); for (let i = 0; i < 4; i++) line(g, [[x - r * 0.7 + i * r * 0.45, y - 1], [x - r * 0.5 + i * r * 0.4, y - r * 0.6]], 'rgba(255,230,200,0.5)', 1.2); }
  else { for (let i = -3; i <= 3; i++) line(g, [[x, y], [x + i * r * 0.28, y - r * (1.2 - Math.abs(i) * 0.12)]], c, 2); g.beginPath(); g.arc(x, y - r * 0.2, r * 0.7, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = c; g.lineWidth = 1.4; g.stroke(); }
}
function ledge(g: G, x: number, y: number, w: number, d: number, s: number): void {
  const top = y - 2;
  ellipse(g, x + 6, y + d, w * 0.55, d * 0.4, 'rgba(6,28,48,0.35)');
  const rock: P[] = [[x - w / 2, top], [x + w / 2, top], [x + w * 0.46, y + d * 0.45], [x + w * 0.3, y + d * 0.6], [x + w * 0.2, y + d], [x - w * 0.02, y + d * 0.74], [x - w * 0.22, y + d * 0.95], [x - w * 0.34, y + d * 0.55], [x - w * 0.47, y + d * 0.4]];
  paintPoly(g, rock, '#54706c', s, 14, 0.15);
  poly(g, [[x + w * 0.1, top], [x + w / 2, top], [x + w * 0.46, y + d * 0.45], [x + w * 0.3, y + d * 0.6], [x + w * 0.2, y + d]], 'rgba(10,30,52,0.35)');
  shape(g, blobPts(x, top, w * 0.52, 8, s, 0.2, 14), '#86a084'); shape(g, blobPts(x - 3, top - 2, w * 0.42, 5, s + 1, 0.2, 12), '#b4bc94');
  const gx = x + (s % 2 ? 1 : -1) * w * 0.28;
  for (let i = 0; i < 5; i++) coral(g, gx + (i - 2) * 8, y + 8 + (i % 2) * 7, s + i * 2 + (i >> 2), 7 + hash(i, s) * 6);
}
const diver = (g: G, x: number, y: number, c: string, k = 1) => { ellipse(g, x, y - 5 * k, 2.6 * k, 4.4 * k, c); ellipse(g, x, y - 11.6 * k, 2.6 * k, 2.6 * k, '#f2c8a0'); ellipse(g, x - 0.6, y - 13 * k, 2.8 * k, 1.8 * k, '#5a3426'); };
/** A glass habitat: `path` outlines the hull; rooms, furniture and people are drawn inside, then the glass shine over them. */
function habitat(g: G, x: number, y: number, w: number, h: number, kind: 'dome' | 'capsule' | 'pod' | 'tower' | 'stack', s: number): void {
  const hull = () => {
    g.beginPath();
    if (kind === 'dome' || kind === 'pod') g.ellipse(x, y, w / 2, h, 0, Math.PI, 0);
    else if (kind === 'capsule') g.roundRect(x - w / 2, y - h, w, h, h / 2);
    else if (kind === 'tower') g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 5, 5]);
    else { g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w / 2, y - h * 0.42, x - w * 0.36, y - h * 0.54, x - w * 0.24, y - h * 0.57); g.bezierCurveTo(x - w * 0.34, y - h * 1.13, x + w * 0.34, y - h * 1.13, x + w * 0.24, y - h * 0.57); g.bezierCurveTo(x + w * 0.36, y - h * 0.54, x + w / 2, y - h * 0.42, x + w / 2, y); }
    g.closePath();
  };
  glow(g, x, y - h / 2, Math.max(w, h) * 0.95, '#ffe2a0', 0.32);
  g.save(); hull(); g.clip();
  const back = g.createLinearGradient(0, y - h, 0, y); back.addColorStop(0, '#fbe3ac'); back.addColorStop(1, '#d99a62');
  g.fillStyle = back; g.fillRect(x - w / 2, y - h - 2, w, h + 4);
  const floors = kind === 'tower' ? 3 : kind === 'dome' || kind === 'stack' ? 2 : 1;
  for (let f = 0; f < floors; f++) {
    const fy = y - (h / floors) * f - 2;
    g.fillStyle = '#7a4a36'; g.fillRect(x - w / 2, fy, w, 3);
    for (let i = 0, u = x - w / 2 + 8; u < x + w / 2 - 6; i++, u += 14) {
      const what = Math.floor(hash(i + f * 7, s) * 6);
      if (what === 0) { g.fillStyle = '#8a5434'; g.fillRect(u - 5, fy - 7, 10, 2); g.fillRect(u - 4, fy - 5, 1.6, 5); g.fillRect(u + 2.4, fy - 5, 1.6, 5); ellipse(g, u, fy - 9, 2, 2, '#f4f0e0'); }
      else if (what === 1) { g.fillStyle = '#a85a40'; g.fillRect(u - 2, fy - 4, 5, 4); for (let j = -1; j <= 1; j++) ellipse(g, u + j * 3, fy - 8 + Math.abs(j) * 2, 2.4, 3.6, '#5f8a48', j * 0.5); }
      else if (what === 2) { g.fillStyle = '#4f8fa0'; g.fillRect(u - 6, fy - 5, 12, 5); g.fillStyle = '#f4ecd8'; g.fillRect(u - 6, fy - 8, 4, 3); }
      else if (what === 3) { g.fillStyle = '#6a3f2c'; g.fillRect(u - 4, fy - 14, 8, 14); for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { g.fillStyle = ['#d9a43a', '#b8503c', '#4f8fa0'][(j + k) % 3]!; g.fillRect(u - 3 + k * 2.2, fy - 13 + j * 4.4, 1.6, 3.2); } }
      else diver(g, u, fy, ['#b8503c', '#3f7890', '#5f8a48', '#8a6cb0'][(i + s) % 4]!);
      if (i % 2 === 0) { line(g, [[u + 5, fy - h / floors + 3], [u + 5, fy - h / floors + 7]], '#6a3f2c', 0.8); glow(g, u + 5, fy - h / floors + 9, 8, '#fff2b0', 0.9); }
    }
  }
  const tint = g.createLinearGradient(x - w / 2, y - h, x + w / 2, y); tint.addColorStop(0, 'rgba(190,240,240,0.05)'); tint.addColorStop(1, 'rgba(30,120,150,0.42)'); g.fillStyle = tint; g.fillRect(x - w / 2, y - h - 2, w, h + 4);
  g.restore();
  hull(); g.strokeStyle = '#d6f4ee'; g.lineWidth = 2.4; g.stroke();
  // frame ribs and shine
  if (kind === 'capsule') for (const u of [-0.22, 0.2]) line(g, [[x + w * u, y - h + 1], [x + w * u, y - 1]], '#c4e8e2', 2);
  if (kind === 'dome') { g.beginPath(); g.ellipse(x, y, w * 0.2, h, 0, Math.PI, 0); g.strokeStyle = 'rgba(214,244,238,0.55)'; g.lineWidth = 1.2; g.stroke(); }
  line(g, [[x - w * 0.4, y - h * 0.4], [x - w * 0.32, y - h * 0.7], [x - w * 0.14, y - h * 0.9]], 'rgba(255,255,255,0.95)', 2.6);
  ellipse(g, x + w * 0.3, y - h * 0.72, 2, 2, '#ffffff');
  g.fillStyle = '#c87a58'; g.beginPath(); g.roundRect(x - w * 0.53, y - 2, w * 1.06, 7, 3); g.fill(); g.fillStyle = 'rgba(255,230,200,0.6)'; g.fillRect(x - w * 0.5, y - 1, w, 1.6);
}
function tube(g: G, a: P, c: P, b: P): void {
  const draw = (color: string, lw: number) => { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'butt'; g.stroke(); };
  draw('#1e4c5e', 10); draw('#6fb4b4', 7.5); draw('rgba(250,224,160,0.85)', 3);
  const at = (t: number): P => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]];
  for (const t of [0.12, 0.5, 0.88]) { const p = at(t), q = at(t + 0.02); ellipse(g, p[0], p[1], 1.8, 5.8, '#d6f4ee', Math.atan2(q[1] - p[1], q[0] - p[0])); }
}

async function kelp(g: G): Promise<void> {
  // clear water: the shelf shades from sand to deep teal, always inside the shore
  const sea: P[] = [[1190, 1100], [1176, 990], [1166, 900], [1124, 828], [1064, 792], [955, 778], [854, 790], [778, 828], [732, 894], [726, 985], [692, 1100]];
  const gr = g.createLinearGradient(0, 778, 0, 1080);
  gr.addColorStop(0, 'rgba(120,184,160,0.75)'); gr.addColorStop(0.25, '#3f8e92'); gr.addColorStop(0.65, '#245f7a'); gr.addColorStop(1, '#173f60');
  g.save(); g.filter = 'blur(5px)'; shape(g, sea, gr); g.restore();
  for (let i = 0; i < 4; i++) poly(g, [[800 + i * 92, 782], [826 + i * 92, 782], [790 + i * 96, 1080], [735 + i * 96, 1080]], 'rgba(200,244,226,0.08)');
  for (const [x, y, w, d, s] of [[752, 862, 72, 40, 2], [1150, 884, 66, 50, 3], [736, 1020, 90, 60, 4], [1160, 1020, 92, 60, 5]] as const) ledge(g, x, y, w, d, s);
  for (const [x, y, h] of [[745, 900, 90], [760, 870, 66], [726, 1010, 120], [748, 1035, 94], [1162, 920, 96], [1146, 880, 70], [1175, 1040, 130], [1132, 1050, 80], [905, 830, 46], [1008, 822, 52], [968, 1060, 90], [950, 1070, 62]] as const) frond(g, x, y, h, x, x % 3 ? '#4f7c3c' : '#7a8434');
  for (let i = 0; i < 46; i++) { const side = i % 3, x = side === 0 ? 722 + hash(i, 61) * 70 : side === 1 ? 1112 + hash(i, 61) * 66 : 790 + hash(i, 61) * 330, y = side === 2 ? (i % 2 ? 1085 : 958) + hash(61, i) * 16 : 862 + hash(61, i) * 210; if (land(x, y - 40) < -6) frond(g, x, y, 30 + hash(i, 62) * (side === 2 ? 40 : 76), i, ['#3f6c40', '#567a38', '#70782e', '#2f5c4c'][i % 4]!); }
  for (const [x, y, w] of [[895, 838, 34], [1022, 846, 36], [812, 930, 60], [1090, 936, 46], [948, 970, 74], [852, 1012, 56], [1064, 1004, 50]] as const) {
    const gr2 = g.createLinearGradient(0, y, 0, 1080); gr2.addColorStop(0, '#426068'); gr2.addColorStop(1, 'rgba(30,62,86,0.25)');
    shape(g, [[x - w * 0.4, y], [x + w * 0.4, y], [x + w * 0.3, (y + 1080) / 2], [x + w * 0.62, 1100], [x - w * 0.62, 1100], [x - w * 0.28, (y + 1080) / 2 + 9]], gr2);
  }
  ledge(g, 895, 822, 74, 24, 6); ledge(g, 1022, 828, 84, 26, 7); ledge(g, 812, 898, 140, 46, 8); ledge(g, 1090, 902, 108, 50, 9); ledge(g, 948, 938, 160, 46, 10); ledge(g, 852, 988, 140, 40, 11); ledge(g, 1064, 978, 120, 44, 12);
  tube(g, [826, 886], [850, 948], [900, 922]); tube(g, [914, 808], [952, 790], [992, 814]); tube(g, [994, 918], [1036, 912], [1070, 884]); tube(g, [990, 934], [996, 958], [1034, 956]);
  habitat(g, 895, 814, 46, 30, 'pod', 1); habitat(g, 1020, 820, 62, 36, 'dome', 2);
  habitat(g, 806, 888, 104, 42, 'capsule', 3); habitat(g, 1090, 892, 44, 78, 'tower', 4);
  habitat(g, 946, 928, 108, 90, 'stack', 5); habitat(g, 856, 978, 92, 34, 'capsule', 6); habitat(g, 1064, 968, 72, 42, 'dome', 7);
  for (const [x, y, s] of [[760, 940, 0], [782, 960, 1], [920, 1000, 2], [990, 1010, 3], [1130, 960, 4], [1000, 880, 5], [868, 866, 1], [760, 1064, 0], [1110, 1064, 2], [830, 1052, 4], [1010, 1052, 5]] as const) coral(g, x, y, s, 12);
  for (const [x, y] of [[772, 1046], [930, 1052], [1126, 1036], [950, 1068]] as const) for (let i = 0; i < 6; i++) coral(g, x + (i - 3) * 11, y + (i % 2) * 6, i + Math.floor(x), 9 + hash(i, x) * 9);
  // the little yellow sub
  const sx = 772, sy = 968;
  glow(g, sx + 40, sy, 30, '#fff2b0', 0.5);
  ellipse(g, sx, sy, 26, 14, '#dca838'); ellipse(g, sx - 3, sy - 4, 20, 7, '#f0c858'); g.fillStyle = '#c89030'; g.fillRect(sx - 8, sy - 20, 14, 9); line(g, [[sx + 1, sy - 20], [sx + 1, sy - 27], [sx + 7, sy - 27]], '#8a5c20', 2);
  poly(g, [[sx - 24, sy], [sx - 35, sy - 9], [sx - 35, sy + 9]], '#b8702c'); for (const dx of [-9, 4, 16]) { ellipse(g, sx + dx, sy, 4.6, 4.6, '#7a5020'); ellipse(g, sx + dx, sy, 3.2, 3.2, '#bce8ec'); }
  for (const [fx, fy, d, n] of [[782, 832, 0, 5], [1118, 950, 1, 6], [1000, 866, 1, 4], [890, 954, 0, 4], [1040, 1040, 1, 5], [870, 1040, 0, 3]] as const) for (let i = 0; i < n; i++) F.fish(g, fx + i * 11 * (d ? 1 : -1) + hash(i, fx) * 8, fy + (hash(fy, i) - 0.5) * 16, 0.75 + hash(fy, i) * 0.55, d ? -1 : 1, ['#f09a48', '#f2c850', '#e87860'][(fx + fy) % 3]!);
  F.turtle(g, 962, 1032);
  for (let i = 0; i < 40; i++) { const x = 730 + hash(i, 60) * 430, y = 800 + hash(60, i) * 270, r = 1 + hash(i, i) * 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = 'rgba(225,250,245,0.7)'; g.lineWidth = 0.8; g.stroke(); }
  // the surface: thin broken ripples over everything
  for (let i = 0; i < 46; i++) { const x = 748 + hash(i, 51) * 396, y = 790 + hash(51, i) ** 1.6 * 200, l = 5 + hash(i, 52) * 14; line(g, [[x - l, y], [x, y - 2], [x + l, y]], 'rgba(214,248,232,0.3)', 1.3); }
  woods(COUNTRY, [[726, 812], [748, 824], [1148, 786], [1176, 806], [704, 850]], 26);
}

// ---------------------------------------------------------------- Wildwood: a deep wood
function fern(g: G, x: number, y: number, r: number, c = '#6c8a3a'): void {
  for (let i = -3; i <= 3; i++) { const ex = x + i * r * 0.36, ey = y - r * (1 - Math.abs(i) * 0.17); line(g, [[x, y], [x + i * r * 0.16, y - r * 0.75], [ex, ey]], c, 1.4); for (let t = 0.35; t < 1; t += 0.2) ellipse(g, x + (ex - x) * t, y + (ey - y) * t - 2, 3 * (1.1 - t), 1.4, c, i * 0.4); }
}
const WOOD: Kind[] = [['oak', 'deep'], ['fir', 'deep'], ['fir', 'deep'], ['pine', 'deep'], ['birch'], ['poplar', 'deep'], ['oak', 'autumn'], ['oak'], ['willow', 'deep']];
async function wild(g: G): Promise<void> {
  {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d')!;
    q.filter = 'blur(14px)'; shape(q, [[1250, 815], [1320, 758], [1440, 736], [1570, 726], [1700, 732], [1815, 712], [1868, 810], [1852, 990], [1760, 1030], [1560, 1018], [1420, 1036], [1320, 1010], [1256, 950], [1234, 870]], 'rgba(48,70,36,0.8)'); q.filter = 'none';
    const m = document.createElement('canvas'); m.width = W; m.height = H; const mq = m.getContext('2d')!, img = mq.createImageData(W, H), rf = riverField();
    for (let i = 0; i < W * H; i++) img.data[i * 4 + 3] = 255 * smooth(3, -2, rf[i]!);
    mq.putImageData(img, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(m, 0, 0); g.drawImage(c, 0, 0);
  }
  // the floor of the glade: broken patches of low sun between trunk shadows, no flat oval
  for (let i = 0; i < 260; i++) { const a = hash(i, 81) * 6.283, r = Math.sqrt(hash(81, i)), x = 1496 + Math.cos(a) * r * 170, y = 948 + Math.sin(a) * r * 82; glow(g, x, y, 8 + hash(i, 82) * 18, ['#a89a3c', '#c4ac48', '#ecd066', '#7c8a3a'][i % 4]!, 0.5 * (1.1 - r)); }
  for (let i = 0; i < 260; i++) { const a = hash(i, 84) * 6.283, r = Math.sqrt(hash(84, i)), x = 1496 + Math.cos(a) * r * 180, y = 946 + Math.sin(a) * r * 90; tuft(g, x, y, i % 3 ? 'rgba(206,196,96,0.7)' : 'rgba(62,86,36,0.7)'); }
  for (const [x, y, r] of [[1772, 790, 9], [1786, 796, 7], [1762, 782, 6], [1652, 852, 5], [1676, 926, 6], [1630, 978, 5], [1658, 1012, 7]] as const) stone(g, x, y, r, x, '#8c887a');
  const trunk = (x: number, y: number, h: number, w: number) => deco(y - 1, (q) => { paintPoly(q, [[x - w, y], [x - w * 0.45, y - h * 0.25], [x - w * 0.34, y - h], [x + w * 0.34, y - h], [x + w * 0.45, y - h * 0.25], [x + w, y]], '#4e3a28', x, 6, 1.6); });
  const clearing = (x: number, y: number) => Math.hypot((x - 1496) / 186, (y - 946) / 96) > 1 && Math.hypot((x - 1692) / 58, (y - 912) / 40) > 1 && Math.abs(x - (1650 - (y - 920) * 0.1)) > 30;
  const far = [...cluster(1562, 756, 300, 28, 80, 13), ...cluster(1560, 786, 320, 34, 60, 17)];
  woods(WOOD, far.filter(([x, y]) => clearing(x, y)), 46);
  woods(WOOD, [...cluster(1390, 838, 160, 44, 26, 19), ...cluster(1790, 872, 90, 120, 24, 17), ...cluster(1286, 936, 68, 90, 16, 17), ...cluster(1600, 822, 140, 40, 18, 17), ...cluster(1590, 1040, 310, 26, 26, 23)].filter(([x, y]) => clearing(x, y)), 54);
  woods([['bush', 'deep'], ['bush'], ['bush', 'autumn']], cluster(1550, 884, 330, 165, 70, 18).filter(([x, y]) => clearing(x, y)), 36);
  for (const [x, y, h, s] of [[1346, 954, 138, 0], [1772, 996, 122, 2], [1566, 872, 104, 4]] as const) deco(y, (q) => F.tree(q, x, y, h, 'oak', s, 'deep'));
  put(beast(wildwoodTheme, 'stag', 62, 1.1), 1466, 918); put(beast(wildwoodTheme, 'fawn', 29, 1.3), 1502, 932);
  put(beast(wildwoodTheme, 'deer', 45, -1.1), 1588, 912);
  put(beast(wildwoodTheme, 'bear', 54, 0.8), 1410, 990);
  put(beast(wildwoodTheme, 'fox', 32, -1), 1554, 988);
  put(beast(wildwoodTheme, 'rabbit', 19, 0.8), 1500, 978); put(beast(wildwoodTheme, 'rabbit', 16, -0.6), 1516, 984);
  put(beast(wildwoodTheme, 'owl', 24, 0.2), 1696, 898); trunk(1696, 916, 20, 8);
  put(beast(wildwoodTheme, 'badger', 16, 1.1), 1697, 942); put(beast(wildwoodTheme, 'otter', 13, -1.2), 1634, 960, { shadow: 0 });
  put(beast(wildwoodTheme, 'hedgehog', 10, 0.8), 1462, 966); put(beast(wildwoodTheme, 'squirrel', 15, -0.7), 1310, 970); put(beast(wildwoodTheme, 'boar', 22, -1), 1716, 1024);
  deco(948, (q) => { ellipse(q, 1549, 952, 30, 4, 'rgba(30,30,20,0.35)'); line(q, [[1520, 950], [1570, 940]], '#5c4028', 9); line(q, [[1522, 947], [1568, 938]], '#8a6844', 2.4); line(q, [[1526, 953], [1556, 947]], '#3e2a1a', 1.2); line(q, [[1540, 942], [1536, 933]], '#5c4028', 3); for (const u of [1526, 1544, 1550]) ellipse(q, u, 946 - (u - 1520) * 0.2, 5, 2, '#7c9438'); ellipse(q, 1570, 940, 3.6, 5, '#c8a470'); ellipse(q, 1570, 940, 1.4, 2, '#8a6440'); });
  for (const [x, y, r] of [[1396, 996, 15], [1430, 1000, 11], [1482, 924, 8], [1454, 920, 9], [1606, 914, 10], [1572, 996, 9], [1536, 996, 8], [1640, 966, 9]] as const) deco(y, (q) => { fern(q, x, y, r, '#5c7c34'); fern(q, x + 6, y + 2, r * 0.6, '#a4ac4c'); });
  // ferns and bushes hide the animals' feet
  for (const [x, y, r] of [[1366, 1014, 15], [1448, 1022, 9], [1448, 928, 11], [1600, 918, 13], [1528, 1000, 8], [1682, 934, 10], [1720, 1032, 14], [1300, 990, 20], [1350, 1044, 16], [1480, 1040, 18], [1560, 1028, 14], [1600, 1046, 17], [1690, 996, 13], [1810, 1030, 18], [1256, 884, 15], [1598, 866, 12], [1384, 884, 14], [1724, 858, 12]] as const) deco(y + 1, (q) => { fern(q, x, y, r, x % 2 ? '#56753a' : '#7c9040'); fern(q, x + 7, y + 3, r * 0.65, '#90a048'); });
  deco(1040, (q) => { for (const [x, y] of [[1338, 1022], [1346, 1026], [1520, 1016], [1452, 978], [1700, 960], [1528, 1022]] as const) { line(q, [[x, y], [x, y - 5]], '#f4ead8', 2); ellipse(q, x, y - 6, 4, 2.6, '#c84a38'); ellipse(q, x - 1, y - 7, 0.9, 0.7, '#fff'); } });
  deco(1100, (q) => { for (let i = 0; i < 60; i++) { const x = 1340 + hash(i, 33) * 340, y = 872 + hash(33, i) * 120; ellipse(q, x, y, 1, 1, i % 3 ? 'rgba(255,224,140,0.85)' : 'rgba(255,250,210,0.9)'); } glow(q, 1470, 900, 70, '#ffd880', 0.14); glow(q, 1590, 940, 60, '#ffd880', 0.12); });
}

async function cloudrest(g: G): Promise<void> {
  cloud(g, 660, 240, 110, 3, 0.95); cloud(g, 1172, 252, 100, 5, 0.95); cloud(g, 900, 286, 160, 9, 0.9); cloud(g, 752, 76, 70, 2, 0.8); cloud(g, 1215, 92, 80, 4, 0.8);
  const isle = (x: number, y: number, r: number, s: number, fall: number) => {
    const d = r * 1.05;
    const water = () => { if (fall) {
      const fx = x - r * 0.42, sheet = () => { g.beginPath(); g.moveTo(fx - 6, y + 4); g.quadraticCurveTo(fx - 7, y + fall * 0.5, fx - 12, y + fall); g.lineTo(fx + 12, y + fall); g.quadraticCurveTo(fx + 7, y + fall * 0.5, fx + 6, y + 4); g.closePath(); };
      const gr = g.createLinearGradient(0, y, 0, y + fall); gr.addColorStop(0, '#e4f8ff'); gr.addColorStop(0.3, '#86c8ea'); gr.addColorStop(1, 'rgba(190,228,248,0)');
      sheet(); g.fillStyle = gr; g.fill();
      for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * 9, v = y + 6 + hash(i, s) * 10, len = fall * (0.45 + hash(s, i) * 0.4); const sg = g.createLinearGradient(0, v, 0, v + len); sg.addColorStop(0, 'rgba(255,255,255,0.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.beginPath(); g.moveTo(fx + u, v); g.quadraticCurveTo(fx + u * 1.2, v + len * 0.5, fx + u * 1.9, v + len); g.strokeStyle = sg; g.lineWidth = 1.2 + (i % 3) * 0.5; g.stroke(); }
      for (let i = -2; i <= 2; i++) glow(g, fx + i * 8, y + fall - 2 + (i % 2) * 4, 12, '#ffffff', 0.8);
    } };
    const rock: P[] = [[x - r, y], [x - r * 0.93, y + d * 0.22], [x - r * 0.62, y + d * 0.38], [x - r * 0.5, y + d * 0.68], [x - r * 0.2, y + d * 0.62], [x + r * 0.02, y + d], [x + r * 0.22, y + d * 0.6], [x + r * 0.55, y + d * 0.66], [x + r * 0.66, y + d * 0.34], [x + r * 0.94, y + d * 0.2], [x + r, y]];
    poly(g, rock, '#b8957a', rgba(INK, 0.95), 1);
    poly(g, [[x + r * 0.1, y + 4], ...rock.slice(5)], '#97755f');
    g.save(); g.beginPath(); rock.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
    for (let j = 1; j < 6; j++) { const yy = y + d * j * 0.16; line(g, [[x - r, yy + 3], [x - r * 0.5, yy - 2 + hash(j, s) * 6], [x, yy + 4], [x + r * 0.5, yy - 3 + hash(s, j) * 6], [x + r, yy + 2]], j % 2 ? 'rgba(92,60,56,0.55)' : 'rgba(240,206,170,0.55)', j % 2 ? 1.3 : 2.4); }
    for (let i = 0; i < 12; i++) { const u = x + (hash(i, s + 9) - 0.5) * r * 1.7, v = y + d * (0.12 + hash(s + 9, i) * 0.65); poly(g, [[u - 5, v], [u - 1, v - 5], [u + 5, v - 2], [u + 3, v + 4]], i % 2 ? 'rgba(210,172,140,0.75)' : 'rgba(128,96,84,0.6)', rgba(INK, 0.45), 0.8); }
    g.restore();
    for (let i = 0; i < 9; i++) { const u = x + (i / 8 - 0.5) * r * 1.6, len = d * (0.18 + hash(s, i) * 0.3) * (1 - Math.abs(i / 8 - 0.5)); line(g, [[u, y + r * 0.12], [u + (hash(i, s) - 0.5) * 9, y + r * 0.14 + len * 0.6], [u + 2, y + r * 0.14 + len]], rgba('#5a3a30', 0.55), 1.4); }
    for (let i = 0; i < 4; i++) { const u = x - r * 0.6 + i * r * 0.4; line(g, [[u, y + r * 0.18], [u + 3, y + r * 0.34], [u - 1, y + r * 0.5 + hash(i, s) * 10]], '#5f8a40', 1.3); }
    shape(g, blobPts(x, y + 3, r * 1.04, r * 0.34, s, 0.08, 22), '#66742e', rgba(INK, 0.8), 1.5);
    shape(g, blobPts(x, y - 2, r, r * 0.3, s, 0.08, 22), '#a8ac52');
    wash(g, x - r * 0.2, y - 4, r * 0.6, r * 0.18, '#d6c468', 0.8, s);
    if (fall) { ellipse(g, x - r * 0.42, y + 3, 13, 4, '#e8dcb0'); ellipse(g, x - r * 0.42, y + 3.4, 10.5, 2.9, '#6fb8dc'); }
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
  const L: [number, number, number, number, number] = [805, 178, 92, 3, 118], M: [number, number, number, number, number] = [975, 244, 80, 6, 80], R: [number, number, number, number, number] = [1108, 164, 74, 9, 108], T: [number, number, number, number, number] = [948, 120, 46, 12, 0], S: [number, number, number, number, number] = [690, 150, 40, 15, 56];
  isle(...T); isle(...S); isle(...L); isle(...R); isle(...M);
  bridge([878, 180], [915, 238], 10); bridge([1035, 236], [1058, 172], 14); bridge([725, 150], [730, 176], 6); bridge([878, 168], [916, 124], 9);
  const homes: [number, number, number, number][] = [[750, 188, 1, 0.75], [774, 172, 0, 0.66], [842, 170, 5, 0.72], [848, 192, 3, 0.62], [796, 194, 4, 0.7], [938, 248, 1, 0.72], [968, 236, 2, 0.58], [1006, 250, 0, 0.72], [1030, 238, 4, 0.55], [1082, 174, 1, 0.66], [1062, 162, 0, 0.55], [1146, 170, 3, 0.62], [926, 122, 0, 0.52], [964, 126, 4, 0.48], [686, 152, 5, 0.52]];
  homes.forEach(([x, y, kind, k], n) => deco(y, (q) => F.cottage(q, x, y, k, kind, n + 2)));
  deco(162, (q) => F.windmill(q, 812, 162));
  deco(163, (q) => F.balloon(q, 1118, 140, 17, '#c8503c', '#f8e8c4'));
  deco(164, (q) => line(q, [[1118, 148], [1112, 166]], '#6a4a30', 1));
  woods([['oak'], ['bush'], ['poplar'], ['oak', 'autumn']], [[730, 178], [880, 178], [900, 244], [1050, 242], [980, 222], [1168, 166], [972, 120], [700, 146], [826, 156], [1090, 154]], 22);
  woods([['fir', 'deep']], [[1042, 252], [912, 120], [668, 152], [714, 152], [740, 168], [950, 228]], 22);
  flush(g);
  folks([[792, 200], [824, 196], [968, 254], [990, 260], [1100, 176]], 3, 12);
  deco(233, (q) => F.airship(q, 1224, 208));
  deco(151, (q) => F.balloon(q, 1045, 148, 13, '#3f7a6c', '#f2d28a'));
  flush(g);
  birds(g, 620, 205, 4); birds(g, 1185, 292, 3);
  cloud(g, 860, 292, 70, 13, 0.85); cloud(g, 1090, 286, 60, 17, 0.8); cloud(g, 724, 252, 54, 19, 0.85);
}

// ---------------------------------------------------------------- Red Dust: a small round planet
const RP = { x: 1668, y: 250, r: 135 };
async function redDust(g: G): Promise<void> {
  const { x: X, y: Y, r: R } = RP;
  glow(g, X, Y, R * 1.6, '#ff9a6a', 0.38);
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip();
  const gr = g.createRadialGradient(X - 55, Y - 70, 10, X, Y, R * 1.15); gr.addColorStop(0, '#f0a86c'); gr.addColorStop(0.55, '#cc6a42'); gr.addColorStop(1, '#8a3a34');
  g.fillStyle = gr; g.fillRect(X - R, Y - R, R * 2, R * 2);
  // surface point by longitude and latitude, the pole tipped towards us
  const on = (lon: number, lat: number): [number, number, number] => { const t = 0.45, x = Math.cos(lat) * Math.sin(lon), y0 = Math.sin(lat), z0 = Math.cos(lat) * Math.cos(lon); return [X + x * R, Y - (y0 * Math.cos(t) - z0 * Math.sin(t)) * R, y0 * Math.sin(t) + z0 * Math.cos(t)]; };
  // banded dust following the curve of the globe
  for (const [lat, c, w] of [[0.55, 'rgba(160,66,48,0.45)', 12], [0.18, 'rgba(244,170,110,0.4)', 18], [-0.2, 'rgba(140,54,48,0.45)', 14], [-0.6, 'rgba(236,150,100,0.35)', 16]] as const) { const pts: P[] = []; for (let lon = -1.7; lon <= 1.7; lon += 0.2) { const p = on(lon, lat + (vnoise(lon * 3, lat * 9) - 0.5) * 0.18); if (p[2] > -0.05) pts.push([p[0], p[1]]); } if (pts.length > 2) line(g, pts, c, w); }
  for (let i = 0; i < 46; i++) {
    const [x, y, z] = on((hash(i, 71) - 0.5) * 3.4, (hash(71, i) - 0.55) * 2.4); if (z < 0.12) continue;
    const r = (3 + hash(i, 72) ** 2 * 16), rot = Math.atan2(y - Y, x - X) + Math.PI / 2, sq = Math.max(0.2, z * 0.85);
    ellipse(g, x, y, r, r * sq, '#9a4232', rot); ellipse(g, x + 1.2, y + 1.6, r * 0.8, r * sq * 0.7, '#c0603e', rot);
    g.beginPath(); g.ellipse(x, y, r, r * sq, rot, 0.15, 3); g.strokeStyle = '#f4b47e'; g.lineWidth = 1.6; g.stroke();
  }
  path(g, [[1556, 222], [1596, 196], [1648, 206], [1690, 188], [1740, 196], [1786, 224]], 6, '#e6a478'); path(g, [[1648, 206], [1640, 260], [1668, 296], [1730, 318]], 5, '#e6a478');
  // terminator: night creeping over the lower right
  const term = g.createRadialGradient(X - 70, Y - 80, R * 0.9, X - 50, Y - 55, R * 1.72); term.addColorStop(0, 'rgba(40,12,48,0)'); term.addColorStop(0.45, 'rgba(40,12,48,0.3)'); term.addColorStop(1, 'rgba(24,8,40,0.92)');
  g.fillStyle = term; g.fillRect(X - R, Y - R, R * 2, R * 2); g.restore();
  g.beginPath(); g.arc(X, Y, R - 1.5, 3.3, 5.3); g.strokeStyle = 'rgba(255,216,180,0.85)'; g.lineWidth = 3; g.stroke();
  // the base, standing on the upper surface and breaking the rim; each thing leans with the globe
  const stand = (x: number, y: number, draw: (q: G) => void) => deco(y, (q) => { q.save(); q.translate(x, y); q.rotate(Math.max(-0.7, Math.min(0.7, Math.atan2(x - X, (Y - y) + 60) * 0.75))); ellipse(q, 7, 1, 17, 4, 'rgba(60,14,30,0.4)'); draw(q); q.restore(); });
  const dome = (x: number, y: number, r: number) => stand(x, y, (q) => {
    const d = q.createRadialGradient(-r * 0.4, -r * 0.8, 1, 0, -r * 0.3, r * 1.2); d.addColorStop(0, '#ffffff'); d.addColorStop(0.55, '#c6d0e2'); d.addColorStop(1, '#6e789c');
    q.beginPath(); q.ellipse(0, -3, r, r, 0, Math.PI, 0); q.closePath(); q.fillStyle = d; q.fill();
    for (const k of [0.64, 0.24]) { q.beginPath(); q.ellipse(0, -3, r * k, r, 0, Math.PI, 0); q.strokeStyle = 'rgba(70,86,122,0.55)'; q.lineWidth = 0.9; q.stroke(); }
    q.fillStyle = '#8a90a8'; q.fillRect(-r - 2, -4, r * 2 + 4, 6);
    for (let i = -2; i <= 2; i++) if (r > 12 || Math.abs(i) < 2) ellipse(q, i * r * 0.36, -1, r * 0.1 + 0.5, 2, '#ffd978');
    line(q, [[0, -3 - r], [0, -10 - r]], '#d8deec', 1.2); ellipse(q, 0, -10 - r, 1.8, 1.8, '#ff6a5a');
  });
  const module = (x: number, y: number, w: number) => stand(x, y, (q) => {
    q.beginPath(); q.roundRect(-w / 2, -17, w, 16, 8); q.fillStyle = '#d4dbea'; q.fill(); q.fillStyle = 'rgba(70,80,120,0.35)'; q.fillRect(-w / 2 + 3, -8, w - 6, 6);
    for (let u = -w / 2 + 8; u < w / 2 - 4; u += 8) ellipse(q, u, -10, 2.4, 2.4, '#ffd978');
    for (const u of [-w / 2 + 6, w / 2 - 6]) line(q, [[u, -2], [u, 3]], '#6e789c', 2.4);
    q.fillStyle = '#d9604a'; q.fillRect(-w / 2 + 3, -16, 4, 14);
  });
  const conn = (a: P, b: P) => deco(Math.min(a[1], b[1]) - 1, (q) => { line(q, [a, b], '#6e789c', 7); line(q, [[a[0], a[1] - 1.5], [b[0], b[1] - 1.5]], '#d4dbea', 3.5); });
  conn([1624, 168], [1668, 156]); conn([1668, 156], [1712, 172]); conn([1624, 168], [1600, 196]); conn([1712, 172], [1730, 206]); conn([1668, 156], [1664, 196]);
  dome(1668, 156, 29); dome(1624, 168, 19); dome(1714, 170, 21); dome(1590, 200, 15); dome(1746, 208, 17);
  module(1634, 200, 34); module(1704, 204, 40); module(1594, 232, 28); module(1668, 232, 30);
  stand(1760, 184, (q) => { // rocket
    for (const d of [-1, 1]) poly(q, [[d * 5, -14], [d * 12, 0], [d * 5, -4]], '#c84c3a');
    q.beginPath(); q.moveTo(-6, -3); q.bezierCurveTo(-9, -22, -5, -34, 0, -42); q.bezierCurveTo(5, -34, 9, -22, 6, -3); q.closePath(); q.fillStyle = '#eef2fa'; q.fill(); q.fillStyle = '#c84c3a'; q.fillRect(-5, -34, 10, 4); ellipse(q, 0, -23, 3, 3, '#6ab8d8'); });
  stand(1566, 182, (q) => { line(q, [[0, 0], [0, -28]], '#dfe5ee', 2.2); ellipse(q, 0, -29, 12, 8, '#eef2f8', -0.6); ellipse(q, 1, -30, 8, 5, '#aab6cc', -0.6); line(q, [[0, -30], [9, -39]], '#dfe5ee', 1.2); ellipse(q, 9, -39, 1.8, 1.8, '#ff6a5a'); });
  for (const [x0, y0, n] of [[1576, 262, 4], [1590, 284, 4], [1616, 306, 3]] as const) for (let i = 0; i < n; i++) stand(x0 + i * 22, y0 + Math.abs(i - 1.5) * -2 + i * 2.5, (q) => { line(q, [[0, -6], [0, 1]], '#c8ceda', 2); poly(q, [[-8, -11], [9, -11], [12, -2], [-11, -2]], '#3a5c9c'); line(q, [[-1, -11], [-2, -2]], '#a8c4f4', 0.8); line(q, [[-9, -6], [10, -6]], '#a8c4f4', 0.8); line(q, [[-8, -11], [9, -11]], '#eef4ff', 1.2); });
  deco(262, (q) => F.rover(q, 1724, 264));
  ([[1648, 236], [1692, 236], [1678, 270], [1752, 244], [1610, 218]] as const).forEach(([x, y], i) => deco(y, (q) => F.astronaut(q, x, y, i + 1)));
  flush(g);
}

export async function compose(g: G): Promise<void> {
  g.drawImage(ground(), 0, 0, W, H);
  riverShine(g);
  sky(g);
  // mountains only behind the fjord; between beach and meadow one soft distant ridge
  for (const [x, b, w, h, s] of [[46, 234, 190, 104, 2], [140, 246, 130, 58, 11], [214, 222, 210, 108, 4], [356, 236, 250, 134, 6], [456, 248, 120, 64, 13], [520, 264, 170, 82, 8], [600, 296, 120, 46, 15]] as const) mountain(g, x, b, w, h, s, { far: s > 10 ? 0.3 : 0 });
  const ridge: P[] = [[560, 330], [650, 298], [740, 318], [840, 292], [930, 314], [1040, 300], [1140, 286], [1250, 312], [1350, 300], [1440, 346]];
  g.save();
  const rg = g.createLinearGradient(0, 285, 0, 345); rg.addColorStop(0, '#8d9c8c'); rg.addColorStop(1, 'rgba(150,160,110,0)');
  g.beginPath(); curve(g, ridge); g.lineTo(1440, 350); g.lineTo(560, 350); g.fillStyle = rg; g.fill(); g.restore();
  birds(g, 455, 100, 3, '#dfeaf8');
  // grass: tufts in drifts, a few flowers, waves on the sea
  for (let i = 0; i < 4200; i++) {
    const x = hash(i, 80) * W, y = 330 + hash(80, i) * 740;
    if (land(x, y) < 20 || wet(x, y) < 8) continue;
    if (x > 1300 && y < 700 + (x < 1420 ? -40 : 0)) { if (i % 2) ellipse(g, x, y, 1.3, 0.7, 'rgba(150,96,50,0.45)'); continue; }
    if (x < 640 && y < 420) continue;
    if (vnoise(x / 70, y / 70) < 0.45) continue;
    if (i % 29 === 0) for (let j = 0; j < 4; j++) flower(g, x + hash(i, j) * 16, y + hash(j, i) * 9, ['#f8eedc', '#d98a9a', '#e8b848', '#b49ac8'][(i >> 2) % 4]!, 1.5);
    else tuft(g, x, y, i % 3 ? 'rgba(76,88,36,0.5)' : 'rgba(232,212,120,0.5)');
  }
  for (let i = 0; i < 170; i++) { const x = hash(i, 90) * W, y = 340 + hash(90, i) * 740; const d = land(x, y); if (d > 4 && d < 13 && wet(x, y) > 12) stone(g, x, y, 2 + hash(i, 91) * 4, i); }
  for (const [x, y, r] of [[14, 760, 12], [32, 770, 7], [1900, 700, 11], [24, 455, 9]] as const) stone(g, x, y, r, x + 1);
  await frost(g); flush(g);
  await lanternValley(g); await hearth(g); flush(g); await oasis(g); flush(g);
  await bay(g); flush(g); await kelp(g); flush(g); await wild(g); flush(g);
  // copses between the lands; two meadows stay quiet (south of the green, and west of the lighthouse)
  woods([['fir', 'deep'], ['fir'], ['pine']], [...cluster(656, 362, 60, 20, 18, 10), ...cluster(1222, 372, 52, 20, 15, 10), ...cluster(612, 428, 26, 22, 7, 10), ...cluster(824, 372, 36, 10, 6, 10)], 30);
  woods(COUNTRY, [...cluster(634, 500, 20, 44, 7, 13), ...cluster(624, 722, 46, 30, 13, 13), ...cluster(1232, 668, 40, 40, 11, 13), ...cluster(884, 748, 40, 12, 6, 13), ...cluster(1270, 448, 26, 20, 5, 13)], 30);
  for (const [x, y] of [[1012, 376], [1090, 368], [760, 384]] as const) deco(y, (q) => thatch(q, x, y, 0.62, x % 4, x));
  deco(580, (q) => F.horseCart(q, 668, 580));
  flush(g);
  await cloudrest(g);
  g.save(); g.translate(RP.x, RP.y - 18); g.scale(0.92, 0.92); g.translate(-RP.x, -RP.y); await redDust(g); g.restore();
  birds(g, 1240, 870, 3); birds(g, 620, 950, 3); birds(g, 45, 690, 3);
  F.boat(g, 1893, 648, 28, '#b84a3a', '#f8eeda', -1);
  // late autumn afternoon: warm low light from the upper left, cool far corner, a last pass of dry brush
  g.save(); g.globalCompositeOperation = 'soft-light';
  const light = g.createLinearGradient(0, 0, W * 0.7, H); light.addColorStop(0, 'rgba(255,190,100,0.75)'); light.addColorStop(0.55, 'rgba(255,214,150,0.3)'); light.addColorStop(1, 'rgba(80,60,130,0.3)');
  g.fillStyle = light; g.fillRect(0, 0, W, H);
  g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.66); v.addColorStop(0, 'rgba(60,30,40,0)'); v.addColorStop(1, 'rgba(60,30,40,0.2)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}


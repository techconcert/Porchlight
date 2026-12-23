// The composition: nine places, set out by hand.
import type { Theme } from '../../../../src/theme';
import { oasisTheme } from '../../../../src/theme/oasis';
import { wildwoodTheme } from '../../../../src/theme/wildwood';
import { CREATURES, placeCreature, type CreatureName } from '../../../../src/theme/creatures';
import { sprite, build, type Sprite } from './sprites';
import { COAST, W, H, type P, type G, hash, vnoise, rand, rgba, INK, curve, blobPts, shape, poly, line, ellipse, glow, wash, ground, land, sky, mountain, tuft, flower, stone, river, path, cloud, spline } from './paint';
import { paintPoly, smoke, thatch, keep, longhouse, longship, adobe } from './houses2d';
import * as F from './flat';
import { kelpCove } from './kelp';
import * as B from './beasts';
import { riverShine, wet, riverField, smooth } from './paint';

// ---------------------------------------------------------------- sprite placing
interface Item { y: number; draw: (g: G) => void }
let items: Item[] = [];
function stamp(g: G, s: Sprite, x: number, y: number, k = 1, flip = false): void {
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(s.c, -s.ax * k, -s.ay * k, s.w * k, s.h * k); g.restore();
}
/** Queue a sprite standing at (x, y), with its soft contact shadow. */
export function put(s: Sprite, x: number, y: number, o: { k?: number; shadow?: number; flip?: boolean; z?: number } = {}): void {
  const k = o.k ?? 1;
  items.push({ y: o.z ?? y, draw: (g) => {
    const sw = (s.w * k - 8) * (o.shadow ?? 0.5);
    if (sw > 0) { ellipse(g, x + sw * 0.3, y - 1, sw * 0.95, sw * 0.24, 'rgba(56,34,56,0.24)'); ellipse(g, x + sw * 0.1, y - 1, sw * 0.6, sw * 0.16, 'rgba(56,34,56,0.18)'); }
    stamp(g, s, x, y, k, o.flip);
  } });
}
const deco = (y: number, draw: (g: G) => void) => items.push({ y, draw });
/** A long soft shadow lying to the lower right of anything h tall: one low sun from the upper left for the whole map. */
function cast(x: number, y: number, h: number, w = h * 0.2): void {
  if (land(x, y) < 14 || wet(x, y) < 8) return;
  deco(-1e6 + y, (q) => { q.save(); q.translate(x, y); q.rotate(0.2); if (x < 620 && y < 425) q.globalAlpha = 0.5; ellipse(q, h * 0.46, 0, h * 0.55, w, 'rgba(62,34,74,0.2)'); ellipse(q, h * 0.3, 0, h * 0.34, w * 0.75, 'rgba(62,34,74,0.14)'); q.restore(); });
}
/** A hedgerow of small dense bushes along a line. */
function hedge(pts: P[], h = 13): void {
  pts.slice(1).forEach((b, i) => {
    const a = pts[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (h * 0.8));
    for (let j = 0; j < n; j++) {
      const t = j / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + (hash(x0(a), j) - 0.5) * 3;
      cast(x, y, h, h * 0.34); deco(y, (g) => F.tree(g, x, y, h * (j % 7 === 3 ? 1.5 : 0.55 + hash(j, i) * 0.45), 'bush', j * 7 + i, hash(i, j) > 0.8 ? 'autumn' : 'deep'));
    }
  });
}
const x0 = (p: P) => p[0] + p[1];
/** A patch of colour with no edge at all. */
function soft(g: G, x: number, y: number, rx: number, ry: number, c: string, a: number): void { g.save(); g.translate(x, y); g.scale(1, ry / rx); glow(g, 0, 0, rx, c, a); g.restore(); }
export function flush(g: G): void { items.sort((a, b) => a.y - b.y).forEach((i) => i.draw(g)); items = []; }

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
    const th = h * (0.72 + hash(y, x) * 0.56) * (kind === 'bush' ? 0.5 : kind === 'poplar' ? 1.2 : 1);
    if (!(x > 1240 && y > 720)) cast(x, y, th);
    deco(y, (g) => F.tree(g, x, y, th, kind, s, tone ?? 'green'));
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
export function lanternString(a: P, b: P, n: number, z: number): void {
  deco(z, (g) => {
    for (const p of [a, b]) line(g, [[p[0], p[1] + 18], [p[0], p[1] - 2]], '#5e3f2c', 2);
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9];
    line(g, [a, m, b], '#4a3428', 0.8);
    for (let i = 1; i <= n; i++) { const t = i / (n + 1); lantern(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 9 + 3, 2.4); }
  });
}
/** A plank jetty with posts and their reflections. */
export function jetty(g: G, a: P, b: P, w = 9): void {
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
  const bowed = (x: number, y: number, w: number, s: number) => { cast(x, y, w * 0.4, w * 0.11); deco(y, (q) => longhouse(q, x, y, w, s)); if (s % 3 === 1) deco(y + 1, (q) => smoke(q, x + w * 0.08, y - w * 0.42, s)); };
  const hall = (x: number, y: number, k: number, kind: number, s: number) => { cast(x, y, 38 * k, 9 * k); deco(y, (q) => F.nordic(q, x, y, k, kind, s)); };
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

/** A terraced hillside: one solid green hill, level paddy steps cut into its face, the back of each lost behind the hill's own crown. */
export function paddies(g: G, x: number, y: number, w: number, h: number): void {
  const L = x - w / 2, R = x + w / 2;
  const hill = () => { g.beginPath(); g.moveTo(L - 14, y + 4); g.bezierCurveTo(L - 4, y - h * 0.5, x - w * 0.34, y - h * 1.06, x - w * 0.04, y - h * 1.08); g.bezierCurveTo(x + w * 0.3, y - h * 1.1, R - w * 0.04, y - h * 0.58, R + 30, y - 2); g.quadraticCurveTo(x, y + 20, L - 14, y + 4); g.closePath(); };
  ellipse(g, x + 24, y + 6, w * 0.62, 12, 'rgba(52,34,70,0.24)');
  const body = g.createLinearGradient(L, y - h, R, y); body.addColorStop(0, '#a9ac52'); body.addColorStop(0.55, '#809044'); body.addColorStop(1, '#556a3c');
  hill(); g.fillStyle = body; g.fill();
  g.save(); hill(); g.clip();
  // contour lines bow downhill; every step runs from one flank of the hill to the other
  const contour = (i: number): P[] => Array.from({ length: 15 }, (_, j): P => { const t = j / 14; return [L - 2 + i * 8 + (w + 14 - i * 22) * t, y - 2 - i * h * 0.165 + Math.sin(t * Math.PI) * (12 - i) - 10 + Math.sin(t * 8 + i * 1.9) * 2.6 + (vnoise(j * 0.7, i * 5) - 0.5) * 5]; });
  for (let i = 0; i < 5; i++) {
    const lo = contour(i), up = contour(i + 1).reverse();
    shape(g, [...lo.map(([u, v]): P => [u, v + 7]), ...up], '#76522e');
    shape(g, [...lo.map(([u, v]): P => [u, v + 1]), ...up], i % 2 ? '#aaae4a' : '#bcb852');
    const water = g.createLinearGradient(L, y - h, R, y); water.addColorStop(0, '#d8ecde'); water.addColorStop(0.5, '#72aaa8'); water.addColorStop(1, '#3c7280');
    shape(g, [...lo.map(([u, v]): P => [u, v - 4]), ...up.map(([u, v]): P => [u, v + 4])], water);
    const base = contour(i);
    for (let j = 0; j < 44; j++) { const t = hash(i + 2, j), k = Math.min(13, Math.floor(t * 14)), f = t * 14 - k, u = base[k]![0] + (base[k + 1]![0] - base[k]![0]) * f, v = base[k]![1] + (base[k + 1]![1] - base[k]![1]) * f - 7 - hash(j, i) * h * 0.07; if (j % 3 === 0) line(g, [[u - 6, v], [u + 6, v]], 'rgba(248,250,232,0.75)', 1.2); else line(g, [[u, v], [u + 0.6, v - 4]], '#587e2c', 1.3); }
    line(g, lo, '#e8dc84', 1.6);
  }
  const lit = g.createLinearGradient(L, y - h, R + 20, y); lit.addColorStop(0, 'rgba(255,224,140,0.25)'); lit.addColorStop(0.55, 'rgba(255,224,140,0)'); lit.addColorStop(1, 'rgba(50,30,70,0.34)'); g.fillStyle = lit; g.fillRect(L - 30, y - h - 20, w + 90, h + 50);
  const crown = g.createLinearGradient(0, y - h * 1.1, 0, y - h * 0.72); crown.addColorStop(0, '#6c8040'); crown.addColorStop(0.6, 'rgba(108,128,64,0.9)'); crown.addColorStop(1, 'rgba(108,128,64,0)'); g.fillStyle = crown; g.fillRect(L - 30, y - h - 20, w + 90, h * 0.44);
  g.restore();
  for (const [u, v, k] of [[-0.24, 0.9, 1], [-0.12, 1.0, 1.2], [0.02, 1.02, 1.35], [0.14, 0.96, 1.1], [0.26, 0.84, 0.9], [-0.33, 0.76, 0.8], [0.37, 0.62, 0.9], [0.45, 0.36, 0.8]] as const) F.tree(g, x + u * w, y - v * h, 26 * k, hash(u, v) > 0.6 ? 'blossom' : 'pine', Math.floor(hash(v, u) * 90), 'deep');
}

async function lanternValley(g: G): Promise<void> {
  deco(431, () => {});
  deco(500, (q) => paddies(q, 176, 556, 176, 112));
  woods([['bush'], ['bush', 'autumn'], ['pine', 'deep'], ['bush', 'deep']], [[82, 552], [86, 536], [93, 518], [100, 500], [112, 484], [126, 470], [90, 560], [262, 540], [252, 516], [240, 494], [228, 474], [214, 460]], 24);
    deco(336, (q) => { for (const [x, y, r] of [[496, 330, 9], [516, 332, 10], [506, 322, 8], [524, 340, 6], [490, 340, 5]] as const) { stone(q, x, y, r, x, '#9a9698'); ellipse(q, x, y - r * 0.45, r * 0.7, r * 0.25, '#f6f8fc'); } });
  path(g, [[76, 610], [170, 622], [250, 642], [340, 618], [408, 578], [470, 562], [560, 577], [640, 565]], 6);
  path(g, [[250, 642], [238, 585], [278, 538], [300, 530]], 4); path(g, [[170, 622], [190, 700], [300, 722], [384, 694], [450, 674], [540, 668]], 4); path(g, [[470, 562], [496, 520], [518, 498]], 4);
  const house = (x: number, y: number, kind: number, s: number, k = 1) => { cast(x, y, 40 * k, 9 * k); deco(y, (q) => F.minka(q, x, y, k, kind, s)); };
  cast(302, 530, 120, 13); deco(530, (q) => F.pagoda(q, 302, 530, 1.05));
  house(254, 590, 4, 1, 0.9); house(352, 540, 2, 2, 0.95); house(372, 516, 0, 3, 0.8);
  house(108, 612, 0, 0, 0.9); house(150, 604, 1, 4, 0.95); house(214, 624, 2, 5); house(188, 594, 3, 1, 0.8);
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
  woods([['blossom']], [[292, 574], [356, 566], [386, 558], [76, 590], [338, 668], [364, 684], [448, 546], [436, 590], [530, 590], [600, 598], [164, 676], [294, 604], [520, 724], [488, 462], [316, 452], [352, 466]], 30);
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
  cast(940, 505, 110, 20); deco(505, (q) => keep(q, 930, 505));
  // groups round the green and along the lanes: [x, y, size, kind]
  const cots: [number, number, number, number][] = [
    [842, 520, 1, 0], [812, 540, 0.9, 2], [866, 538, 0.85, 3], [774, 528, 1.05, 1],
    [1022, 528, 0.95, 2], [1062, 520, 0.85, 0], [1090, 544, 1, 1], [1046, 556, 0.9, 3],
    [852, 612, 1.05, 0], [884, 634, 0.95, 3], [820, 640, 0.9, 2], [1010, 618, 0.95, 1], [1052, 640, 1.05, 0], [1082, 614, 0.8, 3],
    [736, 476, 0.9, 1], [774, 458, 0.8, 0], [806, 474, 0.85, 3], [724, 610, 0.95, 2], [756, 594, 0.8, 3], [1140, 520, 0.9, 0], [1168, 540, 0.75, 3], [1035, 448, 0.85, 1], [1068, 462, 0.75, 0]];
  cots.forEach(([x, y, k, kind], n) => { cast(x, y, 40 * k, 10 * k); deco(y, (q) => thatch(q, x, y, k * 1.15, kind, n * 7 % 11 + kind)); if (n % 4 === 1) deco(y + 1, (q) => smoke(q, x + 9, y - 42 * k, n)); });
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
    h *= 0.62;
    g.save(); g.beginPath(); curve(g, COAST, true); g.clip(); g.globalAlpha = 0.72;
    const top = y - h, lit = g.createLinearGradient(0, top, 0, y + h * 0.5);
    lit.addColorStop(0, '#fbdc9c'); lit.addColorStop(0.45, 'rgba(250,222,160,0.8)'); lit.addColorStop(0.82, 'rgba(246,214,148,0)');
    g.beginPath(); g.moveTo(x - w * 0.6, y + h * 0.1); g.bezierCurveTo(x - w * 0.25, y, x - w * 0.15, top, x + w * 0.08, top); g.bezierCurveTo(x + w * 0.22, top + h * 0.4, x + w * 0.35, y, x + w * 0.6, y + h * 0.1); g.quadraticCurveTo(x, y + h * 0.7, x - w * 0.6, y + h * 0.1); g.fillStyle = lit; g.fill();
    const sh = g.createLinearGradient(0, top, 0, y + h * 0.5); sh.addColorStop(0, 'rgba(196,134,72,0.9)'); sh.addColorStop(0.82, 'rgba(214,160,90,0)');
    g.beginPath(); g.moveTo(x + w * 0.08, top); g.bezierCurveTo(x - w * 0.02, top + h * 0.6, x + w * 0.16, y, x + w * 0.1, y + h * 0.45); g.quadraticCurveTo(x + w * 0.4, y + h * 0.4, x + w * 0.6, y + h * 0.1); g.bezierCurveTo(x + w * 0.35, y, x + w * 0.22, top + h * 0.4, x + w * 0.08, top); g.fillStyle = sh; g.fill();
    line(g, [[x - w * 0.3, y - h * 0.3], [x - w * 0.12, y - h * 0.84], [x + w * 0.08, top]], rgba('#a86c34', 0.7), 1.5);
    for (let i = 1; i < 4; i++) line(g, [[x - w * 0.36, y - h * 0.05 * i + 5], [x - w * 0.2, y - h * 0.16 * i], [x - w * 0.05, y - h * 0.11 * i]], 'rgba(184,122,62,0.45)', 1.2);
    g.restore();
  };

  dune(1385, 418, 190, 26); dune(1540, 436, 160, 22); dune(1800, 440, 190, 36); dune(1835, 600, 130, 34); dune(1320, 690, 170, 28); dune(1792, 510, 120, 24);
  path(g, [[1200, 552], [1300, 540], [1380, 560], [1450, 585], [1560, 590], [1670, 575], [1750, 590], [1850, 560]], 6, '#f4dca6');
  path(g, [[1450, 585], [1420, 520], [1470, 470], [1560, 468], [1660, 480], [1700, 530], [1670, 575]], 4, '#f4dca6');
  g.save(); g.translate(1562, 530); g.scale(1, 0.52); glow(g, 0, 0, 150, '#7c943c', 0.9); g.restore();
  for (let i = 0; i < 260; i++) { const a = hash(i, 41) * 6.283, r = 0.55 + hash(41, i) * 0.55; tuft(g, 1562 + Math.cos(a) * r * 112, 533 + Math.sin(a) * r * 56, i % 3 ? 'rgba(96,120,48,0.75)' : 'rgba(170,168,72,0.8)'); }
  const pool = blobPts(1562, 530, 80, 34, 5, 0.26, 18);
  shape(g, blobPts(1562, 531, 89, 41, 5, 0.26, 18), '#c8a468');
  shape(g, blobPts(1562, 529, 82, 35, 5, 0.26, 18), '#8cc4a0');
  const gr = g.createRadialGradient(1550, 526, 8, 1562, 530, 82); gr.addColorStop(0, '#1d8c96'); gr.addColorStop(0.7, '#3fb0a8'); gr.addColorStop(1, '#a4dcc0');
  shape(g, pool, gr);
  for (let i = 0; i < 12; i++) { const x = 1505 + hash(i, 40) * 105, y = 514 + hash(40, i) * 32; line(g, [[x, y], [x + 8, y]], i % 3 ? 'rgba(235,250,240,0.75)' : 'rgba(250,208,140,0.8)', 1.2); }
  // an irrigation channel leads from the pool to two gardens
  const chan = spline([[1566, 560], [1560, 584], [1576, 608], [1568, 630], [1548, 642]], 16), branch = spline([[1570, 604], [1590, 612], [1600, 630]], 12);
  for (const c of [chan, branch]) { line(g, c, '#b8905c', 11); line(g, c, '#f0dcae', 8.6); line(g, c, '#3fa8a4', 5.4); line(g, c, 'rgba(226,252,240,0.75)', 1.2, [7, 12]); }
  for (const [x, y, w] of [[1512, 664, 0], [1578, 646, 52], [1384, 660, 46]] as const) if (w) garden(x, y, w, 18);
  deco(592, (q) => { poly(q, [[1544, 590], [1584, 588], [1586, 598], [1546, 600]], '#b98a55'); for (let u = 1548; u < 1584; u += 6) line(q, [[u, 590], [u + 1, 599]], '#7a5330', 1); });
  const mud: [number, number, number, number][] = [
    [1386, 486, 1, 1], [1418, 498, 0.9, 0], [1372, 512, 0.95, 4], [1446, 470, 0.85, 2],
    [1520, 462, 0.9, 4], [1568, 452, 0.85, 3], [1612, 464, 0.95, 0], [1586, 476, 0.75, 2],
    [1682, 490, 1, 2], [1720, 504, 1, 1], [1758, 522, 0.85, 0], [1696, 530, 0.8, 0],
    [1394, 582, 0.9, 3], [1378, 610, 1, 0], [1440, 640, 0.95, 4], [1498, 626, 0.8, 2],
    [1634, 634, 1, 1], [1674, 650, 0.9, 0], [1602, 656, 0.85, 4], [1760, 626, 0.9, 3], [1800, 638, 0.8, 0]];
  mud.forEach(([x, y, k, kind], n) => { cast(x, y, 34 * k, 9 * k); deco(y, (q) => adobe(q, x, y, k * 1.12, kind, n * 3 % 13)); });
  const palm = treeSet(oasisTheme, 'round', 42, [1, 2, 3, 4], [0.1, 2.4]);
  grove(palm, [[1474, 512], [1488, 496], [1540, 494], [1636, 506], [1652, 532], [1470, 552], [1500, 566], [1622, 564], [1650, 558], [1354, 560], [1800, 520], [1404, 456], [1732, 468], [1608, 570], [1530, 572], [1724, 640], [1466, 644], [1344, 500], [1780, 566]]);
  ([[1476, 670, 1, 1.1], [1514, 674, 1, 1.04], [1550, 670, 1, 0.96]] as const).forEach(([x, y, f, k], i) => deco(y, (q) => F.camel(q, x, y, f, k, i < 3)));
  folks([[1456, 668], [1412, 556], [1455, 590], [1660, 590], [1546, 476], [1650, 662], [1704, 550], [1430, 516]], 5);
  deco(585, (q) => {
    for (const [x, y, c] of [[1696, 588, '#b8503c'], [1346, 540, '#3f7890'], [1735, 556, '#cc8a2c']] as const) {
      for (const dx of [-11, 11]) line(q, [[x + dx, y], [x + dx, y - 14]], '#7a5330', 1.6);
      for (let i = 0; i < 5; i++) poly(q, [[x - 14 + i * 6, y - 19], [x - 8 + i * 6, y - 19], [x - 7 + i * 6, y - 12], [x - 13 + i * 6, y - 12]], i % 2 ? '#f8e8c8' : c);
      for (let i = 0; i < 4; i++) ellipse(q, x - 8 + i * 5.4, y - 3, 2.8, 2.8, ['#b8703c', '#8c4228', '#c89840'][i % 3]!);
    }
  });
}

const QUAY_W: P[] = [[308, 1038], [297, 1012], [294, 975], [298, 935], [318, 896], [348, 871], [392, 858], [430, 862]];
const QUAY_E: P[] = [[482, 872], [507, 892], [524, 918], [531, 955], [534, 996], [533, 1036]];
/** The harbour water and one unbroken wall each side of the river mouth. */
function harbour(g: G): void {
  const west = spline(QUAY_W, 24), east = spline(QUAY_E, 24);
  const water = g.createLinearGradient(0, 858, 0, 1080); water.addColorStop(0, '#71b0ac'); water.addColorStop(0.35, '#55a0a2'); water.addColorStop(0.62, 'rgba(78,152,160,0.92)'); water.addColorStop(0.86, 'rgba(78,152,160,0)');
  poly(g, [[302, 1100], ...west, [446, 868], [466, 866], ...east, [538, 1100]], water);
  for (const wall of [west, east]) {
    line(g, wall.map(([u, v]): P => [u + (415 - u) * 0.07, v + (960 - v) * 0.07]), 'rgba(20,60,84,0.22)', 11);
    poly(g, [...wall.map(([u, v]): P => [u, v - 4]), ...wall.slice().reverse().map(([u, v]): P => [u, v + 9])], '#8f7f6a');
    for (let i = 4; i < wall.length - 4; i += 9) { const [u, v] = wall[i]!; line(g, [[u, v - 2], [u, v + 8]], 'rgba(60,44,40,0.45)', 1.3); }
    line(g, wall.map(([u, v]): P => [u, v + 3]), 'rgba(60,44,40,0.3)', 1);
    line(g, wall.map(([u, v]): P => [u, v + 10]), 'rgba(236,248,240,0.65)', 1.6);
    line(g, wall.map(([u, v]): P => [u, v - 5]), '#e0cca2', 7);
    line(g, wall.map(([u, v]): P => [u - 0.6, v - 6.6]), '#f2e2bc', 2);
  }
  for (const [u, v] of [[430, 862], [482, 872], [308, 1040], [533, 1038]] as const) { ellipse(g, u, v + 4, 8, 6, '#8f7f6a'); ellipse(g, u, v - 4, 8.4, 5, '#e8d6ac'); }
  for (let i = 0; i < 40; i++) { const u = 320 + hash(i, 71) * 190, v = 885 + hash(71, i) * 150; line(g, [[u, v], [u + 5, v - 2], [u + 11, v]], 'rgba(226,246,236,0.5)', 1.2); }
}

async function bay(g: G): Promise<void> {
  harbour(g);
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
  const home = (x: number, y: number, kind: number, s: number, k = 1) => { cast(x, y, 38 * k, 9 * k); deco(y, (q) => F.cottage(q, x, y, k, kind, s)); };
  // the quay street: joined, stepping, every front different
  home(252, 836, 2, 1, 0.95); home(281, 842, 0, 2); home(315, 834, 3, 0); home(344, 836, 5, 5, 0.9); home(375, 824, 1, 4, 0.9); home(403, 812, 2, 7, 0.85);
  home(534, 862, 0, 6, 0.9); home(520, 834, 4, 3, 0.8);
  // two lanes of houses behind, in loose groups
  home(108, 866, 1, 8); home(146, 848, 2, 3, 0.9); home(172, 870, 5, 9); home(198, 850, 4, 6, 0.85);
  home(104, 940, 5, 4, 1.05); home(134, 928, 0, 7); home(174, 946, 3, 2); home(214, 932, 1, 5, 0.9); home(246, 942, 2, 0, 0.9);
  home(96, 996, 4, 1); home(140, 1004, 1, 9, 1.05); home(176, 994, 0, 3); home(212, 1016, 5, 8, 0.9); home(246, 1000, 3, 4, 0.9);
  for (const [x, y] of [[258, 862], [344, 860], [120, 1030]] as const) garden(x, y, 20, 10);
  jetty(g, [296, 946], [364, 954]); jetty(g, [302, 1006], [352, 1014]); jetty(g, [370, 863], [384, 908]);
  cast(572, 962, 90, 11); deco(968, (q) => F.lighthouse(q, 572, 962));
  deco(969, (q) => { for (let i = 0; i < 11; i++) stone(q, 552 + i * 4 + hash(i, 2) * 5, 969 + hash(2, i) * 8, 3 + hash(i, i) * 4, i + 3, '#93897c'); });
  for (const [x, y, w, f, hull, sail] of [[392, 940, 34, 1, '#b84a3a', '#f8eeda'], [462, 990, 50, -1, '#3f6f98', '#f2d8a0'], [384, 1046, 36, 1, '#d9a43c', '#e8886a']] as const) deco(y, (q) => F.boat(q, x, y, w, hull, sail, f));
  woods(COUNTRY, [...cluster(68, 940, 12, 30, 4, 12), ...cluster(520, 776, 60, 8, 8, 13), ...cluster(150, 812, 80, 16, 10, 13), [152, 968], [66, 1030], [252, 1036], [600, 862], [612, 888], [590, 1010], [602, 1030], [62, 870]], 28);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(70, 778, 40, 26, 8, 11), ...cluster(615, 800, 40, 20, 6, 11)], 30);
  folks([[238, 886], [276, 920], [340, 958], [150, 972], [310, 854], [196, 874], [394, 884], [552, 900], [160, 1018]], 2);
}

// ---------------------------------------------------------------- Kelp Hollow: a cutaway of the sea (kelp.ts)
async function kelp(g: G): Promise<void> {
  kelpCove(g, 678, 740, 552, 340);
  woods(COUNTRY, [[668, 800], [684, 792], [1232, 806], [1246, 820], [1224, 790]], 26);
}

// ---------------------------------------------------------------- Wildwood: a deep wood
export function fern(g: G, x: number, y: number, r: number, c = '#6c8a3a'): void {
  for (let i = -3; i <= 3; i++) { const ex = x + i * r * 0.36, ey = y - r * (1 - Math.abs(i) * 0.17); line(g, [[x, y], [x + i * r * 0.16, y - r * 0.75], [ex, ey]], c, 1.4); for (let t = 0.35; t < 1; t += 0.2) ellipse(g, x + (ex - x) * t, y + (ey - y) * t - 2, 3 * (1.1 - t), 1.4, c, i * 0.4); }
}
const WOOD: Kind[] = [['oak', 'deep'], ['fir', 'deep'], ['fir', 'deep'], ['pine', 'deep'], ['birch'], ['poplar', 'deep'], ['oak', 'autumn'], ['oak'], ['willow', 'deep']];
async function wild(g: G): Promise<void> {
  {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d')!;
    q.filter = 'blur(14px)'; shape(q, [[1250, 815], [1320, 758], [1440, 736], [1570, 726], [1700, 732], [1815, 712], [1868, 810], [1852, 990], [1760, 1030], [1560, 1018], [1420, 1036], [1320, 1010], [1256, 950], [1234, 870]], 'rgba(40,62,40,0.88)'); q.filter = 'none';
    const m = document.createElement('canvas'); m.width = W; m.height = H; const mq = m.getContext('2d')!, img = mq.createImageData(W, H), rf = riverField();
    for (let i = 0; i < W * H; i++) img.data[i * 4 + 3] = 255 * smooth(3, -2, rf[i]!);
    mq.putImageData(img, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(m, 0, 0); g.drawImage(c, 0, 0);
  }
  const open = (x: number, y: number) => Math.hypot((x - 1494) / 196, (y - 948) / 100) > 1 && Math.hypot((x - 1700) / 66, (y - 918) / 46) > 1 && Math.abs(x - (1650 - (y - 920) * 0.1)) > 30;
  // back layer: small trees in pale mist
  woods(WOOD, [...cluster(1562, 756, 300, 28, 80, 13), ...cluster(1560, 778, 320, 26, 44, 16)].filter(([x, y]) => open(x, y)), 40);
  flush(g);
  const mist = (y: number, ry: number, a: number) => { g.save(); g.translate(1556, y); g.scale(1, ry / 320); const m = g.createRadialGradient(0, 0, 60, 0, 0, 320); m.addColorStop(0, `rgba(188,206,164,${a})`); m.addColorStop(1, 'rgba(188,206,164,0)'); ellipse(g, 0, 0, 320, 320, m); g.restore(); };
  mist(790, 74, 0.6);
  // middle layer
  woods(WOOD, [...cluster(1390, 838, 160, 40, 24, 20), ...cluster(1610, 826, 150, 36, 18, 20), ...cluster(1800, 868, 80, 90, 14, 19)].filter(([x, y]) => open(x, y)), 58);
  flush(g);
  mist(850, 56, 0.34);
  // the clearing: a warm lit floor
  for (const [rx, ry, c, a] of [[210, 100, '#8c9a44', 0.95], [160, 76, '#c2b04e', 0.85], [100, 48, '#f0d470', 0.7]] as const) { g.save(); g.translate(1490, 946); g.scale(1, ry / rx); glow(g, 0, 0, rx * 1.2, c, a); g.restore(); }
  for (let i = 0; i < 200; i++) { const a = hash(i, 84) * 6.283, r = Math.sqrt(hash(84, i)), x = 1494 + Math.cos(a) * r * 180, y = 948 + Math.sin(a) * r * 90; tuft(g, x, y, i % 3 ? 'rgba(232,214,108,0.7)' : 'rgba(84,108,40,0.6)'); }
  for (const [x, y, r] of [[1772, 790, 9], [1786, 796, 7], [1762, 782, 6], [1652, 852, 5], [1676, 926, 6], [1630, 978, 5], [1658, 1012, 7]] as const) stone(g, x, y, r, x, '#8c887a');
  woods(WOOD, [...cluster(1286, 930, 56, 78, 11, 22), ...cluster(1806, 966, 50, 60, 8, 22)].filter(([x, y]) => open(x, y)), 70);
  woods([['bush', 'deep'], ['bush'], ['bush', 'autumn']], cluster(1550, 900, 320, 140, 44, 22).filter(([x, y]) => open(x, y)), 34);
  // front layer: big dark trees frame the glade
  for (const [x, y, h, s] of [[1282, 1008, 134, 1], [1312, 1042, 104, 3], [1806, 1030, 146, 2], [1778, 1060, 108, 5], [1586, 1036, 70, 6], [1452, 1056, 56, 7]] as const) deco(y, (q) => F.tree(q, x, y, h, s % 3 === 2 ? 'fir' : 'oak', s, 'deep'));
  for (const [x, y, h, s] of [[1318, 946, 132, 0], [1570, 866, 100, 4]] as const) { cast(x, y, h); deco(y, (q) => F.tree(q, x, y, h, 'oak', s, 'deep')); }
  // the old owl tree, with a real branch
  deco(934, (q) => {
    F.tree(q, 1736, 934, 134, 'oak', 8, 'deep');
    line(q, [[1734, 934], [1731, 896], [1734, 870]], '#5c412c', 13); line(q, [[1731, 901], [1712, 908], [1690, 906], [1668, 898]], '#5c412c', 7); line(q, [[1728, 899], [1712, 905], [1690, 903], [1670, 896]], '#a07c52', 2); line(q, [[1672, 899], [1662, 888]], '#5c412c', 3);
    for (const [u, v] of [[1662, 886], [1668, 890], [1658, 892], [1671, 884]] as const) ellipse(q, u, v, 5.4, 3, '#6a8440', u);
    B.owl(q, 1693, 905, 30);
  });
  const beast = (x: number, y: number, draw: (q: G) => void) => deco(y, draw);
  beast(1462, 928, (q) => B.deer(q, 1456, 928, 68, 1, 'stag')); beast(1512, 938, (q) => B.deer(q, 1514, 938, 34, -1, 'fawn'));
  beast(1590, 920, (q) => B.deer(q, 1580, 920, 50, -1, 'hind'));
  beast(1410, 996, (q) => B.bear(q, 1404, 996, 56, 1));
  beast(992, 992, (q) => B.fox(q, 1558, 992, 38, -1));
  beast(974, 974, (q) => { B.rabbit(q, 1486, 974, 22, 1); B.rabbit(q, 1514, 982, 18, -1, '#a89484'); });
  beast(950, 950, (q) => B.badger(q, 1688, 954, 19, 1)); beast(964, 964, (q) => B.otter(q, 1646, 964, 19, -1));
  beast(968, 968, (q) => B.hedgehog(q, 1452, 968, 14, 1)); beast(974, 974, (q) => B.squirrel(q, 1330, 976, 22, 1)); beast(1006, 1006, (q) => B.boar(q, 1692, 1006, 30, -1));
  deco(946, (q) => { ellipse(q, 1548, 950, 30, 4, 'rgba(30,30,20,0.35)'); line(q, [[1520, 948], [1568, 938]], '#5c4028', 9); line(q, [[1522, 945], [1566, 936]], '#8a6844', 2.4); for (const u of [1526, 1544]) ellipse(q, u, 944 - (u - 1520) * 0.2, 5, 2, '#7c9438'); ellipse(q, 1568, 938, 3.6, 5, '#c8a470'); ellipse(q, 1568, 938, 1.4, 2, '#8a6440'); });
  for (const [x, y, r] of [[1356, 1012, 14], [1446, 1020, 10], [1300, 988, 18], [1480, 1044, 17], [1600, 1048, 16], [1716, 1040, 14], [1384, 884, 13], [1620, 884, 11], [1724, 858, 12], [1532, 1016, 9]] as const) deco(y, (q) => { fern(q, x, y, r, '#5c7c34'); fern(q, x + 7, y + 3, r * 0.65, '#a4ac4c'); });
  deco(1040, (q) => { for (const [x, y] of [[1338, 1022], [1348, 1027], [1520, 1020], [1528, 1025]] as const) { line(q, [[x, y], [x, y - 5]], '#f4ead8', 2); ellipse(q, x, y - 6, 4, 2.6, '#c84a38'); ellipse(q, x - 1, y - 7, 0.9, 0.7, '#fff'); } });
  // shafts of low sun fall through the canopy into the clearing
  deco(2000, (q) => {
    q.save(); q.globalCompositeOperation = 'screen';
    for (const [x, w, ex, ey, a] of [[1346, 20, 1450, 976, 0.34], [1394, 34, 1520, 958, 0.26], [1452, 14, 1566, 944, 0.3]] as const) {
      const gr = q.createLinearGradient(x, 760, ex, ey); gr.addColorStop(0, 'rgba(255,226,140,0)'); gr.addColorStop(0.45, `rgba(255,226,140,${a})`); gr.addColorStop(1, 'rgba(255,226,140,0)');
      poly(q, [[x, 756], [x + w, 756], [ex + w * 1.6, ey], [ex - w, ey + 8]], gr);
    }
    for (let i = 0; i < 40; i++) ellipse(q, 1380 + hash(i, 33) * 230, 850 + hash(33, i) * 130, 1.2, 1.2, 'rgba(255,240,170,0.9)');
    q.restore();
  });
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
export async function redDust(g: G): Promise<void> {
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
  conn([1624, 172], [1672, 160]); conn([1672, 160], [1722, 180]); conn([1624, 172], [1618, 222]);
  dome(1672, 160, 31); dome(1622, 174, 20); dome(1724, 182, 22);
  module(1616, 228, 36);
  stand(1760, 184, (q) => { // rocket
    for (const d of [-1, 1]) poly(q, [[d * 5, -14], [d * 12, 0], [d * 5, -4]], '#c84c3a');
    q.beginPath(); q.moveTo(-6, -3); q.bezierCurveTo(-9, -22, -5, -34, 0, -42); q.bezierCurveTo(5, -34, 9, -22, 6, -3); q.closePath(); q.fillStyle = '#eef2fa'; q.fill(); q.fillStyle = '#c84c3a'; q.fillRect(-5, -34, 10, 4); ellipse(q, 0, -23, 3, 3, '#6ab8d8'); });
  stand(1566, 182, (q) => { line(q, [[0, 0], [0, -28]], '#dfe5ee', 2.2); ellipse(q, 0, -29, 12, 8, '#eef2f8', -0.6); ellipse(q, 1, -30, 8, 5, '#aab6cc', -0.6); line(q, [[0, -30], [9, -39]], '#dfe5ee', 1.2); ellipse(q, 9, -39, 1.8, 1.8, '#ff6a5a'); });
  for (const [x0, y0, n] of [[1586, 280, 4], [1606, 306, 3]] as const) for (let i = 0; i < n; i++) stand(x0 + i * 22, y0 + Math.abs(i - 1.5) * -2 + i * 2.5, (q) => { line(q, [[0, -6], [0, 1]], '#c8ceda', 2); poly(q, [[-8, -11], [9, -11], [12, -2], [-11, -2]], '#3a5c9c'); line(q, [[-1, -11], [-2, -2]], '#a8c4f4', 0.8); line(q, [[-9, -6], [10, -6]], '#a8c4f4', 0.8); line(q, [[-8, -11], [9, -11]], '#eef4ff', 1.2); });
  deco(262, (q) => F.rover(q, 1724, 264));
  ([[1662, 236], [1684, 242], [1752, 236]] as const).forEach(([x, y], i) => deco(y, (q) => F.astronaut(q, x, y, i + 1)));
  flush(g);
}

export async function compose(g: G): Promise<void> {
  g.drawImage(ground(), 0, 0, W, H);
  riverShine(g);
  sky(g);
  // mountains only behind the fjord; between beach and meadow one soft distant ridge
  for (const [x, b, w, h, s] of [[46, 234, 190, 104, 2], [140, 246, 130, 58, 11], [214, 222, 210, 108, 4], [356, 236, 250, 134, 6], [456, 248, 120, 64, 13], [520, 264, 170, 82, 8], [600, 296, 120, 46, 15]] as const) mountain(g, x, b, w, h, s, { far: s > 10 ? 0.3 : 0 });
  // low hills, solid, their feet on the meadow behind the coast
  for (const [x, y, rx, h, c] of [[660, 330, 74, 30, '#8a9a6c'], [760, 336, 100, 40, '#98a062'], [884, 332, 92, 34, '#8c9a68'], [966, 334, 66, 24, '#a2a258'], [1270, 348, 88, 28, '#a8a25c'], [1356, 368, 74, 24, '#b8a464']] as const) {
    const gr = g.createLinearGradient(0, y - h, 0, y + 9); gr.addColorStop(0, '#c6bc74'); gr.addColorStop(0.45, c); gr.addColorStop(0.7, rgba('#8a9456', 0.9)); gr.addColorStop(1, rgba('#98985a', 0));
    g.beginPath(); g.moveTo(x - rx, y + 6); g.bezierCurveTo(x - rx * 0.6, y - h * 0.2, x - rx * 0.4, y - h, x, y - h); g.bezierCurveTo(x + rx * 0.45, y - h, x + rx * 0.6, y - h * 0.25, x + rx, y + 6); g.quadraticCurveTo(x, y + 16, x - rx, y + 6); g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    soft(g, x + rx * 0.45, y - h * 0.45, rx * 0.6, h * 0.5, '#566c4c', 0.6); soft(g, x - rx * 0.3, y - h * 0.75, rx * 0.55, h * 0.45, '#ecd07c', 0.75);
    for (let i = 0; i < 26; i++) tuft(g, x + (hash(x, i) - 0.5) * rx * 1.5, y - hash(i, x) * h * 0.8 + 6, i % 2 ? 'rgba(70,88,40,0.5)' : 'rgba(232,214,130,0.6)');
    g.restore();
    for (let i = 0; i < 5; i++) { const u = x + rx * (0.1 + i * 0.13), v = y - h * (0.62 - i * 0.14) + (i % 2) * 5; F.tree(g, u, v, 15 + hash(i, x) * 10, 'fir', i + Math.floor(x), 'deep'); }
  }
  birds(g, 455, 100, 3, '#dfeaf8');
  // grass: tufts in drifts, a few flowers, waves on the sea
  for (let i = 0; i < 4200; i++) {
    const x = hash(i, 80) * W, y = 330 + hash(80, i) * 740;
    if (land(x, y) < 20 || wet(x, y) < 8) continue;
    if (x > 1300 && y < 700 + (x < 1420 ? -40 : 0)) { if (i % 2) ellipse(g, x, y, 1.3, 0.7, 'rgba(150,96,50,0.45)'); continue; }
    if (x < 640 && y < 420) continue;
    if (vnoise(x / 70, y / 70) < 0.62) continue;
    if (i % 29 === 0) for (let j = 0; j < 4; j++) flower(g, x + hash(i, j) * 16, y + hash(j, i) * 9, ['#f8eedc', '#d98a9a', '#e8b848', '#b49ac8'][(i >> 2) % 4]!, 1.5);
    else tuft(g, x, y, i % 3 ? 'rgba(76,88,36,0.5)' : 'rgba(232,212,120,0.5)');
  }
  for (let i = 0; i < 170; i++) { const x = hash(i, 90) * W, y = 340 + hash(90, i) * 740; const d = land(x, y); if (d > 4 && d < 13 && wet(x, y) > 12) stone(g, x, y, 2 + hash(i, 91) * 4, i); }
  for (const [x, y, r] of [[14, 760, 12], [32, 770, 7], [1900, 700, 11], [24, 455, 9]] as const) stone(g, x, y, r, x + 1);
  g.save(); g.beginPath(); curve(g, COAST, true); g.clip();
  const patch = (x: number, y: number, rx: number, ry: number, c: string, a: number) => { if (wet(x, y) > 14) soft(g, x, y, rx * 1.35, ry * 1.35, c, a); };
  for (const [x, y, rx, ry] of [[640, 460, 60, 34], [610, 690, 74, 30], [1230, 620, 62, 40], [1130, 730, 84, 26], [830, 742, 70, 16], [210, 756, 100, 20], [400, 450, 40, 24], [1250, 440, 56, 30]] as const) { patch(x, y, rx, ry, '#b87a34', 0.5); patch(x - rx * 0.5, y - ry * 0.3, rx * 0.6, ry * 0.6, '#d8b450', 0.45); }
  for (const [x, y, rx, ry] of [[660, 560, 50, 44], [1215, 520, 40, 56], [790, 420, 60, 24], [1060, 720, 66, 24], [130, 730, 66, 22], [620, 790, 44, 50], [350, 640, 46, 30], [1050, 395, 80, 22]] as const) patch(x, y, rx, ry, '#66763a', 0.4);
  g.restore();
  hedge([[622, 632], [640, 684], [652, 742], [690, 770]]); hedge([[1214, 596], [1232, 640], [1226, 698]]); hedge([[1040, 728], [1100, 742], [1160, 732]]); hedge([[96, 738], [150, 746], [214, 734]]); hedge([[610, 470], [650, 488], [668, 532]]); hedge([[1030, 394], [1078, 404], [1128, 394]]);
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
  g.save(); g.translate(RP.x - 134, RP.y - 14); g.scale(0.92, 0.92); /* inside the 4:3 crop */ g.translate(-RP.x, -RP.y); await redDust(g); g.restore();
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


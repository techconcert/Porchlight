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
    if (wet(x, y) < 10 || (x > 1240 && y > 880 && (land(x, y) < h * 0.45 || y > 1006))) continue;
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
  hall(52, 388, 1, 2, 3); bowed(108, 408, 70, 2); hall(166, 384, 1.05, 3, 0); bowed(192, 408, 96, 4); hall(268, 392, 1.1, 1, 1); hall(318, 404, 0.9, 4, 2); bowed(372, 408, 60, 5); hall(508, 394, 1, 1, 3); bowed(552, 354, 56, 8); hall(498, 300, 0.7, 2, 4);
  woods([['fir', 'deep'], ['fir', 'deep'], ['fir'], ['pine', 'deep']], [...cluster(22, 262, 22, 20, 5, 9), ...cluster(212, 254, 14, 10, 3, 10), ...cluster(352, 260, 16, 14, 4, 10), ...cluster(560, 300, 50, 26, 15, 11), ...cluster(16, 400, 14, 18, 3, 9), ...cluster(234, 428, 22, 8, 4, 10), ...cluster(410, 336, 14, 12, 3, 9), [590, 340], [482, 390]], 32);
  for (const [x, y] of [[138, 424], [446, 418]] as const) deco(y, (q) => { // stockfish racks
    line(q, [[x - 14, y], [x - 9, y - 17], [x - 4, y]], '#6a4426', 1.8); line(q, [[x + 4, y], [x + 9, y - 17], [x + 14, y]], '#6a4426', 1.8); line(q, [[x - 11, y - 15], [x + 11, y - 15]], '#6a4426', 1.8);
    for (let i = -3; i <= 3; i++) ellipse(q, x + i * 2.8, y - 10, 1.2, 4, '#d9d2bc');
  });
  folks([[132, 294], [206, 296], [138, 402], [232, 414], [296, 408], [406, 376]], 7);
 
  deco(334, (q) => longship(q, 82, 340, 54, '#a83a30'));
  deco(352, (q) => longship(q, 192, 346, 44, '#3f5f86', -1));
}

/** A terraced hill: grass flanks with a soft irregular foot, narrow fields that follow its contours and shrink uphill, each held by an earth bank, grass and trees on top. */
export function paddies(g: G, x: number, y: number, w: number, h: number): void {
  const L = x - w / 2, R = x + w / 2;
  const foot: P[] = [[L - 30, y + 6], [L - 8, y - h * 0.24], [L + w * 0.12, y - h * 0.56], [L + w * 0.3, y - h * 0.9], [L + w * 0.5, y - h * 1.08], [L + w * 0.68, y - h * 0.98], [L + w * 0.86, y - h * 0.62], [R + 12, y - h * 0.3], [R + 34, y], [R + 2, y + 13], [L + w * 0.62, y + 19], [L + w * 0.3, y + 13], [L, y + 17]];
  ellipse(g, x + 24, y + 9, w * 0.62, 14, 'rgba(52,34,70,0.24)');
  const body = g.createLinearGradient(L, y - h, R, y); body.addColorStop(0, '#aab054'); body.addColorStop(0.55, '#849246'); body.addColorStop(1, '#566c3c');
  shape(g, foot, body);
  g.save(); g.beginPath(); curve(g, foot, true); g.clip();
  for (let i = 0; i < 5; i++) {
    // a contour: a crooked ring round the hill, only its near side seen
    const cx = x + [0, -7, 5, -3, 4][i]!, cy = y - h * 0.2 - i * h * 0.165, rx = w * (0.6 - i * 0.078), ry = h * (0.24 - i * 0.02);
    const front: P[] = Array.from({ length: 13 }, (_, j): P => { const a = Math.PI * (1.08 - (j / 12) * 1.16), n = vnoise(j * 0.65, i * 9 + 2) - 0.5; return [cx + Math.cos(a) * rx * (1 + n * 0.3), cy + Math.sin(a) * ry + n * 11]; });
    const depth = (j: number) => Math.sin((j / 12) * Math.PI), back = (k: number): P[] => front.map(([u, v], j): P => [u, v - 3 - depth(j) * k]);
    poly(g, [...front.map(([u, v], j): P => [u, v + 2 + depth(j) * 5]), ...back(2).reverse()], '#7a5630');
    line(g, front.map(([u, v], j): P => [u, v + 2 + depth(j) * 5]), 'rgba(50,56,30,0.6)', 2);
    const col = ['#b9b650', '#74aca6', '#d8b84c', '#8ea642', '#86bab0'][i]!;
    poly(g, [...front, ...back(13 - i).reverse()], col);
    const water = i === 1 || i === 4;
    for (let j = 1; j < 24; j++) { const t = j / 2, k = Math.floor(t), f = t - k, u = front[k]![0] + (front[Math.min(12, k + 1)]![0] - front[k]![0]) * f, v = front[k]![1] + (front[Math.min(12, k + 1)]![1] - front[k]![1]) * f - 3 - depth(k + f) * (3 + (j % 2) * (6 - i));
      if (water && j % 2) line(g, [[u - 5, v], [u + 5, v]], 'rgba(240,252,244,0.75)', 1.1); else line(g, [[u, v + 1], [u + 0.8, v - 3.5]], water ? '#4f7a34' : i === 2 ? '#8a6a20' : '#55762a', 1.3); }
    line(g, front, '#ece08a', 1.3);
    // the field runs out into grass at its two ends
    for (const j of [0, 1, 11, 12]) { const [u, v] = front[j]!; shape(g, blobPts(u + (j < 6 ? -3 : 3), v - 1, 8, 5, i + j, 0.45, 9), j < 6 ? '#94a04a' : '#6c823e'); }
  }
  const lit = g.createLinearGradient(L, y - h, R + 20, y); lit.addColorStop(0, 'rgba(255,224,140,0.24)'); lit.addColorStop(0.55, 'rgba(255,224,140,0)'); lit.addColorStop(1, 'rgba(50,30,70,0.3)'); g.fillStyle = lit; g.fillRect(L - 40, y - h - 20, w + 100, h + 50);
  g.restore();
  line(g, foot.slice(0, 5), 'rgba(232,226,130,0.7)', 2); line(g, foot.slice(4, 10), 'rgba(52,58,40,0.45)', 2.4);
  // bushes on the flanks and between the fields, so no two steps end alike
  for (const [u, v, k] of [[0.16, 0.5, 0.62], [0.87, 0.5, 0.7], [0.27, 0.68, 0.55], [0.8, 0.2, 0.6], [0.1, 0.12, 0.55], [0.66, 0.66, 0.45]] as const) F.tree(g, L + u * w, y - v * h, 24 * k, 'bush', Math.floor(hash(u, v) * 90), k > 0.58 ? 'deep' : 'autumn');
  for (let i = 0; i < 22; i++) tuft(g, L - 26 + (w + 56) * (i / 21), y + 8 + Math.sin((i / 21) * Math.PI) * 9 + (i % 3) * 2, i % 2 ? '#66763a' : '#a8ac4c');
  for (const [u, v, k] of [[0.42, 0.96, 1], [0.52, 1.04, 1.3], [0.63, 0.98, 1.05], [0.33, 0.83, 0.8], [0.74, 0.83, 0.85], [0.06, 0.28, 0.9], [0.94, 0.3, 0.95], [1.06, 0.08, 0.75], [-0.08, 0.02, 0.8]] as const) F.tree(g, L + u * w, y - v * h, 26 * k, k > 1.1 ? 'blossom' : k > 0.9 ? 'pine' : 'bush', Math.floor(hash(v, u) * 90), 'deep');
}

async function lanternValley(g: G): Promise<void> {
  deco(540, (q) => paddies(q, 176, 540, 164, 100));
  woods([['bush'], ['bush', 'autumn'], ['pine', 'deep'], ['bush', 'deep']], [[76, 540], [82, 514], [272, 484], [258, 462]], 24);
    deco(336, (q) => { for (const [x, y, r] of [[496, 330, 9], [516, 332, 10], [506, 322, 8], [524, 340, 6], [490, 340, 5]] as const) { stone(q, x, y, r, x, '#9a9698'); ellipse(q, x, y - r * 0.45, r * 0.7, r * 0.25, '#f6f8fc'); } });
  path(g, [[76, 610], [132, 636], [196, 646], [262, 636], [340, 618], [408, 578], [470, 562], [540, 620], [640, 565]], 6);
  path(g, [[262, 636], [278, 578], [318, 548]], 4); path(g, [[196, 646], [230, 700], [300, 716], [384, 694], [450, 674], [540, 622]], 4);
  // two small squares, stone paved
  for (const [x, y, rx] of [[186, 645, 56], [527, 624, 44]] as const) { shape(g, blobPts(x, y, rx, rx * 0.42, x, 0.1, 16), '#d8c294'); for (let i = 0; i < 40; i++) ellipse(g, x + (hash(i, x) - 0.5) * rx * 1.5, y + (hash(x, i) - 0.5) * rx * 0.55, 2.6, 1.4, 'rgba(150,120,82,0.45)'); }
  const house = (x: number, y: number, kind: number, s: number, k = 1) => { cast(x, y, 40 * k, 9 * k); deco(y, (q) => F.minka(q, x, y, k, kind, s)); };
  // the pagoda court
  cast(310, 544, 120, 13); deco(544, (q) => F.pagoda(q, 310, 544, 1.05));
  house(276, 556, 4, 1, 0.9); house(346, 548, 2, 2, 0.95); house(372, 532, 0, 3, 0.85); house(338, 576, 3, 4, 0.9);
  // the west square
  house(122, 616, 0, 0, 0.9); house(154, 604, 1, 4, 1); house(192, 610, 2, 5, 0.95); house(228, 604, 4, 2, 0.95);
  house(106, 648, 3, 1, 0.9); house(262, 624, 0, 3, 0.9);
  house(130, 682, 1, 6, 1.05); house(170, 690, 4, 7, 0.95); house(212, 684, 0, 2, 1); house(248, 668, 2, 7, 0.9);
  // the east square, over the river
  house(494, 592, 4, 3, 0.9); house(528, 584, 0, 5, 1); house(562, 596, 1, 1, 0.95);
  house(472, 620, 2, 8, 0.85); house(586, 626, 3, 2, 0.9);
  house(494, 656, 2, 3, 0.95); house(532, 666, 4, 6, 1); house(568, 654, 1, 9, 0.95);
  for (const [x, y] of [[96, 700], [592, 684]] as const) garden(x, y, 28, 14);
  const bridge = (x: number, y: number, w: number) => deco(y + 4, (q) => {
    ellipse(q, x, y + 6, w * 0.6, 5, 'rgba(20,50,66,0.3)');
    q.beginPath(); q.moveTo(x - w, y + 1); q.quadraticCurveTo(x, y - w * 0.8, x + w, y - 3); q.lineTo(x + w, y + 5); q.lineTo(x + w * 0.56, y + 5); q.quadraticCurveTo(x, y - w * 0.45, x - w * 0.56, y + 7); q.lineTo(x - w, y + 7); q.closePath(); q.fillStyle = '#c8b498'; q.fill();
    line(q, [[x - w, y - 7], [x, y - w * 0.4 - 10], [x + w, y - 11]], '#a83828', 2.4);
    for (let i = 0; i <= 6; i++) { const t = i / 6, px = x - w + 2 * w * t, py = y + 1 - Math.sin(t * Math.PI) * w * 0.4 - t * 4; line(q, [[px, py], [px, py - 9]], '#a83828', 1.8); }
  });
  bridge(406, 578, 30); bridge(384, 694, 28);
  woods([['blossom']], [[296, 596], [360, 596], [386, 560], [76, 608], [292, 660], [364, 684], [448, 546], [436, 590], [600, 594], [86, 676], [392, 540], [520, 724], [488, 500], [316, 452], [352, 466]], 30);
  woods([['pine'], ['oak'], ['willow'], ['bush'], ['poplar']], [...cluster(70, 670, 20, 30, 5, 14), ...cluster(586, 744, 40, 22, 7, 13), ...cluster(120, 750, 36, 12, 4, 14), ...cluster(360, 440, 30, 16, 5, 12), ...cluster(540, 500, 56, 40, 15, 15), ...cluster(390, 746, 40, 12, 4, 14)], 28);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(216, 448, 30, 14, 4, 11), ...cluster(605, 396, 34, 24, 7, 12)], 30);
  lanternString([158, 632], [214, 634], 4, 648); lanternString([500, 618], [556, 620], 4, 630);
  folks([[172, 646], [204, 656], [330, 626], [462, 564], [520, 620], [96, 630], [545, 634], [320, 700], [290, 572]], 1);
  deco(650, (q) => { F.hen(q, 190, 640, '#f8f0d8'); F.hen(q, 180, 648, '#f4d878'); });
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
  wash(g, 935, 570, 112, 40, '#8c9a48', 0.9, 11);
  path(g, [[640, 565], [720, 582], [790, 562], [840, 540], [900, 524], [970, 524], [1030, 540], [1084, 560], [1200, 552], [1300, 540]], 7);
  path(g, [[840, 540], [866, 600], [930, 622], [1010, 606], [1030, 540]], 6); path(g, [[930, 622], [916, 650], [911, 690], [902, 734], [888, 756]], 6); path(g, [[935, 524], [942, 508]], 6); path(g, [[790, 562], [776, 502], [773, 472], [762, 458], [756, 450]], 4); path(g, [[1084, 560], [1102, 608], [1122, 628], [1134, 640]], 4);
  shape(g, blobPts(974, 541, 34, 14, 8, 0.25, 14), '#6e7a38'); shape(g, blobPts(974, 540, 29, 11.5, 8, 0.25, 14), '#cbb27a'); shape(g, blobPts(974, 541, 25, 9, 8, 0.25, 14), '#4f929a'); line(g, [[958, 544], [968, 545]], 'rgba(226,246,236,0.7)', 1.2);
  for (const [u, v] of [[947, 541], [952, 547], [999, 536], [994, 531], [1001, 544]] as const) for (let j = -1; j <= 1; j++) { line(g, [[u + j * 2.4, v], [u + j * 4, v - 10 - (j ? 0 : 4)]], '#5c7a2c', 1.3); if (!j) ellipse(g, u, v - 14, 1.4, 3, '#7a4a28'); }
  for (const [u, v, f] of [[970, 539, 1], [985, 543, -1]] as const) { line(g, [[u - 7, v + 3], [u + 7, v + 3]], 'rgba(226,246,236,0.7)', 1); ellipse(g, u, v, 5.4, 3, '#f8f0dc'); ellipse(g, u + f * 4.4, v - 3.4, 2.4, 2.4, f > 0 ? '#3f6a4a' : '#f8f0dc'); poly(g, [[u + f * 6, v - 4], [u + f * 9.4, v - 3], [u + f * 6, v - 2]], '#e09030'); }
  deco(544, (q) => { q.fillStyle = '#a89c8a'; q.fillRect(886, 534, 14, 10); line(q, [[888, 535], [888, 520]], '#6a4426', 1.8); line(q, [[898, 535], [898, 520]], '#6a4426', 1.8); poly(q, [[882, 522], [893, 512], [904, 522]], '#b8862e'); });
  cast(940, 505, 110, 20); deco(505, (q) => keep(q, 930, 505));
  // tight groups, roofs overlapping: [x, y, size, kind]
  const cots: [number, number, number, number][] = [
    [742, 512, 0.9, 1], [776, 502, 1, 0], [812, 512, 0.9, 2], [728, 540, 1, 2], [764, 534, 0.95, 3], [800, 540, 1.05, 1], [748, 568, 0.95, 0], [790, 572, 0.9, 3],
    [1056, 510, 0.9, 0], [1092, 502, 1, 2], [1128, 514, 0.9, 1], [1074, 538, 1.05, 3], [1112, 536, 0.95, 0], [1146, 542, 0.85, 2], [1062, 566, 0.9, 1], [1122, 570, 0.9, 3],
    [824, 648, 0.95, 2], [858, 638, 1, 0], [892, 650, 0.9, 1], [842, 672, 1, 3], [878, 678, 0.85, 0]];
  cots.forEach(([x, y, k, kind], n) => { cast(x, y, 40 * k, 10 * k); deco(y, (q) => thatch(q, x, y, k * 1.15, kind, n * 7 % 11 + kind)); if (n % 5 === 1) deco(y + 1, (q) => smoke(q, x + 9, y - 42 * k, n)); });
  garden(692, 550, 26, 14); garden(1158, 586, 30, 16); garden(952, 648, 24, 16); garden(1085, 478, 24, 12);
  fence([[720, 582], [800, 590]]); fence([[1062, 586], [1140, 590]]);
  woods(COUNTRY, [...cluster(668, 488, 30, 46, 10, 13), ...cluster(1190, 494, 24, 34, 7, 13), ...cluster(962, 420, 78, 16, 13, 13), [720, 560], [860, 488], [1005, 480], [1002, 465], [690, 596], [860, 452], [1050, 458], [1000, 452]], 32);
  fence([[920, 668], [990, 658], [1045, 696], [1012, 732], [925, 724], [920, 668]]);
  ([[945, 686], [972, 678], [1008, 698], [958, 712], [992, 718], [935, 706], [995, 688], [1022, 706]] as const).forEach(([x, y], i) => deco(y, (q) => F.sheep(q, x, y, i + 1, i % 4 === 3 ? 0.7 : 1)));
  fence([[668, 634], [786, 624]]); fence([[1102, 420], [1198, 414]]);
  folks([[840, 556], [1030, 570], [770, 590], [1100, 592], [745, 668], [840, 700], [930, 632], [880, 530], [1010, 640]], 0);
  deco(560, (q) => { F.hen(q, 772, 556); F.hen(q, 784, 562, '#b06838', -1); F.hen(q, 1096, 552, '#e8c070', -1); });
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
  path(g, [[1200, 552], [1300, 540], [1380, 552], [1450, 585], [1560, 592], [1670, 575], [1750, 590], [1796, 566], [1787, 536]], 6, '#f4dca6');
  path(g, [[1450, 585], [1420, 530], [1470, 490], [1560, 478], [1660, 490], [1700, 540], [1670, 575]], 4, '#f4dca6');
  for (const [x, y, rx] of [[1402, 524, 52], [1736, 534, 52], [1420, 628, 46]] as const) shape(g, blobPts(x, y, rx, rx * 0.4, x, 0.14, 16), '#f6dfac');
  g.save(); g.translate(1562, 530); g.scale(1, 0.52); glow(g, 0, 0, 150, '#7c943c', 0.9); g.restore();
  for (let i = 0; i < 260; i++) { const a = hash(i, 41) * 6.283, r = 0.55 + hash(41, i) * 0.55; tuft(g, 1562 + Math.cos(a) * r * 112, 533 + Math.sin(a) * r * 56, i % 3 ? 'rgba(96,120,48,0.75)' : 'rgba(170,168,72,0.8)'); }
  // one stream leaves the pool through a gap in its bank and splits into ditches between four unlike fields
  const run = (pts: P[], w0: number, w1: number, col: string, extra = 0) => { const d = spline(pts, 14), n = d.length; const side = (k: number) => d.map((p, i): P => { const a = d[Math.max(0, i - 1)]!, b = d[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * (i / (n - 1))) / 2 + extra; return [p[0] - ((b[1] - a[1]) / l) * w * k, p[1] + ((b[0] - a[0]) / l) * w * k]; }); poly(g, [...side(1), ...side(-1).reverse()], col); };
  const stream: P[] = [[1560, 552], [1557, 576], [1568, 598], [1566, 622], [1562, 640]], ditches: P[][] = [[[1562, 640], [1530, 646], [1500, 644], [1482, 650]], [[1562, 638], [1596, 642], [1628, 650], [1644, 648]], [[1562, 640], [1566, 660], [1558, 678]]];
  const field = (pts: P[], col: string, row: string, s: number) => { poly(g, pts.map(([u, v]): P => [u, v + 3]), 'rgba(110,70,36,0.4)'); poly(g, pts, col); g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); for (let v = 618; v < 690; v += 6) for (let u = 1476; u < 1656; u += s) tuft(g, u + (v % 4), v + hash(u, v) * 2, row); g.restore(); };
  field([[1500, 620], [1552, 614], [1556, 636], [1530, 639], [1494, 635]], '#a8a44c', '#5c7428', 6);
  field([[1574, 618], [1618, 622], [1634, 640], [1598, 636], [1572, 632]], '#d8b450', '#8a6a24', 7);
  field([[1486, 656], [1500, 651], [1530, 653], [1553, 648], [1551, 672], [1520, 678], [1490, 672]], '#8a9a40', '#46682c', 9);
  field([[1574, 648], [1596, 650], [1634, 657], [1642, 668], [1610, 676], [1572, 670]], '#b8944c', '#62802e', 5);
  run(stream, 11, 7, '#b8905c', 3.4); ditches.forEach((d) => run(d, 5, 1.5, '#b8905c', 2));
  const pool = blobPts(1562, 530, 80, 34, 5, 0.26, 18);
  shape(g, blobPts(1562, 531, 89, 41, 5, 0.26, 18), '#c8a468');
  shape(g, blobPts(1562, 529, 82, 35, 5, 0.26, 18), '#8cc4a0');
  const gr = g.createRadialGradient(1550, 526, 8, 1562, 530, 82); gr.addColorStop(0, '#1d8c96'); gr.addColorStop(0.7, '#3fb0a8'); gr.addColorStop(1, '#a4dcc0');
  shape(g, pool, gr);
  run([[1560, 556], [1558, 570], [1562, 586]], 24, 9, '#8cc4a0');
  run(stream, 11, 7, '#52b4aa'); ditches.forEach((d) => run(d, 5, 1.2, '#52b4aa'));
  line(g, stream.slice(1), 'rgba(226,252,240,0.75)', 1.3, [7, 12]);
  for (let i = 0; i < 12; i++) { const x = 1505 + hash(i, 40) * 105, y = 514 + hash(40, i) * 32; line(g, [[x, y], [x + 8, y]], i % 3 ? 'rgba(235,250,240,0.75)' : 'rgba(250,208,140,0.8)', 1.2); }
  for (const [u, v] of [[1540, 560], [1580, 562], [1548, 604], [1586, 608], [1544, 648], [1580, 682]] as const) tuft(g, u, v, '#5c7428');
  deco(600, (q) => { ellipse(q, 1568, 602, 17, 4, 'rgba(60,30,30,0.25)'); poly(q, [[1550, 592], [1584, 589], [1585, 599], [1551, 602]], '#b98a55'); for (let u = 1555; u < 1584; u += 6) line(q, [[u, 591], [u + 1, 600]], '#7a5330', 1); });
  const mud: [number, number, number, number][] = [
    [1372, 494, 0.95, 1], [1406, 484, 1.05, 0], [1442, 496, 0.9, 2], [1354, 520, 1, 4], [1388, 514, 0.9, 2], [1426, 524, 0.95, 3],
    [1692, 494, 0.95, 2], [1728, 488, 1.05, 1], [1762, 506, 0.95, 0], [1714, 520, 0.9, 4], [1746, 532, 1, 3], [1786, 532, 0.85, 0],
    [1390, 604, 0.95, 3], [1424, 594, 1, 0], [1458, 610, 0.9, 4], [1374, 632, 0.9, 2], [1410, 634, 1, 1], [1448, 640, 0.9, 0],
    [1568, 462, 0.95, 4], [1602, 470, 0.85, 3]];
  mud.forEach(([x, y, k, kind], n) => { cast(x, y, 34 * k, 9 * k); deco(y, (q) => adobe(q, x, y, k * 1.14, kind, n * 3 % 13)); });
  const palm = treeSet(oasisTheme, 'round', 42, [1, 2, 3, 4], [0.1, 2.4]);
  grove(palm, [[1474, 512], [1488, 496], [1540, 494], [1636, 506], [1652, 532], [1470, 552], [1500, 566], [1622, 564], [1650, 558], [1336, 550], [1820, 520], [1372, 462], [1742, 456], [1608, 570], [1530, 572], [1478, 626], [1338, 596], [1330, 496], [1800, 570]]);
  ([[1672, 636, -1, 1.1], [1712, 642, -1, 1.04], [1752, 636, -1, 0.96]] as const).forEach(([x, y, f, k], i) => deco(y, (q) => F.camel(q, x, y, f, k, i < 3)));
  folks([[1636, 640], [1412, 556], [1455, 590], [1660, 590], [1540, 476], [1398, 660], [1704, 550], [1464, 528]], 5);
  deco(585, (q) => {
    for (const [x, y, c] of [[1696, 576, '#b8503c'], [1470, 556, '#3f7890'], [1738, 570, '#cc8a2c']] as const) {
      for (const dx of [-11, 11]) line(q, [[x + dx, y], [x + dx, y - 14]], '#7a5330', 1.6);
      for (let i = 0; i < 5; i++) poly(q, [[x - 14 + i * 6, y - 19], [x - 8 + i * 6, y - 19], [x - 7 + i * 6, y - 12], [x - 13 + i * 6, y - 12]], i % 2 ? '#f8e8c8' : c);
      for (let i = 0; i < 4; i++) ellipse(q, x - 8 + i * 5.4, y - 3, 2.8, 2.8, ['#b8703c', '#8c4228', '#c89840'][i % 3]!);
    }
  });
}

const QUAY_W: P[] = [[303, 1026], [298, 978], [305, 936], [323, 900], [350, 875], [388, 861], [432, 857]];
const QUAY_E: P[] = [[478, 862], [502, 878], [526, 909], [539, 953], [540, 998]];
/** The round harbour: water that follows the shore, one curved stone quay each side of the river mouth. */
function harbour(g: G): void {
  const water = g.createLinearGradient(0, 862, 0, 1085); water.addColorStop(0, '#6aaaa8'); water.addColorStop(0.4, '#4f9aa0'); water.addColorStop(0.75, 'rgba(70,142,156,0.9)'); water.addColorStop(1, 'rgba(70,142,156,0)');
  const rim: P[] = [...QUAY_W, [456, 862], ...QUAY_E, [552, 1052], [520, 1090], [420, 1100], [320, 1090], [292, 1056]];
  g.beginPath(); curve(g, rim, true); g.closePath(); g.fillStyle = water; g.fill();
  const joints = (pts: P[], col: string, w: number) => { g.save(); g.beginPath(); curve(g, pts); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([1.3, 11]); g.stroke(); g.restore(); };
  for (const wall of [QUAY_W, QUAY_E]) {
    const inward = wall.map(([u, v]): P => [u + (418 - u) * 0.1, v + (975 - v) * 0.1]);
    line(g, inward, 'rgba(14,46,70,0.25)', 9);
    line(g, wall.map(([u, v]): P => [u, v + 7]), '#77685a', 12);
    joints(wall.map(([u, v]): P => [u, v + 7]), 'rgba(48,36,32,0.55)', 10);
    line(g, wall.map(([u, v]): P => [u + (418 - u) * 0.06, v + 12 + (v > 960 ? 0 : 2)]), 'rgba(232,246,240,0.6)', 1.5, [14, 5]);
    line(g, wall, '#d8c6a0', 13);
    line(g, wall.map(([u, v]): P => [u, v - 4]), '#f4e6c4', 2);
    joints(wall, 'rgba(96,74,52,0.65)', 11.5);
  }
  // the quay dies away into the beach in loose blocks
  for (const [x, y, r] of [[303, 1032, 8], [296, 1042, 5.5], [308, 1046, 4], [540, 1004, 7.5], [547, 1016, 5], [536, 1020, 3.5], [434, 858, 7], [476, 862, 7]] as const) stone(g, x, y, r, x + y, '#cdbc98');
  for (let i = 0; i < 30; i++) { const a = hash(i, 71) * 6.283, r = Math.sqrt(hash(71, i)), u = 420 + Math.cos(a) * r * 92, v = 975 + Math.sin(a) * r * 80; line(g, [[u, v], [u + 5, v - 2], [u + 11, v]], 'rgba(226,246,236,0.5)', 1.2); }
}
/** Bollards, hung nets, crates and people on the quay. */
function quayLife(g: G): void {
  for (const [u, v] of [[299, 994], [305, 936], [329, 894], [368, 866], [412, 858], [498, 874], [520, 898], [537, 938], [540, 982]] as const) deco(v + 2, (q) => { ellipse(q, u + 2, v + 1, 5, 2, 'rgba(50,30,40,0.35)'); q.fillStyle = '#4c3a34'; q.fillRect(u - 2.6, v - 7, 5.2, 8); ellipse(q, u, v - 7, 3.6, 2, '#7a6458'); });
  for (const [u, v] of [[277, 966], [558, 902]] as const) deco(v + 20, (q) => {
    line(q, [[u - 9, v + 12], [u - 9, v - 14]], '#6a4426', 2.4); line(q, [[u + 9, v + 16], [u + 9, v - 10]], '#6a4426', 2.4); line(q, [[u - 9, v - 13], [u + 9, v - 9]], '#6a4426', 2);
    poly(q, [[u - 9, v - 13], [u + 9, v - 9], [u + 8, v + 6], [u, v + 11], [u - 8, v + 3]], 'rgba(92,112,104,0.45)');
    for (let i = -3; i <= 3; i++) { line(q, [[u + i * 2.8, v - 11 + i * 0.6], [u + i * 2.2, v + 7]], 'rgba(48,60,56,0.7)', 0.8); line(q, [[u - 8, v - 8 + (i + 3) * 2.6], [u + 8, v - 5 + (i + 3) * 2.6]], 'rgba(48,60,56,0.45)', 0.7); }
    for (const k of [-5, 1, 7]) ellipse(q, u + k, v - 11 + k * 0.2, 1.8, 2.4, '#d8583c');
  });
  for (const [u, v] of [[326, 880], [516, 876]] as const) deco(v, (q) => { for (const [dx, dy] of [[0, 0], [10, 1], [5, -8]] as const) { q.fillStyle = '#b0804c'; q.fillRect(u + dx - 4.5, v + dy - 8, 9, 8); q.strokeStyle = '#6a4426'; q.lineWidth = 1; q.strokeRect(u + dx - 4.5, v + dy - 8, 9, 8); } });
  folks([[298, 962], [532, 922], [392, 858]], 4, 17);
}

async function bay(g: G): Promise<void> {
  harbour(g);
  path(g, [[82, 884], [150, 868], [215, 888], [262, 904], [278, 955], [276, 1028]], 7);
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
  jetty(g, [305, 952], [362, 956], 11); jetty(g, [535, 958], [482, 961], 11); jetty(g, [354, 876], [381, 916], 11);
  quayLife(g);
  cast(572, 962, 90, 11); deco(968, (q) => F.lighthouse(q, 572, 962));
  deco(969, (q) => { for (let i = 0; i < 11; i++) stone(q, 552 + i * 4 + hash(i, 2) * 5, 969 + hash(2, i) * 8, 3 + hash(i, i) * 4, i + 3, '#93897c'); });
  for (const [x, y, w, f, hull, sail] of [[332, 1032, 34, 1, '#b84a3a', '#f8eeda'], [501, 1040, 42, -1, '#3f6f98', '#f2d8a0'], [408, 1064, 34, 1, '#d9a43c', '#e8886a']] as const) deco(y, (q) => F.boat(q, x, y, w, hull, sail, f));
  woods(COUNTRY, [...cluster(68, 940, 12, 30, 4, 12), ...cluster(520, 776, 60, 8, 8, 13), ...cluster(150, 812, 80, 16, 10, 13), [152, 968], [66, 1030], [252, 1036], [600, 862], [612, 888], [590, 1010], [602, 1030], [62, 870]], 28);
  woods([['fir', 'deep'], ['pine', 'deep']], [...cluster(70, 778, 40, 26, 8, 11), ...cluster(615, 800, 40, 20, 6, 11)], 30);
  folks([[238, 886], [276, 920], [150, 972], [310, 854], [196, 874], [394, 884], [552, 900], [160, 1018]], 2);
}

// ---------------------------------------------------------------- Kelp Hollow: a cutaway of the sea (kelp.ts)
/** One side of the cove as a sloping rock face: broad painted strata, warm above the sea and blue below, widening onto the sea floor. */
function cliff(out2: G, top: P[], out: P[], inn: P[], side: number): void {
  const all = [...top, ...out, ...inn], x0 = Math.min(...all.map((p) => p[0])) - 50, y0 = Math.min(...all.map((p) => p[1])) - 30, cw = Math.max(...all.map((p) => p[0])) + 50 - x0, ch = 1150 - y0, wl = 806;
  const c = document.createElement('canvas'); c.width = Math.ceil(cw * 2); c.height = Math.ceil(ch * 2);
  const g = c.getContext('2d')!; g.scale(2, 2); g.translate(-x0, -y0);
  const rough = (pts: P[], s: number): P[] => spline(pts, 8).map(([u, v], i): P => [u + (vnoise(i / 3.2, s) - 0.5) * 11, v]);
  const left = rough(side < 0 ? out : inn, side + 3), right = rough(side < 0 ? inn : out, side + 8);
  const trace = () => { g.beginPath(); [...top, ...right, ...left.slice().reverse()].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
  const gr = g.createLinearGradient(0, y0 + 20, 0, 1095);
  const at = (y: number) => (y - y0 - 20) / (1095 - y0 - 20);
  for (const [y, col] of [[y0 + 20, '#c29a6a'], [wl - 4, '#96755a'], [wl + 6, '#5f8088'], [900, '#44708a'], [1000, '#2d5478'], [1095, '#19385c']] as const) gr.addColorStop(at(y), col);
  trace(); g.fillStyle = gr; g.fill();
  g.save(); trace(); g.clip();
  // strata: broad layers that dip and swell, their ledges broken, never a ruled stripe
  let y = 800;
  for (let i = 0; y < 1085; i++) {
    const tilt = -side * (0.3 + hash(side + 9, i) * 0.22), edge: P[] = Array.from({ length: 16 }, (_, j): P => { const u = x0 + (cw * j) / 15; return [u, y + (u - x0 - cw / 2) * tilt + (vnoise(j * 0.45, i * 3.7 + side) - 0.5) * 38 + (hash(j, i + side) - 0.5) * 7]; });
    const dry = y < wl - 6, h = 34 + hash(i, side + 40) * 36;
    poly(g, [...edge, ...edge.slice().reverse().map(([u, v]): P => [u, v + h])], i % 2 ? (dry ? 'rgba(255,226,170,0.18)' : 'rgba(150,200,205,0.12)') : 'rgba(8,24,44,0.07)');
    for (let k = 0; k < 3; k++) { const a = Math.floor(hash(i * 3 + k, side + 4) * 11) + k, part = edge.slice(Math.min(a, 11), Math.min(a, 11) + 3 + (k % 2) * 2);
      line(g, part.map(([u, v]): P => [u, v + 6]), 'rgba(8,24,44,0.24)', 6); line(g, part, dry ? 'rgba(255,232,186,0.75)' : 'rgba(160,220,218,0.45)', 2.4);
      if (k !== 1) { const [u, v] = part[1]!; shape(g, blobPts(u, v - 2, 11 + hash(k, i + 9) * 9, 4.2, i + k, 0.45, 10), dry ? '#7f9444' : '#3f7468'); line(g, [[u - 7, v - 5], [u + 6, v - 5]], dry ? '#b8bc58' : '#6aa486', 1.8); } }
    // blocks of rock standing proud of the layer
    for (let k = 0; k < 3; k++) { const u = x0 + 34 + hash(i * 7 + k, side + 2) * (cw - 68), v = y + (u - x0 - cw / 2) * tilt + h * (0.45 + hash(k, i) * 0.3), r = 11 + hash(i, k + 30) * 15;
      shape(g, blobPts(u + 3, v + 5, r, r * 0.8, i * 3 + k, 0.45, 8), 'rgba(8,24,44,0.3)'); shape(g, blobPts(u, v, r, r * 0.75, i * 3 + k, 0.45, 8), dry ? 'rgba(206,168,118,0.6)' : 'rgba(92,142,162,0.34)'); line(g, [[u - r * 0.7, v - r * 0.25], [u - r * 0.1, v - r * 0.66], [u + r * 0.55, v - r * 0.4]], dry ? 'rgba(255,236,190,0.7)' : 'rgba(176,230,226,0.4)', 2); }
    y += h;
  }
  // the face turned away from the light
  const sh = g.createLinearGradient(x0 + 50, 0, x0 + cw - 50, 0); sh.addColorStop(0, side < 0 ? 'rgba(220,240,220,0.12)' : 'rgba(8,22,44,0.05)'); sh.addColorStop(0.55, 'rgba(8,22,44,0)'); sh.addColorStop(1, 'rgba(8,22,44,0.34)'); g.fillStyle = sh; g.fillRect(x0, y0, cw, ch);
  line(g, side < 0 ? right : left, 'rgba(170,230,226,0.35)', 4);
  g.restore();
  // weed rooted on the rock, leaning into the water
  for (let i = 0; i < 6; i++) { const e = side < 0 ? right : left, [u, v] = e[Math.floor((0.2 + i * 0.13) * (e.length - 1))]!, hh = 24 + hash(i, side) * 30, x = u + side * 5; line(g, [[x, v], [x - side * 9, v - hh * 0.5], [x - side * 5, v - hh]], i % 2 ? '#4f8a5c' : '#6a9050', 3); for (let j = 1; j < 4; j++) ellipse(g, x - side * (6 + (j % 2) * 4), v - (hh * j) / 4, 5.4, 2.3, '#5f9a62', side * (j % 2 ? 0.6 : -0.6)); }
  // rubble where it meets the floor
  const feet: P[] = [out[out.length - 1]!, inn[inn.length - 1]!];
  for (let i = 0; i < 16; i++) { const t = hash(i, side + 60), u = feet[0]![0] + (feet[1]![0] - feet[0]![0]) * t, v = 1076 + hash(side + 61, i) * 20, r = 6 + hash(i, side + 62) * 13; shape(g, blobPts(u, v, r, r * 0.62, i + side * 7, 0.45, 9), i % 3 ? '#27496a' : '#315a76'); line(g, [[u - r * 0.6, v - r * 0.2], [u - r * 0.1, v - r * 0.52], [u + r * 0.45, v - r * 0.3]], 'rgba(150,196,202,0.3)', 1.4); }
  g.globalCompositeOperation = 'destination-out';
  const fade = g.createLinearGradient(0, 1072, 0, 1125); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fade; g.fillRect(x0, 1072, cw, 90);
  g.globalCompositeOperation = 'source-over';
  // grass lies over the lip and hangs down it
  const lip = [...spline(top, 6).map(([u, v]): P => [u, v - 5]), ...spline(top, 6).reverse().map(([u, v], i): P => [u, v + 7 + (i % 3) * 4 + vnoise(i / 2, side) * 6])];
  poly(g, lip.map(([u, v]): P => [u + 1, v + 4]), 'rgba(40,30,30,0.3)'); poly(g, lip, '#7f9444');
  line(g, top.map(([u, v]): P => [u, v - 3]), '#b0b654', 4);
  for (let i = 0; i < top.length - 1; i++) for (let j = 0; j < 5; j++) { const t = j / 5, a = top[i]!, b = top[i + 1]!; tuft(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1 + (j % 2) * 3, j % 2 ? '#5f7430' : '#a8b050'); }
  out2.drawImage(c, x0, y0, cw, ch);
}
/** The seabed below Kelp Hollow: sand running down from the cutaway and fading into the dark, its edges feathered into the sea. */
function reefBelow(g: G): void {
  const bottom = H + OY, c = document.createElement('canvas'); c.width = W; c.height = bottom - 1040; const q = c.getContext('2d')!; q.translate(0, -1040);
  const bed = q.createLinearGradient(0, 1050, 0, bottom); for (const [t, col] of [[0, 'rgba(26,66,98,0)'], [0.15, 'rgba(26,64,96,1)'], [0.55, '#1a3f62'], [1, '#0b1d3a']] as const) bed.addColorStop(t, col);
  q.fillStyle = bed; q.fillRect(0, 1050, W, bottom - 1050);
  // sand banks: a few long low swellings, lit along the crest
  for (const [x, y, rx] of [[760, 1136, 150], [1070, 1152, 190], [890, 1196, 230], [1230, 1208, 140], [650, 1216, 130], [1010, 1244, 210]] as const) {
    const sg = q.createLinearGradient(0, y - 14, 0, y + 30); sg.addColorStop(0, 'rgba(104,150,142,0.4)'); sg.addColorStop(1, 'rgba(104,150,142,0)');
    shape(q, [[x - rx, y + 16], [x - rx * 0.5, y - 4], [x - rx * 0.05, y - 13], [x + rx * 0.45, y - 2], [x + rx, y + 14], [x + rx * 0.3, y + 32], [x - rx * 0.4, y + 30]], sg);
    line(q, [[x - rx * 0.6, y - 1], [x - rx * 0.05, y - 13], [x + rx * 0.5, y - 1]], 'rgba(176,214,196,0.3)', 1.6);
    for (let i = 0; i < 16; i++) { const u = x + (hash(i, x) - 0.5) * rx * 1.3, v = y + 1 + hash(x, i) * 22, r = 6 + hash(i, y) * 11; line(q, [[u - r, v + 2], [u - r * 0.3, v - 1.6], [u + r, v + 1]], i % 3 ? 'rgba(168,204,184,0.28)' : 'rgba(4,18,40,0.4)', 1.5); } }
  // stones in small heaps, matt, half sunk in the sand
  for (const [x, y, r] of [[660, 1100, 17], [682, 1110, 9], [648, 1112, 7], [812, 1134, 13], [830, 1140, 7], [1052, 1114, 9], [1070, 1120, 16], [1188, 1150, 12], [1206, 1156, 7], [930, 1176, 18], [954, 1184, 9], [1250, 1100, 14]] as const) { ellipse(q, x + 4, y + r * 0.4, r * 1.4, r * 0.4, 'rgba(4,16,36,0.45)'); shape(q, blobPts(x, y, r, r * 0.6, x, 0.4, 9), y > 1140 ? '#2b4b66' : '#43687a'); line(q, [[x - r * 0.6, y - r * 0.2], [x - r * 0.1, y - r * 0.5], [x + r * 0.4, y - r * 0.3]], 'rgba(160,200,200,0.35)', 1.4); }
  for (const [x, y] of [[730, 1106], [884, 1116], [1000, 1098], [1120, 1114], [612, 1134]] as const) { ellipse(q, x, y + 1, 15, 4, 'rgba(8,28,50,0.55)'); for (let j = -2; j <= 2; j++) line(q, [[x + j * 3, y], [x + j * 6, y - 9 - (2 - Math.abs(j)) * 4], [x + j * 10, y - 14 - (2 - Math.abs(j)) * 7]], j % 2 ? '#3f7a6a' : '#6e5a84', 2.6); }
  q.globalCompositeOperation = 'destination-in';
  const side = q.createLinearGradient(520, 0, 1380, 0); side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.18, '#000'); side.addColorStop(0.82, '#000'); side.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = side; q.fillRect(0, 1040, W, c.height);
  g.drawImage(c, 0, 1040);
}
async function kelp(g: G): Promise<void> {
  kelpCove(g, 678, 740, 552, 340);
  reefBelow(g);
  cliff(g, [[616, 794], [640, 774], [668, 768], [694, 776], [714, 794]], [[616, 794], [634, 852], [610, 922], [596, 1000], [556, 1092]], [[714, 794], [709, 852], [699, 915], [710, 982], [728, 1030], [762, 1064], [830, 1096]], -1);
  cliff(g, [[1198, 798], [1216, 784], [1240, 780], [1258, 792]], [[1258, 792], [1246, 858], [1272, 932], [1270, 1008], [1306, 1092]], [[1198, 798], [1194, 862], [1208, 920], [1205, 984], [1186, 1032], [1150, 1068], [1100, 1096]], 1);
  woods(COUNTRY, [[646, 772], [668, 766], [1232, 780], [1248, 788]], 26);
}

// ---------------------------------------------------------------- Wildwood: a deep wood
export function fern(g: G, x: number, y: number, r: number, c = '#6c8a3a'): void {
  for (let i = -3; i <= 3; i++) { const ex = x + i * r * 0.36, ey = y - r * (1 - Math.abs(i) * 0.17); line(g, [[x, y], [x + i * r * 0.16, y - r * 0.75], [ex, ey]], c, 1.4); for (let t = 0.35; t < 1; t += 0.2) ellipse(g, x + (ex - x) * t, y + (ey - y) * t - 2, 3 * (1.1 - t), 1.4, c, i * 0.4); }
}
/** Where forest meets sea: a dark earth bank, roots reaching into the water, wet rocks and reeds. */
function forestShore(g: G): void {
  const edge: P[] = [];
  for (let x = 1248; x <= 1826; x += 17) { let y = 1110; while (y > 960 && land(x, y) < 2) y -= 2; if (Math.abs(x - (1650 - (y - 920) * 0.1)) > 44) edge.push([x, y]); }
  edge.forEach(([x, y], i) => deco(y + 3, (q) => {
    shape(q, blobPts(x, y - 2, 13, 5.5, i, 0.35, 10), '#5c4430'); shape(q, blobPts(x - 1, y - 6, 11, 4, i + 3, 0.35, 10), '#5a7030');
    if (i % 3 === 0) for (const d of [-1, 0.2, 1]) line(q, [[x, y - 8], [x + d * 7, y - 1], [x + d * 11 + 2, y + 9]], '#4a3224', 2.6 - Math.abs(d));
    if (i % 3 === 1) { stone(q, x, y + 3, 6 + hash(i, 5) * 4, i, '#8a8678'); stone(q, x + 8, y + 7, 3.4, i + 9, '#6e6c66'); line(q, [[x - 10, y + 12], [x + 14, y + 11]], 'rgba(240,250,244,0.8)', 1.3); }
    if (i % 3 === 2 || i % 7 === 0) { for (let j = -3; j <= 3; j++) { const u = x + j * 3, hh = 12 + hash(i, j + 4) * 10; line(q, [[u, y + 5], [u + j * 0.8, y + 5 - hh * 0.6], [u + j * 1.8, y + 5 - hh]], j % 2 ? '#a8a84c' : '#6e8a38', 1.5); if (j % 2 === 0) ellipse(q, u + j * 1.8, y + 5 - hh, 1.5, 3.6, '#7a4a28'); } line(q, [[x - 12, y + 8], [x + 12, y + 8]], 'rgba(240,250,244,0.6)', 1.1); }
  }));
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
  for (const [x, y, h, s] of [[1290, 976, 130, 1], [1322, 1006, 96, 3], [1796, 974, 142, 2], [1756, 1004, 104, 5], [1590, 1012, 66, 6], [1456, 1018, 52, 7]] as const) deco(y, (q) => F.tree(q, x, y, h, s % 3 === 2 ? 'fir' : 'oak', s, 'deep'));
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
  forestShore(g);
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
    for (const [t, hh, c] of [[0.24, 0.07, 'rgba(236,196,152,0.8)'], [0.46, 0.09, 'rgba(116,80,78,0.7)'], [0.7, 0.06, 'rgba(230,206,178,0.6)']] as const) { const band: P[] = Array.from({ length: 9 }, (_, i): P => [x - r + (r * 2 * i) / 8, y + d * t + (hash(i, s + t * 90) - 0.5) * 9]); poly(g, [...band, ...band.slice().reverse().map(([u, v]): P => [u, v + d * hh])], c); line(g, band, 'rgba(70,40,44,0.6)', 1.2); }
    for (let i = 0; i < 6; i++) { const u = x + (hash(i, s + 3) - 0.5) * r * 1.5, v = y + d * (0.1 + hash(s + 3, i) * 0.3); line(g, [[u, v], [u + (i % 2 ? 4 : -4), v + d * 0.14], [u + (i % 2 ? 1 : -1), v + d * 0.28]], 'rgba(60,36,40,0.55)', 1.5); }
    g.restore();
    // long roots hang free below the rock
    for (let i = 0; i < 7; i++) { const u = x + (i / 6 - 0.5) * r * 1.5, v = y + d * (0.3 + (1 - Math.abs(i / 6 - 0.5) * 2) * 0.4), len = r * (0.14 + hash(i, s + 5) * 0.22); const pts: P[] = [[u, v], [u + (hash(s, i + 2) - 0.5) * 12, v + len * 0.5], [u + (hash(i + 2, s) - 0.5) * 16, v + len]]; line(g, pts, '#7a5a44', 1.2); line(g, [pts[1]!, [pts[1]![0] + 7, pts[1]![1] + len * 0.3]], '#6a4a36', 1); if (i % 2) ellipse(g, pts[2]![0], pts[2]![1], 2.4, 3.4, '#6e8c3a'); }
    for (let i = 0; i < 9; i++) { const u = x + (i / 8 - 0.5) * r * 1.6, len = d * (0.18 + hash(s, i) * 0.3) * (1 - Math.abs(i / 8 - 0.5)); line(g, [[u, y + r * 0.12], [u + (hash(i, s) - 0.5) * 9, y + r * 0.14 + len * 0.6], [u + 2, y + r * 0.14 + len]], rgba('#5a3a30', 0.55), 1.4); }
    for (let i = 0; i < 4; i++) { const u = x - r * 0.6 + i * r * 0.4; line(g, [[u, y + r * 0.18], [u + 3, y + r * 0.34], [u - 1, y + r * 0.5 + hash(i, s) * 10]], '#5f8a40', 1.3); }
    shape(g, blobPts(x, y + 3, r * 1.04, r * 0.34, s, 0.08, 22), '#66742e', rgba(INK, 0.8), 1.5);
    shape(g, blobPts(x, y - 2, r, r * 0.3, s, 0.08, 22), '#a8ac52');
    wash(g, x - r * 0.2, y - 4, r * 0.6, r * 0.18, '#d6c468', 0.8, s);
    // knolls, rim boulders and bushes: the top is land, not a plate
    for (const [dx, w, hh] of [[-0.42, 0.34, 0.2], [0.34, 0.42, 0.25], [0.02, 0.26, 0.16]] as const) {
      const u = x + dx * r, v = y - r * 0.08;
      g.beginPath(); g.moveTo(u - r * w, v + 3); g.bezierCurveTo(u - r * w * 0.5, v - r * hh * 1.3, u + r * w * 0.4, v - r * hh * 1.4, u + r * w, v + 3); g.quadraticCurveTo(u, v + 9, u - r * w, v + 3); g.fillStyle = '#93a446'; g.fill();
      line(g, [[u - r * w * 0.7, v - r * hh * 0.4], [u - r * w * 0.15, v - r * hh], [u + r * w * 0.2, v - r * hh * 0.95]], '#d2cc6c', 2.4);
    }
    for (let i = 0; i < 9; i++) { const a = -0.3 + (i / 8) * (Math.PI + 0.6), u = x + Math.cos(a) * r * 0.97, v = y - 2 + Math.sin(a) * r * 0.29; if (i % 3 === 0) stone(g, u, v, 3 + r * 0.04, i + s, '#b8a48c'); else { ellipse(g, u, v + 1, 6 + r * 0.03, 4, '#5c7c34'); ellipse(g, u - 2, v - 1, 4, 2.4, '#8ca84a'); } }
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
  path(g, [[1636, 180], [1668, 214], [1672, 258], [1712, 284]], 5, '#e6a478'); path(g, [[1612, 206], [1590, 240], [1604, 290]], 4, '#e6a478');
  // terminator: night creeping over the lower right
  const term = g.createRadialGradient(X - 70, Y - 80, R * 0.9, X - 50, Y - 55, R * 1.72); term.addColorStop(0, 'rgba(40,12,48,0)'); term.addColorStop(0.45, 'rgba(40,12,48,0.3)'); term.addColorStop(1, 'rgba(24,8,40,0.92)');
  g.fillStyle = term; g.fillRect(X - R, Y - R, R * 2, R * 2); g.restore();
  g.beginPath(); g.arc(X, Y, R - 1.5, 3.3, 5.3); g.strokeStyle = 'rgba(255,216,180,0.85)'; g.lineWidth = 3; g.stroke();
  // the base, standing on the upper surface and breaking the rim; each thing leans with the globe
  const stand = (x: number, y: number, draw: (q: G) => void) => deco(y, (q) => { q.save(); q.translate(x, y); ellipse(q, 6, 1, 15, 3.6, 'rgba(60,14,30,0.45)'); draw(q); q.restore(); });
  // on the horizon: base on the globe's own curve, upright along its radius. a = angle from the top
  const rim = (a: number, shade: number, draw: (q: G) => void) => deco(Y - R, (q) => { q.save(); q.translate(X + Math.sin(a) * (R - 4), Y - Math.cos(a) * (R - 4)); q.rotate(a); ellipse(q, 5, 3, shade, 4.6, 'rgba(70,18,30,0.55)'); draw(q); q.restore(); });
  const dome = (a: number, r: number) => rim(a, r + 7, (q) => {
    const d = q.createRadialGradient(-r * 0.4, -r * 0.8, 1, 0, -r * 0.3, r * 1.2); d.addColorStop(0, '#ffffff'); d.addColorStop(0.55, '#c6d0e2'); d.addColorStop(1, '#6e789c');
    q.beginPath(); q.ellipse(0, -5, r, r, 0, Math.PI, 0); q.closePath(); q.fillStyle = d; q.fill();
    for (const k of [0.64, 0.24]) { q.beginPath(); q.ellipse(0, -5, r * k, r, 0, Math.PI, 0); q.strokeStyle = 'rgba(70,86,122,0.55)'; q.lineWidth = 0.9; q.stroke(); }
    q.fillStyle = '#8a90a8'; q.beginPath(); q.moveTo(-r - 2, -6); q.lineTo(r + 2, -6); q.lineTo(r + 3, 3); q.quadraticCurveTo(0, -1, -r - 3, 3); q.closePath(); q.fill();
    for (let i = -2; i <= 2; i++) if (r > 24 || Math.abs(i) < 2) ellipse(q, i * r * 0.36, -3, r * 0.08 + 0.5, 2, '#ffd978');
    line(q, [[0, -5 - r], [0, -12 - r]], '#d8deec', 1.2); ellipse(q, 0, -12 - r, 1.8, 1.8, '#ff6a5a');
  });
  // pressure corridors run along the ground between the domes
  deco(Y - R - 1, (q) => { for (const [w, c] of [[11, '#6e789c'], [6, '#d4dbea']] as const) { q.beginPath(); q.arc(X, Y, R - 5, -Math.PI / 2 - 0.46, -Math.PI / 2 + 0.46); q.strokeStyle = c; q.lineWidth = w; q.stroke(); } });
  dome(0, 31); dome(-0.42, 19); dome(0.42, 22);
  const tube = (pts: P[]) => deco(Y - R, (q) => { line(q, pts, 'rgba(60,14,30,0.35)', 11); line(q, pts.map(([u, v]): P => [u, v - 3]), '#6e789c', 9); line(q, pts.map(([u, v]): P => [u, v - 4]), '#d4dbea', 5); });
  tube([[1660, 138], [1652, 160], [1636, 176]]); tube([[1630, 178], [1606, 196], [1598, 222]]);
  // the long habitat, lying along the globe
  deco(180, (q) => { q.save(); q.translate(1632, 180); q.rotate(-0.42); ellipse(q, 4, 3, 30, 6, 'rgba(60,14,30,0.45)');
    q.beginPath(); q.roundRect(-27, -17, 54, 19, [10, 10, 3, 3]); q.fillStyle = '#d4dbea'; q.fill(); q.fillStyle = 'rgba(70,80,120,0.35)'; q.fillRect(-25, -4, 50, 5);
    for (let u = -16; u < 20; u += 9) ellipse(q, u, -9, 2.6, 2.6, '#ffd978'); q.fillStyle = '#d9604a'; q.fillRect(-23, -15, 4, 14); q.restore(); });
  // a round greenhouse, a different thing altogether
  deco(230, (q) => { ellipse(q, 1601, 232, 18, 6, 'rgba(60,14,30,0.45)'); q.beginPath(); q.ellipse(1596, 228, 15, 15, 0, Math.PI, 0); q.closePath(); q.fillStyle = '#8fd0c4'; q.fill(); for (const k of [0.6, 0.15]) { q.beginPath(); q.ellipse(1596, 228, 15 * k, 15, 0, Math.PI, 0); q.strokeStyle = '#e8f8f4'; q.lineWidth = 1.1; q.stroke(); } for (const u of [-8, -2, 5]) ellipse(q, 1596 + u, 224, 3.2, 4, '#4f8a4c'); q.fillStyle = '#8a90a8'; q.fillRect(1579, 227, 34, 5); });
  rim(0.82, 12, (q) => { // rocket on its pad
    q.fillStyle = '#8a90a8'; q.fillRect(-12, -3, 24, 6);
    for (const d of [-1, 1]) poly(q, [[d * 5, -15], [d * 12, -2], [d * 5, -5]], '#c84c3a');
    q.beginPath(); q.moveTo(-6, -4); q.bezierCurveTo(-9, -23, -5, -35, 0, -43); q.bezierCurveTo(5, -35, 9, -23, 6, -4); q.closePath(); q.fillStyle = '#eef2fa'; q.fill(); q.fillStyle = '#c84c3a'; q.fillRect(-5, -35, 10, 4); ellipse(q, 0, -24, 3, 3, '#6ab8d8'); });
  rim(-0.84, 9, (q) => { q.fillStyle = '#8a90a8'; q.fillRect(-7, -3, 14, 6); line(q, [[0, 0], [0, -24]], '#dfe5ee', 2.6); ellipse(q, 0, -27, 12, 8, '#eef2f8', -0.6); ellipse(q, 1, -28, 8, 5, '#aab6cc', -0.6); line(q, [[0, -28], [9, -37]], '#dfe5ee', 1.2); ellipse(q, 9, -37, 1.8, 1.8, '#ff6a5a'); });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) stand(1700 + i * 23 - r * 7, 284 + r * 17 - i * 9, (q) => { q.rotate(-0.2); line(q, [[0, -5], [0, 1]], '#c8ceda', 2); poly(q, [[-8, -12], [9, -12], [12, -2], [-11, -2]], '#3a5c9c'); line(q, [[-1, -12], [-2, -2]], '#a8c4f4', 0.8); line(q, [[-9, -7], [10, -7]], '#a8c4f4', 0.8); line(q, [[-8, -12], [9, -12]], '#eef4ff', 1.2); });
  deco(308, (q) => { ellipse(q, 1613, 309, 24, 4.5, 'rgba(60,14,30,0.45)'); F.rover(q, 1607, 307); });
  ([[1644, 310], [1620, 248], [1742, 252]] as const).forEach(([x, y], i) => deco(y, (q) => { ellipse(q, x + 5, y + 1, 9, 2.6, 'rgba(60,14,30,0.45)'); F.astronaut(q, x, y, i + 1); }));
  flush(g);
}

/** Painted past every edge of the core: open sea at the sides, more sky and mountains above. Nothing here matters. */
const OX = 210, OY = 180;
/** Pale shallows of no particular shape round a shore or islet. */
function shallows(g: G, x: number, y: number, rx: number, ry: number, s: number, a: number): void {
  for (const [k, c] of [[1.35, `rgba(120,196,186,${a * 0.6})`], [1, `rgba(166,222,200,${a})`]] as const) { const px = x + (k - 1) * 20; g.save(); g.translate(px, y); g.scale(1, ry / rx); glow(g, 0, 0, rx * k * 1.05, '#9cdcc4', a * 0.45); g.restore(); shape(g, blobPts(px, y, rx * k * 0.82, ry * k * 0.8, s + k * 7, 0.6, 17), c.replace(/[\d.]+\)$/, `${a * 0.3})`)); }
}
function farAbove(g: G): void {
  for (const [x, b, w, h, s] of [[-150, 228, 210, 126, 21], [-48, 238, 170, 92, 23], [-205, 244, 130, 66, 27]] as const) mountain(g, x, b, w, h, s);
  for (const [x, b, w, h, s] of [[2085, 236, 210, 74, 31], [1985, 240, 130, 46, 33]] as const) mountain(g, x, b, w, h, s, { rock: '#4c4c7a', shade: '#343460' });
  // the far peaks stand on low rocky capes: rounded foothills, a broken shoreline, foam at the water
  for (const [x0, x1, hill, rock] of [[-215, 30, '#7f8cab', '#a4aec4'], [1905, 2130, '#454670', '#5c5a82']] as const) {
    const n = 7;
    shallows(g, (x0 + x1) / 2, 242, (x1 - x0) * 0.5, 16, x0, 0.22);
    // one rounded ridge of foothills and one unbroken line of foam under it
    const top: P[] = Array.from({ length: 11 }, (_, i): P => [x0 + ((x1 - x0) * i) / 10, 238 - Math.sin((i / 10) * Math.PI) * (13 + (i % 2) * 9 + hash(i, x0) * 7)]);
    const low: P[] = Array.from({ length: n + 2 }, (_, i): P => [x0 + ((x1 - x0) * i) / (n + 1), 239 + Math.sin((i / (n + 1)) * Math.PI) * (5 + hash(x0, i) * 7)]);
    shape(g, [...top, ...low.reverse().slice(1, -1)], hill);
    line(g, low.slice().reverse().map(([u, v]): P => [u, v + 3]), 'rgba(236,248,250,0.7)', 2.2);
    for (let i = 0; i < 9; i++) stone(g, x0 + 10 + hash(i, x0 + 2) * (x1 - x0 - 20), 238 + hash(x0, i + 3) * 8, 2.5 + hash(i, i) * 4, i, rock);
  }
  glow(g, 1990, -70, 80, '#fff0d0', 0.3); ellipse(g, 1990, -70, 24, 24, '#fbf0d4'); for (const [u, v, r] of [[-7, -5, 5], [8, 6, 7], [-3, 11, 3]] as const) ellipse(g, 1990 + u, -70 + v, r, r, 'rgba(190,176,160,0.45)');
  cloud(g, 330, -84, 96, 31, 0.35); cloud(g, 760, -60, 120, 33, 0.85); cloud(g, 1180, -108, 90, 35, 0.75); cloud(g, 1000, -150, 60, 37, 0.6);
  birds(g, 560, -40, 4, '#dfeaf8'); birds(g, 1290, -26, 3, '#dfeaf8');
}
function seaLife(g: G): void {
  // long swell lines on the open water
  for (let i = 0; i < 700; i++) { const x = hash(i, 501) * (W + 2 * OX) - OX, y = 300 + hash(502, i) * (H + OY - 300); if ((x > -20 && x < W + 20 && y < H + 10) || (x > 560 && x < 1340 && y > 1060)) continue; const r = 7 + hash(i, 503) * 13; line(g, [[x - r, y + 1], [x, y - 2.6], [x + r, y + 1]], i % 3 ? 'rgba(226,246,240,0.32)' : 'rgba(12,44,78,0.35)', 1.4); }
  const whale = (x: number, y: number, k: number, f: number) => { g.save(); g.translate(x, y); g.scale(k * f, k);
    ellipse(g, 0, 8, 62, 9, 'rgba(14,44,70,0.35)');
    g.beginPath(); g.moveTo(-46, 6); g.bezierCurveTo(-34, -26, 30, -30, 46, 6); g.closePath(); g.fillStyle = '#2f5576'; g.fill();
    g.beginPath(); g.moveTo(-44, 4); g.quadraticCurveTo(-62, -6, -58, -22); g.quadraticCurveTo(-68, -28, -78, -24); g.quadraticCurveTo(-64, -16, -56, -18); g.quadraticCurveTo(-52, -26, -40, -28); g.quadraticCurveTo(-52, -18, -52, -14); g.quadraticCurveTo(-48, -2, -34, -2); g.fill();
    line(g, [[-20, -15], [2, -20], [26, -14]], '#6a93ac', 3); ellipse(g, 30, -4, 2, 2, '#10243c');
    for (const d of [-1, 0, 1]) line(g, [[22, -22], [22 + d * 7, -40], [22 + d * 18, -34]], 'rgba(236,250,255,0.85)', 2.4);
    for (const [u, w] of [[-10, 58], [6, 36]] as const) line(g, [[u - w, 9], [u, 12], [u + w, 8]], 'rgba(240,252,248,0.75)', 1.8);
    g.restore(); };
  whale(-112, 690, 1, 1); whale(2040, 940, 0.75, -1);
  const islet = (x: number, y: number, r: number, palm: boolean) => {
    shallows(g, x, y + 6, r * 1.35, r * 0.6, x, 0.55); shape(g, blobPts(x, y + 2, r * 1.16, r * 0.46, x, 0.2, 18), '#f4fbf2'); shape(g, blobPts(x, y, r, r * 0.4, x, 0.2, 18), '#e6c890'); shape(g, blobPts(x, y - 5, r * 0.7, r * 0.26, x + 1, 0.25, 16), '#93a04e');
    for (let i = 0; i < 6; i++) F.tree(g, x + (i - 2.5) * r * 0.19, y - 4 + (i % 2) * 5, r * (0.5 + hash(i, x) * 0.3), palm && i % 2 ? 'blossom' : i % 3 ? 'fir' : 'pine', i + 3, 'deep');
    stone(g, x + r * 0.8, y + 4, r * 0.14, 5);
  };
  islet(-124, 476, 46, false); islet(2038, 520, 52, true); islet(2066, 330, 30, false);
  F.boat(g, -108, 920, 46, '#3f6f98', '#f2d8a0', 1); F.boat(g, 2050, 770, 36, '#b84a3a', '#f8eeda', -1); { // a small rowing boat on the fjord, not a modern sail
    ellipse(g, -60, 303, 17, 4, 'rgba(20,56,80,0.3)');
    g.beginPath(); g.moveTo(-77, 293); g.quadraticCurveTo(-60, 298, -43, 292); g.quadraticCurveTo(-48, 304, -60, 303); g.quadraticCurveTo(-73, 303, -77, 293); g.fillStyle = '#8a5a34'; g.fill();
    line(g, [[-77, 293], [-60, 297], [-43, 292]], '#d0a872', 1.8); F.person(g, -61, 297, 4, 13); line(g, [[-64, 292], [-80, 303]], '#5e3f24', 1.8); line(g, [[-55, 292], [-40, 302]], '#5e3f24', 1.8);
    line(g, [[-84, 307], [-70, 305]], 'rgba(238,246,232,0.6)', 1.2); }
  birds(g, -160, 560, 3); birds(g, 1980, 650, 4);
}
/** Below the land: the deep, the sea floor, and the cove's water carrying on down. */
function deepBelow(g: G): void {
  const bottom = H + OY, gr = g.createLinearGradient(0, 1062, 0, bottom); gr.addColorStop(0, 'rgba(20,56,92,0)'); gr.addColorStop(1, 'rgba(10,30,62,0.62)');
  g.fillStyle = gr; g.fillRect(-OX, 1062, W + 2 * OX, bottom - 1062);
  // reefs showing through: ragged patches of pale green and brown under the surface
  for (const [x, y, rx] of [[-70, 1150, 90], [240, 1178, 70], [430, 1132, 54], [1420, 1168, 96], [1700, 1128, 62], [1990, 1110, 84], [-130, 860, 46], [2050, 800, 42]] as const) {
    soft(g, x, y, rx * 1.3, rx * 0.55, '#58a89c', 0.45);
    for (let i = 0; i < 16; i++) { const u = x + (hash(x, i) - 0.5) * rx * 1.6, v = y + (hash(i, x) - 0.5) * rx * 0.5; shape(g, blobPts(u, v, 6 + hash(i, 3) * 15, 3 + hash(3, i) * 6, i + x, 0.5, 10), ['rgba(92,132,104,0.42)', 'rgba(128,124,92,0.34)', 'rgba(40,84,96,0.4)'][i % 3]!); }
    for (let i = 0; i < 4; i++) { const u = x + (hash(i, x + 1) - 0.5) * rx * 1.4, v = y + (hash(x + 1, i) - 0.5) * rx * 0.4; line(g, [[u - 11, v + 1], [u - 3, v - 3], [u + 4, v + 1], [u + 12, v - 2]], 'rgba(232,248,242,0.55)', 1.5); }
  }
  // the swell carries on round the seabed
  for (let i = 0; i < 260; i++) { const x = hash(i, 531) * (W + 2 * OX) - OX, y = 1105 + hash(532, i) * (bottom - 1110); if (x > 570 && x < 1330) continue; const r = 8 + hash(i, 533) * 16; line(g, [[x - r, y + 1], [x, y - 3], [x + r, y + 1]], i % 3 ? 'rgba(214,240,236,0.3)' : 'rgba(6,26,54,0.45)', 1.6); }
  wake(g, 300, 1180, 64); F.boat(g, 300, 1180, 44, '#b84a3a', '#f2e4c0', 1);
  // tumbled rocks under the southern shores, in uneven heaps
  for (const [a, b] of [[60, 290], [1300, 1850]] as const) for (let x = a; x <= b; x += 11) {
    if (vnoise(x / 47, 9) < 0.42) continue;
    let y = 1110; while (y > 960 && land(x, y) < 4) y -= 2;
    const r = 4 + hash(x, 7) ** 2 * 13;
    line(g, [[x - r * 1.3, y + 20 + r * 0.7], [x + r * 1.4, y + 20 + r * 0.6]], 'rgba(226,246,240,0.5)', 1.8);
    stone(g, x + (hash(x, 2) - 0.5) * 8, y + 17 + hash(2, x) * 12, r, x, ['#8a7a68', '#6e6664', '#9c8c74'][x % 3]!);
  }
}

export async function compose(g: G): Promise<void> {
  g.drawImage(ground(OX, OY), -OX, -OY, W + 2 * OX, H + 2 * OY);
  riverShine(g);
  sky(g, OX, OY);
  seaLife(g);
  farAbove(g);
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
  deepBelow(g);
  await bay(g); flush(g); await kelp(g); flush(g); await wild(g); flush(g);
  // copses between the lands; two meadows stay quiet (south of the green, and west of the lighthouse)
  woods([['fir', 'deep'], ['fir'], ['pine']], [...cluster(656, 362, 60, 20, 18, 10), ...cluster(1222, 372, 52, 20, 15, 10), ...cluster(612, 428, 26, 22, 7, 10), ...cluster(824, 372, 36, 10, 6, 10)], 30);
  woods(COUNTRY, [...cluster(634, 500, 20, 44, 7, 13), ...cluster(624, 722, 46, 30, 13, 13), ...cluster(1232, 668, 40, 40, 11, 13), ...cluster(808, 738, 30, 10, 4, 13), ...cluster(1270, 448, 26, 20, 5, 13)], 30);
  deco(580, (q) => F.horseCart(q, 668, 580));
  flush(g);
  await cloudrest(g);
  g.save(); g.translate(RP.x - 134, RP.y - 14); g.scale(0.92, 0.92); /* inside the 4:3 crop */ g.translate(-RP.x, -RP.y); await redDust(g); g.restore();
  birds(g, 1240, 870, 3); birds(g, 620, 950, 3); birds(g, 45, 690, 3);
  F.boat(g, 1893, 648, 28, '#b84a3a', '#f8eeda', -1);
  // late autumn afternoon: warm low light from the upper left, cool far corner, a last pass of dry brush
  g.save(); g.globalCompositeOperation = 'soft-light';
  const light = g.createLinearGradient(0, 0, W * 0.7, H); light.addColorStop(0, 'rgba(255,190,100,0.75)'); light.addColorStop(0.55, 'rgba(255,214,150,0.3)'); light.addColorStop(1, 'rgba(80,60,130,0.3)');
  g.fillStyle = light; g.fillRect(-OX, -OY, W + 2 * OX, H + 2 * OY);
  g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(60,30,40,0)'); v.addColorStop(1, 'rgba(60,30,40,0.2)');
  g.fillStyle = v; g.fillRect(-OX, -OY, W + 2 * OX, H + 2 * OY);
}


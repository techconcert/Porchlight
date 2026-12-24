// The queue, the woods and the small pieces for the portrait land.
import { type G, type P, hash, rand, line, ellipse, poly, tuft, glow } from '../02/paint';
import * as F from '../02/flat';
import { sd, wet, wet0, COAST0 } from './land';

let items: { y: number; draw: (g: G) => void }[] = [];
export const deco = (y: number, draw: (g: G) => void) => items.push({ y, draw });
export function flush(g: G): void { items.sort((a, b) => a.y - b.y).forEach((i) => i.draw(g)); items = []; }
export function cluster(x: number, y: number, rx: number, ry: number, n: number, gap = 17): P[] {
  const out: P[] = [];
  for (let i = 0; i < n * 40 && out.length < n; i++) {
    const a = rand(0, 6.283), r = Math.sqrt(rand()), px = x + Math.cos(a) * r * rx, py = y + Math.sin(a) * r * ry;
    if (sd(px, py, COAST0) < 12 || wet0(px, py) < 14 || out.some(([u, v]) => Math.hypot(u - px, (v - py) * 1.5) < gap)) continue;
    out.push([px, py]);
  }
  return out;
}
export type Kind = [F.Tree, ('green' | 'autumn' | 'deep')?];
export function woods(mix: Kind[], spots: P[], h: number): void {
  for (const [x, y] of spots) {
    // nothing in the water, in the fjord's mouth, or behind the keep's tower where a crown would sit on its battlements
    if (wet(x, y) < 12 || sd(x, y) < 6 || (x > 552 && x < 642 && y > 1052 && y < 1204)) continue;
    const s = Math.floor(hash(x, y) * 997), [kind, tone] = mix[Math.floor(hash(y, x * 3) * mix.length)]!;
    const th = h * (0.72 + hash(y, x) * 0.56) * (kind === 'bush' ? 0.5 : kind === 'poplar' ? 1.2 : 1), byKeep = x > 480 && x < 556 && y > 1090 && y < 1210 && x + th * 0.6 > 546;
    deco(y, (g) => { if (byKeep) ellipse(g, x - 3, y, th * 0.18, th * 0.06, 'rgba(52,34,58,0.24)'); F.tree(g, x, y, th, kind, s, tone ?? 'green', !byKeep); });
  }
}
export const COUNTRY: Kind[] = [['oak'], ['oak'], ['oak', 'autumn'], ['poplar'], ['birch'], ['apple'], ['bush'], ['fir', 'deep']];
/** Draw a fixed-size thing k times larger, standing on (x, y). */
export function big(g: G, x: number, y: number, k: number, draw: () => void): void { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); draw(); g.restore(); }
export const later = (x: number, y: number, k: number, draw: (g: G) => void) => deco(y, (g) => big(g, x, y, k, () => draw(g)));
export const folks = (spots: [number, number][], base: number, h = 19) => spots.forEach(([x, y], i) => deco(y, (g) => F.person(g, x, y, base + i, h)));
export const fence = (pts: P[]) => pts.slice(1).forEach((b, i) => {
  const a = pts[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12);
  deco(Math.max(a[1], b[1]), (g) => {
    for (const h of [4.5, 9]) line(g, [[a[0], a[1] - h], [b[0], b[1] - h]], '#8a6238', 1.8);
    for (let j = 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; line(g, [[x, y], [x, y - 12]], '#5e3f24', 2.6); }
  });
});
export function field(g: G, x: number, y: number, w: number, h: number, sk: number, n: number): void {
  const at = (u: number, v: number): P => [x + u * w + v * sk, y + v * h - u * sk * 0.25 - Math.sin(u * Math.PI) * 7];
  const run = (a: number): P[] => Array.from({ length: 9 }, (_, j) => at(a, j / 8));
  poly(g, [...run(0).map(([u, v]): P => [u - 3, v + 4]), ...run(1).reverse().map(([u, v]): P => [u + 3, v + 4])], 'rgba(110,80,36,0.45)');
  for (let i = 0; i < n; i++) {
    poly(g, [...run(i / n), ...run((i + 1) / n).reverse()], ['#d9b24c', '#a0a04c', '#c69038', '#a2764a', '#e2c266'][(i + Math.floor(x)) % 5]!);
    for (let q = 0; q < h / 7; q++) { const [u, v] = at((i + 0.5) / n, (q + 0.5) / (h / 7)); line(g, [[u, v], [u - 2, v - 5]], 'rgba(124,92,28,0.65)', 1.4); line(g, [[u, v], [u + 2, v - 5]], 'rgba(255,232,150,0.8)', 1.4); }
    line(g, run(i / n), 'rgba(116,100,40,0.55)', 1.6);
  }
}
export function tufts(g: G): void {
  for (let i = 0; i < 3400; i++) {
    const x = hash(i, 80) * 1350 - 270, y = 800 + hash(80, i) * 730;
    if (sd(x, y) < 20 || wet(x, y) < 10) continue;
    if (x > 600 && y < 1140) { if (i % 2) ellipse(g, x, y, 1.8, 1, 'rgba(150,96,50,0.45)'); continue; }
    if (i % 29 === 0) for (let j = 0; j < 4; j++) ellipse(g, x + hash(i, j) * 22, y + hash(j, i) * 12, 2.4, 2, ['#f8eedc', '#d98a9a', '#e8b848', '#b49ac8'][(i >> 2) % 4]!);
    else tuft(g, x, y, i % 3 ? 'rgba(76,88,36,0.5)' : 'rgba(232,212,120,0.5)');
  }
}
export function birds(g: G, x: number, y: number, n: number, color = '#4a3a50'): void {
  for (let i = 0; i < n; i++) { const bx = x + i * 20 + hash(i, x) * 12, by = y + (i % 2) * 11 + hash(x, i) * 8, s = 5 + hash(i, y) * 2; line(g, [[bx - s, by - 3], [bx - s * 0.4, by - 4], [bx, by], [bx + s * 0.4, by - 4], [bx + s, by - 3]], color, 1.6); }
}
export function lanterns(g: G, pts: [number, number][]): void { for (const [x, y] of pts) { F.lamp(g, x, y, 3.6); glow(g, x, y + 10, 8, '#ffbe6e', 0.4); } }
/** A small arched stone footbridge from a to b, carrying a path over a river. */
export function arch(g: G, a: P, b: P, rise = 12, w = 13): void {
  const at = (t: number, dy = 0): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * rise + dy];
  const run = (dy: number): P[] => Array.from({ length: 13 }, (_, i) => at(i / 12, dy));
  ellipse(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + w, (b[0] - a[0]) * 0.34, 5, 'rgba(14,46,60,0.35)');
  // the near wall with its arch opening onto the water
  const under: P[] = Array.from({ length: 9 }, (_, i): P => { const t = 0.2 + (i / 8) * 0.6; return [at(t)[0], a[1] + (b[1] - a[1]) * t + w * 0.9 - Math.sin((i / 8) * Math.PI) * (rise * 0.9)]; });
  poly(g, [...run(w * 0.3), [b[0], b[1] + w * 0.9], ...under.reverse(), [a[0], a[1] + w * 0.9]], '#8f7f6a');
  poly(g, [...run(-w * 0.45), ...run(w * 0.35).reverse()], '#dcc9a0');
  line(g, run(w * 0.4), '#f2e2bc', 2.4); line(g, run(-w * 0.55), '#a8987c', 3.4); line(g, run(-w * 0.55 - 1.6), '#f4e6c4', 1.4);
  for (let i = 1; i < 8; i++) line(g, [at(i / 8, w * 0.45), at(i / 8, w * 0.8)], 'rgba(60,44,40,0.45)', 1.2);
}

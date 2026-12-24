// Rice terraces shared by both pictures: one hillside whose contours are followed by long thin paddies,
// every one open at both ends and running out into the grass.
import { type G, type P, hash, vnoise, shape, poly, line, ellipse, glow, blobPts, curve, spline, tuft } from './paint';
import { tree, person } from './flat';

/** x = centre, y = foot of the hillside, w by h the size of the worked slope (it spills about w*0.15 further). */
export function terraces(g: G, x: number, y: number, w: number, h: number, s = 1): void {
  const at = (u: number, v: number): P => [x + u * w, y - v * h];
  // the hill: a grassy crest well behind the fields, falling away to the right, its foot melting into the meadow
  const soft = (u: number, v: number, rx: number, ry: number, c: string, a: number) => { const [cx, cy] = at(u, v); g.save(); g.translate(cx, cy); g.scale(1, (ry * h) / (rx * w)); glow(g, 0, 0, rx * w, c, a); g.restore(); };
  soft(0.06, 0.12, 0.72, 0.42, '#566c38', 0.75);
  const crest: P[] = [at(-0.66, 0.02), at(-0.58, 0.45), at(-0.46, 0.82), at(-0.28, 1.04), at(-0.08, 1.1), at(0.12, 1.02), at(0.28, 0.85), at(0.42, 0.68), at(0.56, 0.44), at(0.68, 0.06)];
  const hill: P[] = [...crest, at(0.4, -0.04), at(0, -0.08), at(-0.42, -0.03)];
  const body = g.createLinearGradient(x - w * 0.4, y - h * 1.2, x + w * 0.45, y); body.addColorStop(0, '#b4b458'); body.addColorStop(0.5, '#8c9a48'); body.addColorStop(1, 'rgba(96,122,62,0.9)');
  shape(g, hill, body);
  line(g, crest.slice(2, 6), 'rgba(236,226,130,0.6)', 1.6); line(g, crest.slice(5, 9), 'rgba(60,80,46,0.45)', 2.2);
  for (let i = 0; i < 130; i++) { const u = -0.56 + hash(i, s) * 1.12, v = hash(s, i) * 1.05 * (1 - Math.abs(u + 0.06) * 1.25); if (v > 0) { const [a, b] = at(u, v); tuft(g, a, b, i % 2 ? 'rgba(76,96,40,0.55)' : 'rgba(226,212,116,0.6)'); } }
  // trees over the back of the hill
  for (const [u, v, k, kind] of [[-0.3, 1.0, 0.24, 'pine'], [-0.2, 1.05, 0.3, 'fir'], [-0.11, 1.07, 0.2, 'bush'], [0.13, 0.99, 0.28, 'pine'], [0.2, 0.92, 0.22, 'fir'], [-0.43, 0.8, 0.2, 'bush'], [-0.16, 0.9, 0.15, 'bush'], [0.33, 0.73, 0.22, 'bush']] as const) { const [a, b] = at(u, v); tree(g, a, b, h * k, kind, Math.floor(hash(u, v) * 90), 'deep'); }
  // fields: [height, left end, right end, depth, colour]; all bend round one shoulder and slide sideways row by row
  const rows: [number, number, number, number, string][] = [
    [0.1, -0.44, 0.3, 0.125, '#c9b84e'], [0.235, -0.5, 0.42, 0.11, 'water'], [0.355, -0.34, 0.47, 0.095, '#8fae46'],
    [0.465, -0.42, 0.24, 0.1, '#d6b450'], [0.575, -0.27, 0.35, 0.085, 'water'], [0.675, -0.31, 0.13, 0.08, '#9ab04a'], [0.775, -0.2, 0.16, 0.06, '#c4ae4a']];
  const bend = (u: number, v: number) => v - 0.13 * Math.exp(-(((u + 0.1) / 0.24) ** 2)) + 0.05 * u + (vnoise(u * 5.5 + v * 7, s) - 0.5) * 0.055;
  rows.forEach(([v, a, b, d, col], k) => {
    const N = 18, lo: P[] = [], hi: P[] = [], bank: P[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = a + (b - a) * t, open = Math.pow(Math.sin(Math.PI * (0.04 + t * 0.92)), 0.55), vv = bend(u, v);
      lo.push(at(u, vv)); hi.push(at(u, vv + d * open * (0.75 + vnoise(i * 0.6, k + s) * 0.55)));
      const [p, q] = at(u, vv); bank.push([p, q + (2 + vnoise(i * 0.45 + k * 7, s + 3) * 6) * open * (h / 115)]);
    }
    // the earth bank under it: grass on the lip, bare soil below
    poly(g, [...lo, ...bank.slice().reverse()], '#8a6a36');
    line(g, bank.slice(1, -1), 'rgba(52,58,30,0.45)', 1.2);
    const water = col === 'water', field = [...lo, ...hi.slice().reverse()];
    let fill: string | CanvasGradient = col;
    if (water) { const gr = g.createLinearGradient(x + a * w, 0, x + b * w, 0); gr.addColorStop(0, '#d8ecec'); gr.addColorStop(0.45, '#7fc0d4'); gr.addColorStop(1, '#4f8ea8'); fill = gr; }
    poly(g, field, fill);
    g.save(); g.beginPath(); field.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
    for (let i = 1; i < 36; i++) {
      const j = Math.floor(i / 2), f = (i % 2) / 2, p: P = [lo[j]![0] + (lo[Math.min(N, j + 1)]![0] - lo[j]![0]) * f, lo[j]![1] + (lo[Math.min(N, j + 1)]![1] - lo[j]![1]) * f];
      const up = (hi[j]![1] - lo[j]![1]) * (0.3 + hash(i, k) * 0.4);
      if (water) { if (i % 5 === 0) line(g, [[p[0] - 6, p[1] + up], [p[0] + 6, p[1] + up]], 'rgba(255,252,236,0.85)', 1); else if (i % 7 === 3) line(g, [[p[0], p[1] + up], [p[0], p[1] + up - 3]], '#4f7a34', 1.1); }
      else line(g, [[p[0], p[1] + up], [p[0] + 1, p[1] + up - 3.4]], i % 2 ? 'rgba(88,104,34,0.75)' : 'rgba(250,232,140,0.8)', 1.1);
    }
    g.restore();
    line(g, lo.slice(1, -1), water ? '#aab45c' : '#d8d878', 1.4);
    // grass closes over both ends
    for (const [j, dir] of [[0, -1], [N, 1]] as const) { const [p, q] = lo[j]!; for (let i = 0; i < 4; i++) tuft(g, p + dir * (i * 2.5 - 3), q + (i % 2) * 3 - 1, i % 2 ? '#64782e' : '#a4ac48'); }
  });
  // a footpath climbs between the fields to the hut on the right
  const track = spline([at(0.12, -0.08), at(0.34, 0.08), at(0.42, 0.2), at(0.5, 0.33), at(0.4, 0.5), at(0.34, 0.54)], 10);
  line(g, track, 'rgba(110,80,40,0.45)', 4.6); line(g, track, '#dcc088', 2.8);
  const [hx, hy] = at(0.38, 0.55), k = h / 115;
  ellipse(g, hx + 5 * k, hy, 16 * k, 3.4 * k, 'rgba(50,30,50,0.3)');
  poly(g, [[hx - 9 * k, hy], [hx - 9 * k, hy - 11 * k], [hx + 9 * k, hy - 11 * k], [hx + 9 * k, hy]], '#e8d2a4');
  poly(g, [[hx + 2 * k, hy], [hx + 2 * k, hy - 11 * k], [hx + 9 * k, hy - 11 * k], [hx + 9 * k, hy]], '#c4a878');
  poly(g, [[hx - 3 * k, hy], [hx - 3 * k, hy - 7 * k], [hx + 1 * k, hy - 7 * k], [hx + 1 * k, hy]], '#6a4426');
  poly(g, [[hx - 14 * k, hy - 9 * k], [hx - 5 * k, hy - 20 * k], [hx + 6 * k, hy - 20 * k], [hx + 14 * k, hy - 9 * k]], '#a8803c');
  line(g, [[hx - 5 * k, hy - 20 * k], [hx + 6 * k, hy - 20 * k]], '#dcb868', 1.6);
  // the farmer, ankle deep in a flooded field
  const [fx, fy] = at(-0.27, bend(-0.27, 0.235) + 0.035);
  person(g, fx, fy, 4, h * 0.13); ellipse(g, fx, fy - h * 0.135, h * 0.055, h * 0.02, '#e8c46a'); line(g, [[fx - 7, fy + 1], [fx + 7, fy + 1]], 'rgba(255,252,236,0.9)', 1);
  // trees and bushes down both sides tie the hill to the meadow
  for (const [u, v, t, kind] of [[-0.56, 0.22, 0.24, 'bush'], [-0.52, 0.06, 0.19, 'bush'], [-0.47, 0.6, 0.18, 'bush'], [0.55, 0.3, 0.28, 'pine'], [0.62, 0.1, 0.2, 'bush'], [0.5, -0.02, 0.15, 'bush'], [-0.3, -0.04, 0.13, 'bush']] as const) { const [a, b] = at(u, v); tree(g, a, b, h * t, kind, Math.floor(hash(v, u) * 90), t > 0.19 ? 'deep' : 'autumn'); }
  for (let i = 0; i < 24; i++) { const [a, b] = at(-0.62 + (i / 23) * 1.26, -0.05 + (hash(i, s + 8) - 0.5) * 0.08); tuft(g, a, b, i % 2 ? '#66763a' : '#a8ac4c'); }
}

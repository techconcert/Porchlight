// Red Dust for the portrait: ../landscape/worlds.ts's planet with its base composed so that nothing reads as a face.
import { type G, type P, hash, vnoise, poly, line, ellipse, glow, path } from '../landscape/paint';
import * as F from '../landscape/flat';
import { deco, flush } from './kit';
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
  // wheel tracks: uneven, from the base down to the rover and to the solar field
  path(g, [[1650, 132], [1632, 170], [1644, 214], [1618, 250], [1604, 280]], 5, '#e6a478'); path(g, [[1644, 214], [1672, 240], [1668, 272], [1700, 292], [1712, 318]], 4, '#e6a478');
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
  const tube = (pts: P[]) => deco(Y - R - 2, (q) => { line(q, pts, '#6e789c', 9); line(q, pts, '#d4dbea', 5); });
  // one long habitat beside the domes, seen three-quarters
  tube([[1632, 132], [1606, 158], [1594, 176]]);
  stand(1588, 196, (q) => { q.save(); q.rotate(-0.34); q.beginPath(); q.roundRect(-24, -17, 44, 19, [10, 10, 2, 2]); q.fillStyle = '#d4dbea'; q.fill(); ellipse(q, 19, -7, 7, 10, '#aab4cc'); ellipse(q, 19, -7, 3.4, 5.4, '#5a6284'); for (let u = -16; u < 10; u += 9) ellipse(q, u, -9, 2.4, 2.6, '#ffd978'); q.fillStyle = '#d9604a'; q.fillRect(-21, -15, 4, 15); q.restore(); });
  rim(0.82, 12, (q) => { // rocket on its pad
    q.fillStyle = '#8a90a8'; q.fillRect(-12, -3, 24, 6);
    for (const d of [-1, 1]) poly(q, [[d * 5, -15], [d * 12, -2], [d * 5, -5]], '#c84c3a');
    q.beginPath(); q.moveTo(-6, -4); q.bezierCurveTo(-9, -23, -5, -35, 0, -43); q.bezierCurveTo(5, -35, 9, -23, 6, -4); q.closePath(); q.fillStyle = '#eef2fa'; q.fill(); q.fillStyle = '#c84c3a'; q.fillRect(-5, -35, 10, 4); ellipse(q, 0, -24, 3, 3, '#6ab8d8'); });
  rim(-0.84, 9, (q) => { q.fillStyle = '#8a90a8'; q.fillRect(-7, -3, 14, 6); line(q, [[0, 0], [0, -24]], '#dfe5ee', 2.6); ellipse(q, 0, -27, 12, 8, '#eef2f8', -0.6); ellipse(q, 1, -28, 8, 5, '#aab6cc', -0.6); line(q, [[0, -28], [9, -37]], '#dfe5ee', 1.2); ellipse(q, 9, -37, 1.8, 1.8, '#ff6a5a'); });
  // the solar field, all on the lower right
  for (const [x0, y0, n] of [[1716, 268, 3], [1704, 290, 4], [1714, 312, 3]] as const) for (let i = 0; i < n; i++) stand(x0 + i * 20, y0 - i * 4, (q) => { line(q, [[0, -6], [0, 1]], '#c8ceda', 2); poly(q, [[-8, -11], [9, -11], [12, -2], [-11, -2]], '#3a5c9c'); line(q, [[-1, -11], [-2, -2]], '#a8c4f4', 0.8); line(q, [[-9, -6], [10, -6]], '#a8c4f4', 0.8); line(q, [[-8, -11], [9, -11]], '#eef4ff', 1.2); });
  deco(284, (q) => { ellipse(q, 1600, 284, 24, 4.5, 'rgba(60,14,30,0.45)'); F.rover(q, 1594, 282); });
  ([[1630, 288], [1690, 300], [1668, 190]] as const).forEach(([x, y], i) => deco(y, (q) => { ellipse(q, x + 5, y + 1, 9, 2.6, 'rgba(60,14,30,0.45)'); F.astronaut(q, x, y, i + 1); }));
  flush(g);
}


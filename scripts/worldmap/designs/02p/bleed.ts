// What lies beside the core on wider screens: more mountains, islets, a whale, far boats and the swell. Nothing here matters.
import { type G, hash, line, ellipse, shape, blobPts, mountain } from '../02/paint';
import * as F from '../02/flat';
import { ISLETS, sd, H } from './land';

export function openSea(g: G): void {
  for (let i = 0; i < 900; i++) {
    const x = -265 + hash(i, 61) * 1610, y = 640 + hash(61, i) * 880, l = 7 + hash(i, 62) * 15;
    if (sd(x, y) > -26 || (x > 40 && x < 440 && y > 1430) || ISLETS.some(([u, v, r]) => Math.hypot(x - u, (y - v) * 1.5) < r + 22) || y > H) continue;
    line(g, [[x - l, y + 2], [x, y - 3], [x + l, y + 2]], i % 3 ? 'rgba(236,250,244,0.45)' : 'rgba(26,80,108,0.4)', 1.8);
  }
}
export function farCountry(g: G): void {
  // the range goes on to the left; a far one stands over the sea to the right
  for (const [x, b, w, h, s, far] of [[-215, 556, 240, 176, 21, 0.15], [-95, 540, 210, 130, 22, 0.25], [1155, 640, 190, 92, 23, 0.55], [1290, 648, 220, 128, 24, 0.45]] as const) mountain(g, x, b, w, h, s, { far });
  for (const [x, y, r] of ISLETS) for (let i = 0; i < Math.floor(r / 6); i++) { const u = x + (hash(i, x) - 0.5) * r * 1.2, v = y + (hash(x, i) - 0.5) * r * 0.5; F.tree(g, u, v, 24 + hash(i, y) * 18, i % 2 ? 'pine' : 'fir', i + r, 'deep'); }
  for (let i = 0; i < 90; i++) { const x = -190 + hash(i, 71) * 215, y = 545 + hash(71, i) * 190; if (sd(x, y) > 14 && !(y > 672 && y < 735)) { if (i % 6 === 0) shape(g, blobPts(x, y, 9 + hash(i, 72) * 9, 5, i, 0.35, 9), '#aab4c8'); else F.tree(g, x, y, 22 + hash(i, y) * 26, i % 3 ? 'fir' : 'pine', i, 'deep'); } }
  F.boat(g, -150, 1215, 34, '#3f6f98', '#f8eeda', 1); F.boat(g, -205, 810, 22, '#b84a3a', '#f2d8a0', -1);
  // a whale
  const x = 1220, y = 1315;
  ellipse(g, x, y + 8, 62, 9, 'rgba(20,56,86,0.35)');
  g.beginPath(); g.moveTo(x - 52, y + 6); g.bezierCurveTo(x - 46, y - 30, x + 26, y - 34, x + 48, y + 6); g.closePath(); g.fillStyle = '#3c5c78'; g.fill();
  shape(g, blobPts(x - 16, y - 12, 20, 6, 3, 0.2, 10), 'rgba(190,224,232,0.3)'); ellipse(g, x - 34, y - 4, 2.4, 2.4, '#14243a');
  g.beginPath(); g.moveTo(x + 66, y + 4); g.quadraticCurveTo(x + 68, y - 14, x + 52, y - 24); g.quadraticCurveTo(x + 70, y - 20, x + 72, y - 14); g.quadraticCurveTo(x + 78, y - 28, x + 94, y - 24); g.quadraticCurveTo(x + 78, y - 14, x + 76, y + 4); g.fillStyle = '#3c5c78'; g.fill();
  for (const [dx, dy] of [[-12, -16], [0, -22], [12, -16]] as const) line(g, [[x - 20, y - 28], [x - 20 + dx * 0.5, y - 46], [x - 20 + dx, y - 40 + dy * 0.3]], 'rgba(240,252,255,0.85)', 2.4);
  for (const [u, w] of [[x, 70], [x + 70, 24]] as const) line(g, [[u - w, y + 6], [u, y + 9], [u + w, y + 6]], 'rgba(240,250,244,0.75)', 2.2);
}

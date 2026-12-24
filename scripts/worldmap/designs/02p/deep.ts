// Kelp Hollow for the portrait: the pieces of ../02/kelp.ts (copied, as they are private there), laid out again across the full width, down to the sea floor.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, blobPts, curve } from '../02/paint';
import * as F from '../02/flat';

const SEA_DEEP: [number, [number, number, number]][] = [[0, [120, 222, 208]], [0.2, [58, 170, 188]], [0.45, [31, 116, 160]], [0.72, [20, 76, 128]], [1, [12, 46, 90]]];
const circle = (g: G, x: number, y: number, r: number, c: string) => ellipse(g, x, y, r, r, c);

/** A rock under water: rounded mass, lit from above, with weed on its top. */
function reefRock(g: G, x: number, y: number, rx: number, ry: number, s: number, far = 0): void {
  const gr = g.createLinearGradient(x - rx * 0.4, y - ry, x + rx * 0.3, y + ry);
  gr.addColorStop(0, far ? rgba('#2f7894', 0.75) : '#5f9a94'); gr.addColorStop(0.45, far ? rgba('#22638a', 0.75) : '#2f6272'); gr.addColorStop(1, far ? rgba('#184a78', 0.6) : '#143552');
  shape(g, blobPts(x, y, rx, ry, s, 0.28, 18), gr);
  if (far) return;
  for (let i = 0; i < 14; i++) { const a = hash(s, i) * 6.28, r = Math.sqrt(hash(i, s)) * 0.8, u = x + Math.cos(a) * r * rx, v = y + Math.sin(a) * r * ry; ellipse(g, u, v, 3 + hash(i, i) * 6, 2 + hash(i, 2) * 3, i % 2 ? 'rgba(150,215,200,0.2)' : 'rgba(6,24,50,0.28)', hash(i, 3)); }
  g.beginPath(); curve(g, [[x - rx * 0.8, y - ry * 0.45], [x - rx * 0.3, y - ry * 0.9], [x + rx * 0.3, y - ry * 0.92], [x + rx * 0.75, y - ry * 0.5]]); g.strokeStyle = 'rgba(190,245,220,0.5)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke();
}
function weed(g: G, x: number, y: number, h: number, s: number, color: string, k = 1): void {
  const stem: P[] = Array.from({ length: 8 }, (_, i): P => [x + Math.sin(i * 0.9 + s) * 8 * k * (i / 7), y - (h * i) / 7]);
  line(g, stem, color, 2.4 * k);
  for (let i = 1; i < 8; i++) { const [u, v] = stem[i]!, d = i % 2 ? 1 : -1; ellipse(g, u + d * 6 * k, v - 2 * k, (8.5 - i * 0.6) * k, 2.6 * k, color, d * -0.65); ellipse(g, u - d * 4 * k, v + 4 * k, (6 - i * 0.4) * k, 2 * k, color, d * 0.7); }
}
function coralBush(g: G, x: number, y: number, s: number, r: number): void {
  const c = ['#d98478', '#b66c98', '#d2a45c', '#8878b8', '#4aa89c', '#dc9474'][s % 6]!;
  if (s % 3 === 0) { for (let i = -2; i <= 2; i++) { const tx = x + i * r * 0.45, ty = y - r * (1.3 - Math.abs(i) * 0.16); line(g, [[x, y], [x + i * r * 0.2, y - r * 0.6], [tx, ty]], c, 3); line(g, [[x + i * r * 0.2, y - r * 0.6], [x + i * r * 0.2 + r * 0.25, y - r]], c, 2); circle(g, tx, ty, 2.2, '#f0d4c0'); } }
  else if (s % 3 === 1) { g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0); g.fillStyle = c; g.fill(); for (let i = 0; i < 5; i++) line(g, [[x - r * 0.75 + i * r * 0.36, y - 1], [x - r * 0.55 + i * r * 0.3, y - r * 0.45], [x - r * 0.45 + i * r * 0.26, y - r * 0.68]], 'rgba(255,232,210,0.45)', 1.2); }
  else { for (let i = -3; i <= 3; i++) line(g, [[x, y], [x + i * r * 0.18, y - r * 0.7], [x + i * r * 0.32, y - r * (1.25 - Math.abs(i) * 0.12)]], c, 2); }
}
/** A school of fish facing f (1 right, -1 left). */
function school(g: G, x: number, y: number, n: number, k: number, f: number, c: string): void {
  for (let i = 0; i < n; i++) F.fish(g, x - f * (i * 14 * k + hash(i, x) * 9), y + (hash(x, i) - 0.5) * 30 * k, k * (0.75 + hash(y, i) * 0.45), f, c);
}

type Hab = 'dome' | 'capsule' | 'tower' | 'stack';
/** A glass habitat in blue water: only its rooms are warm, with whole people in them. */
function habitat(g: G, x: number, y: number, w: number, h: number, kind: Hab, s: number): void {
  const hull = () => {
    g.beginPath();
    if (kind === 'dome') g.ellipse(x, y, w / 2, h, 0, Math.PI, 0);
    else if (kind === 'capsule') g.roundRect(x - w / 2, y - h, w, h, h / 2);
    else if (kind === 'tower') g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 6, 6]);
    else { g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w / 2, y - h * 0.4, x - w * 0.38, y - h * 0.52, x - w * 0.27, y - h * 0.55); g.bezierCurveTo(x - w * 0.36, y - h * 1.14, x + w * 0.36, y - h * 1.14, x + w * 0.27, y - h * 0.55); g.bezierCurveTo(x + w * 0.38, y - h * 0.52, x + w / 2, y - h * 0.4, x + w / 2, y); }
    g.closePath();
  };
  glow(g, x, y - h * 0.4, Math.max(w, h) * 0.85, '#ffd890', 0.2);
  g.save(); hull(); g.clip();
  const back = g.createLinearGradient(0, y - h, 0, y); back.addColorStop(0, '#6fc0c8'); back.addColorStop(0.5, '#2f7890'); back.addColorStop(1, '#1d5470');
  g.fillStyle = back; g.fillRect(x - w / 2, y - h - 2, w, h + 4);
  const floors = kind === 'tower' ? 3 : kind === 'stack' ? 2 : 1;
  for (let f = 0; f < floors; f++) {
    const step = kind === 'tower' ? (h - 10) / 3 : kind === 'stack' ? h * 0.42 : h, fy = y - step * f - 4, rh = Math.min(floors === 1 ? h * 0.66 : step - 5, 30);
    const rw = kind === 'stack' && f ? w * 0.42 : kind === 'dome' ? w * 0.76 : w - 12, rx = x - rw / 2;
    const warm = g.createLinearGradient(0, fy - rh, 0, fy); warm.addColorStop(0, '#ffe9a8'); warm.addColorStop(1, '#e8a45c');
    g.beginPath(); g.roundRect(rx, fy - rh, rw, rh, [9, 9, 2, 2]); g.fillStyle = warm; g.fill();
    g.fillStyle = '#6a4238'; g.fillRect(rx - 2, fy, rw + 4, 3);
    const n = Math.max(1, Math.floor((rw - 6) / 17));
    for (let i = 0; i < n; i++) {
      const u = rx + (rw / n) * (i + 0.5), what = (i + s + f) % 3, ph = Math.min(20, rh - 3);
      if (what === 1) { g.fillStyle = '#8a5434'; g.fillRect(u - 6, fy - 8, 12, 2.4); g.fillRect(u - 4.6, fy - 6, 1.8, 6); g.fillRect(u + 3, fy - 6, 1.8, 6); circle(g, u - 2, fy - 10, 1.8, '#f8f4e4'); g.fillStyle = '#4f8fa0'; g.fillRect(u + 1, fy - 12, 3, 4); }
      else if (what === 2 && (i + f) % 2 === 0) { g.fillStyle = '#a85a40'; g.fillRect(u - 3, fy - 5, 6, 5); for (let j = -2; j <= 2; j++) ellipse(g, u + j * 2.4, fy - 10 + Math.abs(j) * 1.4, 2, 4.6, j % 2 ? '#4f7c40' : '#6f9c48', j * 0.4); }
      else F.person(g, u, fy, s * 3 + i + f * 5, ph);
    }
    for (let u = rx + 9; u < rx + rw - 4; u += 17) line(g, [[u, fy - rh], [u, fy - 2]], 'rgba(90,60,60,0.25)', 1);
  }
  const tint = g.createLinearGradient(x - w / 2, y - h, x + w / 2, y); tint.addColorStop(0, 'rgba(140,230,235,0.08)'); tint.addColorStop(1, 'rgba(16,80,140,0.34)'); g.fillStyle = tint; g.fillRect(x - w / 2, y - h - 2, w, h + 4);
  line(g, [[x - w * 0.42, y - h * 0.36], [x - w * 0.34, y - h * 0.7], [x - w * 0.14, y - h * 0.9]], 'rgba(220,255,250,0.55)', 4);
  g.restore();
  hull(); g.strokeStyle = '#9fdcdc'; g.lineWidth = 2.6; g.stroke();
  if (kind === 'capsule') for (const u of [-0.24, 0.24]) line(g, [[x + w * u, y - h + 1], [x + w * u, y - 1]], 'rgba(170,224,224,0.8)', 1.8);
  if (kind === 'dome' || kind === 'stack') { g.beginPath(); g.ellipse(x, y, w * 0.22, kind === 'stack' ? h * 0.97 : h, 0, Math.PI * (kind === 'stack' ? 1.3 : 1), Math.PI * (kind === 'stack' ? 1.7 : 2)); g.strokeStyle = 'rgba(180,232,232,0.45)'; g.lineWidth = 1.2; g.stroke(); }
  g.beginPath(); g.roundRect(x - w * 0.55, y - 2, w * 1.1, 9, 4); g.fillStyle = '#3f7488'; g.fill(); line(g, [[x - w * 0.5, y - 0.5], [x + w * 0.5, y - 0.5]], '#8fc8c4', 1.6);
  for (let u = x - w * 0.4; u < x + w * 0.45; u += 13) circle(g, u, y + 3.5, 1.5, '#ffd27a');
}
function tube(g: G, a: P, c: P, b: P): void {
  const draw = (color: string, lw: number) => { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  draw('#2a5c72', 11); draw('#5fa4ac', 8.4); draw('rgba(255,214,140,0.8)', 3);
  for (const t of [0.25, 0.5, 0.75]) { const at = (u: number): P => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]]; const p = at(t), q = at(t + 0.02); ellipse(g, p[0], p[1], 1.8, 6, '#bfe8e4', Math.atan2(q[1] - p[1], q[0] - p[0])); }
}
function sub(g: G, x: number, y: number): void {
  const beam = g.createLinearGradient(x + 26, y, x + 90, y + 8); beam.addColorStop(0, 'rgba(255,240,170,0.5)'); beam.addColorStop(1, 'rgba(255,240,170,0)');
  poly(g, [[x + 26, y - 2], [x + 92, y - 14], [x + 92, y + 26]], beam);
  g.fillStyle = '#b98c34'; g.fillRect(x - 8, y - 22, 15, 10); line(g, [[x + 1, y - 22], [x + 1, y - 30], [x + 8, y - 30]], '#8a6424', 2.4);
  ellipse(g, x, y, 27, 15, '#cfa240'); ellipse(g, x - 3, y - 5, 20, 7, '#e8c662'); ellipse(g, x + 2, y + 7, 22, 5, 'rgba(20,60,100,0.35)');
  poly(g, [[x - 24, y], [x - 36, y - 10], [x - 36, y + 10]], '#a8702c');
  for (const dx of [-9, 5, 18]) { circle(g, x + dx, y, 5.4, '#6a4a20'); circle(g, x + dx, y, 3.8, '#ffe9a0'); circle(g, x + dx, y + 0.6, 1.8, '#8a5438'); }
}
function turtleBig(g: G, x: number, y: number, k: number, f = 1): void {
  g.save(); g.translate(x, y); g.scale(k * f, k); g.rotate(-0.16); F.turtle(g, 0, 0); g.restore();
}
/** A snorkeller: mask and pipe above the line, body and finned legs below it. */
function snorkeller(g: G, x: number, wl: number): void {
  // under water
  line(g, [[x - 2, wl + 2], [x - 12, wl + 13], [x - 22, wl + 25]], '#2f5c78', 6); line(g, [[x + 3, wl + 3], [x - 1, wl + 18], [x - 8, wl + 32]], '#3a6c88', 6);
  poly(g, [[x - 20, wl + 22], [x - 37, wl + 29], [x - 27, wl + 36]], '#e0a43c'); poly(g, [[x - 6, wl + 30], [x - 18, wl + 44], [x - 5, wl + 46]], '#f0b848');
  line(g, [[x + 4, wl - 1], [x, wl + 5]], '#b85848', 11); line(g, [[x + 7, wl + 4], [x + 19, wl + 12], [x + 25, wl + 9]], '#e8b490', 3.2);
  // above water
  circle(g, x + 9, wl - 7, 7, '#f0c098'); g.beginPath(); g.arc(x + 8, wl - 8, 7.4, Math.PI * 0.85, Math.PI * 1.8); g.fillStyle = '#5a3426'; g.fill();
  g.beginPath(); g.roundRect(x + 9, wl - 11, 9, 6.6, 2.6); g.fillStyle = '#7fd0e0'; g.fill(); g.strokeStyle = '#2c4456'; g.lineWidth = 1.6; g.stroke();
  line(g, [[x + 13, wl - 3], [x + 4, wl - 6], [x + 1, wl - 20]], '#e8604a', 2.6);
}
/** A small sailing boat sitting in the water, its hull and rudder showing below the line. */
function sailboat(g: G, x: number, wl: number): void {
  line(g, [[x, wl - 6], [x, wl - 58]], '#5a3a28', 2.2);
  poly(g, [[x - 3, wl - 56], [x - 28, wl - 12], [x - 3, wl - 11]], '#f6ead0'); poly(g, [[x + 3, wl - 49], [x + 23, wl - 12], [x + 3, wl - 12]], '#e8886a');
  poly(g, [[x, wl - 58], [x + 10, wl - 55], [x, wl - 52]], '#c84c3a');
  F.person(g, x + 13, wl - 5, 9, 13);
  g.beginPath(); g.moveTo(x - 32, wl - 9); g.quadraticCurveTo(x, wl - 4, x + 34, wl - 10); g.quadraticCurveTo(x + 29, wl + 3, x + 22, wl + 1); g.lineTo(x - 22, wl + 1); g.quadraticCurveTo(x - 30, wl, x - 32, wl - 9); g.fillStyle = '#b84a3a'; g.fill();
  line(g, [[x - 31, wl - 7.6], [x, wl - 3], [x + 33, wl - 8.6]], '#f8ead0', 1.8);
}
function underHull(g: G, x: number, wl: number): void {
  g.beginPath(); g.moveTo(x - 25, wl + 2); g.quadraticCurveTo(x - 16, wl + 15, x + 2, wl + 15); g.quadraticCurveTo(x + 20, wl + 13, x + 26, wl + 2); g.closePath(); g.fillStyle = '#5c4a68'; g.fill();
  line(g, [[x - 20, wl + 6], [x, wl + 10], [x + 20, wl + 6]], 'rgba(150,230,225,0.45)', 1.4);
  poly(g, [[x - 4, wl + 13], [x + 6, wl + 13], [x + 2, wl + 27], [x - 3, wl + 27]], '#3f3c60'); poly(g, [[x - 23, wl + 5], [x - 29, wl + 6], [x - 27, wl + 18], [x - 22, wl + 14]], '#3f3c60');
}

// local units: 1.5 picture px, x 0 at the core's left edge, the waterline at y 64 (picture y 1554), the bottom at 468
const K = 1.5, X0 = -8, Y0 = 1458, LX = -176, RX = 906, H = 468, wl = 64;
const lx = (x: number) => (x - X0) / K, ly = (y: number) => (y - Y0) / K;

export function kelpDeep(g: G): void {
  g.save(); g.translate(X0, Y0); g.scale(K, K);
  // the surface strip melts into the sea behind it
  const top = g.createLinearGradient(0, 40, 0, wl); top.addColorStop(0, 'rgba(92,176,176,0)'); top.addColorStop(0.7, 'rgba(92,176,176,0.85)'); top.addColorStop(1, '#358c9c');
  g.fillStyle = top; g.fillRect(LX, 40, RX - LX, wl - 40);
  for (let i = 0; i < 90; i++) { const u = LX + hash(i, 5) * (RX - LX), v = 46 + hash(5, i) * (wl - 50), l = 4 + (v / wl) * 14 * (0.5 + hash(i, i)); line(g, [[u - l, v + 1], [u, v - 1.6], [u + l, v + 1]], i % 3 ? 'rgba(232,252,240,0.55)' : 'rgba(30,96,118,0.35)', 1.4); }
  const water = g.createLinearGradient(0, wl, 0, H);
  for (const [t, c] of [[0, '#78ded0'], [0.13, '#3aaabc'], [0.28, '#1f74a0'], [0.45, '#175a8a'], [0.7, '#10365f'], [1, '#08182f']] as const) water.addColorStop(t, c);
  g.fillStyle = water; g.fillRect(LX, wl, RX - LX, H - wl);
  // far reef and kelp lost in blue haze
  for (let i = 0; i < 16; i++) reefRock(g, LX + (i / 15) * (RX - LX) + (hash(i, 2) - 0.5) * 40, 236 - hash(2, i) * 30, 34 + hash(i, 3) * 40, 30 + hash(3, i) * 44, i + 40, 1);
  for (let i = 0; i < 40; i++) weed(g, LX + hash(i, 8) * (RX - LX), 244, 40 + hash(8, i) * 90, i, i % 2 ? 'rgba(20,92,120,0.5)' : 'rgba(34,112,128,0.45)', 0.8);
  for (let i = 0; i < 16; i++) F.fish(g, 410 + hash(i, 9) * 220, 90 + hash(9, i) * 34, 0.5, -1, 'rgba(22,84,120,0.6)');
  g.save(); g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 11; i++) {
    const u = LX + 40 + i * 98 + hash(i, 4) * 36, bw = 14 + hash(4, i) * 30, gr = g.createLinearGradient(0, wl, 0, 270);
    gr.addColorStop(0, 'rgba(170,255,224,0.32)'); gr.addColorStop(1, 'rgba(120,220,230,0)');
    poly(g, [[u, wl], [u + bw, wl], [u + bw * 2 - 70, 270], [u - 70 - bw * 0.4, 270]], gr);
  }
  for (let i = 0; i < 220; i++) {
    const u = LX + hash(i, 14) * (RX - LX), t = hash(14, i) ** 1.7, v = wl + 8 + t * 52, r = 7 + hash(i, 15) * 10;
    line(g, [[u - r, v], [u - r * 0.3, v - 4], [u + r * 0.3, v + 1], [u + r, v - 3]], `rgba(190,255,232,${0.5 * (1 - t)})`, 1.5);
  }
  g.restore();
  // sea cliffs far out at both sides, falling into the deep
  for (const [u, v, rx, ry, s] of [[-170, 120, 44, 56, 3], [-160, 200, 76, 70, 4], [-140, 300, 100, 66, 5], [900, 112, 46, 50, 6], [892, 196, 74, 72, 7], [872, 298, 104, 68, 8]] as const) reefRock(g, u, v, rx, ry, s);
  // the sea floor: three long soft banks, each darker than the one behind
  const bank = (y: number, amp: number, a: string, b: string, s: number) => {
    const pts: P[] = Array.from({ length: 10 }, (_, i): P => [LX - 20 + (i / 9) * (RX - LX + 40), y + (hash(i, s) - 0.5) * amp]);
    const gr = g.createLinearGradient(0, y - amp, 0, y + 90); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.beginPath(); g.moveTo(LX - 20, H + 8); g.lineTo(...pts[0]!); curve(g, pts); g.lineTo(RX + 20, H + 8); g.closePath(); g.fillStyle = gr; g.fill();
    line(g, pts, 'rgba(170,230,216,0.16)', 2.4);
  };
  bank(226, 26, '#4f8a88', '#1d4668', 1);
  // the town's rock feet
  const homes: [number, number, number, number, Hab, number][] = [
    [0.27, 154, 108, 44, 'capsule', 3], [0.745, 184, 50, 90, 'tower', 4], [0.515, 198, 128, 92, 'stack', 5], [0.125, 188, 66, 44, 'dome', 1], [0.9, 190, 80, 48, 'dome', 7], [0.31, 200, 90, 34, 'capsule', 6]];
  const X = (u: number) => u * 731;
  for (const [u, v, rw, , , s] of homes) { const foot = 236, cy = (v + foot) / 2 + 4; reefRock(g, X(u), cy, rw * 0.5, Math.max(14, (foot - v) / 2 + 6), s + 11); shape(g, blobPts(X(u), v + 7, rw * 0.62, 8, s, 0.2, 16), '#3f7a76'); line(g, [[X(u) - rw * 0.5, v + 3], [X(u), v + 1], [X(u) + rw * 0.5, v + 3]], 'rgba(176,236,212,0.55)', 2); }
  tube(g, [X(0.34), 138], [X(0.39), 126], [X(0.44), 150]); tube(g, [X(0.59), 172], [X(0.66), 130], [X(0.72), 140]);
  tube(g, [X(0.155), 160], [X(0.15), 125], [X(0.2), 135]); tube(g, [X(0.775), 160], [X(0.85), 150], [X(0.875), 160]);
  for (const [u, v, rw, rh, kind, s] of homes) habitat(g, X(u), v, rw, rh, kind, s);
  // reef garden at the town's feet
  for (let i = 0; i < 40; i++) { const u = [0.07, 0.2, 0.41, 0.63, 0.82, 0.96][i % 6]! + (hash(i, 31) - 0.5) * 0.09; coralBush(g, X(u), 224 + hash(31, i) * 16, i, 8 + hash(i, 32) * 9); }
  for (const [u, v, hh, s] of [[-0.14, 262, 130, 1], [-0.09, 270, 80, 2], [0.04, 244, 92, 3], [0.6, 240, 60, 4], [0.97, 246, 104, 5], [1.14, 266, 120, 6], [1.18, 272, 76, 8]] as const) weed(g, X(u), v, hh, s, ['#4f8c58', '#6a8c48', '#3f7c62'][s % 3]!, 1.15);
  sub(g, X(0.63), 112);
  turtleBig(g, X(0.12), 108, 1.9, 1); turtleBig(g, X(0.43), 214, 1, -1);
  school(g, X(0.45), 100, 7, 1.3, 1, '#f2a455'); school(g, X(0.86), 114, 6, 1.15, -1, '#f4cc58'); school(g, X(0.24), 172, 3, 1.1, 1, '#ee8468'); school(g, X(0.68), 208, 4, 1.05, -1, '#f6d46a');
  school(g, -90, 140, 5, 0.9, 1, '#b8e0d8'); school(g, 850, 150, 4, 0.9, -1, '#b8e0d8');
  const bubble = (u: number, v: number, r: number) => { g.beginPath(); g.arc(u, v, r, 0, 7); g.fillStyle = 'rgba(180,245,240,0.22)'; g.fill(); g.strokeStyle = 'rgba(224,255,250,0.85)'; g.lineWidth = 1; g.stroke(); circle(g, u - r * 0.35, v - r * 0.35, r * 0.3, '#ffffff'); };
  for (const [u, v] of [[0.27, 110], [0.5, 104], [0.745, 92], [0.9, 140]] as const) for (let i = 0; i < 10; i++) { const t = i / 10; bubble(X(u) + Math.sin(i * 1.7 + u * 9) * (4 + t * 8), v - t * (v - wl - 8), 1.2 + hash(i, u * 9) * 2.6 * (0.4 + t)); }
  for (let i = 0; i < 70; i++) bubble(LX + hash(i, 44) * (RX - LX), wl + 7 + hash(44, i) ** 2 * 16, 1 + hash(i, 45) * 2.2);
  // ---- the floor below the town: reef in uneven groups, sand ridges and stones fading into the dark
  bank(266, 36, '#2a5878', '#112c50', 4);
  const rock = (x: number, y: number, rx: number, ry: number, s: number, a: string, b: string) => { const gr = g.createLinearGradient(x, y - ry, x, y + ry); gr.addColorStop(0, a); gr.addColorStop(1, b); shape(g, blobPts(x, y, rx, ry, s, 0.22, 16), gr); };
  const ridges = (y0: number, y1: number, n: number, a: number, seed: number) => { for (let i = 0; i < n; i++) { const u = LX + hash(i, seed) * (RX - LX), v = y0 + hash(seed, i) * (y1 - y0), r = 26 + hash(i, seed + 1) * 48; line(g, [[u - r, v + 1.5], [u - r * 0.3, v - 1], [u + r * 0.3, v - 1], [u + r, v + 1.5]], `rgba(150,200,196,${a})`, 2.4); line(g, [[u - r * 0.7, v + 4], [u, v + 2.4], [u + r * 0.7, v + 4]], `rgba(4,18,40,${a * 1.6})`, 2.4); } };
  ridges(270, 322, 40, 0.18, 71);
  // [x, y, size, depth fade]
  for (const [x, y, k, f, s] of [[70, 1842, 1.2, 1, 1], [330, 1868, 0.9, 0.9, 2], [455, 1822, 0.75, 0.9, 3], [640, 1885, 1.25, 0.8, 4], [1010, 1845, 1.15, 0.95, 5], [180, 1925, 0.8, 0.6, 6], [760, 1835, 0.7, 0.9, 7], [-140, 1870, 1.1, 0.8, 8], [1210, 1890, 1, 0.7, 9], [520, 1960, 0.7, 0.45, 10]] as const) {
    const u = lx(x), v = ly(y);
    g.save(); g.globalAlpha = f;
    rock(u, v + 6, 34 * k, 13 * k, s + 80, '#35687a', '#132c4a');
    weed(g, u - 18 * k, v + 4, 62 * k, s, ['#4f8c58', '#6a8c48', '#3f7c62'][s % 3]!, 1.1 * k); weed(g, u + 22 * k, v + 6, 40 * k, s + 3, '#3f7c62', k);
    for (let i = 0; i < 4; i++) coralBush(g, u + [-9, 11, 1, 27][i]! * k, v + [2, 4, 9, 9][i]!, s + i * 2 + (i === 2 ? 1 : 0), [21, 13, 10, 9][i]! * k);
    g.restore();
  }
  // one small ship, listing and half sunk in the sand
  g.save(); g.translate(lx(860), ly(1975)); g.rotate(-0.3); g.scale(0.55, 0.55); const wood = '#4a7694', dim = 'rgba(150,196,220,0.4)';
  line(g, [[-6, 0], [10, -68]], wood, 6); line(g, [[-20, -46], [34, -38]], wood, 4); line(g, [[44, 0], [62, -40]], wood, 5);
  g.beginPath(); g.moveTo(-96, -26); g.quadraticCurveTo(-70, -8, -30, -10); g.lineTo(-18, -2); g.lineTo(-4, -14); g.lineTo(40, -8); g.quadraticCurveTo(70, -10, 90, -34); g.quadraticCurveTo(92, 16, 50, 30); g.quadraticCurveTo(-30, 40, -72, 18); g.closePath(); g.fillStyle = wood; g.fill();
  for (const v of [6, 18]) line(g, [[-78 + v, v - 6], [0, v + 4], [82 - v * 0.5, v - 16]], dim, 2);
  for (const u of [-46, -20, 6, 32]) ellipse(g, u, 6, 4, 4, '#0e2038');
  g.restore();
  rock(lx(890), ly(1996), 62, 14, 90, '#24486a', '#112c50'); rock(lx(818), ly(1998), 36, 10, 91, '#2a5070', '#112c50');
  bank(352, 30, '#14345a', '#0a1d38', 7);
  ridges(358, 420, 24, 0.1, 73);
  for (let i = 0; i < 70; i++) { const u = LX + hash(i, 75) * (RX - LX), v = 290 + hash(75, i) * 150, r = 3 + hash(i, 76) ** 2 * 12, f = 1 - (v - 290) / 190; rock(u, v, r, r * 0.6, i, `rgba(70,120,140,${0.8 * f})`, `rgba(10,30,56,${0.8 * f})`); }
  rock(lx(-90), ly(2070), 120, 44, 64, '#112c4c', '#081830'); rock(lx(1140), ly(2090), 100, 40, 63, '#112c4c', '#081830');
  bank(422, 30, '#0a1f3c', '#061224', 9);
  // ---- the waterline: a thin glassy lip right across the bay
  const wave = (u: number) => wl + Math.sin(u / 19) * 2.6 + Math.sin(u / 7.3) * 1;
  const run = (dy: number): P[] => Array.from({ length: Math.ceil((RX - LX) / 9) + 1 }, (_, i): P => { const u = LX + i * 9; return [u, wave(u) + dy]; });
  poly(g, [...run(0), ...run(13).reverse()], 'rgba(170,255,236,0.36)');
  line(g, run(12), 'rgba(210,255,244,0.6)', 1.2);
  underHull(g, X(0.79), wl);
  sailboat(g, X(0.79), wl);
  line(g, run(2.6), '#1f7088', 2.6);
  line(g, run(-0.6), '#f4fffb', 3.6);
  snorkeller(g, X(0.62), wave(X(0.62)));
  for (const u of [X(0.62) + 2, X(0.79) - 30, X(0.79) + 30]) line(g, [[u - 11, wave(u) - 1], [u, wave(u) - 3.4], [u + 13, wave(u) - 1]], '#ffffff', 2.4);
  g.restore();
}

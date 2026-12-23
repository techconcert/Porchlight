// Kelp Hollow as a cutaway of the sea: a strip of surface, one clear waterline, and everything else under water.
// kelpCove(g, x, y, w, h) draws it at any position and size; (x, y) is the top-left corner of the far shore.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, blobPts, curve } from './paint';
import * as F from './flat';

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
export function habitat(g: G, x: number, y: number, w: number, h: number, kind: Hab, s: number): void {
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

export function kelpCove(g: G, x0: number, y0: number, w: number, h: number): void {
  const k = Math.min(w / 560, h / 338), W = w / k, H = h / k, wl = 64, D = H - wl;
  const X = (f: number) => W * f, Y = (f: number) => wl + D * f;
  g.save(); g.translate(x0, y0); g.scale(k, k);
  // ---- the surface, seen like the rest of the sea, inside a sandy far shore
  const shore: P[] = [[14, wl], [20, 42], [52, 24], [X(0.2), 8], [X(0.36), 12], [X(0.52), 0], [X(0.68), 9], [X(0.82), 6], [W - 46, 26], [W - 16, 46], [W - 12, wl]];
  const open = (dy: number) => { g.beginPath(); g.moveTo(shore[0]![0], wl + 4); g.lineTo(shore[0]![0], shore[0]![1]); curve(g, shore.map(([u, v]): P => [u, v + dy])); g.lineTo(W - 12, wl + 4); g.closePath(); };
  open(-7); g.fillStyle = '#e2c48c'; g.fill();
  open(-2); g.fillStyle = '#f6f8ea'; g.fill();
  const top = g.createLinearGradient(0, 0, 0, wl); top.addColorStop(0, '#96d2c2'); top.addColorStop(0.45, '#5cb0b0'); top.addColorStop(1, '#358c9c');
  open(2); g.fillStyle = top; g.fill();
  g.save(); open(2); g.clip();
  for (let i = 0; i < 46; i++) { const u = X(hash(i, 5)), v = 8 + hash(5, i) * (wl - 12), l = 4 + (v / wl) * 14 * (0.5 + hash(i, i)); line(g, [[u - l, v + 1], [u, v - 1.6], [u + l, v + 1]], i % 3 ? 'rgba(232,252,240,0.6)' : 'rgba(30,96,118,0.45)', 1.4); }
  g.restore();
  // ---- everything under the line
  const body = () => { g.beginPath(); g.moveTo(14, wl); g.lineTo(W - 12, wl); g.bezierCurveTo(W - 2, Y(0.3), W + 8, Y(0.6), W + 14, H + 8); g.lineTo(-14, H + 8); g.bezierCurveTo(-8, Y(0.6), 4, Y(0.3), 14, wl); g.closePath(); };
  g.save(); body(); g.clip();
  const water = g.createLinearGradient(0, wl, 0, H); for (const [t, c] of SEA_DEEP) water.addColorStop(t, `rgb(${c.join(',')})`);
  g.fillStyle = water; g.fillRect(-20, wl, W + 40, D + 20);
  // far reef lost in blue haze
  for (let i = 0; i < 9; i++) reefRock(g, X(i / 8) + (hash(i, 2) - 0.5) * 40, Y(0.82 - hash(2, i) * 0.14), 34 + hash(i, 3) * 40, 30 + hash(3, i) * 48, i + 40, 1);
  for (let i = 0; i < 26; i++) weed(g, X(hash(i, 8)), Y(0.86), 50 + hash(8, i) * 100, i, i % 2 ? 'rgba(20,92,120,0.5)' : 'rgba(34,112,128,0.45)', 0.8);
  for (let i = 0; i < 16; i++) F.fish(g, X(0.56) + hash(i, 9) * X(0.3), Y(0.12) + hash(9, i) * D * 0.14, 0.5, -1, 'rgba(22,84,120,0.6)');
  // light from the surface
  g.save(); g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i++) {
    const u = X(0.03 + i * 0.15) + hash(i, 4) * 36, bw = 14 + hash(4, i) * 30, gr = g.createLinearGradient(0, wl, 0, Y(0.8));
    gr.addColorStop(0, 'rgba(170,255,224,0.34)'); gr.addColorStop(1, 'rgba(120,220,230,0)');
    poly(g, [[u, wl], [u + bw, wl], [u + bw * 2 - D * 0.3, Y(0.85)], [u - D * 0.3 - bw * 0.4, Y(0.85)]], gr);
  }
  for (let i = 0; i < 150; i++) {
    const u = X(hash(i, 14)), t = hash(14, i) ** 1.7, v = wl + 8 + t * D * 0.24, r = 7 + hash(i, 15) * 10;
    line(g, [[u - r, v], [u - r * 0.3, v - 4], [u + r * 0.3, v + 1], [u + r, v - 3]], `rgba(190,255,232,${0.5 * (1 - t)})`, 1.5);
    line(g, [[u - r * 0.3, v - 4], [u, v - 9]], `rgba(190,255,232,${0.34 * (1 - t)})`, 1.3);
  }
  g.restore();
  // cut walls of the bay at both sides
  for (const [u, v, rx, ry, s] of [[0.0, 0.34, 34, 46, 3], [0.02, 0.62, 56, 56, 4], [-0.01, 0.92, 80, 60, 5], [1.0, 0.3, 36, 40, 6], [0.99, 0.58, 54, 56, 7], [1.01, 0.9, 84, 62, 8]] as const) reefRock(g, X(u), Y(v), rx, ry, s);
  for (const [u, v, hh] of [[0.035, 0.42, 92], [0.075, 0.6, 70], [0.01, 0.55, 60], [0.965, 0.44, 100], [0.93, 0.62, 66], [0.995, 0.5, 74]] as const) weed(g, X(u), Y(v), hh, u * 40, '#3f8468');
  // sea floor
  const sand = g.createLinearGradient(0, Y(0.76), 0, H); sand.addColorStop(0, '#5f968c'); sand.addColorStop(0.4, '#356a78'); sand.addColorStop(1, '#173c60');
  g.beginPath(); g.moveTo(-20, H + 8); g.lineTo(-20, Y(0.8)); curve(g, [[-20, Y(0.8)], [X(0.18), Y(0.77)], [X(0.4), Y(0.83)], [X(0.62), Y(0.76)], [X(0.84), Y(0.81)], [W + 20, Y(0.78)]]); g.lineTo(W + 20, H + 8); g.closePath(); g.fillStyle = sand; g.fill();
  for (let i = 0; i < 70; i++) { const u = X(hash(i, 21)), v = Y(0.82 + hash(21, i) * 0.17), r = 8 + hash(i, 22) * 14; line(g, [[u - r, v], [u, v - 3.4], [u + r, v]], i % 3 ? 'rgba(186,240,216,0.28)' : 'rgba(8,36,62,0.4)', 1.5); }
  // rock ledges that carry the town
  const homes: [number, number, number, number, Hab, number][] = [
    [0.27, 0.42, 108, 44, 'capsule', 3], [0.73, 0.53, 50, 90, 'tower', 4], [0.5, 0.59, 128, 96, 'stack', 5], [0.135, 0.66, 66, 44, 'dome', 1], [0.875, 0.68, 80, 48, 'dome', 7], [0.335, 0.72, 90, 34, 'capsule', 6]];
  for (const [u, v, rw, , , s] of homes) { const cy = (Y(v) + Y(0.9)) / 2 + 6; reefRock(g, X(u), cy, rw * 0.52, Math.max(16, (Y(0.9) - Y(v)) / 2 + 4), s + 11); shape(g, blobPts(X(u), Y(v) + 7, rw * 0.62, 8, s, 0.2, 16), '#3f7a76'); line(g, [[X(u) - rw * 0.5, Y(v) + 3], [X(u), Y(v) + 1], [X(u) + rw * 0.5, Y(v) + 3]], 'rgba(176,236,212,0.55)', 2); }
  tube(g, [X(0.35), Y(0.38)], [X(0.4), Y(0.34)], [X(0.43), Y(0.4)]); tube(g, [X(0.59), Y(0.45)], [X(0.66), Y(0.33)], [X(0.71), Y(0.4)]);
  tube(g, [X(0.17), Y(0.6)], [X(0.17), Y(0.45)], [X(0.21), Y(0.36)]); tube(g, [X(0.76), Y(0.5)], [X(0.84), Y(0.5)], [X(0.86), Y(0.62)]);
  for (const [u, v, rw, rh, kind, s] of homes) habitat(g, X(u), Y(v), rw, rh, kind, s);
  // reef garden and kelp in front
  for (let i = 0; i < 46; i++) { const u = [0.08, 0.23, 0.43, 0.62, 0.79, 0.95][i % 6]! + (hash(i, 31) - 0.5) * 0.1, v = 0.82 + hash(31, i) * 0.14 + (i % 6 === 2 ? 0.02 : 0); coralBush(g, X(u), Y(v), i, 9 + hash(i, 32) * 10); }
  for (const [u, v, hh, s] of [[0.055, 0.98, 120, 1], [0.09, 0.99, 80, 2], [0.225, 0.95, 56, 3], [0.62, 0.97, 112, 4], [0.645, 0.99, 70, 5], [0.79, 1, 48, 6], [0.945, 0.96, 130, 7], [0.915, 0.99, 76, 8]] as const) weed(g, X(u), Y(v), hh, s, ['#4f8c58', '#6a8c48', '#3f7c62'][s % 3]!, 1.15);
  sub(g, X(0.62), Y(0.34));
  turtleBig(g, X(0.14), Y(0.23), 2.1, 1); turtleBig(g, X(0.43), Y(0.74), 1.1, -1);
  school(g, X(0.45), Y(0.2), 7, 1.35, 1, '#f2a455'); school(g, X(0.84), Y(0.27), 6, 1.2, -1, '#f4cc58'); school(g, X(0.24), Y(0.55), 4, 1.25, 1, '#ee8468'); school(g, X(0.66), Y(0.68), 5, 1.15, -1, '#f6d46a');
  school(g, X(0.93), Y(0.74), 3, 1, -1, '#b8e0d8');
  // bubbles rise from the domes and gather under the surface
  const bubble = (u: number, v: number, r: number) => { g.beginPath(); g.arc(u, v, r, 0, 7); g.fillStyle = 'rgba(180,245,240,0.22)'; g.fill(); g.strokeStyle = 'rgba(224,255,250,0.85)'; g.lineWidth = 1; g.stroke(); circle(g, u - r * 0.35, v - r * 0.35, r * 0.3, '#ffffff'); };
  for (const [u, v] of [[0.27, 0.42], [0.5, 0.24], [0.73, 0.2], [0.875, 0.55]] as const) for (let i = 0; i < 13; i++) { const t = i / 13; bubble(X(u) + Math.sin(i * 1.7 + u * 9) * (4 + t * 8), Y(v - 0.04) - t * (D * (v - 0.06)), 1.2 + hash(i, u * 9) * 2.6 * (0.4 + t)); }
  for (let i = 0; i < 46; i++) bubble(X(hash(i, 44)), wl + 7 + hash(44, i) ** 2 * 16, 1 + hash(i, 45) * 2.2);
  underHull(g, X(0.77), wl);
  g.restore();
  // ---- the waterline: a thin glassy lip right across the bay
  const wave = (u: number) => wl + Math.sin(u / 19) * 2.6 + Math.sin(u / 7.3) * 1;
  const run = (dy: number): P[] => Array.from({ length: Math.ceil((W - 26) / 9) + 1 }, (_, i): P => { const u = Math.min(W - 12, 14 + i * 9); return [u, wave(u) + dy]; });
  poly(g, [...run(0), ...run(13).reverse()], 'rgba(170,255,236,0.38)');
  line(g, run(12), 'rgba(210,255,244,0.6)', 1.2);
  sailboat(g, X(0.77), wl);
  line(g, run(2.6), '#1f7088', 2.6);
  line(g, run(-0.6), '#f4fffb', 3.6);
  snorkeller(g, X(0.3), wave(X(0.3)));
  for (const u of [X(0.3) + 2, X(0.77) - 30, X(0.77) + 30]) line(g, [[u - 11, wave(u) - 1], [u, wave(u) - 3.4], [u + 13, wave(u) - 1]], '#ffffff', 2.4);
  for (const u of [16, W - 14]) for (let i = 0; i < 7; i++) circle(g, u + (hash(i, u) - 0.5) * 22, wl - 2 + (hash(u, i) - 0.5) * 9, 2 + hash(i, i) * 3, '#f4fbf4');
  // the cut ends of the land: stacked rocks, earthy at the top and drowned blue lower down
  const mixc = (t: number) => { const a = [168, 142, 104], b = [34, 70, 100], m = Math.min(1, t * 1.7); return `rgb(${a.map((c, i) => Math.round(c + (b[i]! - c) * m)).join(',')})`; };
  for (const side of [0, 1]) for (let i = 0; i < 13; i++) {
    const t = i / 12, edge = side ? W - 12 + Math.sin(t * 2.6) * 24 : 14 - Math.sin(t * 2.6) * 27, u = edge + (side ? 1 : -1) * (hash(i, side + 3) * 9 - 1), v = wl + t * D + 4, r = 11 + hash(side + 5, i) * 17 + t * 8;
    const rock: P[] = Array.from({ length: 7 }, (_, j): P => { const a = (j / 7) * 6.283 + hash(i, side) * 1.2, q = r * (0.72 + hash(i + j * 3, side + j) * 0.55); return [u + Math.cos(a) * q, v + Math.sin(a) * q * 1.1]; });
    poly(g, rock.map(([a, b]): P => [a + 2, b + 4]), 'rgba(8,28,48,0.4)'); poly(g, rock, mixc(t)); poly(g, [rock[3]!, rock[4]!, rock[5]!, rock[6]!, [u - r * 0.1, v - r * 0.1]], `rgba(214,236,206,${0.22 * (1 - t * 0.6)})`); poly(g, [rock[0]!, rock[1]!, rock[2]!, [u + r * 0.1, v + r * 0.1]], 'rgba(10,26,48,0.3)'); line(g, [[u - r * 0.4, v - r * 0.1], [u, v + r * 0.2], [u + r * 0.2, v + r * 0.7]], 'rgba(10,26,48,0.35)', 1.2);
    if (i % 3 === 1) weed(g, u + (side ? -r * 0.5 : r * 0.5), v, 26 + hash(i, side) * 26, i + side, '#4f8a5c', 0.7);
  }
  // headland rocks and weed closing the ends of the waterline
  for (const [u, v, r, s] of [[8, wl - 9, 12, 2], [22, wl - 1, 7, 3], [W - 8, wl - 8, 13, 4], [W - 21, wl, 7, 5]] as const) { shape(g, blobPts(u, v, r, r * 0.72, s, 0.3, 10), '#9a9488'); ellipse(g, u - r * 0.2, v - r * 0.3, r * 0.5, r * 0.22, '#c8c2ae'); }
  g.restore();
}

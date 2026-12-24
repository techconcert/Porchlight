// Small buildings drawn front-on in opaque gouache, in the game's own style, for the lands whose 3D roofs read as bare lids from the front.
// All stand on (x, y) = middle of the base; the light comes from the upper left.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow } from './paint';

const shadow = (g: G, x: number, y: number, w: number) => { ellipse(g, x + w * 0.16, y, w * 0.68, w * 0.11 + 2, 'rgba(56,36,56,0.28)'); };
/** Fill a polygon, then lay short brush strokes inside it. */
export function paintPoly(g: G, pts: P[], color: string, s: number, n = 14, ang = 0): void {
  poly(g, pts, color);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
  for (let i = 0; i < n; i++) { const x = x0 + hash(s, i) * w, y = y0 + hash(i, s + 1) * h, l = 2 + hash(i, s) * 5; line(g, [[x - Math.cos(ang) * l, y - Math.sin(ang) * l], [x + Math.cos(ang) * l, y + Math.sin(ang) * l]], i % 2 ? 'rgba(255,238,200,0.22)' : 'rgba(70,36,30,0.16)', 1.5 + hash(s + i) * 1.5); }
  g.restore();
}
const win = (g: G, x: number, y: number, w: number, h: number, lit: boolean, frame = '#5a3826') => {
  g.fillStyle = frame; g.fillRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
  g.fillStyle = lit ? '#ffd673' : '#4d5a66'; g.fillRect(x - w / 2, y - h, w, h);
  g.fillStyle = frame; g.fillRect(x - 0.5, y - h, 1, h);
  g.fillStyle = 'rgba(255,245,220,0.7)'; g.fillRect(x - w / 2 - 1.5, y + 0.6, w + 3, 1);
};
const door = (g: G, x: number, y: number, w: number, h: number, c = '#6e3f26') => {
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.fillStyle = c; g.fill();
  line(g, [[x, y - h + 1], [x, y - 1]], 'rgba(40,20,10,0.5)', 0.8); ellipse(g, x + w * 0.22, y - h * 0.4, 0.8, 0.8, '#ffd070');
};
export function smoke(g: G, x: number, y: number, s: number): void {
  for (let i = 0; i < 12; i++) ellipse(g, x + i * 1.6 + Math.sin(i * 0.6 + s) * 3, y - i * 2.8, 2 + i * 0.5, 1.8 + i * 0.4, `rgba(255,248,236,${0.24 - i * 0.017})`);
}

/** A thatched roof slab: shaggy courses, a thick cut eave and a ridge roll. `ridge` is the ridge's share of the eave width. */
function thatchRoof(g: G, x: number, eave: number, w: number, h: number, ridge: number, s: number): void {
  const tone = [['#d9a843', '#b8832f', '#efc766'], ['#c99640', '#a5752e', '#e2b55c'], ['#b9a04c', '#93803a', '#d6bd68'], ['#e3b654', '#bd8c38', '#f4d27c']][s % 4]!;
  const l = x - w / 2, r = x + w / 2, a = x - (w * ridge) / 2, b = x + (w * ridge) / 2, t = eave - h;
  const roof: P[] = [[l, eave], [l + (a - l) * 0.45, eave - h * 0.62], [a, t], [x, t + 1.5], [b, t], [r - (r - b) * 0.45, eave - h * 0.62], [r, eave], [x, eave + 1.5]];
  // eave shadow on the wall
  g.fillStyle = 'rgba(60,34,30,0.38)'; g.fillRect(l + w * 0.1, eave, w * 0.8, 4.5);
  const grad = g.createLinearGradient(l, t, r, eave); grad.addColorStop(0, tone[2]!); grad.addColorStop(0.45, tone[0]!); grad.addColorStop(1, tone[1]!);
  g.beginPath(); g.moveTo(l - 1, eave + 1); g.quadraticCurveTo(l + (a - l) * 0.25, eave - h * 0.72, a, t + 1); g.quadraticCurveTo(x, t + 4, b, t + 1); g.quadraticCurveTo(r - (r - b) * 0.25, eave - h * 0.72, r + 1, eave + 1); g.quadraticCurveTo(x, eave + 5, l - 1, eave + 1); g.closePath(); g.fillStyle = grad; g.fill();
  g.save(); g.clip();
  for (let row = 1; row < 3; row++) {
    const yy = t + (h * row) / 2.7;
    g.beginPath(); g.moveTo(l, yy + 2); for (let u = l; u <= r; u += 5) g.quadraticCurveTo(u + 2.5, yy + 5, u + 5, yy + 2);
    g.strokeStyle = rgba('#6a4416', 0.6); g.lineWidth = 1.6; g.stroke();
    g.beginPath(); g.moveTo(l, yy - 0.5); g.lineTo(r, yy - 0.5); g.strokeStyle = 'rgba(255,230,160,0.45)'; g.lineWidth = 1.4; g.stroke();
  }
  for (let i = 0; i < w; i++) { const u = l + hash(i, s) * w, v = t + hash(s, i) * h; line(g, [[u, v], [u + (u - x) * 0.05, v + 3]], i % 2 ? 'rgba(120,80,26,0.45)' : 'rgba(255,232,165,0.5)', 0.9); }
  g.restore();
  line(g, [[l, eave + 1.5], [x, eave + 4], [r, eave + 1.5]], '#8a5c22', 2.6);
  line(g, [[a - 1, t + 1], [x, t + 3.5], [b + 1, t + 1]], '#8a6428', 4.4);
  line(g, [[a - 1, t], [x, t + 2.5], [b + 1, t]], tone[2]!, 2);
}
/** kind 0 cottage, 1 long barn, 2 cross-gabled house, 3 round-ended croft. */
export function thatch(g: G, x: number, y: number, k: number, kind: number, s: number): void {
  const w = [34, 54, 42, 28][kind]! * k, wall = [14, 13, 15, 13][kind]! * k, h = [19, 20, 20, 23][kind]! * k, bw = w * 0.82;
  shadow(g, x, y, w);
  const plaster = ['#efe0bc', '#e6c9a0', '#f2e6c8', '#dbbd92'][s % 4]!;
  paintPoly(g, [[x - bw / 2, y], [x - bw / 2, y - wall], [x + bw / 2, y - wall], [x + bw / 2, y]], plaster, s, 8, 1.57);
  g.fillStyle = '#8d7c68'; g.fillRect(x - bw / 2, y - 3 * k, bw, 3 * k);
  for (const u of [-0.5, -0.17, 0.2, 0.5]) line(g, [[x + bw * u, y - 2], [x + bw * u, y - wall]], '#6e4a30', 1.5);
  line(g, [[x - bw / 2, y - wall * 0.66], [x - bw * 0.17, y - 3]], '#6e4a30', 1.2);
  door(g, x + bw * 0.02, y, 6 * k, 10.5 * k);
  win(g, x - bw * 0.33, y - 5 * k, 5 * k, 5 * k, s % 3 === 0); win(g, x + bw * 0.34, y - 5 * k, 5 * k, 5 * k, s % 3 !== 1);
  if (s % 2 === 0 || kind === 2) { g.fillStyle = '#9a7a66'; g.fillRect(x + w * 0.18, y - wall - h - 2 * k, 5 * k, 11 * k); g.fillStyle = '#5a4034'; g.fillRect(x + w * 0.18 - 1, y - wall - h - 3 * k, 5 * k + 2, 2.5); }
  thatchRoof(g, x, y - wall, w, h, kind === 1 ? 0.7 : kind === 3 ? 0.14 : 0.48, s);
  if (kind === 2) { // a front gable breaking the eave
    const gx = x - w * 0.2, e = y - wall + 1;
    paintPoly(g, [[gx - 9 * k, y], [gx - 9 * k, e], [gx, e - 12 * k], [gx + 9 * k, e], [gx + 9 * k, y]], plaster, s + 3, 4, 1.57);
    line(g, [[gx, e - 10 * k], [gx, e - 6 * k]], '#6e4a30', 1.4); win(g, gx, y - 5 * k, 7 * k, 6 * k, true);
    line(g, [[gx - 12 * k, e + 2], [gx, e - 13 * k], [gx + 12 * k, e + 2]], '#8a5f26', 6 * k); line(g, [[gx - 12 * k, e], [gx, e - 15 * k], [gx + 12 * k, e]], '#e2b552', 4 * k);
  }
}
/** The one stone keep with its lower hall and a small chapel tower. */
export function keep(g: G, x: number, y: number): void {
  shadow(g, x + 6, y, 96);
  const block = (bx: number, w: number, h: number, c: string, s: number) => {
    paintPoly(g, [[bx - w / 2, y], [bx - w / 2, y - h], [bx + w / 2, y - h], [bx + w / 2, y]], c, s, 16);
    g.fillStyle = 'rgba(70,50,60,0.22)'; g.fillRect(bx + w * 0.16, y - h, w * 0.34, h);
    for (let j = 1; j * 6 < h; j++) for (let i = 0; i * 9 < w - 5; i++) if (hash(i + s, j) > 0.45) { g.fillStyle = hash(j, i + s) > 0.5 ? 'rgba(255,246,226,0.3)' : 'rgba(80,60,60,0.22)'; g.fillRect(bx - w / 2 + 2 + i * 9 + (j % 2) * 4, y - j * 6, 6, 3.4); }
    for (let u = bx - w / 2 - 1; u < bx + w / 2 - 3; u += 8.4) { g.fillStyle = c; g.fillRect(u, y - h - 7, 5.4, 7.5); g.fillStyle = 'rgba(255,246,226,0.45)'; g.fillRect(u, y - h - 7, 5.4, 1.6); }
    g.fillStyle = 'rgba(60,40,50,0.35)'; g.fillRect(bx - w / 2 - 1, y - h, w + 2, 2);
  };
  block(x + 36, 46, 34, '#b7ac9a', 4);
  block(x, 36, 72, '#c6bba6', 2);
  block(x - 27, 18, 46, '#bdb29f', 6);
  door(g, x, y, 12, 17, '#4c2e20');
  for (const [u, v] of [[-8, 52], [8, 52], [0, 34], [-27, 30]] as const) { g.fillStyle = '#3a2a26'; g.fillRect(x + u - 1.5, y - v - 9, 3, 9); }
  // no glass here: narrow slits, and one wooden shutter left ajar
  for (const u of [26, 52]) { g.fillStyle = '#3a2a26'; g.fillRect(x + u - 1.5, y - 23, 3, 10); }
  g.fillStyle = '#3a2a26'; g.fillRect(x + 36.5, y - 22, 7, 9); g.fillStyle = '#8a5a34'; g.fillRect(x + 36.5, y - 22, 3.4, 9); g.fillRect(x + 44, y - 22.5, 3, 10); g.fillStyle = 'rgba(50,28,20,0.7)'; g.fillRect(x + 36.5, y - 19, 3.4, 1); g.fillRect(x + 36.5, y - 16, 3.4, 1);
  line(g, [[x, y - 72], [x, y - 98]], '#4a3428', 1.8);
  poly(g, [[x + 1, y - 98], [x + 20, y - 94], [x + 14, y - 91], [x + 20, y - 87], [x + 1, y - 85]], '#a83a30');
}

/** A bowed Viking hall seen from the side: plank wall, deep turf roof under snow, crossed gable horns. */
export function longhouse(g: G, x: number, y: number, w: number, s: number): void {
  const wall = w * 0.18, h = w * 0.235, l = x - w / 2, r = x + w / 2, e = y - wall;
  shadow(g, x, y, w * 1.04);
  const wood = ['#8a5634', '#7b4a30', '#96643c'][s % 3]!;
  // walls bow out in the middle
  paintPoly(g, [[l + w * 0.1, y - 1], [l + w * 0.09, e], [r - w * 0.09, e], [r - w * 0.1, y - 1], [x, y + 3]], wood, s, 8, 1.57);
  for (let u = l + w * 0.13; u < r - w * 0.1; u += 6) line(g, [[u, e + 1], [u, y + 1]], 'rgba(48,26,18,0.45)', 1.1);
  g.fillStyle = '#8f8a86'; g.fillRect(l + w * 0.12, y - 2, w * 0.76, 3.5);
  door(g, x + (hash(s) - 0.5) * w * 0.2, y + 2, 7, wall + 3, '#3f2418');
  for (const u of [-0.27, 0.26]) win(g, x + w * u, y - 3, 4.5, wall * 0.42, true, '#3f2418');
  // roof: ridge rises in the middle like an upturned hull
  const ridge = (t: number): P => [l + w * 0.2 + w * 0.6 * t, e - h * 0.8 - Math.sin(t * Math.PI) * h * 0.34];
  const roof: P[] = [[l - 1, e + 1], [l + w * 0.09, e - h * 0.45], ridge(0), ridge(0.25), ridge(0.5), ridge(0.75), ridge(1), [r - w * 0.09, e - h * 0.45], [r + 1, e + 1], [x, e + 5]];
  paintPoly(g, roof, '#5e4430', s + 5, 6, 0.1);
  for (let u = l + 5; u < r - 4; u += 5) line(g, [[u, e - 1], [u + (x - u) * 0.12, e - h * 0.45]], 'rgba(30,16,10,0.45)', 1);
  const snow: P[] = [[l + w * 0.07, e - h * 0.34], [l + w * 0.11, e - h * 0.49], [ridge(0)[0], ridge(0)[1] - 2], [ridge(0.25)[0], ridge(0.25)[1] - 2.5], [ridge(0.5)[0], ridge(0.5)[1] - 3], [ridge(0.75)[0], ridge(0.75)[1] - 2.5], [ridge(1)[0], ridge(1)[1] - 2], [r - w * 0.11, e - h * 0.49], [r - w * 0.07, e - h * 0.34]];
  for (let i = 8; i >= 0; i--) snow.push([l + w * 0.1 + (w * 0.8 * i) / 8, e - h * 0.34 + (i % 2 ? 3 + hash(i, s) * 2.5 : -1)]);
  shape(g, snow, '#fbf9f6');
  poly(g, [ridge(0.55), ridge(0.75), ridge(1), [r - w * 0.11, e - h * 0.49], [r - w * 0.08, e - h * 0.34], [x + w * 0.2, e - h * 0.34]], 'rgba(150,170,205,0.45)');
  for (let i = 0; i < 6; i++) { const u = l + w * (0.14 + i * 0.13); line(g, [[u, e - h * 0.35 - hash(i, s) * 6], [u + 7, e - h * 0.36 - hash(s, i) * 6]], 'rgba(160,180,212,0.6)', 1.6); }
  line(g, [[l + 1, e + 2], [x, e + 6], [r - 1, e + 2]], '#4a2c1c', 2.4);
  for (const [t, d] of [[0, -1], [1, 1]] as const) { const [px, py] = ridge(t); line(g, [[px - 2, py + 3], [px + 3 + d * 1.5, py - 5]], '#4a2c1c', 2); line(g, [[px + 2, py + 3], [px - 3 + d * 1.5, py - 5]], '#4a2c1c', 2); }
  if (s % 2) { g.fillStyle = '#5a4034'; g.fillRect(x + w * 0.08, ridge(0.6)[1] - 6, 5, 6); }
}
/** A longship side-on with a broad striped sail. */
export function longship(g: G, x: number, y: number, w: number, stripe: string, flip = 1): void {
  const q = (u: number, v: number): P => [x + u * w * flip, y + v * w];
  ellipse(g, x, y + w * 0.09, w * 0.52, w * 0.07, 'rgba(24,56,80,0.35)');
  line(g, [q(0, -0.02), q(0, -0.72)], '#4a2c1c', 2.4);
  const sail = [q(-0.3, -0.66), q(0.28, -0.66), q(0.34, -0.4), q(0.27, -0.16), q(-0.3, -0.16), q(-0.24, -0.4)];
  shape(g, sail, '#f4e8cc');
  g.save(); g.beginPath(); sail.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
  for (let i = 0; i < 4; i++) poly(g, [q(-0.3 + i * 0.17, -0.7), q(-0.22 + i * 0.17, -0.7), q(-0.17 + i * 0.17, -0.12), q(-0.25 + i * 0.17, -0.12)], stripe);
  g.restore();
  line(g, [q(-0.34, -0.66), q(0.32, -0.66)], '#4a2c1c', 2.4);
  poly(g, [q(-0.5, -0.12), q(-0.36, 0), q(0.36, 0), q(0.5, -0.14), q(0.36, 0.09), q(-0.34, 0.09)], '#7a4a2c');
  line(g, [q(-0.34, 0.03), q(0.34, 0.03)], '#c89058', 1.6);
  line(g, [q(-0.44, -0.04), q(-0.53, -0.18), q(-0.49, -0.24), q(-0.45, -0.2)], '#5a3420', 3);
  line(g, [q(0.44, -0.06), q(0.52, -0.2), q(0.48, -0.25)], '#5a3420', 3);
  for (let i = 0; i < 6; i++) ellipse(g, x + (-0.27 + i * 0.108) * w * flip, y + 0.005 * w, w * 0.035, w * 0.035, ['#a83a30', '#e8d8a8', '#3f6a86'][i % 3]!);
  line(g, [q(-0.4, 0.12), q(0.4, 0.12)], 'rgba(240,248,255,0.7)', 1.2);
}
/** Pale mudbrick house: flat roof with parapet. kind 0 low, 1 two-storey with a setback, 2 roof terrace, 3 wind tower, 4 long courtyard house. */
export function adobe(g: G, x: number, y: number, k: number, kind: number, s: number): void {
  const w = [30, 34, 28, 22, 52][kind]! * k, h = [21, 24, 19, 30, 19][kind]! * k;
  const c = ['#f3dfb8', '#e9c28c', '#d99f6c', '#f7ead0', '#e2b078'][s % 5]!;
  shadow(g, x, y, w);
  const box = (bx: number, base: number, bw: number, bh: number, seed: number) => {
    paintPoly(g, [[bx - bw / 2 - 1, base], [bx - bw / 2 + 1, base - bh], [bx + bw / 2 - 1, base - bh], [bx + bw / 2 + 1, base]], c, seed, 9, 1.57);
    g.fillStyle = 'rgba(140,70,50,0.26)'; g.fillRect(bx + bw * 0.2, base - bh, bw * 0.3, bh);
    g.fillStyle = '#fbeed0'; g.fillRect(bx - bw / 2 - 1, base - bh - 3, bw + 2, 3.5);
    for (let u = bx - bw / 2; u < bx + bw / 2 - 2; u += 7) { g.fillStyle = c; g.fillRect(u, base - bh - 6, 3.6, 3.5); }
    for (let u = bx - bw / 2 + 3; u < bx + bw / 2 - 2; u += 5.5) ellipse(g, u, base - bh + 4, 1.1, 1.1, '#7a4a30');
    g.fillStyle = 'rgba(120,70,40,0.25)'; g.fillRect(bx - bw / 2, base - 3, bw, 3);
  };
  if (kind === 3) { box(x + 10 * k, y, 24 * k, 17 * k, s + 1); box(x - 4 * k, y, w * 0.7, h + 8 * k, s); for (const u of [-6, -1, 4]) { g.fillStyle = '#6a3c28'; g.fillRect(x + (u - 4) * k, y - h - 4 * k, 2.6 * k, 9 * k); } }
  else box(x, y, w, h, s);
  if (kind === 1) { box(x - w * 0.14, y - h - 3, w * 0.58, 15 * k, s + 2); door(g, x - w * 0.14, y - h - 3, 4.5 * k, 8 * k); line(g, [[x + w * 0.2, y - h - 4], [x + w * 0.2, y - h - 16 * k]], '#7a4a30', 1.2); line(g, [[x + w * 0.45, y - h - 4], [x + w * 0.45, y - h - 16 * k]], '#7a4a30', 1.2); poly(g, [[x + w * 0.14, y - h - 16 * k], [x + w * 0.5, y - h - 16 * k], [x + w * 0.54, y - h - 12 * k], [x + w * 0.18, y - h - 12 * k]], s % 2 ? '#b8503c' : '#3f7890'); }
  if (kind === 2) { // a roof terrace with a stepped stair tower and a cloth awning
    box(x + w * 0.18, y - h - 3, w * 0.46, 11 * k, s + 3); box(x + w * 0.24, y - h - 3 - 11 * k, w * 0.26, 7 * k, s + 4);
    for (const u of [-0.46, -0.08]) line(g, [[x + w * u, y - h - 3], [x + w * u, y - h - 13 * k]], '#7a4a30', 1.2);
    for (let j = 0; j < 4; j++) poly(g, [[x + w * (-0.5 + j * 0.115), y - h - 14 * k], [x + w * (-0.385 + j * 0.115), y - h - 14 * k], [x + w * (-0.355 + j * 0.115), y - h - 9 * k], [x + w * (-0.47 + j * 0.115), y - h - 9 * k]], j % 2 ? '#f8e8c8' : s % 2 ? '#3f7890' : '#b8503c');
  }
  door(g, x + (kind === 4 ? -w * 0.22 : -w * 0.1), y, 7 * k, 12 * k, s % 2 ? '#3f7890' : '#7a4a2c');
  win(g, x + w * 0.24, y - 8 * k, 4 * k, 6 * k, s % 4 === 0, '#8a5030');
  if (kind === 4) { win(g, x + w * 0.04, y - 8 * k, 4 * k, 6 * k, false, '#8a5030'); g.fillStyle = 'rgba(100,50,30,0.55)'; g.beginPath(); g.arc(x + w * 0.38, y - 8 * k, 4 * k, Math.PI, 0); g.fillRect(x + w * 0.38 - 4 * k, y - 8 * k, 8 * k, 8 * k); g.fill(); }
  if (s % 3 === 1 && kind !== 3) { const ax = x - w * 0.1; for (let j = 0; j < 4; j++) poly(g, [[ax - 9 + j * 4.6, y - 16 * k], [ax - 4.4 + j * 4.6, y - 16 * k], [ax - 3.4 + j * 4.6, y - 11 * k], [ax - 8 + j * 4.6, y - 11 * k]], j % 2 ? '#f8e8c8' : ['#b8503c', '#3f7890', '#cc8a2c'][s % 3]!); }
  for (let i = 0; i < 2; i++) if (hash(s, i) > 0.4) { const u = x + w * (i ? 0.5 : -0.52); ellipse(g, u, y - 3.5, 3, 4, '#b8643c'); ellipse(g, u, y - 7.6, 1.8, 1, '#7a3c24'); }
  glow(g, x, y - 6, w * 0.5, '#ffcc70', 0.12);
}

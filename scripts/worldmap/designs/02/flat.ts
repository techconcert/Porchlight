// Everything that used to be a 3D cut-out, redrawn flat in gouache: front-on buildings, trees, people, beasts, boats and craft.
// Things stand on (x, y) = middle of the base; the light comes from the upper left.
import { type G, type P, hash, rgba, shape, poly, line, ellipse, glow, blobPts } from './paint';
import { paintPoly } from './houses2d';

const shade = (g: G, x: number, y: number, w: number, a = 0.26) => ellipse(g, x + w * 0.18, y, w * 0.66, w * 0.1 + 1.6, `rgba(52,34,58,${a})`);
const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const win = (g: G, x: number, y: number, w: number, h: number, lit: boolean, o: { frame?: string; shutter?: string; box?: boolean; arch?: boolean } = {}) => {
  const f = o.frame ?? '#fbf1dc';
  if (o.shutter) { rect(g, x - w / 2 - 2.6, y - h - 0.6, 2.2, h + 1.2, o.shutter); rect(g, x + w / 2 + 0.4, y - h - 0.6, 2.2, h + 1.2, o.shutter); }
  g.fillStyle = f;
  if (o.arch) { g.beginPath(); g.moveTo(x - w / 2 - 1, y + 1); g.arc(x, y - h + w / 2, w / 2 + 1, Math.PI, 0); g.lineTo(x + w / 2 + 1, y + 1); g.fill(); }
  else g.fillRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
  rect(g, x - w / 2, y - h + (o.arch ? 1 : 0), w, h - (o.arch ? 1 : 0), lit ? '#ffcf6a' : '#4a5c6e');
  rect(g, x - 0.4, y - h, 0.8, h, f); rect(g, x - w / 2, y - h * 0.55, w, 0.8, f);
  if (o.box) { rect(g, x - w / 2 - 1.4, y + 0.6, w + 2.8, 2.2, '#7a4a30'); for (let i = 0; i < 4; i++) ellipse(g, x - w / 2 + i * (w / 3), y + 0.4, 1.2, 1.1, i % 2 ? '#d8506a' : '#6f8c3c'); }
};
const door = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.beginPath(); g.moveTo(x - w / 2 - 1, y); g.arc(x, y - h + w / 2, w / 2 + 1, Math.PI, 0); g.lineTo(x + w / 2 + 1, y); g.fillStyle = '#f4e6c8'; g.fill();
  g.beginPath(); g.moveTo(x - w / 2, y); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.fillStyle = c; g.fill();
  ellipse(g, x + w * 0.22, y - h * 0.4, 0.8, 0.8, '#ffd070'); rect(g, x - w / 2 - 2, y, w + 4, 1.8, '#a89880');
};
/** Tile courses clipped into a roof polygon, lit on the left. */
function tiles(g: G, pts: P[], color: string, s: number, gap = 3.6): void {
  poly(g, pts, color);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
  const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,230,190,0.34)'); gr.addColorStop(0.5, 'rgba(255,230,190,0)'); gr.addColorStop(1, 'rgba(50,20,50,0.3)');
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let j = 1, v = y0 + gap; v < y1 + gap; v += gap, j++) {
    g.beginPath(); for (let u = x0 - (j % 2) * 2; u < x1; u += 4.4) { g.moveTo(u, v - 1); g.quadraticCurveTo(u + 2.2, v + 1.8, u + 4.4, v - 1); }
    g.strokeStyle = 'rgba(50,20,30,0.36)'; g.lineWidth = 0.9; g.stroke();
  }
  for (let i = 0; i < 9; i++) ellipse(g, x0 + hash(s, i) * (x1 - x0), y0 + hash(i, s) * (y1 - y0), 2, 1.3, i % 2 ? 'rgba(255,236,200,0.25)' : 'rgba(60,24,30,0.2)');
  g.restore();
}
const chimney = (g: G, x: number, y: number, h: number) => { rect(g, x - 2.6, y - h, 5.2, h, '#a8624a'); rect(g, x + 0.6, y - h, 2, h, 'rgba(50,20,30,0.3)'); rect(g, x - 3.4, y - h - 2, 6.8, 2.4, '#e8d8bc'); };

const WALLS = ['#f4e3c0', '#e98a70', '#8fb8c8', '#f2c25a', '#a9c49a', '#e7a9a4', '#cfd8d4', '#d98c4c', '#f7efe0', '#7ea6b8'];
const ROOFS = ['#b8503c', '#4d6a86', '#8a4a4c', '#c8743c', '#5c7a6c', '#6e5478', '#a83f34', '#54606e'];
/** A harbour cottage seen from the front. kind 0 gable to the street, 1 wide eaves with dormer, 2 tall step gable, 3 shop with awning, 4 low hut with lean-to, 5 rounded gable. */
export function cottage(g: G, x: number, y: number, k: number, kind: number, s: number): void {
  const w = [28, 40, 24, 34, 36, 28][kind % 6]! * k, h = [21, 20, 34, 22, 14, 25][kind % 6]! * k;
  const wall = WALLS[(s * 3 + kind) % WALLS.length]!, roof = ROOFS[(s * 5 + 1) % ROOFS.length]!, lit = s % 3 === 0, dc = ['#7a4a2c', '#3f6478', '#8a3a34', '#4c6c50'][s % 4]!;
  const l = x - w / 2, r = x + w / 2, e = y - h;
  shade(g, x, y, w * 1.05);
  const body = (pts: P[]) => { paintPoly(g, pts, wall, s, 6, 1.57); rect(g, x + w * 0.22, e, w * 0.28, h, 'rgba(90,40,70,0.14)'); rect(g, l, y - 3, w, 3, '#8d7c74'); };
  if (kind % 6 === 0 || kind % 6 === 5 || kind % 6 === 2) { // gable faces us
    const a = kind % 6 === 2 ? 15 * k : 14 * k;
    if (kind % 6 === 0) body([[l, y], [l, e], [x, e - a], [r, e], [r, y]]);
    else if (kind % 6 === 5) { body([[l, y], [l, e], [r, e], [r, y]]); g.beginPath(); g.moveTo(l, e + 0.5); g.bezierCurveTo(l + w * 0.3, e - 2, x - w * 0.3, e - a * 1.25, x, e - a * 1.25); g.bezierCurveTo(x + w * 0.3, e - a * 1.25, r - w * 0.3, e - 2, r, e + 0.5); g.fillStyle = wall; g.fill(); line(g, [[l, e], [l + w * 0.2, e - a * 0.45], [x - w * 0.18, e - a * 1.1], [x, e - a * 1.25], [x + w * 0.18, e - a * 1.1], [r - w * 0.2, e - a * 0.45], [r, e]], '#fbf1dc', 2.6); ellipse(g, x, e - a * 1.25 - 2, 2, 2, roof); }
    else { body([[l, y], [l, e], [r, e], [r, y]]); for (let i = 0; i < 4; i++) { const sw = w * (1 - i * 0.24); rect(g, x - sw / 2, e - (i + 1) * a / 4, sw, a / 4 + 0.5, wall); rect(g, x - sw / 2 - 1, e - (i + 1) * a / 4 - 1.4, sw + 2, 2, roof); } }
    if (kind % 6 === 0) { line(g, [[l - 3, e + 2], [x, e - a - 1], [r + 3, e + 2]], roof, 5.4 * k); line(g, [[l - 3, e], [x, e - a - 3], [x + 1, e - a - 2]], 'rgba(255,228,190,0.55)', 1.4); chimney(g, x + w * 0.28, e - a * 0.35, 9 * k); line(g, [[x + w * 0.16, e - a * 0.7], [r + 3, e + 2]], roof, 5.4 * k); }
    win(g, x, e + 1 - 2 * k, 6 * k, 7 * k, !lit, { arch: true });
    if (kind % 6 === 2) { for (const u of [-0.24, 0.24]) { win(g, x + w * u, y - h * 0.58, 4.6 * k, 7 * k, lit, {}); win(g, x + w * u, e + 9 * k, 4.6 * k, 6 * k, !lit, {}); } door(g, x - w * 0.18, y, 6.4 * k, 11 * k, dc); win(g, x + w * 0.22, y - 4, 6 * k, 6 * k, true, {}); }
    else { door(g, x - w * 0.2, y, 7 * k, 12 * k, dc); win(g, x + w * 0.22, y - 5 * k, 6.4 * k, 7 * k, lit, { box: true }); if (kind % 6 === 5) { win(g, x - w * 0.22, e + 9 * k, 4.6 * k, 6 * k, false); win(g, x + w * 0.22, e + 9 * k, 4.6 * k, 6 * k, true); } }
  } else { // roof slope faces us
    const a = [0, 17, 0, 17, 15][kind % 6]! * k;
    if (kind % 6 === 4) { const lx = r - 1; paintPoly(g, [[lx, y], [lx, y - h * 0.8], [lx + 13 * k, y - h * 0.55], [lx + 13 * k, y]], '#9a7656', s + 2, 5, 1.57); line(g, [[lx - 1, y - h * 0.88], [lx + 15 * k, y - h * 0.55]], '#5c4a40', 3); door(g, lx + 7 * k, y, 6 * k, 8 * k, '#4a3428'); }
    body([[l, y], [l, e], [r, e], [r, y]]);
    rect(g, l, e, w, 3.4, 'rgba(60,28,40,0.35)');
    chimney(g, x + w * (s % 2 ? 0.26 : -0.28), e - a * 0.5, a * 0.5 + 8 * k);
    tiles(g, [[l - 4, e + 1.5], [l + w * 0.1, e - a], [r - w * 0.1, e - a], [r + 4, e + 1.5]], roof, s);
    line(g, [[l + w * 0.09, e - a], [r - w * 0.09, e - a]], '#e8d8bc', 2);
    if (kind % 6 === 1) { const dx = x - w * 0.1, dy = e - a * 0.12; paintPoly(g, [[dx - 5.5 * k, dy], [dx - 5.5 * k, dy - 8 * k], [dx, dy - 13 * k], [dx + 5.5 * k, dy - 8 * k], [dx + 5.5 * k, dy]], wall, s, 2); line(g, [[dx - 7 * k, dy - 7 * k], [dx, dy - 13.5 * k], [dx + 7 * k, dy - 7 * k]], roof, 2.8); win(g, dx, dy - 2 * k, 4.6 * k, 5 * k, true); }
    if (kind % 6 === 3) { win(g, x - w * 0.22, y - 4, 11 * k, 8.4 * k, true, { frame: '#5a3a2c' }); door(g, x + w * 0.22, y, 7 * k, 13 * k, dc); const ay = y - 14 * k; for (let i = 0; i < 6; i++) { const u = l - 2 + i * (w + 4) / 6, uw = (w + 4) / 6; poly(g, [[u + 1.6, ay - 5 * k], [u + uw + 0.4, ay - 5 * k], [u + uw, ay], [u, ay]], i % 2 ? '#fbf1dc' : roof); ellipse(g, u + uw / 2, ay, uw / 2, 1.8, i % 2 ? '#fbf1dc' : roof); } for (let i = 0; i < 2; i++) { rect(g, l - 5 + i * 7, y - 4 - i, 6, 4 + i, '#9a6c40'); ellipse(g, l - 2 + i * 7, y - 5 - i, 2.6, 1.4, i ? '#d9704a' : '#8a9c4c'); } }
    else { door(g, x + w * 0.04, y, 7 * k, 12 * k, dc); win(g, x - w * 0.3, y - 5 * k, 5.6 * k, 6.6 * k, lit, { shutter: kind % 6 === 1 ? dc : undefined }); win(g, x + w * 0.32, y - 5 * k, 5.6 * k, 6.6 * k, !lit, { box: s % 2 === 0 }); }
  }
}

/** A curved dark tile roof: upswept tips, tile ribs, a heavy ridge. */
function curvedRoof(g: G, x: number, e: number, w: number, h: number, c = '#454e66', ridge = 0.5): void {
  const l = x - w / 2, r = x + w / 2, a = x - (w * ridge) / 2, b = x + (w * ridge) / 2, t = e - h;
  const path = () => { g.beginPath(); g.moveTo(l - 4, e - 5); g.quadraticCurveTo(l + 6, e + 2.5, x, e + 1.5); g.quadraticCurveTo(r - 6, e + 2.5, r + 4, e - 5); g.bezierCurveTo(r - w * 0.1, e - h * 0.25, b + 2, e - h * 0.45, b, t); g.lineTo(a, t); g.bezierCurveTo(a - 2, e - h * 0.45, l + w * 0.1, e - h * 0.25, l - 4, e - 5); g.closePath(); };
  rect(g, l + w * 0.1, e, w * 0.8, 3.6, 'rgba(40,20,40,0.38)');
  path(); const gr = g.createLinearGradient(l, t, r, e); gr.addColorStop(0, '#7a86a0'); gr.addColorStop(0.45, c); gr.addColorStop(1, '#2c3046'); g.fillStyle = gr; g.fill();
  g.save(); path(); g.clip();
  for (let u = -0.46; u <= 0.47; u += 4.4 / w) line(g, [[x + u * w * ridge * 1.05, t], [x + u * w * (ridge + 1) / 2, e - h * 0.45], [x + u * w * 1.06, e + 3]], 'rgba(18,18,36,0.45)', 1.2);
  line(g, [[l, e - h * 0.34], [x, e - h * 0.27], [r, e - h * 0.34]], 'rgba(180,192,220,0.35)', 0.9);
  g.restore();
  line(g, [[l - 4, e - 5], [l + 6, e + 0.6], [x, e + 2], [r - 6, e + 0.6], [r + 4, e - 5]], '#262a3e', 2.2);
  line(g, [[a - 3, t - 3], [a + 3, t + 0.6], [x, t + 1], [b - 3, t + 0.6], [b + 3, t - 3]], '#20243a', 3.4);
  line(g, [[a + 1, t - 0.6], [b - 1, t - 0.6]], '#8c98b4', 1);
}
/** Lantern Valley, front-on. kind 0 house, 1 two storeys, 2 shop with curtains, 3 open pavilion, 4 long hall. */
export function minka(g: G, x: number, y: number, k: number, kind: number, s: number): void {
  const w = [34, 34, 32, 30, 52][kind % 5]! * k, h = [15, 14, 16, 17, 16][kind % 5]! * k, l = x - w / 2;
  const plaster = ['#f4ead6', '#ead3ac', '#f1e0c4', '#dfc7a4'][s % 4]!, wood = ['#5c3626', '#8c3a2c', '#4a302a'][s % 3]!;
  shade(g, x, y, w * 1.12);
  rect(g, l - 3, y - 4, w + 6, 4, '#a49c94'); rect(g, l - 3, y - 4, w + 6, 1.2, '#cfc8ba');
  const floor = (by: number, fw: number, fh: number, open: boolean) => {
    const a = x - fw / 2;
    if (open) { rect(g, a + 2, by - fh, fw - 4, fh, '#3a2430'); rect(g, a + 2, by - 6, fw - 4, 1.4, wood); for (let u = a + 5; u < a + fw - 3; u += 4) rect(g, u, by - 6, 1, 6, wood); ellipse(g, x - 4, by - 8, 2, 3, '#7a9a9a'); }
    else {
      paintPoly(g, [[a, by], [a, by - fh], [a + fw, by - fh], [a + fw, by]], plaster, s, 4, 1.57);
      rect(g, x - 7 * k, by - 11 * k, 14 * k, 11 * k, wood); rect(g, x - 6 * k, by - 10 * k, 5.6 * k, 10 * k, '#ffd488'); rect(g, x + 0.4 * k, by - 10 * k, 5.6 * k, 10 * k, '#f0b860');
      for (const u of [-3.2, 3.2]) rect(g, x + u * k - 0.4, by - 10 * k, 0.8, 10 * k, wood); rect(g, x - 6 * k, by - 6 * k, 12 * k, 0.8, wood);
      for (const u of [-0.34, 0.34]) { const wx = x + fw * u; rect(g, wx - 3.6 * k, by - 10 * k, 7.2 * k, 6.4 * k, wood); rect(g, wx - 2.8 * k, by - 9.2 * k, 5.6 * k, 4.8 * k, s % 2 === (u > 0 ? 1 : 0) ? '#ffcf74' : '#5a5668'); for (let i = -1; i <= 1; i++) rect(g, wx + i * 1.6 * k - 0.3, by - 9.2 * k, 0.6, 4.8 * k, wood); }
    }
    for (const u of [0, 1]) rect(g, a + u * (fw - 2), by - fh, 2, fh, wood);
    rect(g, a, by - fh, fw, 2, wood);
  };
  if (kind % 5 === 3) { for (const u of [-0.42, -0.14, 0.14, 0.42]) rect(g, x + w * u - 1.2, y - h - 4, 2.4, h, '#9a3a2c'); rect(g, l, y - 9, w, 1.6, '#9a3a2c'); for (let u = l + 3; u < l + w - 2; u += 4) rect(g, u, y - 9, 1, 5, '#9a3a2c'); curvedRoof(g, x, y - h - 4, w * 1.34, 16 * k, '#454e66', 0.12); ellipse(g, x, y - h - 21 * k, 2, 3, '#d9a43a'); return; }
  floor(y - 4, w * 0.92, h, false);
  if (kind % 5 === 1) { curvedRoof(g, x, y - 4 - h, w * 1.24, 10 * k, '#454e66', 0.74); floor(y - h - 12 * k, w * 0.66, 11 * k, true); curvedRoof(g, x, y - h - 23 * k, w * 1.04, 15 * k, ['#454e66', '#3f6466', '#5c4a52', '#4a5878'][s % 4]!); }
  else curvedRoof(g, x, y - 4 - h, w * 1.24, (kind % 5 === 4 ? 19 : 17) * k, ['#454e66', '#3f6466', '#5c4a52', '#4a5878'][s % 4]!, kind % 5 === 4 ? 0.74 : 0.48);
  if (kind % 5 === 2) { const c = s % 2 ? '#3f5c8a' : '#a8443c'; rect(g, x - 9 * k, y - 15.6 * k, 18 * k, 1.2, wood); for (let i = 0; i < 4; i++) rect(g, x - 9 * k + i * 4.6 * k, y - 15 * k, 4 * k, 6 * k, c); for (const u of [-1, 1]) lamp(g, x + u * w * 0.5, y - h + 1, 2.6); }
}
export function lamp(g: G, x: number, y: number, r = 2.6): void {
  glow(g, x, y, r * 3.6, '#ffbe60', 0.55); ellipse(g, x, y, r, r * 1.2, '#dc4a34'); ellipse(g, x - r * 0.3, y - r * 0.2, r * 0.35, r * 0.65, '#ffc06a'); rect(g, x - r * 0.5, y - r * 1.5, r, r * 0.45, '#3a2420'); rect(g, x - r * 0.5, y + r * 1.1, r, r * 0.4, '#3a2420');
}
export function pagoda(g: G, x: number, y: number, k = 1): void {
  shade(g, x, y, 56 * k);
  rect(g, x - 24 * k, y - 7, 48 * k, 7, '#a49c94'); rect(g, x - 24 * k, y - 7, 48 * k, 1.6, '#d4cdbd');
  let by = y - 7;
  for (let i = 0; i < 5; i++) {
    const w = (30 - i * 3.6) * k, h = (i ? 9.6 : 14) * k;
    rect(g, x - w / 2, by - h, w, h, '#9a3a2e'); rect(g, x - w / 2 + 2, by - h + 2, w - 4, h - 2, '#f0e0c0');
    for (const u of [-0.5, -0.18, 0.18, 0.5]) rect(g, x + w * u - 0.9, by - h, 1.8, h, '#9a3a2e');
    if (i === 0) door(g, x, by, 7 * k, 11 * k, '#5a2c24'); else rect(g, x - 2.6 * k, by - 7 * k, 5.2 * k, 5 * k, i % 2 ? '#ffd07a' : '#4a3a50');
    curvedRoof(g, x, by - h, w + 18 * k, 8.4 * k, '#454e66', 0.62);
    by -= h + 7 * k;
  }
  line(g, [[x, by - 1], [x, by - 22 * k]], '#c89a3c', 1.8); for (let i = 1; i < 5; i++) ellipse(g, x, by - i * 3.8 * k, (4.6 - i * 0.6) * k, 1.2, '#d9aa44');
}

// ---------------------------------------------------------------- trees
export type Tree = 'oak' | 'poplar' | 'fir' | 'pine' | 'birch' | 'blossom' | 'apple' | 'bush' | 'willow';
const LEAF: Record<string, [string, string, string][]> = {
  green: [['#4e6428', '#75903a', '#a8b654'], ['#556a2c', '#88983c', '#c0bc58'], ['#3f5c34', '#618044', '#8ca85c'], ['#6a6a28', '#9a9236', '#ccbc54']],
  autumn: [['#8a4424', '#c0682c', '#eaa044'], ['#96601e', '#cc922e', '#f0c452'], ['#7c3428', '#ae4c30', '#da7a48']],
  deep: [['#20382a', '#34543a', '#54764a'], ['#283e24', '#43602e', '#6a8440'], ['#1c3434', '#2e504a', '#4a7260'], ['#343c20', '#545c2a', '#80803a']],
};
export function tree(g: G, x: number, y: number, h: number, kind: Tree, s: number, tone: 'green' | 'autumn' | 'deep' = 'green', shadow = true): void {
  const set = LEAF[tone]!;
  let [dk, mid, lt] = set[s % set.length]!;
  if (kind === 'blossom') [dk, mid, lt] = ['#a85678', '#de8ca6', '#f9c4d0'];
  if (kind === 'birch' && tone === 'green') [dk, mid, lt] = ['#6a7c2c', '#9cae3e', '#d4d464'];
  const lean = (hash(s, 3) - 0.5) * h * 0.08;
  const clump = (cx: number, cy: number, rx: number, ry: number, i: number) => {
    shape(g, blobPts(cx + 1, cy + 1.4, rx, ry, s + i, 0.34, 13), dk);
    shape(g, blobPts(cx - rx * 0.1, cy - ry * 0.16, rx * 0.82, ry * 0.76, s + i * 3, 0.36, 11), mid);
    for (let j = 0; j < 7; j++) ellipse(g, cx - rx * 0.28 + (hash(s + i, j) - 0.5) * rx * 1.1, cy - ry * 0.32 + (hash(j, s + i) - 0.5) * ry, Math.max(1, rx * 0.16), Math.max(0.7, ry * 0.11), lt, -0.6);
  };
  const trunk = (th: number, tw: number, c = '#6a482e') => { poly(g, [[x - tw, y], [x - tw * 0.45 + lean, y - th], [x + tw * 0.45 + lean, y - th], [x + tw, y]], c); line(g, [[x + lean * 0.5, y - th * 0.6], [x + lean - h * 0.14, y - th * 1.05]], c, tw * 0.6); line(g, [[x + lean * 0.5, y - th * 0.7], [x + lean + h * 0.15, y - th * 1.12]], c, tw * 0.5); line(g, [[x - tw * 0.3, y - 1], [x + lean - tw * 0.2, y - th * 0.9]], 'rgba(255,220,170,0.4)', tw * 0.4); };
  if (shadow) ellipse(g, x + h * 0.2, y, h * (kind === 'poplar' ? 0.24 : 0.38), h * 0.075 + 1, tone === 'deep' ? 'rgba(10,24,30,0.4)' : 'rgba(52,34,58,0.24)');
  if (kind === 'fir') {
    rect(g, x - h * 0.035, y - h * 0.18, h * 0.07, h * 0.18, '#57402e');
    for (let i = 0; i < 5; i++) {
      const by = y - h * (0.12 + i * 0.17), w = h * (0.3 - i * 0.043), top = by - h * (i === 4 ? 0.2 : 0.3), j = (hash(s, i) - 0.5) * w * 0.2;
      const L: P[] = [[x + lean * (i / 5), top], [x - w * 0.55 + j, by - h * 0.07], [x - w + j, by + 1], [x - w * 0.5, by - 1.5], [x - w * 0.16, by + 2.5], [x + w * 0.3, by - 1], [x + w + j, by + 2], [x + w * 0.55 + j, by - h * 0.07]];
      poly(g, L, dk); poly(g, [L[0]!, L[1]!, L[2]!, L[3]!, L[4]!, [x, by - h * 0.08]], mid);
      line(g, [[x - 1, top + h * 0.05], [x - w * 0.55, by - h * 0.05]], lt, 1.1);
    }
  } else if (kind === 'pine') {
    line(g, [[x, y], [x + lean - h * 0.06, y - h * 0.4], [x + lean, y - h * 0.82]], '#6a442c', h * 0.07);
    for (const [u, v, rx, i] of [[-0.24, 0.52, 0.22, 1], [0.24, 0.63, 0.24, 2], [-0.1, 0.77, 0.26, 3], [0.08, 0.91, 0.19, 4]] as const) { line(g, [[x + lean * v, y - h * (v - 0.1)], [x + u * h, y - h * v]], '#6a442c', h * 0.03); clump(x + u * h + lean, y - h * v, rx * h, h * 0.085, i); }
  } else if (kind === 'poplar') {
    trunk(h * 0.2, h * 0.035);
    clump(x + lean, y - h * 0.42, h * 0.17, h * 0.27, 1); clump(x + lean * 1.4, y - h * 0.66, h * 0.14, h * 0.25, 2); clump(x + lean * 1.8, y - h * 0.86, h * 0.08, h * 0.15, 3);
  } else if (kind === 'birch') {
    line(g, [[x, y], [x + lean, y - h * 0.62]], '#efe8da', h * 0.065); for (let i = 1; i < 6; i++) line(g, [[x + lean * i / 9 - h * 0.03, y - h * i * 0.1], [x + lean * i / 9 + h * 0.005, y - h * i * 0.1 - 1]], '#4a4038', 1.3);
    line(g, [[x + lean * 0.5, y - h * 0.4], [x + h * 0.17, y - h * 0.62]], '#dcd4c4', h * 0.025);
    for (const [u, v, r, i] of [[0.16, 0.62, 0.14, 1], [-0.14, 0.66, 0.16, 2], [0.07, 0.8, 0.19, 3], [-0.04, 0.93, 0.13, 4]] as const) clump(x + u * h + lean, y - h * v, r * h, r * h * 0.8, i);
  } else if (kind === 'bush') {
    for (const [u, r, i] of [[-0.45, 0.42, 1], [0.45, 0.4, 2], [0, 0.56, 3]] as const) clump(x + u * h, y - r * h * 0.7, r * h, r * h * 0.78, i);
  } else if (kind === 'willow') {
    trunk(h * 0.45, h * 0.06);
    clump(x + lean, y - h * 0.7, h * 0.4, h * 0.27, 1);
    for (let i = 0; i < 17; i++) { const u = x + lean + (i / 16 - 0.5) * h * 0.82, t = y - h * (0.72 - Math.abs(i / 16 - 0.5) * 0.3); line(g, [[u, t], [u + (u - x) * 0.14, t + h * 0.24], [u + (u - x) * 0.14, t + h * (0.3 + hash(i, s) * 0.2)]], i % 3 ? mid : lt, 1.5); }
  } else { // oak, blossom, apple: branching trunk under three to five clumps
    trunk(h * 0.42, h * 0.065);
    const form = s % 3, cl: [number, number, number][] = form === 0 ? [[-0.22, 0.54, 0.22], [0.23, 0.56, 0.21], [-0.1, 0.75, 0.23], [0.14, 0.76, 0.2], [0.01, 0.6, 0.23]] : form === 1 ? [[0.2, 0.52, 0.2], [-0.14, 0.62, 0.3], [0.12, 0.8, 0.22]] : [[-0.27, 0.58, 0.19], [0.27, 0.52, 0.18], [0, 0.66, 0.28], [-0.02, 0.86, 0.17]];
    cl.forEach(([u, v, r], i) => clump(x + u * h + lean, y - h * v, r * h, r * h * 0.82, i));
    if (kind === 'apple') for (let i = 0; i < 9; i++) ellipse(g, x + (hash(s, i) - 0.5) * h * 0.62, y - h * (0.5 + hash(i, s) * 0.36), 1.7, 1.7, '#d8452f');
    if (kind === 'blossom') for (let i = 0; i < 6; i++) ellipse(g, x + (hash(s, i) - 0.5) * h * 0.9, y - 2 + (i % 3), 1.5, 0.8, '#f4b8c8');
  }
}

// ---------------------------------------------------------------- people and beasts
const COATS = ['#b8503c', '#3f6e8a', '#5f7c44', '#8a5a9a', '#cc8a2c', '#e8dcc0', '#2f4a6a', '#a84468'];
export function person(g: G, x: number, y: number, s: number, h = 15): void {
  if (s % 5 === 4) h *= 0.72;
  const k = h / 15, c = COATS[(s * 3) % COATS.length]!, f = s % 2 ? 1 : -1, dress = s % 3 === 1;
  ellipse(g, x + 2 * k, y, 4.4 * k, 1.3 * k, 'rgba(52,34,58,0.3)');
  line(g, [[x - 1 * k, y - 5 * k], [x - 2.2 * k * f, y - 0.6]], '#4a3434', 1.7 * k); line(g, [[x + 1 * k, y - 5 * k], [x + 1.8 * k * f, y - 0.6]], '#4a3434', 1.7 * k);
  poly(g, [[x - 2.2 * k, y - 10.6 * k], [x + 2.2 * k, y - 10.6 * k], [x + (dress ? 4 : 2.8) * k, y - (dress ? 2.6 : 4.4) * k], [x - (dress ? 4 : 2.8) * k, y - (dress ? 2.6 : 4.4) * k]], c);
  rect(g, x - 2.2 * k, y - 10.6 * k, 1.6 * k, 6 * k, 'rgba(255,240,210,0.3)');
  line(g, [[x + 2 * k * f, y - 9.6 * k], [x + 4 * k * f, y - 6 * k]], c, 1.6 * k); ellipse(g, x + 4.1 * k * f, y - 5.6 * k, 0.9 * k, 0.9 * k, '#f0c49c');
  if (s % 4 === 2) { ellipse(g, x + 4.4 * k * f, y - 4 * k, 2.4 * k, 1.8 * k, '#a8743c'); line(g, [[x + 3 * k * f, y - 4.6 * k], [x + 4.3 * k * f, y - 6.6 * k], [x + 5.8 * k * f, y - 4.6 * k]], '#7a5028', 0.8); }
  ellipse(g, x, y - 12.8 * k, 2.4 * k, 2.5 * k, s % 6 === 3 ? '#a8714c' : '#f2c8a0');
  g.beginPath(); g.arc(x - 0.3 * f, y - 13.4 * k, 2.6 * k, Math.PI, 0); g.fillStyle = ['#4a2c1c', '#8a5428', '#2c2028', '#c89048'][s % 4]!; g.fill();
  if (s % 4 === 0) { ellipse(g, x, y - 14.4 * k, 4.2 * k, 1.1 * k, '#c8a050'); g.beginPath(); g.arc(x, y - 14.6 * k, 2.2 * k, Math.PI, 0); g.fillStyle = '#d9b260'; g.fill(); }
}
export function astronaut(g: G, x: number, y: number, s: number): void {
  const f = s % 2 ? 1 : -1;
  ellipse(g, x + 3, y, 6, 1.8, 'rgba(50,10,24,0.4)');
  rect(g, x - 5 * f - 2, y - 13, 4.4, 8, '#aab4c8');
  line(g, [[x - 1.5, y - 6], [x - 2.6, y - 1]], '#e8ecf6', 3); line(g, [[x + 1.5, y - 6], [x + 2.8, y - 1]], '#f8faff', 3);
  g.beginPath(); g.roundRect(x - 4, y - 13, 8, 8.6, 3); g.fillStyle = '#f8faff'; g.fill(); rect(g, x + 1, y - 12, 2.6, 7, 'rgba(120,130,180,0.3)');
  line(g, [[x + 3 * f, y - 11], [x + 6.4 * f, y - (s % 3 ? 7 : 15)]], '#f0f3fc', 2.6);
  rect(g, x - 1.8, y - 10.4, 3.6, 2.4, '#e0784c');
  ellipse(g, x, y - 16.4, 4.4, 4.2, '#ffffff'); ellipse(g, x + 0.9 * f, y - 16.2, 2.9, 2.6, '#c8892c'); ellipse(g, x + 0.1 * f, y - 17, 1, 0.8, '#ffe4a0');
}
export function sheep(g: G, x: number, y: number, s: number, k = 1): void {
  const f = s % 2 ? 1 : -1, graze = s % 3 === 0;
  ellipse(g, x + 2, y, 9 * k, 2 * k, 'rgba(52,34,58,0.26)');
  for (const u of [-4, -1.6, 2, 4.4]) line(g, [[x + u * k, y - 4 * k], [x + u * k, y - 0.5]], '#3c2c2c', 1.5 * k);
  shape(g, blobPts(x, y - 7.6 * k, 8 * k, 5.4 * k, s, 0.3, 15), '#d8cdb8'); shape(g, blobPts(x - k, y - 8.6 * k, 6.6 * k, 4 * k, s + 2, 0.34, 13), '#f6efde');
  const hx = x + f * 8 * k, hy = y - (graze ? 4 : 11) * k;
  ellipse(g, hx, hy, 2.6 * k, 3.1 * k, '#46342f', graze ? f * 0.7 : f * -0.3); ellipse(g, hx - f * 2.4 * k, hy - 1.6 * k, 2 * k, 1 * k, '#46342f', f * -0.4); ellipse(g, hx - f * 0.6 * k, hy - 2.8 * k, 2 * k, 1.4 * k, '#f6efde');
}
export function camel(g: G, x: number, y: number, f: number, k = 1, load = false): void {
  const q = (u: number, v: number): P => [x + u * f * k, y + v * k];
  ellipse(g, x + 4, y, 15 * k, 2.4 * k, 'rgba(100,50,40,0.28)');
  const leg = (u: number, bend: number, c: string) => line(g, [q(u, -12), q(u + bend, -6), q(u + bend * 0.4, -0.6)], c, 2.1 * k);
  leg(-7, -1.4, '#8c5c34'); leg(6, 1.4, '#8c5c34'); leg(-10, 1.2, '#b98450'); leg(9, -0.8, '#b98450');
  const P1 = (u: number, v: number) => g.lineTo(...q(u, v));
  g.beginPath(); g.moveTo(...q(-12, -15)); g.bezierCurveTo(...q(-10, -19), ...q(-7, -18), ...q(-5, -20)); g.bezierCurveTo(...q(-3, -27), ...q(3, -27), ...q(4, -20)); g.bezierCurveTo(...q(7, -17), ...q(10, -16), ...q(12, -19)); g.bezierCurveTo(...q(13, -24), ...q(12, -28), ...q(15, -29)); P1(17, -30.5); P1(17.6, -28); P1(21.4, -26.6); g.bezierCurveTo(...q(22, -24), ...q(18, -23.6), ...q(16.4, -25)); g.bezierCurveTo(...q(16.6, -18), ...q(15, -12), ...q(9, -10.4)); g.bezierCurveTo(...q(3, -8.6), ...q(-5, -9.4), ...q(-10, -10.6)); g.closePath(); g.fillStyle = '#c8945c'; g.fill();
  line(g, [q(-4, -22), q(-1, -25.4), q(2.6, -23)], '#e8bc80', 1.8 * k);
  line(g, [q(-12, -15), q(-14, -10), q(-13.6, -7)], '#8c5c34', 1.2);
  ellipse(g, ...q(17.6, -27.6), 0.8, 0.8, '#3a241c');
  if (load) { poly(g, [q(-7, -21), q(4, -22), q(6, -13), q(-8, -13)], '#b8503c'); line(g, [q(-7.6, -16), q(5.4, -16.4)], '#f4d27c', 1.6); ellipse(g, ...q(-6, -12), 3 * k, 3.4 * k, '#9a7040'); }
}
export function hen(g: G, x: number, y: number, c = '#f6efe0', f = 1): void {
  ellipse(g, x, y - 3.4, 3.8, 2.8, c); poly(g, [[x - 3 * f, y - 4], [x - 6 * f, y - 7.6], [x - 2 * f, y - 6]], c); ellipse(g, x + 2.8 * f, y - 6.4, 1.8, 1.8, c); ellipse(g, x + 2.8 * f, y - 8.2, 1, 0.8, '#d84030'); poly(g, [[x + 4.2 * f, y - 7], [x + 6 * f, y - 6], [x + 4.2 * f, y - 5.6]], '#e8a030'); line(g, [[x, y - 1], [x, y]], '#c88030', 0.9);
}
export function horseCart(g: G, x: number, y: number): void {
  ellipse(g, x + 6, y, 30, 3, 'rgba(52,34,58,0.26)');
  const hx = x + 14;
  for (const [u, b, c] of [[-6, -1, '#5c3a24'], [6, 1, '#5c3a24'], [-9, 1, '#84502e'], [9, 0, '#84502e']] as const) line(g, [[hx + u, y - 10], [hx + u + b, y - 5], [hx + u, y - 0.5]], c, 2);
  ellipse(g, hx, y - 13, 11, 6, '#9a6036'); poly(g, [[hx + 6, y - 17], [hx + 12, y - 25], [hx + 16, y - 23], [hx + 11, y - 11]], '#9a6036'); ellipse(g, hx + 16, y - 22.6, 4.6, 2.6, '#9a6036', 0.55); poly(g, [[hx + 12, y - 24], [hx + 13, y - 28], [hx + 15, y - 24]], '#84502e');
  line(g, [[hx + 6, y - 18], [hx + 12, y - 25]], '#3c241a', 2.2); line(g, [[hx - 10, y - 14], [hx - 14, y - 8], [hx - 13, y - 5]], '#3c241a', 2.4);
  line(g, [[x - 2, y - 10], [hx - 4, y - 12]], '#6a4426', 1.4);
  poly(g, [[x - 28, y - 16], [x - 2, y - 16], [x - 5, y - 7], [x - 25, y - 7]], '#8a5c34'); line(g, [[x - 28, y - 16], [x - 2, y - 16]], '#c89058', 2); shape(g, blobPts(x - 16, y - 18, 11, 5, 4, 0.3, 11), '#e0b444');
  ellipse(g, x - 16, y - 6, 6.6, 6.6, '#4e3422'); ellipse(g, x - 16, y - 6, 4.6, 4.6, '#b98a55'); for (let i = 0; i < 4; i++) line(g, [[x - 16 - Math.cos(i * 0.785) * 4.6, y - 6 - Math.sin(i * 0.785) * 4.6], [x - 16 + Math.cos(i * 0.785) * 4.6, y - 6 + Math.sin(i * 0.785) * 4.6]], '#4e3422', 0.9);
  person(g, x - 2, y - 14, 4 * 3, 13);
}
export function rover(g: G, x: number, y: number): void {
  ellipse(g, x + 5, y, 23, 3, 'rgba(50,10,24,0.42)');
  g.beginPath(); g.roundRect(x - 17, y - 17, 32, 9, 3); g.fillStyle = '#eef1fa'; g.fill(); rect(g, x - 17, y - 11, 32, 3, '#a8b0c8'); rect(g, x - 14, y - 16, 5, 4, '#e0784c');
  poly(g, [[x + 1, y - 17], [x + 4, y - 25], [x + 12, y - 25], [x + 15, y - 17]], '#7cb8d0'); line(g, [[x + 1, y - 17], [x + 4, y - 25], [x + 12, y - 25], [x + 15, y - 17]], '#f4f6fc', 1.6); line(g, [[x + 5, y - 23], [x + 7, y - 19]], '#e8fbff', 1);
  line(g, [[x - 9, y - 17], [x - 9, y - 30]], '#d0d6e6', 1.4); ellipse(g, x - 9, y - 31, 4.4, 2.4, '#d0d6e6', -0.5);
  for (const u of [-13, 0, 13]) { ellipse(g, x + u, y - 5, 5.6, 5.6, '#3c2c38'); ellipse(g, x + u, y - 5, 3, 3, '#b8bcd0'); ellipse(g, x + u, y - 5, 1, 1, '#54485c'); }
}

// ---------------------------------------------------------------- craft
export function boat(g: G, x: number, y: number, w: number, hull: string, sail: string, f = 1): void {
  const q = (u: number, v: number): P => [x + u * w * f, y + v * w];
  ellipse(g, x, y + w * 0.08, w * 0.54, w * 0.08, 'rgba(20,52,76,0.3)');
  poly(g, [q(-0.04, -0.94), q(-0.42, -0.18), q(-0.04, -0.16)], sail); poly(g, [q(0.04, -0.82), q(0.38, -0.18), q(0.04, -0.18)], '#f8eeda'); poly(g, [q(-0.04, -0.6), q(-0.29, -0.18), q(-0.04, -0.16)], 'rgba(90,50,60,0.14)');
  line(g, [q(0, -0.06), q(0, -0.98)], '#5a3a28', 1.6);
  poly(g, [q(0, -0.98), q(0.16, -0.95), q(0, -0.91)], '#c84c3a');
  g.beginPath(); g.moveTo(...q(-0.52, -0.14)); g.quadraticCurveTo(...q(0, -0.04), ...q(0.54, -0.16)); g.quadraticCurveTo(...q(0.4, 0.1), ...q(0.14, 0.11)); g.lineTo(...q(-0.3, 0.11)); g.quadraticCurveTo(...q(-0.46, 0.05), ...q(-0.52, -0.14)); g.fillStyle = hull; g.fill();
  line(g, [q(-0.5, -0.12), q(0, -0.045), q(0.52, -0.14)], '#f8ead0', 1.6);
  for (let i = 0; i < 2; i++) line(g, [q(-0.3 + i * 0.1, 0.16 + i * 0.08), q(0.3 - i * 0.1, 0.16 + i * 0.08)], `rgba(236,246,236,${0.55 - i * 0.2})`, 1.1);
}
export function lighthouse(g: G, x: number, y: number): void {
  shade(g, x, y, 44);
  const wAt = (t: number) => 13 - t * 5;
  for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5; poly(g, [[x - wAt(a), y - a * 62], [x - wAt(b), y - b * 62], [x + wAt(b), y - b * 62], [x + wAt(a), y - a * 62]], i % 2 ? '#c8463a' : '#f8f0de'); }
  poly(g, [[x + 4, y], [x + 3, y - 62], [x + 8, y - 62], [x + 13, y]], 'rgba(70,30,70,0.2)');
  door(g, x, y, 7, 12, '#5a3426'); win(g, x, y - 28, 4.4, 7, false, { arch: true }); win(g, x, y - 47, 4, 6, true, { arch: true });
  rect(g, x - 12, y - 66, 24, 4.4, '#4a3a48'); glow(g, x, y - 73, 32, '#ffe28a', 0.75);
  rect(g, x - 7, y - 79, 14, 13, '#ffe49a'); for (const u of [-7, -2.4, 2.4, 6]) rect(g, x + u, y - 79, 1, 13, '#4a3430');
  for (let u = -11; u <= 11; u += 4.4) rect(g, x + u, y - 71, 1, 6, '#4a3a48'); rect(g, x - 11.5, y - 72, 23, 1.4, '#4a3a48');
  poly(g, [[x - 11, y - 78], [x - 6, y - 85], [x, y - 89], [x + 6, y - 85], [x + 11, y - 78]], '#b84438'); line(g, [[x, y - 89], [x, y - 95]], '#4a3430', 1.4); ellipse(g, x, y - 95, 1.6, 1.6, '#d9a43a');
}
export function windmill(g: G, x: number, y: number): void {
  shade(g, x, y, 34);
  paintPoly(g, [[x - 14, y], [x - 9, y - 40], [x + 9, y - 40], [x + 14, y]], '#efdcb6', 5, 10, 1.57); poly(g, [[x + 4, y], [x + 3, y - 40], [x + 9, y - 40], [x + 14, y]], 'rgba(90,40,70,0.18)');
  door(g, x, y, 7, 12, '#6a3f26'); win(g, x, y - 22, 5, 6, true, { arch: true });
  poly(g, [[x - 12, y - 39], [x - 7, y - 50], [x, y - 54], [x + 7, y - 50], [x + 12, y - 39]], '#a84c38'); line(g, [[x - 7, y - 49], [x, y - 53]], '#e8a878', 1.4);
  const cy = y - 44;
  for (let i = 0; i < 4; i++) { g.save(); g.translate(x, cy); g.rotate(i * Math.PI / 2 + 0.5); rect(g, 6, 0.6, 24, 7, '#f6ead0'); line(g, [[0, 0], [31, 0]], '#6a442a', 1.6); for (let u = 10; u < 30; u += 6) rect(g, u, 0.6, 0.9, 7, '#8a6238'); line(g, [[6, 7.6], [30, 7.6]], '#8a6238', 0.9); g.restore(); }
  ellipse(g, x, cy, 2.8, 2.8, '#4a2c1c');
}
export function airship(g: G, x: number, y: number): void {
  for (const d of [-1, 1]) poly(g, [[x + 22, y], [x + 40, y + d * 16], [x + 36, y]], '#b84c38'); // fins at the stern (we fly left)
  const env = () => { g.beginPath(); g.moveTo(x - 36, y); g.bezierCurveTo(x - 36, y - 22, x + 8, y - 20, x + 38, y); g.bezierCurveTo(x + 8, y + 20, x - 36, y + 22, x - 36, y); g.closePath(); };
  env(); const gr = g.createLinearGradient(0, y - 18, 0, y + 18); gr.addColorStop(0, '#fbeccb'); gr.addColorStop(0.55, '#e8cc98'); gr.addColorStop(1, '#a8804c'); g.fillStyle = gr; g.fill();
  g.save(); env(); g.clip(); for (const u of [-18, 4]) rect(g, x + u, y - 20, 9, 40, 'rgba(184,70,52,0.85)'); line(g, [[x - 36, y], [x, y - 3], [x + 38, y]], 'rgba(130,80,50,0.5)', 1); line(g, [[x - 28, y - 10], [x - 4, y - 13]], 'rgba(255,255,240,0.7)', 2.4); g.restore();
  line(g, [[x + 24, y], [x + 40, y]], '#8a3428', 2.4);
  for (const u of [-12, 10]) line(g, [[x + u, y + 13], [x + u * 0.8, y + 24]], '#5a3a28', 1);
  g.beginPath(); g.roundRect(x - 14, y + 22, 28, 9, [2, 2, 7, 7]); g.fillStyle = '#8a5432'; g.fill(); rect(g, x - 14, y + 22, 28, 2, '#c89058'); for (let i = 0; i < 4; i++) rect(g, x - 10 + i * 6, y + 25, 3.4, 3, '#ffd673');
  ellipse(g, x + 17, y + 27, 1.6, 6.4, '#5a3a28');
}
export function balloon(g: G, x: number, y: number, r: number, a: string, b: string): void {
  const env = () => { g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.5); g.bezierCurveTo(x - r * 1.45, y - r * 1.3, x - r * 0.9, y - r * 3, x, y - r * 3); g.bezierCurveTo(x + r * 0.9, y - r * 3, x + r * 1.45, y - r * 1.3, x + r * 0.3, y - r * 0.5); g.closePath(); };
  env(); g.fillStyle = b; g.fill(); g.save(); env(); g.clip();
  for (const k of [0.86, 0.34]) ellipse(g, x, y - r * 1.7, r * k, r * 1.6, k > 0.5 ? a : b); ellipse(g, x, y - r * 1.7, r * 0.12, r * 1.6, a);
  const gr = g.createLinearGradient(x - r, y - r * 3, x + r, y - r); gr.addColorStop(0, 'rgba(255,250,220,0.45)'); gr.addColorStop(0.5, 'rgba(255,250,220,0)'); gr.addColorStop(1, 'rgba(70,30,70,0.35)'); g.fillStyle = gr; g.fillRect(x - r * 1.5, y - r * 3.1, r * 3, r * 3); g.restore();
  for (const u of [-1, 1]) line(g, [[x + u * r * 0.28, y - r * 0.5], [x + u * r * 0.22, y]], '#5a3a28', 0.9);
  g.beginPath(); g.roundRect(x - r * 0.3, y - 1, r * 0.6, r * 0.44, 2); g.fillStyle = '#9a6a3c'; g.fill(); person(g, x, y + 2, 2, 9);
}
export function fish(g: G, x: number, y: number, k: number, f: number, c: string): void {
  ellipse(g, x, y, 5 * k, 2.6 * k, c); poly(g, [[x - 4 * f * k, y], [x - 8.4 * f * k, y - 3 * k], [x - 7 * f * k, y], [x - 8.4 * f * k, y + 3 * k]], c); line(g, [[x - 2 * k, y - 1.4 * k], [x + 3 * k, y - 1.4 * k]], 'rgba(255,240,210,0.7)', 0.9); ellipse(g, x + 2.8 * f * k, y - 0.4, 0.8 * k, 0.8 * k, '#20303c');
}
export function turtle(g: G, x: number, y: number): void {
  for (const [u, v, r] of [[13, 4, 0.7], [-11, 5, -0.7], [9, -5, -0.6], [-10, -3, 0.6]] as const) ellipse(g, x + u, y + v, 7, 2.6, '#6c9a5c', r);
  ellipse(g, x + 17, y - 3, 5, 3.8, '#86b06c'); ellipse(g, x + 19, y - 4, 0.9, 0.9, '#20303c');
  shape(g, blobPts(x, y, 14, 9, 2, 0.06, 16), '#5a6c34'); shape(g, blobPts(x - 1, y - 1.6, 10.6, 6, 3, 0.1, 12), '#94983e');
  for (const [u, v] of [[-5, -2], [1, -3], [6, -1], [-1, 2]] as const) ellipse(g, x + u, y + v, 2.4, 1.8, '#c4b454');
}

/** A Viking hall that is not the bowed one. kind 1 gable end with crossed boards, 2 turf house, 3 tall two-roofed hall, 4 boat shed with lean-to. */
export function nordic(g: G, x: number, y: number, k: number, kind: number, s: number): void {
  const wood = ['#8a5634', '#754430', '#9c6a40'][s % 3]!;
  const planks = (pts: P[]) => { paintPoly(g, pts, wood, s, 6, 1.57); g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip(); for (let u = x - 40 * k; u < x + 40 * k; u += 5) rect(g, u, y - 60 * k, 1, 62 * k, 'rgba(48,24,16,0.4)'); g.restore(); };
  const snowEdge = (pts: P[], lw: number) => { line(g, pts, '#4a2c1c', lw + 2.4); line(g, pts.map(([u, v]): P => [u, v - 1.8]), '#fbf9f6', lw); };
  const horns = (px: number, py: number) => { line(g, [[px - 6 * k, py + 7 * k], [px + 5 * k, py - 8 * k], [px + 8 * k, py - 7 * k]], '#4a2c1c', 2); line(g, [[px + 6 * k, py + 7 * k], [px - 5 * k, py - 8 * k], [px - 8 * k, py - 7 * k]], '#4a2c1c', 2); };
  if (kind === 1) {
    const w = 42 * k, e = y - 15 * k, t = y - 38 * k;
    shade(g, x, y, w * 1.1);
    planks([[x - w / 2, y], [x - w / 2, e], [x, t], [x + w / 2, e], [x + w / 2, y]]);
    door(g, x, y, 10 * k, 16 * k, '#3f2418'); win(g, x - 13 * k, y - 5 * k, 5 * k, 6 * k, true, { frame: '#3f2418' }); win(g, x + 13 * k, y - 5 * k, 5 * k, 6 * k, s % 2 === 0, { frame: '#3f2418' }); ellipse(g, x, y - 24 * k, 3.4 * k, 3.4 * k, '#a83a30'); ellipse(g, x, y - 24 * k, 1.2, 1.2, '#f4d27c');
    snowEdge([[x - w / 2 - 6, e + 6], [x - w * 0.25, (e + t) / 2 + 1], [x, t - 1]], 5.6); snowEdge([[x, t - 1], [x + w * 0.25, (e + t) / 2 + 1], [x + w / 2 + 6, e + 6]], 5.6); horns(x, t - 2);
  } else if (kind === 2) {
    const w = 48 * k;
    shade(g, x, y, w * 1.06);
    for (let i = 0; i < 26; i++) { const u = x - w * 0.4 + (i % 9) * w * 0.1 + (i % 2) * 2, v = y - 3 - Math.floor(i / 9) * 4.6; ellipse(g, u, v, 4.6 * k, 2.8, ['#a49c98', '#8c8480', '#bcb4ac'][i % 3]!); }
    door(g, x - 4 * k, y, 9 * k, 14 * k, '#3f2418'); win(g, x + 12 * k, y - 4 * k, 5 * k, 5 * k, true, { frame: '#3f2418' });
    g.beginPath(); g.moveTo(x - w / 2 - 3, y - 8 * k); g.bezierCurveTo(x - w * 0.36, y - 36 * k, x + w * 0.36, y - 36 * k, x + w / 2 + 3, y - 8 * k); g.quadraticCurveTo(x, y - 18 * k, x - w / 2 - 3, y - 8 * k); g.fillStyle = '#76804a'; g.fill();
    for (let i = 0; i < 26; i++) { const u = x + (hash(s, i) - 0.5) * w * 0.82, v = y - 18 * k - hash(i, s) * 8 * k + Math.abs(u - x) * 0.22; line(g, [[u, v], [u + 1, v - 3]], i % 2 ? '#9a9c58' : '#535c34', 1.1); }
    shape(g, blobPts(x - 5 * k, y - 27 * k, 15 * k, 4.6 * k, s, 0.4, 14), '#f8f8fa'); rect(g, x + 10 * k, y - 34 * k, 5 * k, 9 * k, '#6e6664'); rect(g, x + 9 * k, y - 35.6 * k, 7 * k, 2.4, '#f8f8fa');
  } else if (kind === 3) {
    const w = 34 * k;
    shade(g, x, y, w * 1.2);
    planks([[x - w / 2, y], [x - w / 2, y - 18 * k], [x + w / 2, y - 18 * k], [x + w / 2, y]]);
    door(g, x, y, 9 * k, 14 * k, '#3f2418'); for (const u of [-11, 11]) win(g, x + u * k, y - 6 * k, 4 * k, 7 * k, true, { frame: '#3f2418', arch: true });
    tiles(g, [[x - w * 0.72, y - 15 * k], [x - w * 0.34, y - 30 * k], [x + w * 0.34, y - 30 * k], [x + w * 0.72, y - 15 * k]], '#5c3c2c', s);
    snowEdge([[x - w * 0.7, y - 16 * k], [x - w * 0.34, y - 30 * k], [x + w * 0.34, y - 30 * k]], 3.4);
    planks([[x - 9 * k, y - 29 * k], [x - 9 * k, y - 38 * k], [x, y - 52 * k], [x + 9 * k, y - 38 * k], [x + 9 * k, y - 29 * k]]); win(g, x, y - 32 * k, 4.6 * k, 6 * k, true, { frame: '#3f2418' });
    snowEdge([[x - 15 * k, y - 33 * k], [x, y - 53 * k], [x + 15 * k, y - 33 * k]], 3.6); horns(x, y - 53 * k);
  } else {
    const w = 38 * k;
    shade(g, x, y, w * 1.3);
    planks([[x - w / 2, y], [x - w / 2, y - 16 * k], [x + w / 2, y - 22 * k], [x + w / 2, y]]);
    g.beginPath(); g.moveTo(x - 4 * k, y); g.arc(x + 6 * k, y - 8 * k, 10 * k, Math.PI, 0); g.lineTo(x + 16 * k, y); g.fillStyle = '#2e1a14'; g.fill(); line(g, [[x - 2 * k, y - 2], [x + 6 * k, y - 10 * k], [x + 14 * k, y - 2]], '#a8744c', 2); door(g, x - 12 * k, y, 6 * k, 11 * k, '#3f2418');
    snowEdge([[x - w / 2 - 5, y - 15 * k], [x, y - 20.6 * k], [x + w / 2 + 5, y - 24 * k]], 6.6);
    for (let i = 0; i < 5; i++) ellipse(g, x + w / 2 + 4 + (i % 3) * 5, y - 3 - Math.floor(i / 3) * 4.6, 2.8, 2.8, '#b98a5a');
  }
}

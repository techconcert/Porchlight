// The hand-painted 2D land, sea and sky (canvas 2D, picture pixels 1920x1080; the context is already scaled).
export const W = 1920, H = 1080;
export type P = [number, number];
export type G = CanvasRenderingContext2D;

export const hash = (x: number, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vnoise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
export const fbm = (x: number, y: number) => 0.55 * vnoise(x, y) + 0.3 * vnoise(x * 2.3 + 7, y * 2.3) + 0.15 * vnoise(x * 5.1, y * 5.1 + 3);
export const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 7;
export const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };
export const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgba = (h: string, a: number) => `rgba(${hex(h).join(',')},${a})`;
export const INK = '#5a3a28';

/** Smooth closed or open curve through points. */
export function curve(g: G, pts: P[], closed = false): void {
  const n = pts.length, at = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]!;
  g.moveTo(...at(0));
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
}
/** A wobbly organic outline round an ellipse. */
export function blobPts(x: number, y: number, rx: number, ry: number, s: number, wob = 0.16, n = 28): P[] {
  return Array.from({ length: n }, (_, i): P => { const a = (i / n) * Math.PI * 2, k = 1 + (vnoise(i * 0.7 + s, s) - 0.5) * wob * 2; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
}
export function shape(g: G, pts: P[], fill: string | CanvasGradient, stroke?: string, lw = 1.4): void {
  g.beginPath(); curve(g, pts, true); g.closePath(); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
export function poly(g: G, pts: P[], fill: string | CanvasGradient, stroke?: string, lw = 1.2): void {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
}
export function line(g: G, pts: P[], color: string, lw: number, dash: number[] = []): void {
  g.beginPath(); curve(g, pts); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
}
export function ellipse(g: G, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rot = 0): void {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
}
export function glow(g: G, x: number, y: number, r: number, color: string, a = 0.6): void {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
  ellipse(g, x, y, r, r, gr);
}
/** Soft watercolour patch: several thin washes of jittered blobs. */
export function wash(g: G, x: number, y: number, rx: number, ry: number, color: string, a: number, s: number): void {
  for (let i = 0; i < 4; i++) shape(g, blobPts(x + (hash(s, i) - 0.5) * rx * 0.2, y + (hash(i, s) - 0.5) * ry * 0.2, rx * (1 - i * 0.13), ry * (1 - i * 0.13), s + i * 9, 0.28, 22), rgba(color, a / 3));
}

// ---------------------------------------------------------------- the land mass
/** The coast as one polygon (the kelp lagoon and the bay's harbour are bitten out of it). */
export const COAST: P[] = [
  [-60, 215], [110, 205], [250, 222], [380, 205], [520, 232], [640, 298], [760, 306], [900, 296], [1050, 308], [1200, 296], [1310, 342], [1440, 318], [1610, 330], [1760, 310], [1868, 350], [1890, 450],
  [1855, 560], [1872, 660], [1905, 740], [1870, 860], [1900, 980], [1840, 1045], [1700, 1062], [1560, 1040], [1420, 1062], [1290, 1035], [1215, 975], [1190, 890], [1150, 815], [1080, 775], [960, 760], [840, 772], [760, 815], [725, 885], [735, 975], [700, 1040], [620, 1062],
  [530, 1058], [535, 985], [525, 902], [455, 852], [345, 866], [292, 940], [300, 1030], [262, 1068], [180, 1045], [80, 1055], [45, 990], [66, 900], [40, 815], [80, 745], [42, 660], [62, 560], [35, 470], [72, 385], [20, 330], [-60, 320],
];
export const LAGOON = { x: 940, y: 900, rx: 205, ry: 125 };
export const ISLETS: [number, number, number][] = [[22, 570, 16], [760, 1050, 14], [1145, 1035, 18], [1885, 1055, 16], [700, 250, 12]];
const sdPoly = (x: number, y: number, p: P[]) => {
  let odd = false, d = 1e9;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j]!, [bx, by] = p[i]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), ex = x - ax - dx * t, ey = y - ay - dy * t, q = ex * ex + ey * ey;
    if (q < d) d = q;
  }
  return odd ? Math.sqrt(d) : -Math.sqrt(d);
};

interface Biome { x: number; y: number; rx: number; ry: number; a: string; b: string }
const BIOMES: Biome[] = [
  { x: 250, y: 285, rx: 430, ry: 165, a: '#eef3fa', b: '#d3e0f0' }, // frost
  { x: 320, y: 560, rx: 300, ry: 180, a: '#93bd83', b: '#74a878' }, // lantern
  { x: 945, y: 545, rx: 300, ry: 185, a: '#b9c96c', b: '#9cbb5c' }, // hearth
  { x: 1610, y: 505, rx: 330, ry: 190, a: '#f3d693', b: '#e9bd74' }, // oasis
  { x: 270, y: 865, rx: 280, ry: 170, a: '#a8cc75', b: '#8cbb66' }, // bay
  { x: 950, y: 820, rx: 260, ry: 130, a: '#e6dca4', b: '#b8cc88' }, // kelp shore
  { x: 1565, y: 900, rx: 370, ry: 195, a: '#6d9950', b: '#54813f' }, // wild
];

/** Sea, coast and biome colours, pixel by pixel, painted at picture size. */
export function ground(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, img = g.createImageData(W, H), d = img.data;
  const bio = BIOMES.map((b) => ({ ...b, ca: hex(b.a), cb: hex(b.b) }));
  const mix = (o: number[], k: number[], t: number) => { o[0]! += 0; for (let i = 0; i < 3; i++) o[i] = o[i]! + (k[i]! - o[i]!) * t; };
  const shallow = hex('#a5e3da'), mid = hex('#62bfcc'), deep = hex('#3d91b8'), beach = hex('#f2dfae'), snowshore = hex('#c6d9ea'), cliff = hex('#c49a6c');
  const weights = new Array<number>(bio.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x + (fbm(x / 70, y / 70) - 0.5) * 52 + (vnoise(x / 13, y / 13) - 0.5) * 8, wy = y + (fbm(x / 70 + 31, y / 70) - 0.5) * 46 + (vnoise(x / 13 + 5, y / 13) - 0.5) * 8;
    let s = sdPoly(wx, wy, COAST);
    const lag = (Math.hypot((wx - LAGOON.x) / LAGOON.rx, (wy - LAGOON.y) / LAGOON.ry) - 1) * LAGOON.ry;
    s = Math.min(s, lag);
    for (const [ix, iy, r] of ISLETS) s = Math.max(s, r - Math.hypot(wx - ix, (wy - iy) * 1.5));
    const col = [0, 0, 0];
    // biome weights (also tint the shallows)
    let sum = 0;
    const bx = x + (fbm(x / 55 + 3, y / 55) - 0.5) * 150, by = y + (fbm(x / 55, y / 55 + 8) - 0.5) * 120;
    for (let i = 0; i < bio.length; i++) { const b = bio[i]!, r = Math.hypot((bx - b.x) / b.rx, (by - b.y) / b.ry); weights[i] = Math.exp(-r * r * 6.5); sum += weights[i]!; }
    const t = smooth(0.32, 0.72, fbm(x / 62, y / 44));
    for (let i = 0; i < bio.length; i++) {
      const b = bio[i]!, w = weights[i]! / (sum || 1);
      for (let k = 0; k < 3; k++) col[k]! += w * (b.ca[k]! + (b.cb[k]! - b.ca[k]!) * t);
    }
    if (sum < 1e-6) { col[0] = 160; col[1] = 190; col[2] = 110; }
    if (s > 0) {
      const frosty = weights[0]! / (sum || 1);
      if (s < 17) mix(col, frosty > 0.5 ? snowshore : beach, smooth(17, 9, s));
      if (s < 3.2) mix(col, cliff, frosty > 0.5 ? 0.45 : 0.75);
      // pigment pooled along the coast and soft mottling
      const m = (fbm(x / 28, y / 28) - 0.5) * 20 + (vnoise(x / 7, y / 7) - 0.5) * 7;
      for (let k = 0; k < 3; k++) col[k]! += m * (frosty > 0.5 ? 0.35 : 1) + 7 * smooth(10, 60, s) * (fbm(x / 150, y / 150) - 0.45) * 3;
    } else {
      const o = -s;
      col[0] = shallow[0]; col[1] = shallow[1]; col[2] = shallow[2];
      mix(col, mid, smooth(8, 55, o)); mix(col, deep, smooth(55, 190, o + (fbm(x / 120, y / 90) - 0.5) * 90));
      const m = (fbm(x / 90, y / 34) - 0.5) * 24;
      for (let k = 0; k < 3; k++) col[k]! += m;
      const white = [250, 253, 246];
      if (o < 3.6) mix(col, white, 0.88);
      else if (o > 9 && o < 11.2) mix(col, white, 0.6 * smooth(0.35, 0.6, vnoise(x / 26, y / 26)));
      else if (o > 20 && o < 21.6) mix(col, white, 0.3 * smooth(0.45, 0.7, vnoise(x / 34 + 4, y / 34)));
    }
    const grain = (hash(x, y) - 0.5) * 7 + (vnoise(x / 2.6, y / 2.6) - 0.5) * 7;
    const p = (y * W + x) * 4;
    d[p] = col[0]! + grain; d[p + 1] = col[1]! + grain; d[p + 2] = col[2]! + grain; d[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
/** Signed distance to the coast without noise (for placing small details). */
export const land = (x: number, y: number) => Math.min(sdPoly(x, y, COAST), (Math.hypot((x - LAGOON.x) / LAGOON.rx, (y - LAGOON.y) / LAGOON.ry) - 1) * LAGOON.ry);

// ---------------------------------------------------------------- the sky band: aurora, day, night
export function sky(g: G): void {
  const top = document.createElement('canvas'); top.width = W; top.height = 340;
  const s = top.getContext('2d')!;
  const hz = s.createLinearGradient(0, 0, W, 0);
  for (const [t, c] of [[0, '#1f3a5e'], [0.16, '#365f88'], [0.3, '#8cc4e2'], [0.5, '#a8d8ee'], [0.66, '#a9bfe0'], [0.77, '#4b4a86'], [0.9, '#1b1d45'], [1, '#121433']] as const) hz.addColorStop(t, c);
  s.fillStyle = hz; s.fillRect(0, 0, W, 340);
  const low = s.createLinearGradient(0, 60, 0, 300);
  low.addColorStop(0, 'rgba(255,236,210,0)'); low.addColorStop(1, 'rgba(255,232,205,0.55)');
  s.fillStyle = low; s.fillRect(0, 0, W, 340);
  // aurora: soft ribbons with a few gentle rays
  s.save(); s.globalCompositeOperation = 'screen';
  for (const [y0, col, a, ph, th] of [[52, '#5dffb0', 0.55, 0, 46], [92, '#63d8ff', 0.34, 2, 30], [30, '#b58cff', 0.34, 4, 30]] as const)
    for (let x = -10; x < 660; x += 1) {
      const y = y0 + Math.sin(x / 105 + ph) * 26 + Math.sin(x / 47 + ph) * 8, h = th * (1 + vnoise(x / 34, ph) * 0.8), gr = s.createLinearGradient(0, y - h, 0, y + 12);
      const k = a * (0.7 + vnoise(x / 22, ph + 3) * 0.5) * smooth(660, 380, x);
      gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.78, rgba(col, k)); gr.addColorStop(1, rgba(col, 0));
      s.fillStyle = gr; s.fillRect(x, y - h, 1.2, h + 12);
    }
  s.restore();
  for (let i = 0; i < 420; i++) {
    const night = i % 3 === 0, x = night ? hash(i, 1) * 480 : 1300 + hash(i, 2) * 620, y = hash(i, 5) * 240;
    ellipse(s, x, y, 0.5 + hash(i, 7) * 0.9, 0.5 + hash(i, 7) * 0.9, rgba('#fff6e0', 0.35 + hash(i, 9) * 0.6));
    if (i % 37 === 0) { line(s, [[x - 5, y], [x + 5, y]], 'rgba(255,246,224,0.7)', 0.8); line(s, [[x, y - 5], [x, y + 5]], 'rgba(255,246,224,0.7)', 0.8); }
  }
  wash(s, 1470, 70, 170, 60, '#a45fb0', 0.3, 4); wash(s, 1820, 230, 150, 70, '#5a6ad0', 0.28, 8);
  // fade into the land below
  s.globalCompositeOperation = 'destination-in';
  const fade = s.createLinearGradient(0, 225, 0, 318); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = fade; s.fillRect(0, 0, W, 340);
  g.drawImage(top, 0, 0);
}

/** A drawn mountain: lit left face, shaded right face, ragged snow cap, ridge strokes. */
export function mountain(g: G, x: number, base: number, w: number, h: number, s: number, o: { rock?: string; shade?: string; snow?: boolean; far?: number } = {}): void {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * 2.6); c.height = Math.ceil((h + 30) * 2);
  const q = c.getContext('2d')!, x0 = x - w * 0.65, y0 = base - h - 20;
  q.scale(2, 2); q.translate(-x0, -y0);
  peakArt(q, x, base, w, h, s, o);
  q.globalCompositeOperation = 'destination-out';
  const fade = q.createLinearGradient(0, base - h * 0.22, 0, base + 2); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  q.fillStyle = fade; q.fillRect(x0, base - h * 0.22, w * 1.3, h * 0.22 + 12);
  g.drawImage(c, x0, y0, c.width / 2, c.height / 2);
}
function peakArt(g: G, x: number, base: number, w: number, h: number, s: number, o: { rock?: string; shade?: string; snow?: boolean; far?: number } = {}): void {
  const rock = o.rock ?? '#9aa3b8', shade = o.shade ?? '#6f7896';
  const px = x + (hash(s) - 0.5) * w * 0.2, peak: P = [px, base - h];
  const side = (dir: number): P[] => Array.from({ length: 7 }, (_, i): P => { const t = (i + 1) / 7; return [px + dir * (w / 2) * Math.pow(t, 0.92) + (hash(s + i, dir) - 0.5) * w * 0.05, base - h * (1 - Math.pow(t, 0.8)) + (i < 6 ? (hash(dir, s + i) - 0.5) * h * 0.1 : 0)]; });
  const L = side(-1), R = side(1), spine: P[] = [peak, [px + w * 0.05, base - h * 0.68], [px - w * 0.02, base - h * 0.45], [px + w * 0.09, base - h * 0.22], [px + w * 0.06, base]];
  poly(g, [peak, ...L.slice().reverse().reverse(), [x - w / 2, base], [x + w / 2, base], ...R.slice().reverse()], rock);
  poly(g, [...spine, [x + w / 2, base], ...R.slice().reverse()], shade);
  if (o.snow !== false) {
    const k = 3, cap: P[] = [peak, ...L.slice(0, k), [L[k - 1]![0] + w * 0.07, L[k - 1]![1] - h * 0.07], [px - w * 0.08, base - h * 0.43], [px - w * 0.02, base - h * 0.55], [px + w * 0.05, base - h * 0.38], [px + w * 0.11, base - h * 0.54], [R[k - 1]![0] - w * 0.06, R[k - 1]![1] - h * 0.02], ...R.slice(0, k).reverse()];
    poly(g, cap, '#fbfdff');
    poly(g, [peak, spine[1]!, [px - w * 0.02, base - h * 0.55], [px + w * 0.05, base - h * 0.38], [px + w * 0.11, base - h * 0.54], [R[k - 1]![0] - w * 0.06, R[k - 1]![1] - h * 0.02], ...R.slice(0, k).reverse()], '#c3d3ec');
  }
  line(g, spine.slice(0, 4), rgba('#4a4a68', 0.5), 1.1);
  for (let i = 0; i < 6; i++) { const t = 0.35 + hash(s, i) * 0.5, dx = (i % 2 ? 1 : -1) * w * 0.09 * (1 + hash(i, s)); line(g, [[px + dx, base - h * (1 - t)], [px + dx * 1.7, base - h * (1 - t) + h * 0.14]], rgba('#4a4a68', 0.3), 1); }
  g.beginPath(); g.moveTo(...L[6]!); for (let i = 5; i >= 0; i--) g.lineTo(...L[i]!); g.lineTo(...peak); R.forEach((p) => g.lineTo(...p)); g.strokeStyle = rgba('#453a50', 0.65); g.lineWidth = 1.5; g.stroke();
  if (o.far) { g.save(); poly(g, [peak, ...L, ...R.slice().reverse()], rgba('#b7d3ea', o.far)); g.restore(); }
}

export function tuft(g: G, x: number, y: number, color: string): void {
  for (const [dx, dy] of [[-4, -5], [0, -7], [4, -5]] as const) line(g, [[x + dx * 0.3, y], [x + dx, y + dy]], color, 1.1);
}
export function flower(g: G, x: number, y: number, color: string, r = 2.2): void {
  for (let i = 0; i < 5; i++) ellipse(g, x + Math.cos(i * 1.256) * r * 0.8, y + Math.sin(i * 1.256) * r * 0.6, r * 0.62, r * 0.55, color);
  ellipse(g, x, y, r * 0.45, r * 0.4, '#ffd95a');
}
export function stone(g: G, x: number, y: number, r: number, s: number, color = '#a9a49a'): void {
  ellipse(g, x + r * 0.3, y + r * 0.35, r * 1.1, r * 0.4, 'rgba(50,40,50,0.2)');
  const pts = blobPts(x, y, r, r * 0.66, s, 0.3, 9);
  shape(g, pts, color, rgba(INK, 0.7), 1);
  ellipse(g, x - r * 0.22, y - r * 0.24, r * 0.5, r * 0.22, 'rgba(255,255,255,0.4)', -0.3);
}
/** A river as a tapering ribbon with banks, a light centre and current strokes. */
export function river(g: G, pts: P[], w0: number, w1: number, water = '#6cc6d2', bank = '#e8d3a0'): void {
  const dense: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!;
    for (let j = 0; j < 14; j++) {
      const t = j / 14, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      dense.push([f(0), f(1)]);
    }
  }
  dense.push(pts[pts.length - 1]!);
  const pass = (extra: number, color: string) => {
    g.strokeStyle = color; g.lineCap = 'round';
    for (let i = 0; i < dense.length - 1; i++) { g.lineWidth = w0 + (w1 - w0) * (i / dense.length) + extra + (vnoise(i / 5, w0) - 0.5) * 3; g.beginPath(); g.moveTo(...dense[i]!); g.lineTo(...dense[i + 1]!); g.stroke(); }
  };
  pass(9, rgba('#7a5a3a', 0.55)); pass(6.5, bank); pass(1, '#eefaf4'); pass(-2, water);
  for (let i = 6; i < dense.length - 6; i += 9) line(g, [[dense[i]![0] - 2, dense[i]![1]], [dense[i + 3]![0] - 2, dense[i + 3]![1]]], 'rgba(255,255,255,0.65)', 1.3);
}
export function path(g: G, pts: P[], w = 8, color = '#e6cc98'): void {
  line(g, pts, rgba('#8a6a40', 0.35), w + 3); line(g, pts, color, w); line(g, pts, 'rgba(255,248,220,0.55)', w * 0.3, [7, 9]);
}
/** A puffy painted cloud with a flat, shaded belly. */
export function cloud(g: G, x: number, y: number, w: number, s: number, a = 1): void {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * 2.8); c.height = Math.ceil(w * 1.8);
  const q = c.getContext('2d')!; q.scale(2, 2);
  const cx = w * 0.7, cy = w * 0.55;
  q.beginPath();
  for (let i = 0; i < 7; i++) { const t = i / 6 - 0.5, r = w * (0.11 + (0.5 - Math.abs(t)) * 0.2 + hash(s, i) * 0.04); q.moveTo(cx + t * w * 0.9 + r, cy - r * 0.45); q.arc(cx + t * w * 0.9, cy - r * 0.45, r, 0, 6.3); }
  q.rect(cx - w * 0.45, cy - w * 0.12, w * 0.9, w * 0.13);
  const gr = q.createLinearGradient(0, cy - w * 0.36, 0, cy + w * 0.04); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.62, '#f4f8ff'); gr.addColorStop(1, '#bcd2ee');
  q.fillStyle = gr; q.fill();
  q.save(); q.clip();
  for (let i = 0; i < 6; i++) { const t = i / 5 - 0.5, r = w * (0.09 + hash(i, s) * 0.06); q.beginPath(); q.arc(cx + t * w * 0.8, cy - r * 0.2 + hash(s, i + 2) * w * 0.04, r, Math.PI * 1.05, Math.PI * 1.85); q.strokeStyle = 'rgba(150,180,220,0.55)'; q.lineWidth = 1.6; q.stroke(); }
  q.restore();
  g.globalAlpha = a; g.drawImage(c, x - cx, y - cy, w * 1.4, w * 0.9); g.globalAlpha = 1;
}

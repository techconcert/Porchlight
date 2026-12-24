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
  if (stroke) { g.strokeStyle = rgba('#3a2418', 0.18); g.lineWidth = Math.min(1, lw); g.stroke(); }
}
export function poly(g: G, pts: P[], fill: string | CanvasGradient, stroke?: string, lw = 1.2): void {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = rgba('#3a2418', 0.22); g.lineWidth = Math.min(1, lw); g.lineJoin = 'round'; g.stroke(); }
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
  [-95, 248], [-60, 215], [110, 205], [250, 222], [380, 205], [520, 232], [640, 298], [760, 306], [900, 296], [1050, 308], [1200, 296], [1330, 340], [1450, 362], [1560, 392], [1700, 400], [1820, 386], [1878, 420], [1890, 470],
  [1855, 560], [1866, 640], [1790, 690], [1798, 716], [1902, 752], [1868, 860], [1912, 936], [1846, 976], [1882, 1014], [1822, 1052], [1700, 1062], [1560, 1040], [1420, 1062], [1290, 1035], [1232, 1100], [1198, 1000], [1188, 895], [1140, 815], [1070, 772], [955, 756], [848, 768], [762, 812], [712, 888], [706, 985], [668, 1078], [620, 1066],
  [556, 1058], [541, 1008], [540, 954], [527, 908], [501, 876], [470, 858], [430, 854], [388, 858], [350, 872], [322, 898], [303, 934], [296, 978], [298, 1024], [284, 1058], [258, 1070], [180, 1045], [80, 1055], [45, 990], [66, 920], [6, 872], [52, 806], [122, 736], [106, 700], [38, 668], [62, 560], [35, 470], [72, 385], [20, 330], [-60, 320], [-88, 290],
];
export const LAGOON = { x: 945, y: 920, rx: 1, ry: 1 };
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
  { x: 250, y: 290, rx: 430, ry: 165, a: '#f1f1f4', b: '#d6dde9' }, // frost
  { x: 320, y: 560, rx: 300, ry: 180, a: '#8f9f68', b: '#75895c' }, // lantern
  { x: 945, y: 545, rx: 300, ry: 185, a: '#c6ac58', b: '#a89c4c' }, // hearth
  { x: 1600, y: 525, rx: 330, ry: 190, a: '#eecb88', b: '#e2b06c' }, // oasis
  { x: 270, y: 865, rx: 280, ry: 170, a: '#aaa862', b: '#919a56' }, // bay
  { x: 950, y: 790, rx: 260, ry: 100, a: '#dcc88c', b: '#bcae6e' }, // kelp shore
  { x: 1565, y: 900, rx: 370, ry: 195, a: '#4f6b40', b: '#3d5836' }, // wild
];

// Rivers live in the ground itself, so they open into the sea with no cut end. [points, width at source, width at mouth]
export const RIVERS: [P[], number, number][] = [
  [[[470, 248], [420, 272], [384, 308], [312, 326], [230, 350], [140, 322], [60, 340], [-60, 330]], 3, 46],
  [[[505, 330], [462, 362], [428, 398], [456, 450], [398, 504], [422, 572], [358, 628], [384, 694], [462, 732], [490, 800], [462, 850], [446, 905]], 5, 30],
  [[[1770, 788], [1720, 812], [1668, 838], [1640, 884], [1670, 932], [1622, 972], [1650, 1020], [1630, 1110]], 4, 34],
];
const fields = new Map<string, Float32Array>();
/** Signed distance to the nearest river bank (negative in the water); ox, oy pad the picture for the bleed. */
export function riverField(ox = 0, oy = 0): Float32Array {
  const key = `${ox},${oy}`, have = fields.get(key);
  if (have) return have;
  const fw = W + 2 * ox, fh = H + 2 * oy, field = new Float32Array(fw * fh).fill(99);
  for (const [pts, w0, w1] of RIVERS) {
    const d = spline(pts, 40);
    d.forEach(([px, py], i) => {
      const t = i / (d.length - 1), r = (w0 + (w1 - w0) * t + w1 * 1.1 * Math.pow(t, 10)) / 2 * (0.86 + vnoise(i / 26, w1) * 0.28), R = Math.ceil(r + 16);
      for (let y = Math.max(-oy, Math.floor(py - R)); y < Math.min(H + oy, py + R); y++) for (let x = Math.max(-ox, Math.floor(px - R)); x < Math.min(W + ox, px + R); x++) {
        const q = Math.hypot(x - px, y - py) - r, k = (y + oy) * fw + x + ox;
        if (q < field[k]!) field[k] = q;
      }
    });
  }
  fields.set(key, field);
  return field;
}
export const wet = (x: number, y: number) => riverField()[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))]!;
/** Long flowing highlights that follow each river's curve. */
export function riverShine(g: G): void {
  for (const [pts, w0, w1] of RIVERS) {
    const d = spline(pts, 40), n = d.length;
    for (let j = 0; j < 14; j++) {
      const from = Math.floor(n * (j / 15)), len = Math.floor(n * 0.11), off = (j % 3 - 1) * 0.24;
      const seg = d.slice(from, from + len).map((p, i): P => { const a = d[Math.max(0, from + i - 3)]!, b = d[Math.min(n - 1, from + i + 3)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = w0 + (w1 - w0) * ((from + i) / n); return [p[0] - ((b[1] - a[1]) / l) * w * off, p[1] + ((b[0] - a[0]) / l) * w * off]; });
      if (seg.length > 4) line(g, seg.filter((_, i) => i % 8 === 0), j % 3 === 2 ? 'rgba(246,212,150,0.45)' : 'rgba(214,240,232,0.5)', 1.3);
    }
  }
}

/** Sea, coast and biome colours, pixel by pixel, painted at picture size. */
export function ground(ox = 0, oy = 0): HTMLCanvasElement {
  const GW = W + 2 * ox, GH = H + 2 * oy, c = document.createElement('canvas'); c.width = GW; c.height = GH;
  const g = c.getContext('2d')!, img = g.createImageData(GW, GH), d = img.data;
  const bio = BIOMES.map((b) => ({ ...b, ca: hex(b.a), cb: hex(b.b) }));
  const mix = (o: number[], k: number[], t: number) => { o[0]! += 0; for (let i = 0; i < 3; i++) o[i] = o[i]! + (k[i]! - o[i]!) * t; };
  const shallow = hex('#8fc4b4'), mid = hex('#4f9aa0'), deep = hex('#33667e'), beach = hex('#e6c890'), snowshore = hex('#bccada'), cliff = hex('#a8764c');
  const weights = new Array<number>(bio.length), edge: number[] = [];
  const rf = riverField(ox, oy), rwater = hex('#4f929c'), rdeep = hex('#397684'), rbank = hex('#8a7448');
  for (let y = -oy; y < H + oy; y++) for (let x = -ox; x < W + ox; x++) {
    const at = (y + oy) * GW + x + ox;
    // the coast wanders, but not along the stone quay, and less along the forest shore
    const calm = 1 - 0.95 * smooth(262, 290, x) * smooth(580, 548, x) * smooth(815, 845, y) - 0.6 * smooth(1220, 1300, x) * smooth(1860, 1800, x) * smooth(960, 1010, y);
    const wx = x + calm * ((fbm(x / 70, y / 70) - 0.5) * 52 + (vnoise(x / 13, y / 13) - 0.5) * 8), wy = y + calm * ((fbm(x / 70 + 31, y / 70) - 0.5) * 46 + (vnoise(x / 13 + 5, y / 13) - 0.5) * 8);
    let s = sdPoly(wx, wy, COAST);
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
    // ground that no land claims is olive meadow, never lime
    if (sum < 0.12) { const t2 = 1 - sum / 0.12, dry = smooth(1215, 1310, x + (fbm(x / 40, y / 40) - 0.5) * 120) * smooth(745, 690, y + (fbm(x / 40 + 4, y / 40) - 0.5) * 80), fill = [166 + 66 * dry, 156 + 36 * dry, 84 + 40 * dry]; if (sum < 1e-9) { col[0] = fill[0]!; col[1] = fill[1]!; col[2] = fill[2]!; } else mix(col, fill, t2); }
    if (s > 0) {
      const share = weights[0]! / (sum + 0.02), edgeN = share + (fbm(x / 26, y / 20) - 0.5) * 0.62;
      if (share > 0.06 && share < 0.94) {
        const snow = smooth(0.47, 0.5, edgeN);
        if (snow > 0) mix(col, [240 - 8 * t, 241 - 6 * t, 244 - 2 * t], snow);
        if (edgeN > 0.47 && edgeN < 0.56) mix(col, [188, 202, 228], 0.75 * smooth(0.56, 0.49, edgeN) * snow);
        if (edgeN < 0.49) { mix(col, [134, 140, 92], smooth(0.2, 0.42, share) * (1 - snow)); if (edgeN > 0.4) mix(col, [92, 88, 92], 0.34 * smooth(0.4, 0.47, edgeN)); }
      }
      const frosty = weights[0]! / (sum || 1);
      if (s < 17) mix(col, frosty > 0.5 ? snowshore : beach, smooth(17, 9, s));
      if (s < 3.2) mix(col, cliff, frosty > 0.5 ? 0.45 : 0.75);
      // pigment pooled along the coast and soft mottling
      const m = (fbm(x / 28, y / 28) - 0.5) * 20 + (vnoise(x / 7, y / 7) - 0.5) * 7;
      for (let k = 0; k < 3; k++) col[k]! += m * (frosty > 0.5 ? 0.35 : 1) + 7 * smooth(10, 60, s) * (fbm(x / 150, y / 150) - 0.45) * 3;
    } else {
      const o = -s;
      col[0] = shallow[0]; col[1] = shallow[1]; col[2] = shallow[2];
      const reach = o + (fbm(x / 46, y / 34) - 0.5) * 22;
      mix(col, [134, 200, 184], smooth(12, 3, reach)); mix(col, mid, smooth(9, 30, reach)); mix(col, deep, smooth(40, 110, reach + (fbm(x / 120, y / 90) - 0.5) * 60)); mix(col, [34, 74, 108], smooth(110, 230, reach));
      if (o > 24 && o < 56) mix(col, [62, 122, 118], 0.4 * smooth(0.66, 0.76, fbm(x / 17 + 9, y / 11)));
      const m = (fbm(x / 70, y / 50) - 0.5) * 14;
      for (let k = 0; k < 3; k++) col[k]! += m;
      const white = [252, 254, 248], near = smooth(2, 12, rf[at]!);
      mix(col, white, 0.95 * smooth(0, 0.8, o) * smooth(5, 4, o) * near);
      mix(col, white, 0.62 * smooth(12, 13, o) * smooth(15.6, 14.4, o) * smooth(0.3, 0.45, vnoise(x / 30, y / 30)) * near);
    }
    const rd = rf[at]!;
    if (s > 0 && rd < 6) {
      const sea = smooth(36, 0, s), wc = [0, 1, 2].map((k) => rwater[k]! + (rdeep[k]! - rwater[k]!) * smooth(0, -12, rd));
      mix(wc, mid, sea * 0.3); mix(wc, shallow, sea * 0.7);
      if (rd < 0) { mix(col, wc, smooth(0.6, -0.8, rd)); if (rd > -2.4) mix(col, [222, 238, 220], 0.45); }
      else mix(col, rbank, 0.75 * smooth(6, 0, rd) * (1 - sea));
    }
    if (Math.abs(s) < 1.5) edge.push(at);
    const grain = (hash(x, y) - 0.5) * 7 + (vnoise(x / 2.6, y / 2.6) - 0.5) * 7;
    const p = at * 4;
    d[p] = col[0]! + grain; d[p + 1] = col[1]! + grain; d[p + 2] = col[2]! + grain; d[p + 3] = 255;
  }
  // soften the coast, which is decided pixel by pixel above
  for (let pass = 0; pass < 1; pass++) {
    const src = d.slice();
    for (const q of edge) { if (q < GW || q >= GW * (GH - 1)) continue; for (let c = 0; c < 3; c++) { let v = 0; for (const o of [-GW - 1, -GW, -GW + 1, -1, 0, 1, GW - 1, GW, GW + 1]) v += src[(q + o) * 4 + c]!; d[q * 4 + c] = v / 9; } }
  }
  g.putImageData(img, 0, 0);
  // gouache body: soft round mottling and dry stipple, with no direction, so nothing reads as rain
  for (let i = 0; i < (ox || oy ? 18000 : 9000); i++) {
    const own = i < 9000, x = Math.floor(own ? hash(i, 201) * W : hash(i, 201) * GW - ox), y = Math.floor(own ? hash(202, i) * H : hash(202, i) * GH - oy), p = ((y + oy) * GW + x + ox) * 4;
    if (!own && x >= 0 && x < W && y >= 0 && y < H) continue;
    const sea = d[p + 2]! > d[p]! + 20, big = own ? i < 3000 : i % 3 === 0;
    const k = (hash(i, 203) - 0.5) * (sea ? 10 : 34), warm = sea ? 0 : (hash(i, 204) - 0.5) * 18, r = big ? 9 + hash(i, 205) * 20 : 1.5 + hash(i, 205) * 3.5;
    const col = `${d[p]! + k + warm},${d[p + 1]! + k},${d[p + 2]! + k - warm}`;
    if (big) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgba(${col},0.45)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; }
    else g.fillStyle = `rgba(${col},0.55)`;
    g.beginPath(); g.ellipse(x + ox, y + oy, r, r * (big ? 0.6 : 0.7), 0, 0, 7); g.fill();
  }
  return c;
}
/** Signed distance to the coast without noise (for placing small details). */
export const land = (x: number, y: number) => sdPoly(x, y, COAST);

// ---------------------------------------------------------------- the sky band: aurora, day, night
export function sky(g: G, ox = 0, oy = 0): void {
  const top = document.createElement('canvas'); top.width = W + 2 * ox; top.height = 340 + oy;
  const s = top.getContext('2d')!; s.translate(ox, oy);
  const all = () => s.fillRect(-ox, -oy, W + 2 * ox, 340 + oy);
  const hz = s.createLinearGradient(0, 0, W, 0);
  for (const [t, c] of [[0, '#1f3a5e'], [0.14, '#365f88'], [0.33, '#8cc4e2'], [0.5, '#a8d8ee'], [0.62, '#a9bfe0'], [0.71, '#8b86bc'], [0.79, '#4b4a86'], [0.92, '#1b1d45'], [1, '#121433']] as const) hz.addColorStop(t, c);
  s.fillStyle = hz;
  // the seams between night, day and night lean over and wander, row by row
  for (let y = -oy; y < 340; y += 2) { const dx = (110 - y) * 0.85 + (vnoise(y / 46, 3) - 0.5) * 120 + (vnoise(y / 13, 9) - 0.5) * 30; s.save(); s.translate(dx, 0); s.fillRect(-ox - dx, y, W + 2 * ox, 2.5); s.restore(); }
  const low = s.createLinearGradient(0, 60, 0, 300);
  low.addColorStop(0, 'rgba(255,236,210,0)'); low.addColorStop(1, 'rgba(255,232,205,0.55)');
  s.fillStyle = low; all();
  // aurora: soft ribbons with a few gentle rays
  s.save(); s.globalCompositeOperation = 'screen';
  const bands: [number, string, number, number, number][] = [[52, '#5dffb0', 0.55, 0, 46], [92, '#63d8ff', 0.34, 2, 30], [30, '#b58cff', 0.34, 4, 30]];
  if (oy) bands.push([-62, '#5dffb0', 0.36, 1.4, 56], [-118, '#b58cff', 0.3, 3.1, 40]);
  for (const [y0, col, a, ph, th] of bands)
    for (let x = -10 - ox; x < 660; x += 1) {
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
  if (ox || oy) for (let i = 0; i < 520; i++) {
    const x = hash(i, 401) * (W + 2 * ox) - ox, y = hash(402, i) * (240 + oy) - oy;
    if ((x >= 0 && x < W && y >= 0) || (x > 560 && x < 1260)) continue;
    const r = 0.5 + hash(i, 403) * 0.9; ellipse(s, x, y, r, r, rgba('#fff6e0', 0.35 + hash(i, 404) * 0.6));
    if (i % 31 === 0) { line(s, [[x - 5, y], [x + 5, y]], 'rgba(255,246,224,0.7)', 0.8); line(s, [[x, y - 5], [x, y + 5]], 'rgba(255,246,224,0.7)', 0.8); }
  }
  // violet mist and torn cloud lie along both seams
  const mist = (x: number, y: number, rx: number, ry: number, c: string, a: number) => { s.save(); s.translate(x, y); s.rotate(-0.55); s.scale(1, ry / rx); glow(s, 0, 0, rx, c, a); s.restore(); };
  for (let i = 0; i < 16; i++) { const y = -oy + 20 + i * (oy + 230) / 16, x = 1430 + (110 - y) * 0.85; mist(x + (hash(i, 61) - 0.5) * 170, y, 90 + hash(61, i) * 90, 22 + hash(i, 62) * 18, ['#b08ac4', '#8a78b8', '#d8a8c0'][i % 3]!, 0.42);
    mist(520 + (110 - y) * 0.85 + (hash(i, 63) - 0.5) * 190, y, 80 + hash(63, i) * 80, 18 + hash(i, 64) * 16, i % 2 ? '#7aa8c8' : '#5a86a8', 0.34); }
  if (oy) { wash(s, 1600, -90, 260, 70, '#8a5aa8', 0.22, 14); wash(s, 2040, 60, 150, 90, '#4a5ac0', 0.25, 18); }
  wash(s, 1470, 70, 170, 60, '#a45fb0', 0.3, 4); wash(s, 1820, 230, 150, 70, '#5a6ad0', 0.28, 8);
  // fade into the land below
  s.globalCompositeOperation = 'destination-in';
  const fade = s.createLinearGradient(0, 225, 0, 318); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = fade; all();
  g.drawImage(top, -ox, -oy);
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
  g.save(); g.beginPath(); [peak, ...L, [x - w / 2, base], [x + w / 2, base], ...R.slice().reverse()].forEach((p, i) => (i ? g.lineTo(p[0]!, p[1]!) : g.moveTo(p[0]!, p[1]!))); g.clip();
  // ridges running down from the peak, gullies between them, ice tongues below the cap and scree at the foot
  for (let i = 0; i < 6; i++) {
    const d = i % 2 ? 1 : -1, u = 0.1 + Math.floor(i / 2) * 0.13 + hash(s, i + 20) * 0.05, a: P = [px + d * w * u * 0.35, base - h * (0.72 - u * 0.7)], b: P = [px + d * w * u, base - h * 0.3], c: P = [px + d * w * u * 1.35, base - h * 0.02];
    poly(g, [a, [b[0] + w * 0.06, b[1] + h * 0.04], [c[0] + w * 0.07, c[1]], [c[0], c[1]], b], rgba('#474a6c', d > 0 ? 0.3 : 0.2));
    line(g, [a, b, c], 'rgba(240,238,248,0.55)', 1.4);
  }
  if (o.snow !== false) for (const [dx, t, len] of [[-0.13, 0.55, 0.2], [-0.035, 0.52, 0.27], [0.08, 0.53, 0.22], [0.17, 0.5, 0.14]] as const) poly(g, [[px + w * dx - w * 0.025, base - h * (t + 0.05)], [px + w * dx + w * 0.02, base - h * (t + 0.04)], [px + w * dx + w * 0.004, base - h * (t - len)]], dx < 0 ? '#eef4fd' : '#bccfea');
  for (let i = 0; i < w * 0.5; i++) { const u = x + (hash(i, s + 31) - 0.5) * w * 0.8, v = base - hash(s + 31, i) ** 2 * h * 0.34; ellipse(g, u, v, 1 + hash(i, 3) * 1.8, 0.8 + hash(3, i), i % 3 ? 'rgba(80,82,112,0.45)' : 'rgba(236,236,244,0.55)'); }
  g.restore();
  line(g, spine.slice(0, 4), rgba('#4a4a68', 0.5), 1.1);
  for (let i = 0; i < 6; i++) { const t = 0.35 + hash(s, i) * 0.5, dx = (i % 2 ? 1 : -1) * w * 0.09 * (1 + hash(i, s)); line(g, [[px + dx, base - h * (1 - t)], [px + dx * 1.7, base - h * (1 - t) + h * 0.14]], rgba('#4a4a68', 0.3), 1); }
  g.beginPath(); g.moveTo(...L[6]!); for (let i = 5; i >= 0; i--) g.lineTo(...L[i]!); g.lineTo(...peak); R.forEach((p) => g.lineTo(...p)); 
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
  shape(g, pts, color);
  ellipse(g, x - r * 0.22, y - r * 0.24, r * 0.5, r * 0.22, 'rgba(255,255,255,0.4)', -0.3);
}
export function spline(pts: P[], steps = 16): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!;
    for (let j = 0; j < steps; j++) {
      const t = j / steps, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
/** A meandering river: a filled ribbon that widens from a thin spring to a flared mouth, with grassy and sandy banks, a deep channel and reflections. */
export function river(g: G, pts: P[], w0: number, w1: number, water = '#5c9ea4', bank = '#c9ae72'): void {
  const d = spline(pts), n = d.length;
  const nrm = (i: number): P => { const a = d[Math.max(0, i - 1)]!, b = d[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const mid: P[] = d.map((p, i) => { const q = nrm(i), m = (vnoise(i / 11, w1) - 0.5) * 26 * Math.sin((i / n) * Math.PI); return [p[0] + q[0] * m, p[1] + q[1] * m]; });
  const ribbon = (extra: number, color: string, off = 0, k = 1) => {
    const side = (s: number) => mid.map((p, i): P => { const t = i / (n - 1), q = nrm(i), w = (w0 + (w1 - w0) * Math.pow(t, 1.3) + w1 * 0.9 * Math.pow(t, 9)) / 2 * k * (0.82 + vnoise(i / 7, s + w0) * 0.36) + extra * Math.min(1, t * 2.2) * (0.5 + vnoise(i / 9, s * 3 + 4)) * (1 - smooth(0.9, 1, t)); return [p[0] + q[0] * w * s + off, p[1] + q[1] * w * s + off * 0.5]; });
    poly(g, [...side(1), ...side(-1).reverse()], color);
  };
  ribbon(8, rgba('#6f7a3c', 0.55)); ribbon(4, bank); ribbon(1.2, '#6a6448'); ribbon(0, water); ribbon(0, '#3f7a8c', 1.5, 0.5); ribbon(0, rgba('#2f627c', 0.55), 2, 0.24);
  for (let i = 8; i < n - 4; i += 5) {
    const t = i / n, w = (w0 + (w1 - w0) * t) / 2, x = mid[i]![0] + (hash(i, w0) - 0.5) * w * 1.1, y = mid[i]![1], l = 2 + w * 0.3 * hash(w0, i);
    line(g, [[x - l, y], [x + l, y]], i % 3 ? 'rgba(225,244,232,0.6)' : 'rgba(246,206,140,0.55)', 1.2);
  }
  for (let i = 12; i < n - 10; i += 17) { const q = nrm(i), w = (w0 + (w1 - w0) * (i / n)) / 2 + 5, s = hash(i, 9) > 0.5 ? 1 : -1; tuft(g, mid[i]![0] + q[0] * w * s, mid[i]![1] + q[1] * w * s, '#5f6c30'); }
}
/** A trodden lane that thins away to nothing at both ends. */
export function path(g: G, pts: P[], w = 5, color = '#d9ba80'): void {
  const d = spline(pts, 20), n = d.length, len = d.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - d[i - 1]![0], p[1] - d[i - 1]![1]) : 0), 0);
  const ribbon = (k: number, c: string) => {
    const side = (s: number) => d.map((p, i): P => { const a = d[Math.max(0, i - 1)]!, b = d[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = (Math.min(i, n - 1 - i) / n) * len, t = (w * k / 2) * (0.15 + 0.85 * smooth(0, 26, e)) * (0.86 + vnoise(i / 9, s * 5) * 0.28); return [p[0] - ((b[1] - a[1]) / l) * t * s, p[1] + ((b[0] - a[0]) / l) * t * s]; });
    poly(g, [...side(1), ...side(-1).reverse()], c);
  };
  ribbon(1.55, rgba('#7a5a30', 0.2)); ribbon(1, color); ribbon(0.36, 'rgba(255,240,200,0.3)');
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
  for (let i = 0; i < 6; i++) { const t = i / 5 - 0.5, r = w * (0.09 + hash(i, s) * 0.06); q.beginPath(); q.arc(cx + t * w * 0.8, cy - r * 0.2 + hash(s, i + 2) * w * 0.04, r, Math.PI * 1.05, Math.PI * 1.85); q.strokeStyle = 'rgba(150,180,220,0.28)'; q.lineWidth = 1.6; q.stroke(); }
  q.restore();
  g.globalAlpha = a; g.drawImage(c, x - cx, y - cy, w * 1.4, w * 0.9); g.globalAlpha = 1;
}

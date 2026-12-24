// The portrait land, sea and sky (1080x2160): the same paint as ../landscape/paint.ts, with its own coast, rivers and lands.
import { type G, type P, hash, vnoise, fbm, clamp, smooth, hex, rgba, spline, ellipse, line, wash, curve } from '../landscape/paint';

export const W = 1080, H = 2160;
/** The picture is the 1080 core with 270 px of painted bleed at each side. */
export const BL = 270, FW = W + BL * 2;
export const COAST: P[] = [
  [-130, 540], [-80, 515], [60, 505], [190, 525], [330, 500], [450, 545], [515, 640], [490, 740], [520, 830], [600, 880], [720, 885], [850, 860], [960, 875], [1035, 920], [1100, 1010], [1062, 1095], [992, 1160], [1040, 1215], [1092, 1310], [1048, 1375], [1052, 1445],
  [960, 1470], [830, 1455], [720, 1472], [600, 1462], [500, 1452], [430, 1468], [385, 1462], [330, 1462], [270, 1478], [190, 1482], [115, 1468], [64, 1494], [18, 1484], [2, 1390], [30, 1270], [92, 1190], [20, 1110], [-48, 1005], [-2, 915], [8, 840], [-8, 814], [20, 790], [2, 766], [30, 752], [24, 738], [46, 730], [84, 722], [84, 700], [30, 690], [-55, 670], [-150, 656], [-185, 625],
];
/** The coast and rivers that the scattered trees were first placed by: kept so that no tree moves when the shore is repaired. */
export const COAST0: P[] = [...COAST.slice(0, COAST.findIndex((p) => p[0] === 8 && p[1] === 840)), [8, 840], [18, 764], [-62, 772], [-146, 746], [-185, 625]];
const RIVERS0: [P[], number, number][] = [
  [[[236, 548], [228, 596], [234, 648], [330, 690], [230, 705], [110, 690], [20, 712], [-75, 706], [-142, 700]], 4, 50],
  [[[470, 660], [430, 750], [480, 850], [535, 955], [470, 1040], [428, 1100], [384, 1170], [394, 1260], [376, 1340], [412, 1405], [422, 1500]], 4, 30],
];
export const ISLETS: [number, number, number][] = [[-185, 1060, 34], [-110, 1385, 24], [-215, 900, 14], [1225, 1130, 40], [1190, 690, 20], [1265, 1405, 24], [1160, 1215, 12]];
export const RIVERS: [P[], number, number, number?][] = [
  [[[236, 548], [228, 596], [234, 648], [284, 668], [310, 690], [282, 708], [200, 707], [120, 698], [66, 710], [20, 712]], 4, 46, 0.3],
  [[[450, 750], [444, 778], [458, 812], [480, 850], [535, 955], [470, 1040], [428, 1100], [384, 1170], [394, 1260], [376, 1340], [412, 1405], [422, 1500]], 4, 30],
];
export const sd = (x: number, y: number, p: P[] = COAST) => {
  let odd = false, d = 1e9;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j]!, [bx, by] = p[i]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), ex = x - ax - dx * t, ey = y - ay - dy * t, q = ex * ex + ey * ey;
    if (q < d) d = q;
  }
  return odd ? Math.sqrt(d) : -Math.sqrt(d);
};
const BIOMES = [
  [180, 640, 360, 190, '#f1f1f4', '#d6dde9'], // frost
  [250, 965, 310, 175, '#8f9f68', '#75895c'], // lantern
  [855, 990, 320, 150, '#eecb88', '#e2b06c'], // oasis
  [605, 1265, 265, 175, '#b4ac50', '#8e9640'], // hearth
  [200, 1345, 260, 165, '#aaa862', '#919a56'], // bay
  [945, 1310, 230, 195, '#4f6b40', '#3d5836'], // wild
] as const;

let field: Float32Array | null = null, field0: Float32Array | null = null;
const riverField = () => (field ??= makeField(RIVERS));
function makeField(rivers: [P[], number, number, number?][]): Float32Array {
  const field = new Float32Array(FW * H).fill(99);
  for (const [pts, w0, w1, flare = 1.1] of rivers) {
    const d = spline(pts, 40);
    d.forEach(([px, py], i) => {
      const t = i / (d.length - 1), r = (w0 + (w1 - w0) * t + w1 * flare * Math.pow(t, 10)) / 2 * (0.86 + vnoise(i / 26, w1) * 0.28), R = Math.ceil(r + 16);
      for (let y = Math.max(0, Math.floor(py - R)); y < Math.min(H, py + R); y++) for (let x = Math.max(-BL, Math.floor(px - R)); x < Math.min(W + BL, px + R); x++) {
        const q = Math.hypot(x - px, y - py) - r, k = y * FW + x + BL;
        if (q < field[k]!) field[k] = q;
      }
    });
  }
  return field;
}
const at = (f: Float32Array, x: number, y: number) => f[Math.max(0, Math.min(H - 1, Math.round(y))) * FW + Math.max(0, Math.min(FW - 1, Math.round(x) + BL))]!;
export const wet = (x: number, y: number) => at(riverField(), x, y);
export const wet0 = (x: number, y: number) => at((field0 ??= makeField(RIVERS0)), x, y);
export function riverShine(g: G): void {
  for (const [pts, w0, w1] of RIVERS) {
    const d = spline(pts, 40), n = d.length;
    for (let j = 0; j < 14; j++) {
      const from = Math.floor(n * (j / 15)), len = Math.floor(n * 0.11), off = (j % 3 - 1) * 0.24;
      const seg = d.slice(from, from + len).map((p, i): P => { const a = d[Math.max(0, from + i - 3)]!, b = d[Math.min(n - 1, from + i + 3)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = w0 + (w1 - w0) * ((from + i) / n); return [p[0] - ((b[1] - a[1]) / l) * w * off, p[1] + ((b[0] - a[0]) / l) * w * off]; });
      if (seg.length > 4) line(g, seg.filter((_, i) => i % 8 === 0), j % 3 === 2 ? 'rgba(246,212,150,0.45)' : 'rgba(214,240,232,0.5)', 1.5);
    }
  }
}
export function ground(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = FW; c.height = H;
  const g = c.getContext('2d')!, img = g.createImageData(FW, H), d = img.data;
  const bio = BIOMES.map(([x, y, rx, ry, a, b]) => ({ x, y, rx, ry, ca: hex(a), cb: hex(b) }));
  const mix = (o: number[], k: number[], t: number) => { for (let i = 0; i < 3; i++) o[i] = o[i]! + (k[i]! - o[i]!) * t; };
  const shallow = hex('#8fc4b4'), mid = hex('#4f9aa0'), deep = hex('#33667e'), beach = hex('#e6c890'), snowshore = hex('#bccada'), cliff = hex('#a8764c'), far = hex('#8fb6c2');
  const weights = new Array<number>(bio.length);
  const rf = riverField(), rwater = hex('#4f929c'), rdeep = hex('#397684'), rbank = hex('#8a7448'), edge: number[] = [];
  for (let y = 0; y < H; y++) for (let x = -BL; x < W + BL; x++) {
    const at = y * FW + x + BL;
    const wx = x + (fbm(x / 70, y / 70) - 0.5) * 52 + (vnoise(x / 13, y / 13) - 0.5) * 8, wy = y + (fbm(x / 70 + 31, y / 70) - 0.5) * 46 + (vnoise(x / 13 + 5, y / 13) - 0.5) * 8;
    let s = sd(wx, wy);
    for (const [ix, iy, r] of ISLETS) s = Math.max(s, r - Math.hypot(wx - ix, (wy - iy) * 1.5));
    const col = [0, 0, 0];
    let sum = 0;
    const bx = x + (fbm(x / 55 + 3, y / 55) - 0.5) * 140, by = y + (fbm(x / 55, y / 55 + 8) - 0.5) * 110;
    for (let i = 0; i < bio.length; i++) { const b = bio[i]!, r = Math.hypot((bx - b.x) / b.rx, (by - b.y) / b.ry); weights[i] = Math.exp(-r * r * 6.5); sum += weights[i]!; }
    const t = smooth(0.32, 0.72, fbm(x / 62, y / 44));
    for (let i = 0; i < bio.length; i++) { const b = bio[i]!, w = weights[i]! / (sum || 1); for (let k = 0; k < 3; k++) col[k]! += w * (b.ca[k]! + (b.cb[k]! - b.ca[k]!) * t); }
    if (sum < 1e-6) { col[0] = 160; col[1] = 170; col[2] = 100; }
    if (s > 0) {
      const frosty = weights[0]! / (sum || 1);
      if (s < 17) mix(col, frosty > 0.5 ? snowshore : beach, smooth(17, 9, s));
      if (s < 3.2) mix(col, cliff, frosty > 0.5 ? 0.45 : 0.75);
      const m = (fbm(x / 28, y / 28) - 0.5) * 20 + (vnoise(x / 7, y / 7) - 0.5) * 7;
      for (let k = 0; k < 3; k++) col[k]! += m * (frosty > 0.5 ? 0.35 : 1) + 7 * smooth(10, 60, s) * (fbm(x / 150, y / 150) - 0.45) * 3;
    } else {
      const o = -s;
      col[0] = shallow[0]; col[1] = shallow[1]; col[2] = shallow[2];
      const reach = o + (fbm(x / 46, y / 34) - 0.5) * 22;
      mix(col, [134, 200, 184], smooth(12, 3, reach)); mix(col, mid, smooth(9, 30, reach)); mix(col, deep, smooth(40, 130, reach + (fbm(x / 120, y / 90) - 0.5) * 60) * smooth(700, 900, y));
      if (o > 24 && o < 56) mix(col, [62, 122, 118], 0.4 * smooth(0.66, 0.76, fbm(x / 17 + 9, y / 11)));
      mix(col, far, smooth(820, 560, y) * smooth(2, 30, o)); // the far sea pales towards the horizon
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
    const grain = (hash(x, y) - 0.5) * 7 + (vnoise(x / 2.6, y / 2.6) - 0.5) * 7, p = at * 4;
    d[p] = col[0]! + grain; d[p + 1] = col[1]! + grain; d[p + 2] = col[2]! + grain; d[p + 3] = 255;
  }
  for (let pass = 0; pass < 1; pass++) {
    const src = d.slice();
    for (const q of edge) { if (q < FW || q >= FW * (H - 1)) continue; for (let c = 0; c < 3; c++) { let v = 0; for (const o of [-FW - 1, -FW, -FW + 1, -1, 0, 1, FW - 1, FW, FW + 1]) v += src[(q + o) * 4 + c]!; d[q * 4 + c] = v / 9; } }
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 15000; i++) {
    const x = Math.floor(hash(i, 201) * FW), y = Math.floor(hash(202, i) * H), p = (y * FW + x) * 4;
    const sea = d[p + 2]! > d[p]! + 20, big = i < 5000;
    const k = (hash(i, 203) - 0.5) * (sea ? 10 : 34), warm = sea ? 0 : (hash(i, 204) - 0.5) * 18, r = big ? 9 + hash(i, 205) * 20 : 1.5 + hash(i, 205) * 3.5;
    const col = `${d[p]! + k + warm},${d[p + 1]! + k},${d[p + 2]! + k - warm}`;
    if (big) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},0.45)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; }
    else g.fillStyle = `rgba(${col},0.55)`;
    g.beginPath(); g.ellipse(x, y, r, r * (big ? 0.6 : 0.7), 0, 0, 7); g.fill();
  }
  return c;
}
/** Aurora on the left, a violet starry night on the right, pale day between; it melts into the far sea. */
export function sky(g: G): void {
  const HS = 660;
  const top = document.createElement('canvas'); top.width = FW; top.height = HS;
  const s = top.getContext('2d')!;
  s.translate(BL, 0);
  const hz = s.createLinearGradient(0, 260, W, 0);
  for (const [t, c] of [[0, '#1f3a5e'], [0.22, '#3d6a92'], [0.42, '#9accE6'], [0.55, '#a8cfea'], [0.7, '#6a68a4'], [0.86, '#2a2a5c'], [1, '#141636']] as const) hz.addColorStop(t, c);
  s.fillStyle = hz; s.fillRect(-BL, 0, FW, HS);
  const low = s.createLinearGradient(0, 220, 0, 590);
  low.addColorStop(0, 'rgba(255,236,210,0)'); low.addColorStop(1, 'rgba(255,228,200,0.75)');
  s.fillStyle = low; s.fillRect(-BL, 0, FW, HS);
  s.save(); s.globalCompositeOperation = 'screen';
  for (const [y0, col, a, ph, th] of [[180, '#5dffb0', 0.6, 0, 130], [280, '#63d8ff', 0.36, 2, 80], [96, '#b58cff', 0.42, 4, 80]] as const)
    for (let x = -BL; x < 640; x += 1) {
      const y = y0 + Math.sin(x / 105 + ph) * 42 + Math.sin(x / 47 + ph) * 13 - x * 0.08, h = th * (1 + vnoise(x / 34, ph) * 0.8), gr = s.createLinearGradient(0, y - h, 0, y + 20);
      const k = a * (0.7 + vnoise(x / 22, ph + 3) * 0.5) * smooth(640, 340, x);
      gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.8, rgba(col, k)); gr.addColorStop(1, rgba(col, 0));
      s.fillStyle = gr; s.fillRect(x, y - h, 1.2, h + 20);
    }
  s.restore();
  for (let i = 0; i < 800; i++) {
    const night = i % 3 === 0, x = night ? hash(i, 1) * 690 - BL : 620 + hash(i, 2) ** 0.8 * 730, y = hash(i, 5) * (night ? 330 : 430);
    ellipse(s, x, y, 0.6 + hash(i, 7), 0.6 + hash(i, 7), rgba('#fff6e0', (0.35 + hash(i, 9) * 0.6) * smooth(560, 760, night ? 760 : x)));
    if (i % 37 === 0) { line(s, [[x - 6, y], [x + 6, y]], 'rgba(255,246,224,0.7)', 1); line(s, [[x, y - 6], [x, y + 6]], 'rgba(255,246,224,0.7)', 1); }
  }
  wash(s, 690, 200, 200, 110, '#a45fb0', 0.35, 4); wash(s, 1030, 470, 150, 90, '#5a6ad0', 0.3, 8); wash(s, 960, 110, 190, 90, '#7a50a8', 0.3, 5); wash(s, 1240, 250, 200, 120, '#7a50a8', 0.28, 12); wash(s, -200, 330, 180, 70, '#2a7a8a', 0.3, 15);
  s.globalCompositeOperation = 'destination-in';
  const fade = s.createLinearGradient(0, 510, 0, 650); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = fade; s.fillRect(-BL, 0, FW, HS);
  g.drawImage(top, -BL, 0);
}
export { curve };

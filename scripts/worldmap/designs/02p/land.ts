// The portrait land, sea and sky (1080x2160): the same paint as ../02/paint.ts, with its own coast, rivers and lands.
import { type G, type P, hash, vnoise, fbm, clamp, smooth, hex, rgba, spline, ellipse, line, wash, curve } from '../02/paint';

export const W = 1080, H = 2160;
export const COAST: P[] = [
  [-80, 520], [60, 505], [190, 525], [330, 500], [450, 545], [515, 640], [490, 740], [520, 840], [600, 915], [720, 945], [850, 915], [960, 935], [1045, 985], [1062, 1100], [1040, 1230], [1066, 1360], [1040, 1445],
  [960, 1485], [830, 1463], [720, 1480], [640, 1455], [600, 1385], [535, 1360], [465, 1395], [440, 1470], [330, 1490], [190, 1460], [70, 1480], [28, 1385], [50, 1300], [24, 1180], [48, 1050], [22, 920], [44, 820], [18, 760], [-80, 750],
];
export const ISLETS: [number, number, number][] = [[570, 690, 14], [1000, 865, 11], [16, 870, 9]];
export const RIVERS: [P[], number, number][] = [
  [[[245, 508], [300, 560], [262, 625], [330, 690], [230, 705], [110, 690], [20, 715], [-60, 712]], 4, 50],
  [[[470, 660], [430, 750], [480, 850], [535, 955], [470, 1040], [505, 1105], [400, 1180], [360, 1260], [450, 1325], [528, 1340], [532, 1400]], 4, 30],
  [[[1085, 1250], [960, 1275], [900, 1340], [925, 1400], [865, 1420], [880, 1486]], 6, 30],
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
  [200, 640, 340, 190, '#f1f1f4', '#d6dde9'], // frost
  [250, 965, 310, 175, '#8f9f68', '#75895c'], // lantern
  [850, 1045, 320, 160, '#eecb88', '#e2b06c'], // oasis
  [570, 1190, 270, 160, '#b4ac50', '#8e9640'], // hearth
  [230, 1355, 300, 165, '#aaa862', '#919a56'], // bay
  [850, 1345, 300, 170, '#4f6b40', '#3d5836'], // wild
] as const;

let field: Float32Array | null = null;
function riverField(): Float32Array {
  if (field) return field;
  field = new Float32Array(W * H).fill(99);
  for (const [pts, w0, w1] of RIVERS) {
    const d = spline(pts, 40);
    d.forEach(([px, py], i) => {
      const t = i / (d.length - 1), r = (w0 + (w1 - w0) * t + w1 * 1.1 * Math.pow(t, 10)) / 2 * (0.86 + vnoise(i / 26, w1) * 0.28), R = Math.ceil(r + 16);
      for (let y = Math.max(0, Math.floor(py - R)); y < Math.min(H, py + R); y++) for (let x = Math.max(0, Math.floor(px - R)); x < Math.min(W, px + R); x++) {
        const q = Math.hypot(x - px, y - py) - r, k = y * W + x;
        if (q < field![k]!) field![k] = q;
      }
    });
  }
  return field;
}
export const wet = (x: number, y: number) => riverField()[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))]!;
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
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, img = g.createImageData(W, H), d = img.data;
  const bio = BIOMES.map(([x, y, rx, ry, a, b]) => ({ x, y, rx, ry, ca: hex(a), cb: hex(b) }));
  const mix = (o: number[], k: number[], t: number) => { for (let i = 0; i < 3; i++) o[i] = o[i]! + (k[i]! - o[i]!) * t; };
  const shallow = hex('#8fc4b4'), mid = hex('#4f9aa0'), deep = hex('#33667e'), beach = hex('#e6c890'), snowshore = hex('#bccada'), cliff = hex('#a8764c'), far = hex('#8fb6c2');
  const weights = new Array<number>(bio.length);
  const rf = riverField(), rwater = hex('#4f929c'), rdeep = hex('#397684'), rbank = hex('#8a7448'), edge: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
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
      mix(col, mid, smooth(8, 55, o)); mix(col, deep, smooth(60, 230, o + (fbm(x / 120, y / 90) - 0.5) * 90) * smooth(700, 900, y));
      mix(col, far, smooth(820, 560, y) * smooth(2, 30, o)); // the far sea pales towards the horizon
      const m = (fbm(x / 70, y / 50) - 0.5) * 14;
      for (let k = 0; k < 3; k++) col[k]! += m;
      const white = [250, 253, 246], near = smooth(2, 12, rf[y * W + x]!);
      if (o < 3.6) mix(col, white, 0.86 * near);
      else if (o > 10 && o < 12.4) mix(col, white, 0.34 * smooth(0.3, 0.6, vnoise(x / 60, y / 60)) * near);
    }
    const rd = rf[y * W + x]!;
    if (s > 0 && rd < 6) {
      const sea = smooth(36, 0, s), wc = [0, 1, 2].map((k) => rwater[k]! + (rdeep[k]! - rwater[k]!) * smooth(0, -12, rd));
      mix(wc, mid, sea * 0.3); mix(wc, shallow, sea * 0.7);
      if (rd < 0) { mix(col, wc, smooth(0.6, -0.8, rd)); if (rd > -2.4) mix(col, [222, 238, 220], 0.45); }
      else mix(col, rbank, 0.75 * smooth(6, 0, rd) * (1 - sea));
    }
    if (Math.abs(s) < 4.5) edge.push(y * W + x);
    const grain = (hash(x, y) - 0.5) * 7 + (vnoise(x / 2.6, y / 2.6) - 0.5) * 7, p = (y * W + x) * 4;
    d[p] = col[0]! + grain; d[p + 1] = col[1]! + grain; d[p + 2] = col[2]! + grain; d[p + 3] = 255;
  }
  for (let pass = 0; pass < 2; pass++) {
    const src = d.slice();
    for (const q of edge) { if (q < W || q >= W * (H - 1)) continue; for (let c = 0; c < 3; c++) { let v = 0; for (const o of [-W - 1, -W, -W + 1, -1, 0, 1, W - 1, W, W + 1]) v += src[(q + o) * 4 + c]!; d[q * 4 + c] = v / 9; } }
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 10000; i++) {
    const x = Math.floor(hash(i, 201) * W), y = Math.floor(hash(202, i) * H), p = (y * W + x) * 4;
    const sea = d[p + 2]! > d[p]! + 20, big = i < 3300;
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
  const top = document.createElement('canvas'); top.width = W; top.height = HS;
  const s = top.getContext('2d')!;
  const hz = s.createLinearGradient(0, 260, W, 0);
  for (const [t, c] of [[0, '#1f3a5e'], [0.22, '#3d6a92'], [0.42, '#9accE6'], [0.55, '#a8cfea'], [0.7, '#6a68a4'], [0.86, '#2a2a5c'], [1, '#141636']] as const) hz.addColorStop(t, c);
  s.fillStyle = hz; s.fillRect(0, 0, W, HS);
  const low = s.createLinearGradient(0, 220, 0, 590);
  low.addColorStop(0, 'rgba(255,236,210,0)'); low.addColorStop(1, 'rgba(255,228,200,0.75)');
  s.fillStyle = low; s.fillRect(0, 0, W, HS);
  s.save(); s.globalCompositeOperation = 'screen';
  for (const [y0, col, a, ph, th] of [[180, '#5dffb0', 0.6, 0, 130], [280, '#63d8ff', 0.36, 2, 80], [96, '#b58cff', 0.42, 4, 80]] as const)
    for (let x = -10; x < 640; x += 1) {
      const y = y0 + Math.sin(x / 105 + ph) * 42 + Math.sin(x / 47 + ph) * 13 - x * 0.08, h = th * (1 + vnoise(x / 34, ph) * 0.8), gr = s.createLinearGradient(0, y - h, 0, y + 20);
      const k = a * (0.7 + vnoise(x / 22, ph + 3) * 0.5) * smooth(640, 340, x);
      gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.8, rgba(col, k)); gr.addColorStop(1, rgba(col, 0));
      s.fillStyle = gr; s.fillRect(x, y - h, 1.2, h + 20);
    }
  s.restore();
  for (let i = 0; i < 520; i++) {
    const night = i % 3 === 0, x = night ? hash(i, 1) * 420 : 620 + hash(i, 2) ** 0.7 * 460, y = hash(i, 5) * (night ? 330 : 430);
    ellipse(s, x, y, 0.6 + hash(i, 7), 0.6 + hash(i, 7), rgba('#fff6e0', (0.35 + hash(i, 9) * 0.6) * smooth(560, 760, night ? 760 : x)));
    if (i % 37 === 0) { line(s, [[x - 6, y], [x + 6, y]], 'rgba(255,246,224,0.7)', 1); line(s, [[x, y - 6], [x, y + 6]], 'rgba(255,246,224,0.7)', 1); }
  }
  wash(s, 690, 200, 200, 110, '#a45fb0', 0.35, 4); wash(s, 1030, 470, 150, 90, '#5a6ad0', 0.3, 8); wash(s, 960, 110, 190, 90, '#7a50a8', 0.3, 5);
  s.globalCompositeOperation = 'destination-in';
  const fade = s.createLinearGradient(0, 510, 0, 650); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = fade; s.fillRect(0, 0, W, HS);
  g.drawImage(top, 0, 0);
}
export { curve };

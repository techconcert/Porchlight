// A mountain range shared by both pictures: one body with two broad summits, a saddle, a leaning crag,
// a paler range behind, snow that follows the gullies, a glacier tongue and spruce on the foothills.
import { type G, type P, hash, vnoise, shape, poly, line, blobPts, smooth } from './paint';
import { tree } from './flat';

// crest as [u 0..1 along the range, height 0..1]
const MAIN: P[] = [[0, 0.03], [0.05, 0.16], [0.1, 0.34], [0.135, 0.33], [0.19, 0.6], [0.235, 0.79], [0.265, 0.8], [0.3, 0.68], [0.345, 0.66], [0.4, 0.48], [0.46, 0.43], [0.5, 0.56], [0.555, 0.74], [0.615, 1], [0.645, 0.95], [0.675, 0.96], [0.71, 0.73], [0.75, 0.66], [0.775, 0.7], [0.815, 0.82], [0.828, 0.7], [0.85, 0.47], [0.9, 0.36], [0.945, 0.2], [1, 0.03]];
const BACK: P[] = [[0, 0.1], [0.07, 0.42], [0.12, 0.5], [0.17, 0.44], [0.3, 0.55], [0.38, 0.79], [0.43, 0.7], [0.5, 0.75], [0.58, 0.52], [0.72, 0.62], [0.76, 0.9], [0.8, 0.77], [0.9, 0.62], [0.95, 0.42], [1, 0.12]];
// summits of MAIN: index of the summit and of the low point that ends its shaded side
const SUMMITS: [number, number, number][] = [[6, 10, 0], [13, 17, 10], [19, 22, 17]];

export function range(g: G, x0: number, x1: number, base: number, h: number, s = 1, o: { night?: boolean; foot?: boolean } = {}): void {
  const w = x1 - x0, n = o.night;
  const C = n ? { back: '#59598a', backSnow: '#8d8fbe', rock: '#54547e', shade: '#38375e', snow: '#c4c8ea', snowShade: '#8288bc', foot: '#35365a', field: '#9a9ecc' }
    : { back: '#a9bdd6', backSnow: '#dde9f6', rock: '#8c92ac', shade: '#616686', snow: '#fbfdff', snowShade: '#b9cae8', foot: '#6d7590', field: '#eef2f9' };
  const at = ([u, v]: P): P => [x0 + u * w, base - v * h];
  /** the crest with small breaks in every span */
  const rough = (pts: P[], seed: number, amp: number): { p: P[]; idx: number[] } => {
    const p: P[] = [], idx: number[] = [];
    pts.forEach((a, i) => {
      idx.push(p.length); const A = at(a); p.push(A);
      const b = pts[i + 1]; if (!b) return;
      const B = at(b);
      for (let j = 1; j < 5; j++) { const t = j / 5; p.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + (hash(seed + i, j) - 0.5) * h * amp]); }
    });
    return { p, idx };
  };
  const body = (crest: P[]) => [...crest, [x1, base + 6] as P, ...Array.from({ length: 9 }, (_, i): P => [x1 - (w * (i + 0.5)) / 9, base + 4 + vnoise(i * 1.7, s) * 9]), [x0, base + 6] as P];
  const path = (pts: P[]) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };

  // the far range, paler
  const back = rough(BACK, s + 40, 0.06).p;
  poly(g, body(back), C.back);
  g.save(); path(body(back)); g.clip();
  poly(g, [...back, ...back.slice().reverse().map(([u, v], i): P => [u, v + h * (0.07 + (i % 7 === 3 ? 0.16 : i % 3 === 0 ? 0.08 : 0) + vnoise(u / 23, s) * 0.08)])], C.backSnow);
  g.restore();

  const { p: crest, idx } = rough(MAIN, s, 0.05), outline = body(crest);
  poly(g, outline, C.rock);
  g.save(); path(outline); g.clip();
  // snow along the whole crest, its lower edge running down the gullies; more of it on the lit left flanks
  const lower: P[] = crest.map(([u, v], i): P => {
    const high = smooth(0.1, 0.75, (base - v) / h), lit = i > 0 && crest[i - 1]![1] >= v ? 1.35 : 0.9;
    const tooth = i % 6 === 2 ? 1.9 : i % 6 === 5 ? 1.45 : i % 2 ? 0.75 : 1.05;
    return [u - (tooth > 1.3 ? h * 0.07 : 0), v + h * (0.03 + high * 0.25 * tooth * lit) + (hash(i, s) - 0.5) * h * 0.04];
  });
  poly(g, [...crest, ...lower.slice().reverse()], C.snow);
  // the shaded side of each summit: from the top along the crest to the next low point, and back up a wandering spur
  SUMMITS.forEach(([top, low], k) => {
    const a = idx[top]!, b = idx[low]!, T = crest[a]!, B = crest[b]!;
    const spur: P[] = [[T[0] + w * 0.012, T[1] + h * 0.17], [T[0] - w * 0.004, T[1] + h * 0.33], [T[0] + w * 0.03, T[1] + h * 0.5], [T[0] + w * 0.018, base - h * 0.14], [T[0] + w * 0.05, base + 8]];
    const face: P[] = [...crest.slice(a, b + 1), [B[0] + w * 0.02, base + 8], ...spur.slice().reverse()];
    poly(g, face, C.shade);
    g.save(); path(face); g.clip();
    const sl = lower.slice(a, b + 1).map(([u, v], i): P => [u, v - (i % 3 === 0 ? h * 0.08 : 0)]);
    poly(g, [...crest.slice(a, b + 1), ...sl.slice().reverse()], C.snowShade);
    for (let i = 0; i < 4; i++) { const p = crest[a + 2 + i * 3]; if (p) line(g, [[p[0], p[1] + h * 0.2], [p[0] + w * 0.015, p[1] + h * 0.36], [p[0] + w * 0.035, p[1] + h * 0.52]], C.snowShade, 1.6 + (i % 2)); }
    g.restore();
    line(g, [T, ...spur.slice(0, 4)], n ? 'rgba(190,190,235,0.45)' : 'rgba(244,246,255,0.65)', 1.3);
    // snow filled gullies and rock ribs on the lit side
    for (let i = 0; i < 4; i++) {
      const j = a - 2 - i * 3, p = crest[j]; if (!p || j < 0) continue;
      const len = h * (0.22 + hash(k, i + s) * 0.22), y0 = p[1] + h * 0.16;
      poly(g, [[p[0] - 3, y0], [p[0] + 3, y0 + 2], [p[0] - w * 0.022, y0 + len]], C.snow);
      line(g, [[p[0] + 8, y0 - 4], [p[0] + 2, y0 + len * 0.6], [p[0] - w * 0.012, y0 + len * 1.25]], n ? 'rgba(46,44,84,0.6)' : 'rgba(78,82,112,0.55)', 1.5);
    }
  });
  // a glacier winds down from the saddle
  const S = crest[idx[10]!]!;
  const tongue: P[] = [[S[0] - w * 0.028, S[1] + 2], [S[0] + w * 0.02, S[1] + 4], [S[0] + w * 0.012, S[1] + h * 0.12], [S[0] + w * 0.036, S[1] + h * 0.24], [S[0] + w * 0.022, base - h * 0.04], [S[0] - w * 0.02, base - h * 0.02], [S[0] - w * 0.008, S[1] + h * 0.22], [S[0] - w * 0.03, S[1] + h * 0.1]];
  if (!n) shape(g, tongue, C.snow);
  for (let i = 1; !n && i < 6; i++) { const y = S[1] + (base - S[1]) * (i / 6.5), u = S[0] + w * (i > 2 ? 0.01 : -0.002); line(g, [[u - w * 0.012, y - 1], [u, y + 2.5], [u + w * 0.012, y]], C.snowShade, 1.2); }
  // snowfields and dark rock at the foot
  for (let i = 0; i < 26; i++) { const u = x0 + w * (0.06 + hash(i, s + 3) * 0.88), v = base - h * (0.015 + hash(s + 3, i) * 0.13); shape(g, blobPts(u, v, 9 + hash(i, 5) * 22, 2.5 + hash(5, i) * 4, i + s, 0.6, 11), i % 3 ? C.field : C.foot); }
  g.restore();
  line(g, crest.slice(idx[1]!, idx[13]! + 1), n ? 'rgba(200,200,245,0.4)' : 'rgba(255,246,232,0.8)', 1.2);
  if (o.foot === false) return;
  // low ridges in front, snow on their backs, spruce standing on them
  [[0.02, 0.3, 0.17], [0.24, 0.55, 0.12], [0.5, 0.74, 0.19], [0.71, 0.98, 0.14]].forEach(([u0, u1, hh], k) => {
    const a = x0 + u0! * w, b = x0 + u1! * w, H = h * hh!;
    const top: P[] = Array.from({ length: 11 }, (_, i): P => [a + ((b - a) * i) / 10, base + 7 - Math.pow(Math.sin((i / 10) * Math.PI), 0.8) * H * (0.75 + vnoise(i * 0.9, k + s) * 0.5)]);
    const low: P[] = [[b - (b - a) * 0.25, base + 11], [a + (b - a) * 0.45, base + 8], [a + (b - a) * 0.2, base + 12]];
    shape(g, [...top, ...low], C.foot);
    poly(g, [...top.slice(1, 8), ...top.slice(1, 8).reverse().map(([x, y], i): P => [x + 3, y + H * (0.18 + (i % 2) * 0.22)])], C.field);
    line(g, [...low].reverse().map(([x, y]): P => [x, y - 1]), C.field, 4);
    for (let i = 0; i < 13; i++) {
      const t = 0.08 + hash(i, k + s) * 0.84, x = a + (b - a) * t, y = base + 8 - Math.sin(t * Math.PI) * H * hash(k + s, i) * 0.75;
      tree(g, x, y, h * (0.075 + hash(i, i + k) * 0.07), 'fir', i + k * 3, 'deep');
    }
  });
  // drifts break the line where the foot meets the ground
  for (let i = 0; i < 34; i++) { const x = x0 + w * (0.05 + hash(i, s + 61) * 0.9); shape(g, blobPts(x, base + 8 + hash(s + 61, i) * 7, 8 + hash(i, 8) * 20, 2.5 + hash(8, i) * 3.5, i, 0.7, 11), C.field); }
}

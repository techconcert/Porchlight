// Leafy trees and shrubs shared by the worlds (docs/visual-guide.md 8): one lumpy crown with leaf tufts on its outline, warm light top, cool dark underside, on a flared trunk that forks into it.
// The three detail levels draw the same shape with fewer segments. Vertices of foliage carry `aLeaf` for the leaf shader (render/foliage.ts). Local units: a tree is about 1.5 tall.
import { Builder, V, RGB, col, mulc, mixc, rnd, circleSec, sweep, smooth, clamp, norm, cross, add, mul } from './geo';

/** Underside, middle and top of a crown. */
export type Tones = readonly [RGB, RGB, RGB];
export const tones = (under: number, mid: number, top: number): Tones => [col(under), col(mid), col(top)];

/** Evenly spread directions, jittered by the seed. */
function dirs(n: number, seed: number): V[] {
  return Array.from({ length: n }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / n, h = Math.sqrt(1 - y * y), a = k * 2.39996 + seed * 1.9 + (rnd(seed, k) - 0.5) * 0.7;
    return [h * Math.cos(a), y, h * Math.sin(a)] as V;
  });
}

export interface CrownOpts { seed: number; lod: number; tones: Tones; /** Number of bumps (default 11). */ lobes?: number; /** Height of the bumps (default 0.3 of the radius). */ bump?: number; /** Leaf tufts on the outline at full detail (default 70). */ tufts?: number; /** Flecks (blossom, fruit) over the outline, in this colour. */ fleck?: RGB }

/** One lumpy crown centred at c with radii r. */
export function crown(b: Builder, c: V, r: V, o: CrownOpts): void {
  const L = dirs(o.lobes ?? 11, o.seed), bump = o.bump ?? 0.3, [under, mid, top] = o.tones;
  const small = r[0] < 0.36, R = o.lod >= 2 ? (small ? 4 : 6) : o.lod ? (small ? 8 : 11) : small ? 12 : 17, C = o.lod >= 2 ? (small ? 7 : 10) : o.lod ? (small ? 12 : 17) : small ? 18 : 27;
  /** Radius factor in direction d, and which bump owns it. */
  const shape = (d: V): [number, number, number] => {
    let h = 0, who = 0;
    L.forEach((l, i) => { const t = (d[0] * l[0] + d[1] * l[1] + d[2] * l[2] - 0.62) / 0.38; const v = t > 0 ? Math.sqrt(t) : 0; if (v > h) { h = v; who = i; } });
    return [1 - bump * 0.62 + bump * h, who, h];
  };
  const shade = (d: V, who: number, h: number): RGB => {
    const t = clamp(0.5 + d[1] * 0.62 + (rnd(o.seed, who, 3) - 0.5) * 0.22);
    const k = t < 0.5 ? mixc(under, mid, smooth(0.05, 0.5, t)) : mixc(mid, top, smooth(0.5, 0.98, t));
    return mulc(k, 0.8 + 0.22 * h + 0.06 * rnd(o.seed + 2, who)); // creases between the bumps are darker
  };
  const info: RGB[] = [], P: V[][] = [];
  for (let i = 0; i <= R; i++) {
    const th = (i / R) * Math.PI, row: V[] = [];
    for (let j = 0; j < C; j++) {
      const ph = (j / C) * Math.PI * 2 + (i % 2) * (Math.PI / C), d: V = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], [k, who, h] = shape(d);
      row.push([c[0] + r[0] * d[0] * k, c[1] + r[1] * d[1] * k * (d[1] < 0 ? 0.82 : 1), c[2] + r[2] * d[2] * k]);
      info.push(shade(d, who, h));
    }
    P.push(row);
  }
  const was = b.leaf; b.leaf = 1;
  b.add(P, (i, j) => info[i * C + j]!, { wrapJ: true, inside: c, group: `crown${o.seed}:${c[1]}` });
  // Tufts: small pointed clumps of leaves standing out of the surface, which make the outline ragged. The same ones at every distance, fewer and larger far away.
  const full = o.tufts ?? 70, n = o.lod >= 2 ? Math.round(full * 0.16) : o.lod ? Math.round(full * 0.4) : full, size = (o.lod >= 2 ? 0.2 : o.lod ? 0.155 : 0.12) * Math.min(1, (r[0] + r[2]) * 0.95);
  dirs(n, o.seed + 5).forEach((d, i) => {
    if (d[1] < -0.55) return;
    const [k, who, h] = shape(d), at: V = [c[0] + r[0] * d[0] * k * 0.94, c[1] + r[1] * d[1] * k * 0.94, c[2] + r[2] * d[2] * k * 0.94];
    const flecked = o.fleck && i % 3 === 0;
    tuft(b, at, d, size * (0.8 + 0.4 * rnd(o.seed, i, 7)) * (flecked ? 0.7 : 1), flecked ? o.fleck! : mulc(shade(d, who, h), 1.02 + 0.2 * rnd(o.seed, i, 8)));
  });
  b.leaf = was;
}

/** One clump of leaves: a flat four-sided point on the surface at `at`, standing out along n and drooping. */
export function tuft(b: Builder, at: V, n: V, L: number, c: RGB): void {
  const side = norm(cross([0, 1, 0.01], n)), down = cross(side, n), tip = add(add(at, mul(n, L * 0.7)), mul(down, L * 0.45)), lift = mul(n, L * 0.3);
  const a = add(add(at, mul(side, L * 0.55)), lift), d = add(add(at, mul(side, -L * 0.55)), lift), back = add(at, mul(down, -L * 0.3));
  b.add([[back, back], [d, a], [tip, tip]], (i) => (i === 2 ? mulc(c, 1.12) : i ? c : mulc(c, 0.82)), { out: n });
}

/** A trunk h tall, radius r: a flared foot with root toes, and limbs forking up into the crown. */
export function trunk(b: Builder, h: number, r: number, bark: RGB, lod: number, forks = 3, seed = 1): void {
  const sides = lod >= 2 ? 5 : lod ? 7 : 10;
  sweep(b, [[0, -0.03, 0], [0, 0.06, 0], [0.012, h * 0.5, 0.008], [0, h, 0]], circleSec(r, sides), (t, m) => mulc(bark, (0.74 + 0.36 * t) * (lod || m % 2 ? 1 : 0.88)), { up: [1, 0, 0], round: 0.3, scale: (t) => (t < 0.05 ? 1.9 : t < 0.4 ? 1.12 : 0.95) });
  if (lod === 0) for (let k = 0; k < 4; k++) { const a = k * 1.62 + seed; sweep(b, [[Math.cos(a) * r * 0.6, 0.07, Math.sin(a) * r * 0.6], [Math.cos(a) * r * 2.6, -0.02, Math.sin(a) * r * 2.6]], circleSec(r * 0.45, 5), () => mulc(bark, 0.82), { up: [0, 1, 0], round: 0.5, scale: (t) => 1 - 0.6 * t }); }
  for (let k = 0; k < forks; k++) {
    const a = (k / forks) * Math.PI * 2 + seed * 1.3, x = Math.cos(a) * r * 3.2, z = Math.sin(a) * r * 3.2;
    sweep(b, [[0, h * 0.72, 0], [x * 0.5, h * 1.08, z * 0.5], [x, h * 1.38, z]], circleSec(r * 0.62, lod >= 2 ? 4 : 6), () => mulc(bark, 0.95), { up: [0, 0, 1], round: 0.4, scale: (t) => 1 - 0.45 * t });
  }
}

/** A conifer: `tiers` drooping skirts with a ragged scalloped hem. `snow` whitens the upper side of each. */
export function conifer(b: Builder, o: { seed: number; lod: number; tones: Tones; bark: RGB; h?: number; r?: number; tiers?: number; snow?: RGB; base?: number }): void {
  const h = o.h ?? 1.62, R = o.r ?? 0.5, T = o.tiers ?? 5, base = o.base ?? 0.24, lod = o.lod, [under, mid, top] = o.tones;
  const C = lod >= 2 ? 12 : lod ? 18 : 30;
  sweep(b, [[0, -0.03, 0], [0, 0.08, 0], [0, base + 0.25, 0]], circleSec(0.055, lod ? 5 : 8), (t) => mulc(o.bark, 0.75 + 0.3 * t), { up: [1, 0, 0], round: 0.3, scale: (t) => (t < 0.1 ? 1.8 : 1) });
  const was = b.leaf; b.leaf = 1;
  const step = (h - base) / (T + 0.6);
  for (let k = 0; k < T; k++) {
    const t = k / T, r = R * (1 - t * 0.74) * (0.92 + 0.16 * rnd(o.seed, k)), y = base + k * step, peak = k === T - 1 ? h : y + step * 1.75, phase = rnd(o.seed, k, 2) * 6.28;
    const points = lod >= 2 ? 6 : 9;
    const hem = (j: number) => { const a = (j / C) * Math.PI * 2 + phase, jag = 0.5 + 0.5 * Math.cos((j / C) * Math.PI * 2 * points); return { a, k: 0.8 + 0.26 * jag + 0.06 * (rnd(o.seed + 3, k, j % C) - 0.5), drop: jag }; };
    const ring = (f: number, lift: number, droop: number): V[] => Array.from({ length: C }, (_, j) => { const q = hem(j), rr = r * f * (f > 0.7 ? q.k : 1 + (q.k - 1) * 0.4); return [Math.cos(q.a) * rr, y + lift - q.drop * droop, Math.sin(q.a) * rr] as V; });
    const rows: V[][] = [ring(0.02, peak - y, 0), ...(lod >= 2 ? [] : [ring(0.42, (peak - y) * 0.52, 0)]), ring(1, step * 0.08, step * 0.26), ring(0.34, step * 0.3, 0)];
    const n = rows.length;
    b.add(rows, (i, j) => {
      if (i === n - 1) return mulc(under, 0.75);
      const hemRow = i === n - 2, tone = mixc(mid, top, clamp(t * 0.8 + (hemRow ? 0.35 : 0) + (rnd(o.seed + 7, k, j) - 0.5) * 0.3));
      const c = hemRow ? tone : mixc(under, tone, i === 0 ? 0.9 : 0.55);
      return o.snow && (!hemRow || rnd(o.seed + 9, k, j % C) > 0.55) && i < n - 2 ? mixc(c, o.snow, i === 0 ? 0.55 : 0.85) : c;
    }, { wrapJ: true, inside: [0, y - step * 0.3, 0] });
  }
  b.leaf = was;
}

/** A broadleaf tree: variant 0 round, 1 tall, 2 broad (with a second smaller head). */
export function broadleaf(b: Builder, o: { variant: number; lod: number; tones: Tones; bark: RGB; fleck?: RGB; thick?: number; wide?: number }): void {
  const { variant: v, lod } = o, w = o.wide ?? 1, seed = 11 + v * 7, c = { seed, lod, tones: o.tones, fleck: o.fleck };
  trunk(b, v === 1 ? 0.56 : 0.5, (o.thick ?? 1) * 0.07, o.bark, lod, 3, seed);
  // [x, y, z, radius, height, share of the tufts]: the main head first, then the side heads that break its outline
  HEADS[v]!.forEach(([x, y, z, r, h, t], i) => crown(b, [x * w, y, z * w], [r * w, h, r * w], { ...c, seed: seed + i * 3, lobes: i ? 7 : 10, tufts: t }));
}
const HEADS: readonly (readonly (readonly [number, number, number, number, number, number])[])[] = [
  [[0, 1.02, 0, 0.45, 0.43, 46], [-0.34, 0.86, 0.14, 0.29, 0.25, 18], [0.34, 0.94, -0.14, 0.3, 0.27, 18], [0.07, 1.36, 0.07, 0.29, 0.25, 18]],
  [[0, 1.0, 0, 0.42, 0.42, 40], [0.04, 1.4, 0.02, 0.31, 0.33, 26], [-0.26, 0.9, -0.1, 0.24, 0.22, 14], [0.25, 1.13, 0.14, 0.23, 0.22, 14]],
  [[-0.1, 0.96, 0, 0.46, 0.38, 44], [0.35, 1.05, 0.05, 0.33, 0.28, 24], [-0.34, 1.14, -0.1, 0.27, 0.23, 16], [0.1, 1.28, 0.06, 0.31, 0.25, 20]],
];

/** A birch: a slim pale trunk with dark nicks and an airy crown of three heads. */
export function birch(b: Builder, o: { variant: number; lod: number; tones: Tones }): void {
  const v = o.variant, lod = o.lod, h = 0.9 + 0.12 * v, bark = col(0xe6e1d6), mark = col(0x4a423a);
  sweep(b, [[0, -0.03, 0], [0.01, 0.1, 0], [0.03, h * 0.55, 0.01], [0, h + 0.2, 0]], circleSec(0.042, lod >= 2 ? 5 : 8), (t) => (Math.sin(t * 40 + v) > 0.8 ? mark : bark), { up: [1, 0, 0], round: 0.3, scale: (t) => (t < 0.05 ? 1.7 : 1.05 - 0.5 * t) });
  const s = 31 + v * 5;
  crown(b, [0, h + 0.34, 0], [0.28, 0.36, 0.28], { seed: s, lod, tones: o.tones, lobes: 9, tufts: 40 });
  crown(b, [-0.2, h + 0.06, 0.08], [0.23, 0.23, 0.23], { seed: s + 1, lod, tones: o.tones, lobes: 7, tufts: 24 });
  crown(b, [0.21, h + 0.14, -0.07], [0.23, 0.25, 0.23], { seed: s + 2, lod, tones: o.tones, lobes: 7, tufts: 24 });
}

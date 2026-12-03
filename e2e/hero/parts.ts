// Hero prototype parts: roofs with real shingles, plinths, timber, windows, doors and character details.
import { Builder, dome, V, RGB, col, mulc, mixc, sub, norm, cross, lerp, clamp, smooth, rnd, roundRect, circleSec, sweep, blob, beam, len } from '../../src/theme/geo';

/** Level of detail being built: 0 detail (hero), 1 mid (about 2k per cottage), 2 far (a few hundred). */
export const LOD = { level: 0, plinthH: 0.2 };

export interface Tone { light: RGB; mid: RGB; dark: RGB }
const tone = (l: number, m: number, d: number): Tone => ({ light: col(l), mid: col(m), dark: col(d) });
/** Roof families of spec section 7. */
export const ROOFS = {
  slate: tone(0xa0b8f2, 0x7494e0, 0x5a78c6),
  terracotta: tone(0xe58a68, 0xc2603f, 0x93432f),
  brick: tone(0xd2655f, 0xa8433f, 0x7c2e30),
  moss: tone(0x9bbf74, 0x729c58, 0x55763f),
  teal: tone(0x7cb8b4, 0x5e9aa0, 0x467988),
  brown: tone(0xb98f66, 0x8e6a45, 0x654a31),
  grey: tone(0xb4b8c2, 0x8c92a0, 0x666c7a),
};

export const C = {
  cream: col(0xfde7b8), butter: col(0xf8d56a), blush: col(0xf4a79a), sage: col(0xb9dc90), peach: col(0xf8b27c), sky: col(0x9bd0e6),
  timber: col(0xe38c3e), timberDark: col(0xb86a2a), stone: col(0x9fb4de), stoneDark: col(0x7f93bd), stoneLight: col(0xc4d2ee),
  glass: col(0x7fc0dc), glassHi: col(0xc2e6f4), door: col(0xa86a36), iron: col(0x3e3b4a), terracotta: col(0xc4573a),
  shutter: col(0x6fae92), shutterB: col(0xd9694f), leaf: col(0x5aa24a), leafB: col(0x7cc45a), soil: col(0x5b4030),
  lamp: col(0xffd98a), step: col(0xcfc6bb),
};

/** A wall face: origin on the wall (y = 0), outward normal, right-hand tangent. */
export interface Face { o: V; n: V; t: V }
export const face = (o: V, n: V): Face => ({ o, n, t: norm(cross([0, 1, 0], n)) });
export const P = (f: Face, u: number, v: number, w: number): V => [f.o[0] + f.t[0] * u + f.n[0] * w, f.o[1] + v, f.o[2] + f.t[2] * u + f.n[2] * w];


/** Timber (or any) beam lying on a face from (u0, v0) to (u1, v1): w across, d proud. `bend` adds a hand-made bow. */
export function faceBeam(b: Builder, f: Face, u0: number, v0: number, u1: number, v1: number, w: number, d: number, c: RGB, bend = 0, seed = 0): void {
  if (LOD.level >= 2 || (LOD.level === 1 && w < 0.065)) return;
  if (LOD.level === 0) bend = 0;
  const mid: V = P(f, (u0 + u1) / 2 + (rnd(seed, 1) - 0.5) * bend, (v0 + v1) / 2 + (rnd(seed, 2) - 0.5) * bend, d * 0.3);
  beam(b, P(f, u0, v0, d * 0.3), P(f, u1, v1, d * 0.3), w, d, Math.min(w, d) * 0.4, (_t, m) => mulc(c, m % 4 === 3 ? 0.85 : 1), { up: f.n, mid: bend ? mid : undefined, round: 0.5 });
}

// ---------------------------------------------------------------- roofs

export interface Facet { E0: [number, number]; E1: [number, number]; R0: [number, number]; R1: [number, number] }
export interface RoofSpec { Xo: number; Zo: number; rc: number; th: number; h: (x: number, z: number) => number; facets: Facet[]; tone: Tone; tileW: number; tileH: number; seed: number; ao?: { x: number; z: number; r: number }[] }

const stops = (Hh: number, rc: number, n: number): number[] => {
  const a = [-Hh, -Hh + rc * 0.293, -Hh + rc];
  for (let k = 1; k <= n; k++) a.push(-Hh + rc + ((Hh - rc) * 2 * k) / (n + 1));
  a.push(Hh - rc, Hh - rc * 0.293, Hh);
  return a;
};
let roofId = 0;

export function roof(b: Builder, s: RoofSpec): void {
  const id = `roof${roofId++}`;
  const nx = [8, 4, 2][LOD.level]!, nz = [4, 8, 2][LOD.level]!;
  const xs = stops(s.Xo, s.rc, nx), zs = stops(s.Zo, s.rc, nz), R = xs.length, Cn = zs.length;
  const pt = (x: number, z: number): [number, number] => {
    const cx = Math.sign(x) * (s.Xo - s.rc), cz = Math.sign(z) * (s.Zo - s.rc);
    if (Math.abs(x) > Math.abs(cx) && Math.abs(z) > Math.abs(cz)) {
      const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz);
      if (l > s.rc) return [cx + (dx * s.rc) / l, cz + (dz * s.rc) / l];
    }
    return [x, z];
  };
  const plan: [number, number][][] = xs.map((x) => zs.map((z) => pt(x, z)));
  const top: V[][] = plan.map((r) => r.map(([x, z]) => [x, s.h(x, z), z] as V));
  const bot: V[][] = top.map((r) => r.map(([x, y, z]) => [x, y - s.th, z] as V));
  const botCoarse = LOD.level === 1 ? (() => { const bx = stops(s.Xo, s.rc, 2), bz = stops(s.Zo, s.rc, 2); return bx.map((x) => bz.map((z) => { const [px, pz] = pt(x, z); return [px, s.h(px, pz) - s.th, pz] as V; })); })() : bot;
  const c0 = s.tone;
  const topCol = (_i: number, _j: number, p: V): RGB => {
    if (LOD.level === 0) return mixc(c0.dark, c0.mid, 0.8);
    // course pattern painted into the vertices (mid and far copies carry no tile geometry)
    const row = Math.floor(p[1] / (s.tileH * 0.8)), col = Math.floor((p[0] + (row % 2) * 0.12) / s.tileW) + (Math.abs(p[2]) > 0.02 ? Math.floor(Math.abs(p[2]) / 9) : 0);
    const frac = (p[1] / (s.tileH * 0.8)) - row;
    return mulc(mixc(c0.dark, c0.light, 0.25 + 0.6 * rnd(row, col, s.seed)), 0.82 + 0.25 * frac);
  };
  b.add(top, (i, j, p) => topCol(i, j, [plan[i]![j]![0], p[1], plan[i]![j]![1]]), { out: [0, 1, 0], group: id });
  if (LOD.level < 2) b.add(botCoarse, () => mulc(mixc(c0.dark, c0.mid, 0.5), 0.9), { out: [0, -1, 0], group: LOD.level === 1 ? undefined : id });
  // rolled rim
  const loop: [number, number][] = [];
  for (let j = 0; j < Cn; j++) loop.push([0, j]);
  for (let i = 1; i < R; i++) loop.push([i, Cn - 1]);
  for (let j = Cn - 2; j >= 0; j--) loop.push([R - 1, j]);
  for (let i = R - 2; i >= 1; i--) loop.push([i, 0]);
  const r = s.th / 2;
  const rim: V[][] = [];
  const rk = [5, 3, 2][LOD.level]!;
  for (let k = 0; k <= rk; k++) {
    const phi = (k / rk) * Math.PI;
    rim.push(loop.map(([i, j]) => {
      const p = top[i]!, q = p[j]!;
      const inner = top[clamp(i, 1, R - 2)]![clamp(j, 1, Cn - 2)]!;
      const dx = q[0] - inner[0], dz = q[2] - inner[2], l = Math.hypot(dx, dz) || 1;
      return [q[0] + (dx / l) * r * 1.1 * Math.sin(phi), q[1] - r + r * Math.cos(phi), q[2] + (dz / l) * r * 1.1 * Math.sin(phi)] as V;
    }));
  }
  b.add(rim, (i) => mixc(mulc(c0.mid, 1.04), mulc(c0.dark, 0.7), i / rk), { wrapJ: true, inside: [0, s.h(0, 0) - 0.3, 0], group: id });

  // shingles (detail copy only)
  if (LOD.level > 0) return;
  for (const [fi, F] of s.facets.entries()) {
    const ptE: V = [(F.E0[0] + F.E1[0]) / 2, 0, (F.E0[1] + F.E1[1]) / 2], ptR: V = [(F.R0[0] + F.R1[0]) / 2, 0, (F.R0[1] + F.R1[1]) / 2];
    const slant = Math.hypot(len(sub(ptR, ptE)), s.h(ptR[0], ptR[2]) - s.h(ptE[0], ptE[2]));
    const nR = Math.max(2, Math.round(slant / s.tileH));
    const Lp = (t: number): [number, number] => [F.E0[0] + (F.R0[0] - F.E0[0]) * t, F.E0[1] + (F.R0[1] - F.E0[1]) * t];
    const Rp = (t: number): [number, number] => [F.E1[0] + (F.R1[0] - F.E1[0]) * t, F.E1[1] + (F.R1[1] - F.E1[1]) * t];
    for (let row = 0; row < nR; row++) {
      const t0 = row / nR, t1 = (row + 1) / nR, th = t1 - t0, tm = (t0 + t1) / 2;
      const width = Math.hypot(Rp(tm)[0] - Lp(tm)[0], Rp(tm)[1] - Lp(tm)[1]);
      const nC = Math.max(1, Math.round(width / s.tileW)), odd = row % 2;
      const edges: number[] = [];
      for (let k = 0; k <= nC + odd; k++) edges.push((k - 0.5 * odd) / nC);
      for (let k = 0; k < edges.length - 1; k++) {
        const sa = clamp(edges[k]!), sb = clamp(edges[k + 1]!);
        if (sb - sa < 0.3 / nC) continue;
        const tw = sb - sa, gap = tw * 0.035, a = sa + gap, z = sb - gap, seed = fi * 100000 + row * 300 + k;
        const j = (n: number) => rnd(s.seed, seed, n) - 0.5;
        const tt = Math.min(1, t1 + th * 0.45);
        const place = (ss: number, tt2: number, lift: number): V => {
          const l = Lp(tt2), rr = Rp(tt2), x = l[0] + (rr[0] - l[0]) * ss, zz = l[1] + (rr[1] - l[1]) * ss;
          return [x, s.h(x, zz) + lift, zz];
        };
        const lowLift = 0.027 + j(1) * 0.012;
        const w3 = (z - a) / 3, inset = tw * 0.07, bump = (n: number) => (n === 1 || n === 2 ? 0.008 : 0);
        const bands: { t: number; lift: number; k: number; inS: number; up: number }[] = [
          { t: tt, lift: 0.004, k: 0.7, inS: 0, up: 0 },
          { t: t0 + th * 0.62, lift: 0.018, k: 0.94, inS: 0, up: 0 },
          { t: t0 + th * 0.22, lift: lowLift + 0.003, k: 1.02, inS: inset * 0.35, up: th * 0.03 },
          { t: t0, lift: lowLift, k: 1.1, inS: inset, up: th * 0.1 },
          { t: t0 + th * 0.1, lift: 0.008, k: 0.42, inS: inset * 1.3, up: th * 0.16 },
        ];
        const rowsN: V[][] = bands.map((bd) => [0, 1, 2, 3].map((n) => {
          const edge = n === 0 ? inset * 0 + bd.inS : n === 3 ? -bd.inS : 0;
          return place(a + w3 * n + edge, bd.t + (n === 0 || n === 3 ? bd.up : 0), bd.lift + bump(n) * (bd.k > 0.5 && bd.k < 1.05 ? 1 : 0.3));
        }));
        const base = mixc(c0.dark, c0.light, 0.3 + 0.62 * rnd(s.seed, seed, 9));
        const cx = (rowsN[1]![1]![0] + rowsN[1]![2]![0]) / 2, cz = (rowsN[1]![1]![2] + rowsN[1]![2]![2]) / 2;
        let ao = 1;
        for (const sp of s.ao ?? []) ao = Math.min(ao, 0.55 + 0.45 * smooth(sp.r * 0.45, sp.r, Math.hypot(cx - sp.x, cz - sp.z)));
        b.add(rowsN, (i) => mulc(base, bands[i]!.k * ao), { out: [0, 1, 0] });
      }
    }
  }
}

/** Roof height field helpers. */
export const sMin = (a: number, c: number, k = 28) => -Math.log(Math.exp(-k * a) + Math.exp(-k * c)) / k;

// ---------------------------------------------------------------- ridge, hips, bargeboards

export function ridgeCap(b: Builder, pts: V[], c: Tone, w = 0.1, hgt = 0.065, blobs = true, seed = 0): void {
  if (LOD.level >= 2) return;
  sweep(b, pts, roundRect(w, hgt, hgt * 0.4, 2), (_t, m) => mulc(mixc(c.mid, c.light, 0.3), m % 3 === 0 ? 1 : 0.9), { up: [0, 1, 0], round: 0.4 });
  if (!blobs || LOD.level > 0) return;
  // segmented cap pieces
  let acc = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k]!, d = pts[k + 1]!, l = len(sub(d, a)), n = Math.max(1, Math.round(l / 0.16));
    for (let q = 0; q < n; q++) {
      const t = (q + 0.5) / n, p = lerp(a, d, t), dir = norm(sub(d, a));
      blob(b, [p[0], p[1] + hgt * 0.35, p[2]], [0.095 * (0.9 + 0.2 * rnd(seed, acc)), hgt * 0.55, w * 0.55], () => mulc(mixc(c.mid, c.light, 0.55), 1 + 0.06 * (rnd(seed, acc + 7) - 0.5)), { rows: 2, cols: 6, rot: -Math.atan2(dir[2], dir[0]) });
      acc++;
    }
  }
}

/** Curled bargeboard along a rake from bottom path points (already in the local frame). */
export function bargeboard(b: Builder, pts: V[], c: RGB): void {
  if (LOD.level >= 2) return;
  if (LOD.level === 1) pts = [pts[0]!, pts[Math.floor(pts.length / 2)]!, pts[pts.length - 1]!];
  // curled ends: the lower tips swing outwards and down; a pendant hangs at the apex
  const sx = Math.sign(pts[0]![0]) || 1, n = pts.length, e0 = pts[0]!, e1 = pts[n - 1]!;
  const curl = (p: V, dz: number): V[] => [[p[0] + sx * 0.02, p[1] - 0.03, p[2] + dz * 0.03], [p[0] + sx * 0.05, p[1] - 0.07, p[2] + dz * 0.06]];
  const path: V[] = [...curl(e0, -1).reverse(), ...pts, ...curl(e1, 1)];
  sweep(b, path, roundRect(0.07, 0.14, 0.03, 1), (_t, m) => mulc(c, m % 4 === 3 ? 0.9 : 1), { up: [0, 1, 0], round: 0.5, scale: (t) => 0.8 + 0.4 * smooth(0.0, 0.12, t) * (1 - smooth(0.88, 1, t)) + 0.15 * smooth(0.9, 1, t) });
  if (LOD.level === 0) {
    const mid = pts[Math.floor(n / 2)]!;
    blob(b, [mid[0], mid[1] - 0.1, mid[2]], [0.035, 0.07, 0.035], (i) => mulc(c, i === 0 ? 1.1 : 0.85), { rows: 3, cols: 7 });
  }
}

// ---------------------------------------------------------------- plinth and cobbles

export function perimeter(W: number, D: number, rc: number, step: number): { p: [number, number]; n: [number, number] }[] {
  // rounded rectangle, start at the back middle, go clockwise seen from above (x right, z toward viewer)
  const out: { p: [number, number]; n: [number, number] }[] = [];
  const hx = W / 2, hz = D / 2, segs: { a: [number, number]; b: [number, number]; n: [number, number] }[] = [];
  const cs: [number, number, number][] = [[-hx + rc, -hz + rc, 180], [hx - rc, -hz + rc, 270], [hx - rc, hz - rc, 0], [-hx + rc, hz - rc, 90]];
  void segs; void cs;
  const pts: { p: [number, number]; n: [number, number] }[] = [];
  const line = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => { const l = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.round(l / step)); for (let k = 0; k < m; k++) pts.push({ p: [x0 + ((x1 - x0) * k) / m, z0 + ((z1 - z0) * k) / m], n: [nx, nz] }); };
  const arc = (cx: number, cz: number, a0: number) => { const m = 4; for (let k = 0; k < m; k++) { const a = ((a0 + (90 * k) / m) * Math.PI) / 180; pts.push({ p: [cx + rc * Math.sin(a), cz - rc * Math.cos(a)], n: [Math.sin(a), -Math.cos(a)] }); } };
  // clockwise from above with z toward the viewer: back edge goes +x, then right edge goes +z, front edge goes -x, left edge goes -z
  line(0, -hz, hx - rc, -hz, 0, -1); arc(hx - rc, -hz + rc, 0);
  line(hx, -hz + rc, hx, hz - rc, 1, 0); arc(hx - rc, hz - rc, 90);
  line(hx - rc, hz, -hx + rc, hz, 0, 1); arc(-hx + rc, hz - rc, 180);
  line(-hx, hz - rc, -hx, -hz + rc, -1, 0); arc(-hx + rc, -hz + rc, 270);
  line(-hx + rc, -hz, 0, -hz, 0, -1);
  out.push(...pts);
  return out;
}

export function plinth(b: Builder, W: number, D: number, h: number, stoneC: RGB, seed: number, skip?: (x: number, z: number) => boolean, gap?: (x: number, z: number) => boolean): void {
  LOD.plinthH = h;
  if (LOD.level >= 2) return;
  const per = perimeter(W, D, 0.07, 0.3);
  const off = 0.03;
  const loop = per.map(({ p, n }) => [p[0] + n[0] * off, h * 0.5, p[1] + n[1] * off] as V);
  loop.push(loop[0]!);
  let run: V[] = [], n = 0;
  const flush = () => { if (run.length > 1) sweep(b, run, roundRect(0.12, h, 0.04, LOD.level ? 0 : 1), (t, m) => mulc(mixc(stoneC, C.stoneLight, LOD.level ? 0.25 * rnd(seed, Math.round(t * 200)) : 0), m < 3 ? 1 : m < 6 ? 0.92 : 0.78), { up: [0, 1, 0], round: 0.1 }); run = []; };
  for (const q of loop) { if (gap?.(q[0], q[2])) flush(); else run.push(q); n++; }
  flush();
  if (LOD.level > 0) return;
  // cobbles: courses of domed stones
  const per2 = perimeter(W, D, 0.07, 0.24);
  const courses = Math.max(2, Math.round(h / 0.085));
  for (let c = 0; c < courses; c++) {
    const y = (h * (c + 0.5)) / courses;
    per2.forEach(({ p, n: nn }, k) => {
      const x = p[0] + nn[0] * (off + 0.05), z = p[1] + nn[1] * (off + 0.05);
      if (skip?.(x, z) || gap?.(x, z)) return;
      const shift = (c % 2) * 0.5;
      const jx = (rnd(seed, k, c) - 0.5) * 0.02;
      const r = [0.092 + 0.02 * rnd(seed, k, c + 11), (h / courses) * 0.5 * (0.92 + 0.12 * rnd(seed, k, c + 5)), 0.04] as V;
      const r0 = 0;
      const rot = Math.atan2(-nn[0], nn[1]);
      const tx = -nn[1], tz = nn[0];
      const warm = rnd(seed, k, c + 41) > 0.86;
      const base = warm ? col(0xcdbfae) : mixc(C.stoneDark, C.stoneLight, 0.15 + 0.8 * rnd(seed, k, c + 23));
      void rot; void r0;
      dome(b, [p[0] + nn[0] * (off + 0.052) + tx * shift * 0.1 + jx, y, p[1] + nn[1] * (off + 0.052) + tz * shift * 0.1], [nn[0], 0, nn[1]], [tx, 0, tz], r[0]!, r[1]!, 0.05, (i) => mulc(base, i === 0 ? 1.08 : 0.82), 2, 7);
    });
  }
}

// ---------------------------------------------------------------- windows, doors and character

export interface WinOpts { w?: number; h?: number; sill?: boolean; shutters?: number; box?: boolean; arch?: boolean; seed?: number }

export function windowAt(b: Builder, g: Builder, f: Face, u: number, v: number, o: WinOpts = {}): void {
  const w = o.w ?? 0.34, h = o.h ?? 0.3, fw = 0.042, d = 0.075, seed = o.seed ?? 1;
  if (LOD.level >= 2) return;
  if (LOD.level === 1) {
    // flat plates: a timber frame quad with a glass quad on it
    const q = (pad: number, wo: number): V[][] => [[P(f, u - w / 2 - pad, v - pad, wo), P(f, u + w / 2 + pad, v - pad, wo)], [P(f, u - w / 2 - pad, v + h + pad, wo), P(f, u + w / 2 + pad, v + h + pad, wo)]];
    b.add(q(0.035, 0.03), () => C.timber, { out: f.n });
    g.add(q(0, 0.034), (i) => mixc(C.glass, C.glassHi, i * 0.6), { out: f.n });
    if (o.shutters) for (const sg of [-1, 1]) { const us = u + sg * (w / 2 + 0.085); b.add([[P(f, us - 0.04, v - 0.02, 0.03), P(f, us + 0.04, v - 0.02, 0.03)], [P(f, us - 0.04, v + h + 0.02, 0.03), P(f, us + 0.04, v + h + 0.02, 0.03)]], () => o.shutters === 2 ? C.shutterB : C.shutter, { out: f.n }); }
    return;
  }
  const T = C.timber;
  const u0 = u - w / 2, u1 = u + w / 2, v0 = v, v1 = v + h;
  // glass (glow mesh): a slightly bulged pane with a lighter top
  const gp: V[][] = [];
  for (let i = 0; i <= 2; i++) { const row: V[] = []; for (let j = 0; j <= 2; j++) { const uu = u0 + (w * j) / 2, vv = v0 + (h * i) / 2; row.push(P(f, uu, vv, 0.013 + 0.008 * Math.sin((i / 2) * Math.PI) * Math.sin((j / 2) * Math.PI))); } gp.push(row); }
  g.add(gp, (i, j) => mulc(mixc(C.glass, C.glassHi, (1 - i / 2) * 0.55), (i === 2 ? 0.45 : i === 1 ? 0.8 : 1) * (j === 1 ? 1 : 0.82)), { out: f.n });
  // frame and mullions
  faceBeam(b, f, u0 - fw * 0.2, v0, u1 + fw * 0.2, v0, fw, d, T, 0.006, seed);
  faceBeam(b, f, u0 - fw * 0.2, v1, u1 + fw * 0.2, v1, fw, d, T, 0.006, seed + 1);
  faceBeam(b, f, u0, v0, u0, v1, fw, d, T, 0.006, seed + 2);
  faceBeam(b, f, u1, v0, u1, v1, fw, d, T, 0.006, seed + 3);
  faceBeam(b, f, u, v0, u, v1, fw * 0.55, d * 0.8, T);
  faceBeam(b, f, u0, (v0 + v1) / 2, u1, (v0 + v1) / 2, fw * 0.55, d * 0.8, T);
  if (o.arch) {
    const m = 6, path: V[] = [];
    for (let k = 0; k <= m; k++) { const a = Math.PI * (1 - k / m); path.push(P(f, u + Math.cos(a) * (w / 2 + 0.03), v1 + 0.02 + Math.sin(a) * (w / 2 + 0.03) * 0.55, 0.03)); }
    sweep(b, path, roundRect(0.055, 0.05, 0.02, 1), () => C.stoneLight, { up: f.n, round: 0.5 });
  }
  if (o.sill !== false) beam(b, P(f, u0 - 0.06, v0 - 0.035, 0.04), P(f, u1 + 0.06, v0 - 0.035, 0.04), 0.07, 0.05, 0.02, () => C.stoneLight, { up: [0, 1, 0] });
  if (o.shutters) {
    for (const sg of [-1, 1]) {
      const sw = 0.085, us = u + sg * (w / 2 + sw / 2 + 0.035), tilt = (sg * (rnd(seed, 5) - 0.3) * 0.07 + 0.012) * (o.shutters === 2 ? 1.6 : 1);
      const dropL = sg < 0 ? 0 : 0.012 * (rnd(seed, 6) - 0.2);
      const c = o.shutters === 2 ? C.shutterB : C.shutter;
      sweep(b, [P(f, us, v0 - 0.02 + dropL, 0.03), P(f, us + tilt * (h + 0.04), v1 + 0.02 + dropL, 0.03)], roundRect(sw, 0.03, 0.012, 0), () => c, { up: f.n, round: 0.4 });
      { const vv = v0 + (h + 0.04) * 0.68; blob(b, P(f, us + tilt * (vv - v0), vv, 0.046), [0.02, 0.03, 0.007], () => mulc(c, 0.45), { rows: 3, cols: 6 }); }
    }
  }
  if (o.box) flowerBox(b, f, u, v0 - 0.1, w + 0.08, seed);
}

export function flowerBox(b: Builder, f: Face, u: number, v: number, w: number, seed: number): void {
  beam(b, P(f, u - w / 2, v, 0.07), P(f, u + w / 2, v, 0.07), 0.075, 0.09, 0.025, (_t, m) => mulc(C.timberDark, m % 4 === 3 ? 0.8 : 1), { up: [0, 1, 0], round: 0.2 });
  const n = 5;
  for (let k = 0; k < n; k++) {
    const uu = u - w / 2 + 0.03 + ((w - 0.06) * k) / (n - 1), s = 0.04 + 0.025 * rnd(seed, k);
    blob(b, P(f, uu, v + 0.075 + s * 0.4, 0.07), [s, s * 0.75, s], () => mixc(C.leaf, C.leafB, rnd(seed, k, 3)), { rows: 3, cols: 6 });
    if (k % 2 === 0 || rnd(seed, k, 5) > 0.5) {
      const bc = [col(0xf48fb1), col(0xffd54f), col(0xfff3e0), col(0xff8a65)][Math.floor(rnd(seed, k, 8) * 4)]!;
      blob(b, P(f, uu + (rnd(seed, k, 9) - 0.5) * 0.03, v + 0.075 + s * 0.95, 0.075), [0.022, 0.018, 0.022], () => bc, { rows: 2, cols: 5 });
    }
  }
}

export function doorAt(b: Builder, g: Builder, f: Face, u: number, o: { w?: number; h?: number; seed?: number; lantern?: boolean; halos?: V[]; surround?: RGB; v0?: number } = {}): void {
  const f0 = f;
  f = { ...f, o: [f.o[0], f.o[1] + (o.v0 ?? 0), f.o[2]] };
  const w = o.w ?? 0.34, h = o.h ?? 0.5, seed = o.seed ?? 3, vs = h - w / 2, ur = w / 2;
  if (LOD.level >= 2) return;
  if (LOD.level === 1) {
    const fan: V[][] = [[P(f, u - ur, 0, 0.03), P(f, u + ur, 0, 0.03)], [P(f, u - ur, vs, 0.03), P(f, u + ur, vs, 0.03)], [P(f, u, h, 0.03), P(f, u, h, 0.03)]];
    b.add(fan, () => C.door, { out: f.n });
    if (o.lantern !== false) { const lu = u + ur + 0.2, ya = h * 0.55 + (o.v0 ?? 0) + 0.2; sweep(g, [P(f, lu, ya - 0.17, 0.17), P(f, lu, ya - 0.04, 0.17)], roundRect(0.08, 0.08, 0.025, 0), () => mixc(C.lamp, [1, 1, 0.9], 0.3), { up: [0, 1, 0], round: 0.3 }); o.halos?.push(P(f, lu, ya - 0.1, 0.17)); }
    return;
  }
  // arched surround: stone (or timber) with round head
  const m = 7, path: V[] = [P(f, u - ur - 0.03, 0.0, 0.03)];
  for (let k = 0; k <= m; k++) { const a = Math.PI * (1 - k / m); path.push(P(f, u + Math.cos(a) * (ur + 0.03), vs + Math.sin(a) * (ur + 0.03), 0.03)); }
  path.push(P(f, u + ur + 0.03, 0.0, 0.03));
  sweep(b, path, roundRect(0.062, 0.055, 0.02, 1), (t) => mulc(o.surround ?? C.stoneLight, 0.95 + 0.05 * Math.sin(t * 40)), { up: f.n, round: 0.5 });
  // planks
  const n = 5, pw = w / n;
  for (let k = 0; k < n; k++) {
    const uc = u - ur + pw * (k + 0.5), top = vs + Math.sqrt(Math.max(0, ur * ur - (uc - u) * (uc - u))) - 0.012;
    const rows: V[][] = [];
    for (let i = 0; i < 3; i++) {
      const row: V[] = [];
      for (let j = 0; j < 4; j++) {
        const s = j / 3, uu = uc - pw / 2 + 0.003 + (pw - 0.006) * s, vv = 0.012 + (top - 0.012) * (i / 2);
        row.push(P(f, uu, vv, 0.014 + 0.015 * (1 - Math.pow(2 * s - 1, 2))));
      }
      rows.push(row);
    }
    const base = mulc(C.door, 0.9 + 0.2 * rnd(seed, k));
    b.add(rows, (i, j) => mulc(base, (j === 0 || j === 3 ? 0.78 : 1) * (i === 0 ? 0.85 : 1)), { out: f.n });
  }
  for (const vv of [0.11, h - 0.13]) faceBeam(b, f, u - ur + 0.01, vv, u + ur - 0.01, vv, 0.028, 0.026, C.iron);
  blob(b, P(f, u + ur - 0.055, h * 0.45, 0.04), [0.016, 0.016, 0.014], () => mulc(C.lamp, 0.8), { rows: 3, cols: 6 });
  { const v0 = o.v0 ?? 0, hh = Math.max(0.05, v0);
    beam(b, P(f0, u - 0.22, hh * 0.5, 0.1), P(f0, u + 0.22, hh * 0.5, 0.1), 0.2, hh, 0.03, () => C.step, { up: [0, 1, 0] });
    if (v0 > 0.1) beam(b, P(f0, u - 0.3, hh * 0.25, 0.25), P(f0, u + 0.3, hh * 0.25, 0.25), 0.2, hh * 0.5, 0.03, () => mulc(C.step, 0.95), { up: [0, 1, 0] }); }
  if (o.lantern !== false) {
    const lu = u + ur + 0.2, ya = (o.v0 ?? 0) + h * 0.62, LW = 0.15;
    sweep(b, [P(f, lu, ya - 0.03, 0.012), P(f, lu, ya + 0.02, 0.05), P(f, lu, ya + 0.025, 0.1), P(f, lu, ya + 0.005, LW)], roundRect(0.018, 0.018, 0.006, 0), () => C.iron, { up: [0, 1, 0], round: 0.4 });
    sweep(g, [P(f, lu, ya - 0.13, LW), P(f, lu, ya - 0.02, LW)], roundRect(0.07, 0.07, 0.022, 1), (_t, m) => mixc(col(0xffb347), col(0xffe9a8), m % 2 ? 0.6 : 0.2), { up: [0, 1, 0], round: 0.35 });
    dome(b, P(f, lu, ya - 0.015, LW), [0, 1, 0], [1, 0, 0], 0.052, 0.052, 0.045, (i) => i === 0 ? mulc(C.iron, 2) : C.iron, 2, 8);
    blob(b, P(f, lu, ya - 0.14, LW), [0.036, 0.016, 0.036], () => C.iron, { rows: 2, cols: 8 });
    o.halos?.push(P(f, lu, ya - 0.075, LW));
  }
}

// ---------------------------------------------------------------- chimney

export function chimney(b: Builder, cx: number, cz: number, y0: number, y1: number, w: number, d: number, seed: number): void {
  if (LOD.level >= 2) { sweep(b, [[cx, y0, cz], [cx, y1 + 0.075, cz]], roundRect(d, w, 0.03, 0), () => mulc(C.stone, 0.95), { up: [1, 0, 0], round: 0.05 }); return; }
  // vertical sweeps: section axes are N = z and B = x, so roundRect(d, w) gives w along x and d along z
  sweep(b, [[cx, y0, cz], [cx, y1, cz]], roundRect(d, w, 0.035, 2), () => mulc(C.stone, 0.95), { up: [1, 0, 0], round: 0.05, full: true, scale: (t) => 1 - 0.07 * t });
  const rows = LOD.level ? 0 : Math.round((y1 - y0) / 0.17);
  for (let r = 0; r < rows; r++) {
    const y = y0 + ((r + 0.5) * (y1 - y0)) / rows, sc = 1 - 0.07 * (r / rows), sh = (r % 2) * 0.5;
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as [number, number][]) {
      const width = (nz ? w : d) * sc, n = Math.max(2, Math.round(width / 0.1));
      for (let k = 0; k < n; k++) {
        const tt = ((k + 0.5 + sh) / n - 0.5) * width;
        if (Math.abs(tt) > width * 0.5 - 0.02) continue;
        const base = mixc(C.stoneDark, C.stoneLight, 0.2 + 0.7 * rnd(seed, r, k * 4 + nx + 2 * nz + 5));
        const sx = nz ? cx + tt : cx + nx * (w / 2) * sc, sz = nz ? cz + nz * (d / 2) * sc : cz + tt;
        dome(b, [sx, y, sz], [nx, 0, nz], [-nz, 0, nx], (width / n) * 0.54, ((y1 - y0) / rows) * 0.52, 0.05, (i) => mulc(base, i === 0 ? 1.08 : 0.82), 2, 6);
      }
    }
  }
  sweep(b, [[cx, y1 - 0.01, cz], [cx, y1 + 0.075, cz]], roundRect(d + 0.07, w + 0.07, 0.03, 3), (_t, m) => mulc(C.terracotta, m % 4 === 3 ? 0.85 : 1), { up: [1, 0, 0], round: 0.25 });
  sweep(b, [[cx, y1 + 0.06, cz], [cx, y1 + 0.17, cz]], circleSec(0.04, 7), () => mulc(C.terracotta, 0.8), { up: [1, 0, 0], round: 0.5 });
}

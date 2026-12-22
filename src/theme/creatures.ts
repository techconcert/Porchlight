// The shared animal model (R14, #207): every animal of every world is one smooth lofted body from tail to nose (no seams where neck meets head), a big expressive head with dot eyes and a highlight, a pale belly and
// markings painted on that same surface, one strong silhouette shape per species (ears, brush, antlers, hump) and short legs that reach the ground. Models face +z with the feet at y = 0 and are drawn at their world size
// (a grown person is about 0.38 tall). Every vertex carries `aRig` = (part, a, b, c) for the shared shader (render/rig.ts): legs step without sliding, heads look round and graze, tails sway, wings beat, wheels turn.
import { Builder, RGB, V, blob, circleSec, col, mixc, mulc, smooth, sweep } from './geo';

/** Parts of the rig shader. Numbers from 10 up, so the people's own rig (theme/people.ts, 0..6) counts as not moving. */
export const RIG = {
  /** (HEAD, pivotZ, weight, pivotY): turns and nods about the neck; weight 0 is the still body. */
  HEAD: 10,
  /** (LEG, step phase offset in radians, -, hipY). */
  LEG: 11,
  /** (TAIL, rootZ, weight, rootY): sways. */
  TAIL: 12,
  /** (WING, side +1 or -1, shoulderX, shoulderY): beats while the animal flies. */
  WING: 13,
  /** (WHEEL, axleZ, radius, axleY): turns about an axle along x with the distance travelled. */
  WHEEL: 14,
} as const;

/** Where the builder frame's forward axis points: 2 for an animal mesh (+z), 0 inside a vehicle (+x, turned to +z after building). */
export type Forward = 0 | 2;

const DARK = col(0x241a1c), WHITE = col(0xffffff), PINK = col(0xe8948c), NOSE = col(0x33222a);

/** A station of the body loft, from the rump to the nose: [z, y, half width, half height]. */
export type Station = [z: number, y: number, rx: number, ry: number];

/** A point of the loft's surface: station index (fractional), angle from the top (radians, + towards +x). */
type Surf = (s: number, a: number, out?: number) => { p: V; n: V };

export interface Ctx {
  b: Builder; lod: number;
  surf: Surf;
  stations: Station[];
  /** Attach the parts added next to the body, the head (turns with it) or the tail. */
  onBody(): void; onHead(): void; onTail(z: number, y: number): void;
  ball(c: V, r: V, colour: RGB, q?: number): void;
  /** A tapering tube through points. */
  tube(pts: V[], radii: number[], colour: RGB | ((t: number) => RGB), q?: number): void;
  /** A soft flat leaf from base to tip, `w` across and `t` thick (ears, fins, flippers). */
  leaf(base: V, tip: V, w: number, t: number, colour: RGB, face?: V): void;
  /** Dot eyes with a highlight at station `s`, angle `a` off the top. */
  eyes(s: number, a: number, r: number): void;
}

export interface Creature {
  body: Station[];
  /** Station where the neck starts to turn and the one from which the head turns as a whole. */
  neck: [number, number];
  /** Coat and belly; `paint` adds markings (up: 1 on the back, -1 under the belly; s: station). */
  coat: RGB; belly: RGB;
  paint?: (c: RGB, p: V, up: number, s: number) => RGB;
  /** Legs: hip height, radius, half stance, front and hind z, colour, foot colour; `biped` has one pair; `hop` moves pairs together. */
  legs?: { hip: number; r: number; x: number; front: number; hind: number; colour: RGB; foot?: RGB; biped?: boolean; hop?: boolean; hoof?: boolean; web?: boolean };
  /** Ears, tail, antlers, spines and the face. */
  extra(c: Ctx): void;
}

const catmull = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** Station `s` of the loft, smoothed. */
function at(st: Station[], s: number): Station {
  const n = st.length, i = Math.max(0, Math.min(n - 2, Math.floor(s))), t = Math.max(0, Math.min(1, s - i));
  const p = st[Math.max(0, i - 1)]!, q = st[i]!, r = st[i + 1]!, u = st[Math.min(n - 1, i + 2)]!;
  return [0, 1, 2, 3].map((k) => { const v = catmull(p[k]!, q[k]!, r[k]!, u[k]!, t); return k < 2 ? v : Math.max(0, v); }) as Station;
}

/** The ring frame of station `s`: centre, radii, and the "up" of the section in the y-z plane. */
function ringAt(st: Station[], s: number): { z: number; y: number; rx: number; ry: number; uz: number; uy: number; tz: number; ty: number } {
  const [z, y, rx, ry] = at(st, s), a = at(st, Math.max(0, s - 0.15)), b = at(st, Math.min(st.length - 1, s + 0.15));
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tz = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
  return { z, y, rx, ry, tz, ty, uz: -ty, uy: tz };
}

/** Columns and rings per station span at each level of detail. */
const COLS = [18, 12, 7], SUBS = [3, 2, 1];

/**
 * Build one animal into `b` (through its current transform). `fwd` says which builder axis the animal's +z ends up on, for the rig pivots; inside a vehicle the rig is given in the finished (turned) frame.
 */
export function buildCreature(b: Builder, c: Creature, lod: number, fwd: Forward = 2): void {
  const st = c.body, prev = b.rig, L = c.legs;
  /** A local point in the finished frame: [forward, up]. */
  const fin = (y: number, z: number): [number, number] => { const q = b.xf([0, y, z]); return [q[fwd], q[1]]; };
  const [n0, n1] = c.neck;
  const pivot = at(st, n0), pv = fin(pivot[1], pivot[0]);
  const headW = (s: number) => smooth(n0, n1, s);
  /** Station of each local point of the loft, for the rig and the paint. */
  const rigHead = (w: number) => { b.rig = () => [RIG.HEAD, pv[0], w, pv[1]]; };
  const onBody = () => rigHead(0), onHead = () => rigHead(1);
  const onTail = (z: number, y: number) => {
    const root = fin(y, z);
    b.rig = (p) => [RIG.TAIL, root[0], Math.min(1, Math.hypot(p[2] - z, p[1] - y) / 0.08), root[1]];
  };

  const cols = COLS[lod]!, subs = SUBS[lod]!;
  const surf: Surf = (s, a, out = 1) => {
    const r = ringAt(st, s), sa = Math.sin(a), ca = Math.cos(a);
    const p: V = [r.rx * sa * out, r.y + r.uy * r.ry * ca * out, r.z + r.uz * r.ry * ca * out];
    const nx = sa / Math.max(1e-4, r.rx), nu = ca / Math.max(1e-4, r.ry), l = Math.hypot(nx, nu) || 1;
    return { p, n: [nx / l, (r.uy * nu) / l, (r.uz * nu) / l] };
  };

  const colourAt = (p: V, up: number, s: number): RGB => {
    let k = mixc(c.belly, c.coat, smooth(-0.62, -0.05, up));
    k = mulc(k, 0.94 + 0.1 * smooth(-0.2, 1, up));
    return c.paint ? c.paint(k, p, up, s) : k;
  };

  // ---- the body loft, rounded off at both ends
  {
    const rows: V[][] = [], ss: number[] = [], last = st.length - 1;
    const ring = (s: number, k = 1, shift = 0): V[] => {
      const r = ringAt(st, s);
      return Array.from({ length: cols }, (_, j): V => { const a = (j / cols) * Math.PI * 2; return [r.rx * Math.sin(a) * k, r.y + r.uy * r.ry * Math.cos(a) * k + r.ty * shift, r.z + r.uz * r.ry * Math.cos(a) * k + r.tz * shift]; });
    };
    /** The rounded end at station s, from its tip inwards (dir -1 at the rump, 1 at the nose). */
    const cap = (s: number, dir: number): V[][] => {
      const r = ringAt(st, s), d = Math.min(r.rx, r.ry) * 0.85;
      return (lod === 2 ? [1] : lod === 1 ? [1, 0.65] : [1, 0.86, 0.5]).map((k) => ring(s, Math.sqrt(1 - k * k), dir * d * k));
    };
    for (const row of cap(0, -1)) { rows.push(row); ss.push(0); }
    for (let i = 0; i < last; i++) for (let k = 0; k < subs; k++) { rows.push(ring(i + k / subs)); ss.push(i + k / subs); }
    rows.push(ring(last)); ss.push(last);
    for (const row of cap(last, 1).reverse()) { rows.push(row); ss.push(last); }
    const sOf = new Map<V, number>();
    rows.forEach((row, i) => row.forEach((p) => sOf.set(p, ss[i]!)));
    b.rig = (p) => [RIG.HEAD, pv[0], headW(sOf.get(p) ?? 0), pv[1]];
    const mid = at(st, last / 2);
    b.add(rows, (i, j, p) => colourAt(p, Math.cos((j / cols) * Math.PI * 2), ss[i]!), { wrapJ: true, inside: [0, mid[1], mid[0]] });
  }

  const ball = (ctr: V, r: V, colour: RGB, q = 1) => blob(b, ctr, r, () => colour, { rows: Math.max(2, Math.round([7, 4, 3][lod]! * q)), cols: Math.max(4, Math.round([12, 8, 5][lod]! * q)) });
  const tube = (pts: V[], radii: number[], colour: RGB | ((t: number) => RGB), q = 1) => {
    const n = pts.length - 1, rad = (t: number) => { const x = t * n, i = Math.min(n - 1, Math.floor(x)); return radii[i]! + (radii[i + 1]! - radii[i]!) * (x - i); };
    let big = 0;
    for (const r of radii) big = Math.max(big, r);
    sweep(b, pts, circleSec(big, Math.max(4, Math.round([10, 7, 5][lod]! * q))), typeof colour === 'function' ? (t) => colour(t) : () => colour, { up: [1, 0, 0], round: 0.9, full: lod === 0, scale: (t) => rad(t) / big });
  };
  const leaf = (base: V, tip: V, w: number, t: number, colour: RGB, face: V = [0, 0, 1]) => {
    const N = lod === 0 ? 10 : lod === 1 ? 7 : 5;
    const sec = Array.from({ length: N }, (_, k): [number, number] => [Math.cos((k / N) * Math.PI * 2) * w, Math.sin((k / N) * Math.PI * 2) * t]);
    const m: V = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
    sweep(b, [base, m, tip], sec, () => colour, { up: face, round: 0.6, scale: (u) => (u < 0.25 ? 0.75 : u < 0.75 ? 1 : 0.42) });
  };
  const eyes = (s: number, a: number, r: number) => {
    for (const sx of [-1, 1]) {
      const e = surf(s, a * sx), p: V = [e.p[0] + e.n[0] * r * 0.25, e.p[1] + e.n[1] * r * 0.25, e.p[2] + e.n[2] * r * 0.25];
      blob(b, p, [r, r * 1.15, r], () => DARK, { rows: [6, 4, 2][lod]!, cols: [10, 7, 4][lod]! });
      if (lod === 0) blob(b, [p[0] + e.n[0] * r * 0.75 - sx * r * 0.15, p[1] + e.n[1] * r * 0.6 + r * 0.45, p[2] + e.n[2] * r * 0.75 + r * 0.2], [r * 0.34, r * 0.34, r * 0.34], () => WHITE, { rows: 3, cols: 6 });
    }
  };

  // ---- legs and feet
  if (L) {
    const pairs = L.biped ? [L.front] : [L.front, L.hind];
    const hipFin = fin(L.hip, 0)[1];
    pairs.forEach((z, pair) => {
      for (const sx of [-1, 1]) {
        const off = L.biped ? (sx < 0 ? 0 : Math.PI) : L.hop ? pair * Math.PI * 0.7 : (sx < 0) === (pair === 0) ? 0 : Math.PI;
        b.rig = () => [RIG.LEG, off, 0, hipFin];
        const x = sx * L.x, top = L.hip + L.r * 1.2, fr = L.r * (L.hoof ? 0.95 : 1.2), fh = fr * (L.hoof ? 0.8 : 0.62);
        tube([[x, top, z], [x, L.hip * 0.55 + fh * 0.4, z + (pair ? -1 : 1) * L.r * 0.15], [x, fh, z]], [L.r * 1.25, L.r, L.r * 0.86], L.colour);
        const foot = L.foot ?? L.colour;
        if (L.web) leaf([x, fh * 0.5, z - fr * 0.4], [x, fh * 0.35, z + fr * 2.6], fr * 1.6, fh * 0.45, foot, [0, 1, 0]);
        else blob(b, [x, fh, z + (L.hoof ? 0 : fr * 0.35)], [fr, fh, fr * (L.hoof ? 1 : 1.3)], () => foot, { rows: [5, 3, 2][lod]!, cols: [10, 7, 5][lod]! });
      }
    });
  }

  onHead();
  const ctx: Ctx = { b, lod, surf, stations: st, onBody, onHead, onTail, ball, tube, leaf, eyes };
  c.extra(ctx);
  b.rig = prev;
}

// ---------------------------------------------------------------------------------------------- the shape shared by four-legged animals

export interface Quad {
  /** Trunk length and half sizes, hip height. */
  len: number; w: number; h: number; hip: number;
  /** Head radius, how far it rises over the trunk's middle and reaches past the chest; muzzle length and radius. */
  head: number; up: number; reach: number; muzzle: number; snout: number;
  /** Extra height of the shoulders and of the haunches (hump, rabbit's rump). */
  withers?: number; rump?: number;
  neck?: number;
}

/** The loft of a four-legged animal: rump, belly, chest, neck, skull, muzzle. Stations 0..3 trunk, 4 neck, 5..7 head, 8..9 muzzle. */
export function quad(q: Quad): { body: Station[]; neck: [number, number]; hy: number; hz: number; cy: number } {
  const cy = q.hip + q.h * 0.82, hy = cy + q.up, hz = q.len / 2 + q.reach, r = q.head, nr = q.neck ?? r * 0.72;
  const front = q.len / 2;
  const body: Station[] = [
    [-front, cy + (q.rump ?? 0) * 0.5, q.w * 0.66, q.h * 0.66],
    [-front * 0.55, cy + (q.rump ?? 0), q.w, q.h + (q.rump ?? 0) * 0.3],
    [front * 0.1, cy, q.w * 0.93, q.h * 0.93],
    [front * 0.7, cy + (q.withers ?? 0), q.w * 0.9, q.h * 0.9 + (q.withers ?? 0) * 0.5],
    [(front + hz - r) / 2, (cy + hy) / 2 + q.h * 0.06, nr, nr],
    [hz - r * 0.62, hy, r * 0.86, r * 0.82],
    [hz, hy + r * 0.04, r, r * 0.93],
    [hz + r * 0.6, hy - r * 0.06, r * 0.8, r * 0.74],
    [hz + r * 0.86 + q.muzzle * 0.35, hy - r * 0.3, q.snout, q.snout * 0.82],
    [hz + r * 0.86 + q.muzzle, hy - r * 0.33, q.snout * 0.6, q.snout * 0.52],
  ];
  return { body, neck: [3, 5], hy, hz, cy };
}

/** A round nose on the tip of the muzzle. */
const nose = (c: Ctx, r: number, colour = NOSE) => { const t = c.stations[c.stations.length - 1]!; c.ball([0, t[1] + t[3] * 0.35, t[0] + t[3] * 0.45], [r * 1.15, r * 0.85, r], colour, 0.7); };
/** Upright pointed or round ears on the skull, with an inner colour. */
const ears = (c: Ctx, o: { s?: number; a: number; len: number; w: number; out?: number; back?: number; colour: RGB; inner?: RGB; tip?: RGB }) => {
  for (const sx of [-1, 1]) {
    const e = c.surf(o.s ?? 5.7, o.a * sx, 0.86), tip: V = [e.p[0] + sx * (o.out ?? 0), e.p[1] + o.len, e.p[2] - (o.back ?? 0)];
    c.leaf(e.p, tip, o.w, o.w * 0.42, o.colour);
    if (o.inner && c.lod < 2) c.leaf([e.p[0], e.p[1] + o.len * 0.12, e.p[2] + o.w * 0.26], [tip[0] - sx * (o.out ?? 0) * 0.15, tip[1] - o.len * 0.14, tip[2] + o.w * 0.26], o.w * 0.55, o.w * 0.24, o.inner);
    if (o.tip && c.lod < 2) c.leaf([e.p[0] + sx * (o.out ?? 0) * 0.62, e.p[1] + o.len * 0.62, e.p[2] - (o.back ?? 0) * 0.62], [tip[0] + sx * (o.out ?? 0) * 0.04, tip[1] + o.len * 0.03, tip[2]], o.w * 0.66, o.w * 0.36, o.tip);
  }
};
/** A tail from the rump: points relative to the trunk's end. */
const tail = (c: Ctx, pts: V[], radii: number[], colour: RGB | ((t: number) => RGB)) => {
  const r = c.stations[0]!, root: V = [0, r[1], r[0]];
  c.onTail(root[2], root[1]);
  c.tube(pts.map((p): V => [p[0], root[1] + p[1], root[2] + p[2]]), radii, colour);
  c.onHead();
};

// ---------------------------------------------------------------------------------------------- the species

const fox = (): Creature => {
  const q = quad({ len: 0.17, w: 0.06, h: 0.058, hip: 0.07, head: 0.068, up: 0.072, reach: 0.038, muzzle: 0.05, snout: 0.02 });
  const orange = col(0xe0701f), cream = col(0xfbf0dc), sock = col(0x3a2622);
  return {
    body: q.body, neck: q.neck, coat: orange, belly: cream,
    paint: (k, p, up, s) => (s > 5.4 ? mixc(k, cream, smooth(q.hy - 0.004, q.hy - 0.03, p[1])) : mixc(k, cream, smooth(2.6, 3.6, s) * smooth(0.3, -0.2, up))),
    legs: { hip: 0.07, r: 0.018, x: 0.038, front: 0.055, hind: -0.06, colour: sock, foot: sock },
    extra: (c) => {
      c.eyes(6.55, 0.72, 0.0135); nose(c, 0.0125);
      ears(c, { a: 0.62, len: 0.074, w: 0.026, out: 0.016, colour: orange, inner: cream, tip: sock });
      tail(c, [[0, 0, 0.02], [0, 0.012, -0.055], [0, 0.04, -0.11], [0, 0.085, -0.145]], [0.022, 0.048, 0.046, 0.008], (t) => (t > 0.7 ? cream : orange));
    },
  };
};

const rabbit = (): Creature => {
  const q = quad({ len: 0.1, w: 0.056, h: 0.058, hip: 0.038, head: 0.058, up: 0.062, reach: 0.026, muzzle: 0.012, snout: 0.022, rump: 0.012 });
  const fur = col(0xbfa07a), cream = col(0xf6ecd8);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: cream,
    paint: (k, p, _up, s) => (s > 6.4 ? mixc(k, cream, smooth(q.hy - 0.008, q.hy - 0.03, p[1])) : k),
    legs: { hip: 0.038, r: 0.018, x: 0.032, front: 0.032, hind: -0.034, colour: fur, foot: cream, hop: true },
    extra: (c) => {
      c.eyes(6.4, 0.85, 0.0125); nose(c, 0.008, PINK);
      ears(c, { a: 0.42, len: 0.125, w: 0.021, out: 0.022, back: 0.03, colour: fur, inner: PINK });
      for (const sx of [-1, 1]) c.ball([sx * 0.042, 0.042, -0.02], [0.022, 0.034, 0.04], mulc(fur, 0.97));
      tail(c, [[0, 0.004, 0.012], [0, 0.016, -0.018]], [0.022, 0.028], WHITE);
    },
  };
};

const badger = (): Creature => {
  const q = quad({ len: 0.19, w: 0.085, h: 0.064, hip: 0.046, head: 0.064, up: 0.028, reach: 0.036, muzzle: 0.042, snout: 0.022 });
  const grey = col(0x8f8b86), white = col(0xf6f2ea), black = col(0x2a2628);
  return {
    body: q.body, neck: q.neck, coat: grey, belly: col(0x45403e),
    // white face with two black stripes through the eyes to the ears
    paint: (k, p, _up, s) => {
      if (s < 4) return k;
      const x = Math.abs(p[0]) / 0.064, band = smooth(0.2, 0.34, x) * (1 - smooth(0.74, 0.9, x)) * smooth(q.hy - 0.028, q.hy - 0.008, p[1]);
      return mixc(k, mixc(white, black, band), smooth(4, 4.8, s));
    },
    legs: { hip: 0.046, r: 0.023, x: 0.052, front: 0.062, hind: -0.062, colour: black, foot: black },
    extra: (c) => {
      c.eyes(6.7, 0.55, 0.011); nose(c, 0.015);
      ears(c, { a: 0.85, len: 0.03, w: 0.021, out: 0.008, colour: black, inner: white });
      tail(c, [[0, 0, 0.02], [0, -0.006, -0.04], [0, -0.012, -0.062]], [0.03, 0.034, 0.008], (t) => (t > 0.45 ? white : grey));
    },
  };
};

const hedgehog = (): Creature => {
  const q = quad({ len: 0.11, w: 0.07, h: 0.062, hip: 0.024, head: 0.042, up: -0.012, reach: 0.04, muzzle: 0.038, snout: 0.012 });
  const face = col(0xe8d2ac), quill = col(0x6a5036), tip = col(0xead9b4);
  return {
    body: q.body, neck: q.neck, coat: quill, belly: face,
    paint: (k, p, _up, s) => mixc(k, face, smooth(3.4, 4.6, s) * smooth(q.hy + 0.03, q.hy + 0.005, p[1])),
    legs: { hip: 0.024, r: 0.014, x: 0.036, front: 0.036, hind: -0.036, colour: face, foot: face },
    extra: (c) => {
      c.eyes(6.5, 0.7, 0.0095); nose(c, 0.0105);
      ears(c, { s: 5.2, a: 0.95, len: 0.02, w: 0.014, out: 0.008, colour: face, inner: PINK });
      // a coat of soft cream-tipped quills over the back
      c.onBody();
      const n = c.lod === 0 ? 150 : c.lod === 1 ? 60 : 18, len = c.lod === 2 ? 0.038 : 0.03;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, s = 0.05 + u * 4.1, a = ((i * 0.618034) % 1) * 3.4 - 1.7;
        const e = c.surf(s, a, 0.92), d: V = [e.n[0] * 0.8, e.n[1] * 0.8 + 0.15, e.n[2] * 0.8 - 0.6];
        c.tube([e.p, [e.p[0] + d[0] * len, e.p[1] + d[1] * len, e.p[2] + d[2] * len]], [c.lod === 2 ? 0.018 : 0.0105, 0.0012], (t) => mixc(quill, tip, smooth(0.45, 1, t)), 0.5);
      }
      c.onHead();
    },
  };
};

const squirrel = (): Creature => {
  const q = quad({ len: 0.09, w: 0.042, h: 0.048, hip: 0.038, head: 0.05, up: 0.064, reach: 0.022, muzzle: 0.014, snout: 0.018 });
  const red = col(0xd0662a), cream = col(0xfaeedc);
  return {
    body: q.body, neck: q.neck, coat: red, belly: cream,
    paint: (k, p, up, s) => (s > 5.8 ? mixc(k, cream, smooth(q.hy - 0.006, q.hy - 0.028, p[1])) : mixc(k, cream, smooth(1.6, 3, s) * smooth(0.25, -0.3, up))),
    legs: { hip: 0.038, r: 0.014, x: 0.028, front: 0.03, hind: -0.03, colour: red, foot: mulc(red, 0.85), hop: true },
    extra: (c) => {
      c.eyes(6.45, 0.82, 0.012); nose(c, 0.0075);
      ears(c, { a: 0.6, len: 0.048, w: 0.017, out: 0.01, colour: red, inner: PINK, tip: mulc(red, 0.55) });
      for (const sx of [-1, 1]) c.ball([sx * 0.032, 0.046, -0.02], [0.019, 0.03, 0.034], mulc(red, 0.97));
      // the great plume, up the back and curling over
      tail(c, [[0, 0, 0.01], [0, 0.02, -0.05], [0, 0.09, -0.07], [0, 0.16, -0.045], [0, 0.175, 0.01]], [0.018, 0.038, 0.05, 0.044, 0.018], (t) => mixc(red, mixc(red, cream, 0.55), smooth(0.55, 1, t)));
    },
  };
};

const beaver = (): Creature => {
  const q = quad({ len: 0.17, w: 0.08, h: 0.07, hip: 0.036, head: 0.062, up: 0.048, reach: 0.028, muzzle: 0.022, snout: 0.032 });
  const brown = col(0x8a5c34), tan = col(0xc49a6a), dark = col(0x453024);
  return {
    body: q.body, neck: q.neck, coat: brown, belly: tan,
    paint: (k, p, _up, s) => (s > 6.6 ? mixc(k, tan, smooth(q.hy - 0.002, q.hy - 0.026, p[1])) : k),
    legs: { hip: 0.036, r: 0.022, x: 0.05, front: 0.052, hind: -0.052, colour: dark, foot: dark },
    extra: (c) => {
      c.eyes(6.55, 0.68, 0.0115); nose(c, 0.015);
      ears(c, { a: 0.82, len: 0.022, w: 0.016, out: 0.008, colour: mulc(brown, 0.8), inner: tan });
      const t = c.stations[c.stations.length - 1]!;
      for (const sx of [-1, 1]) c.ball([sx * 0.0085, t[1] - t[3] * 0.95, t[0] + 0.004], [0.0078, 0.0135, 0.006], col(0xf7b94a), 0.6);
      // the flat paddle tail, lying on the ground behind
      c.onTail(c.stations[0]![0], c.stations[0]![1]);
      c.leaf([0, c.stations[0]![1] - 0.01, c.stations[0]![0] - 0.005], [0, 0.012, c.stations[0]![0] - 0.135], 0.052, 0.012, dark, [0, 1, 0]);
      c.onHead();
    },
  };
};

/** Roe deer; `stag` adds antlers, `fawn` the white spots. */
const deer = (kind: 'doe' | 'stag' | 'fawn'): Creature => {
  const q = quad({ len: 0.22, w: 0.068, h: 0.078, hip: 0.15, head: 0.064, up: 0.17, reach: 0.062, muzzle: 0.052, snout: 0.022, neck: 0.036 });
  const fur = col(kind === 'stag' ? 0xa87040 : 0xc48a4e), cream = col(0xf8ecd4), dark = col(0x5a3c28);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: cream,
    paint: (k, p, up, s) => {
      if (s < 1) k = mixc(k, WHITE, smooth(1, 0.2, s) * smooth(0.5, -0.2, up - 0.3)); // the white rump
      if (kind === 'fawn' && s < 3.4 && up > 0.25) { const n = Math.sin(p[2] * 150 + Math.abs(p[0]) * 90) * Math.sin(p[0] * 170 + p[2] * 40); if (n > 0.55) k = mixc(k, WHITE, 0.85); }
      return s > 6.8 ? mixc(k, cream, smooth(q.hy - 0.006, q.hy - 0.024, p[1])) : k;
    },
    legs: { hip: 0.15, r: 0.018, x: 0.04, front: 0.078, hind: -0.082, colour: fur, foot: dark, hoof: true },
    extra: (c) => {
      c.eyes(6.4, 0.95, 0.0125); nose(c, 0.015);
      ears(c, { s: 5.5, a: 0.95, len: 0.052, w: 0.026, out: 0.058, back: 0.012, colour: fur, inner: cream, tip: dark });
      tail(c, [[0, 0.02, 0.012], [0, 0.03, -0.024], [0, 0.018, -0.04]], [0.024, 0.026, 0.008], WHITE);
      if (kind !== 'stag') return;
      // antlers: a beam sweeping up and out with two tines on each side
      const bone = col(0xecdcb4);
      for (const sx of [-1, 1]) {
        const e = c.surf(5.9, 0.42 * sx, 0.9).p, m: V = [e[0] + sx * 0.04, e[1] + 0.07, e[2] - 0.025], t: V = [e[0] + sx * 0.074, e[1] + 0.145, e[2] - 0.005];
        c.tube([e, m, t], [0.012, 0.0095, 0.0055], bone);
        c.tube([[(e[0] + m[0]) / 2, (e[1] + m[1]) / 2, (e[2] + m[2]) / 2], [m[0] + sx * 0.002, m[1] + 0.012, m[2] + 0.055]], [0.008, 0.0045], bone, 0.7);
        c.tube([m, [m[0] + sx * 0.05, m[1] + 0.042, m[2] - 0.028]], [0.0085, 0.0045], bone, 0.7);
      }
    },
  };
};

const otter = (): Creature => {
  const q = quad({ len: 0.23, w: 0.05, h: 0.048, hip: 0.036, head: 0.052, up: 0.06, reach: 0.038, muzzle: 0.018, snout: 0.03 });
  const fur = col(0x7a5236), cream = col(0xecd8b6);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: cream,
    paint: (k, p, up, s) => (s > 5 ? mixc(k, cream, smooth(q.hy - 0.002, q.hy - 0.022, p[1])) : mixc(k, cream, smooth(1.8, 3.4, s) * smooth(0.2, -0.3, up))),
    legs: { hip: 0.036, r: 0.016, x: 0.033, front: 0.072, hind: -0.076, colour: mulc(fur, 0.82), foot: mulc(fur, 0.6) },
    extra: (c) => {
      c.eyes(6.55, 0.68, 0.0105); nose(c, 0.0135);
      ears(c, { a: 0.95, len: 0.018, w: 0.014, out: 0.008, colour: mulc(fur, 0.8), inner: cream });
      tail(c, [[0, 0, 0.02], [0, -0.02, -0.07], [0, -0.038, -0.14], [0, -0.04, -0.19]], [0.038, 0.03, 0.019, 0.004], fur);
    },
  };
};

const owl = (): Creature => {
  // upright: the loft runs from the tail up through the belly into a broad round head
  const brown = col(0x9c7448), cream = col(0xf2e2bc), dark = col(0x6a4a2c), beakC = col(0xf0a63a);
  const body: Station[] = [
    [-0.06, 0.05, 0.022, 0.02], [-0.03, 0.078, 0.062, 0.054], [-0.002, 0.112, 0.074, 0.07],
    [0.004, 0.155, 0.063, 0.06], [0.006, 0.19, 0.072, 0.064], [0.008, 0.222, 0.064, 0.056], [0.008, 0.245, 0.034, 0.03],
  ];
  return {
    body, neck: [2.4, 3.6], coat: brown, belly: brown,
    paint: (k, p, _up, s) => {
      if (s < 3.1 && p[2] > 0.014) { const speckle = Math.sin(p[1] * 330) * Math.sin(p[0] * 250) > 0.4 ? dark : cream; return mixc(k, mixc(cream, speckle, 0.7), smooth(0.014, 0.04, p[2])); }
      return k;
    },
    legs: { hip: 0.05, r: 0.011, x: 0.028, front: 0.0, hind: 0, colour: beakC, foot: beakC, biped: true },
    extra: (c) => {
      for (const sx of [-1, 1]) {
        c.ball([sx * 0.032, 0.195, 0.054], [0.035, 0.036, 0.018], cream);
        c.ball([sx * 0.029, 0.197, 0.07], [0.02, 0.022, 0.008], col(0xffc838), 0.8);
        c.ball([sx * 0.028, 0.197, 0.077], [0.0115, 0.013, 0.006], DARK, 0.7);
        if (c.lod === 0) c.ball([sx * 0.028 - 0.004, 0.203, 0.082], [0.0038, 0.0038, 0.0025], WHITE, 0.5);
        c.leaf([sx * 0.045, 0.232, 0.004], [sx * 0.078, 0.288, -0.006], 0.019, 0.008, dark);
      }
      c.tube([[0, 0.182, 0.066], [0, 0.17, 0.083], [0, 0.156, 0.082]], [0.012, 0.008, 0.002], beakC);
      c.onBody();
      for (const sx of [-1, 1]) c.leaf([sx * 0.066, 0.15, 0.002], [sx * 0.05, 0.052, -0.07], 0.042, 0.016, dark, [1, 0, 0]);
      c.leaf([0, 0.072, -0.052], [0, 0.028, -0.11], 0.032, 0.01, dark, [0, 1, 0]);
    },
  };
};

const mole = (): Creature => {
  const q = quad({ len: 0.11, w: 0.058, h: 0.052, hip: 0.022, head: 0.046, up: -0.002, reach: 0.03, muzzle: 0.04, snout: 0.013 });
  const velvet = col(0x4a4652);
  return {
    body: q.body, neck: q.neck, coat: velvet, belly: col(0x716a74),
    paint: (k, _p, _up, s) => (s > 7.6 ? mixc(k, PINK, smooth(7.6, 8.2, s)) : k),
    legs: { hip: 0.022, r: 0.013, x: 0.036, front: 0.034, hind: -0.034, colour: PINK, foot: PINK },
    extra: (c) => {
      c.eyes(6.8, 0.6, 0.0065); nose(c, 0.0095, mulc(PINK, 1.05));
      // big pink spade hands turned out
      for (const sx of [-1, 1]) c.leaf([sx * 0.038, 0.03, 0.045], [sx * 0.082, 0.016, 0.084], 0.024, 0.008, PINK, [0, 1, 0]);
      tail(c, [[0, 0, 0.01], [0, 0.004, -0.026], [0, 0.018, -0.042]], [0.009, 0.007, 0.004], PINK);
    },
  };
};

const boar = (): Creature => {
  const q = quad({ len: 0.23, w: 0.09, h: 0.086, hip: 0.075, head: 0.076, up: 0.018, reach: 0.05, muzzle: 0.056, snout: 0.033, withers: 0.026, neck: 0.066 });
  const fur = col(0x5f4a3e), dark = col(0x33251f), snout = col(0xd99a88);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: col(0x7a6354),
    paint: (k, _p, up, s) => (s > 8.2 ? snout : mixc(k, dark, smooth(0.7, 0.98, up) * (s < 6 ? 1 : 0.4))),
    legs: { hip: 0.075, r: 0.023, x: 0.054, front: 0.074, hind: -0.078, colour: fur, foot: dark, hoof: true },
    extra: (c) => {
      c.eyes(6.55, 0.78, 0.0115);
      const t = c.stations[c.stations.length - 1]!;
      for (const sx of [-1, 1]) {
        c.ball([sx * 0.011, t[1] + 0.002, t[0] + t[3] * 0.75], [0.0058, 0.0075, 0.004], DARK, 0.6);
        c.tube([[sx * 0.028, t[1] - 0.012, t[0] - 0.022], [sx * 0.046, t[1] - 0.008, t[0] - 0.012], [sx * 0.05, t[1] + 0.022, t[0] - 0.018]], [0.009, 0.0065, 0.0015], col(0xfbf4e0), 0.7);
      }
      ears(c, { s: 5.3, a: 0.75, len: 0.056, w: 0.027, out: 0.032, colour: dark, inner: snout });
      c.onBody();
      // the bristly ridge
      const n = c.lod === 2 ? 5 : 11;
      for (let i = 0; i < n; i++) { const e = c.surf(0.6 + (i * 3.8) / (n - 1), 0, 0.93).p; c.leaf(e, [0, e[1] + 0.044, e[2] - 0.022], 0.012, 0.009, dark, [1, 0, 0]); }
      tail(c, [[0, 0.02, 0.01], [0, 0.02, -0.028], [0, -0.012, -0.044]], [0.01, 0.007, 0.011], dark);
    },
  };
};

const bear = (): Creature => {
  const q = quad({ len: 0.25, w: 0.112, h: 0.108, hip: 0.085, head: 0.096, up: 0.06, reach: 0.05, muzzle: 0.036, snout: 0.038, withers: 0.026, neck: 0.076 });
  const fur = col(0x8a5a38), tan = col(0xd0a878);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: mulc(fur, 1.1),
    paint: (k, p, _up, s) => (s > 7 ? mixc(k, tan, smooth(7, 7.6, s)) : s > 1.8 && s < 3.6 ? mixc(k, tan, 0.5 * smooth(q.cy - 0.02, q.cy - 0.07, p[1]) * smooth(0.06, 0.1, p[2])) : k),
    legs: { hip: 0.085, r: 0.036, x: 0.068, front: 0.082, hind: -0.082, colour: fur, foot: mulc(fur, 0.75) },
    extra: (c) => {
      c.eyes(6.6, 0.68, 0.0135); nose(c, 0.021);
      ears(c, { s: 5.6, a: 0.82, len: 0.046, w: 0.033, out: 0.022, colour: fur, inner: tan });
      tail(c, [[0, 0.02, 0.01], [0, 0.012, -0.03]], [0.026, 0.02], fur);
    },
  };
};

/** Wildwood's species in the order of `residents.species` (household kinds), then the herd animals that are not households. */
export const WILD = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer', 'otter', 'owl', 'mole', 'boar', 'bear'] as const;
export type WildName = (typeof WILD)[number];
export const CREATURES = {
  fox, rabbit, badger, hedgehog, squirrel, beaver, deer: () => deer('doe'), otter, owl, mole, boar, bear,
  stag: () => deer('stag'), fawn: () => deer('fawn'),
} satisfies Record<string, () => Creature>;
export type CreatureName = keyof typeof CREATURES;

/** Hip height and nose-to-tail reach of an animal (for spacing and step rates). */
export const hipOf = (name: CreatureName): number => CREATURES[name]().legs?.hip ?? 0.05;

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
  /** (PROP, a, axis, b): turns by itself while the vehicle is out: axis 0 about the forward axis through (side a, height b), 1 about the upright axis through (side b, forward a). */
  PROP: 15,
  /** (RIDER): a driver or passenger; gone while the vehicle is parked. */
  RIDER: 16,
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
  /** A wing on the side `sx` that beats about its shoulder at (x, y). */
  onWing(sx: number, x: number, y: number): void;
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
  /** Draw it this much smaller or larger than its stations are written (birds: a gull beside a person). */
  size?: number;
  /** A big animal the player looks at closely: more segments near. */
  fine?: boolean;
  /** How far up it sits on its haunches (1: just so the forelegs stand straight). */
  sits?: number;
  /** Legs: hip height, radius, half stance, front and hind z, colour, foot colour; `biped` has one pair; `hop` moves pairs together. */
  legs?: { hip: number; r: number; x: number; front: number; hind: number; colour: RGB; foot?: RGB; biped?: boolean; hop?: boolean; hoof?: boolean; web?: boolean; claws?: RGB };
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
const COLS = [18, 12, 5], SUBS = [3, 2, 1];

/**
 * Build one animal into `b` (through its current transform). `fwd` says which builder axis the animal's +z ends up on, for the rig pivots; inside a vehicle the rig is given in the finished (turned) frame.
 */
export function buildCreature(b: Builder, c: Creature, lod: number, fwd: Forward = 2): void {
  const st = c.body, prev = b.rig, L = c.legs, xf = b.xf, size = c.size ?? 1;
  if (size !== 1) b.xf = (p) => xf([p[0] * size, p[1] * size, p[2] * size]);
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

  const onWing = (sx: number, x: number, y: number) => { const q = b.xf([x * sx, y, 0]); b.rig = () => [RIG.WING, sx, q[2 - fwd]!, q[1]]; };
  const more = c.fine && lod === 0, cols = more ? 28 : COLS[lod]!, subs = more ? 5 : SUBS[lod]!;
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
    sweep(b, pts, circleSec(big, Math.max(4, Math.round([10, 7, 4][lod]! * q))), typeof colour === 'function' ? (t) => colour(t) : () => colour, { up: [1, 0, 0], round: 0.9, full: lod === 0, scale: (t) => rad(t) / big });
  };
  const leaf = (base: V, tip: V, w: number, t: number, colour: RGB, face: V = [0, 0, 1]) => {
    const N = lod === 0 ? 10 : lod === 1 ? 7 : 4;
    const sec = Array.from({ length: N }, (_, k): [number, number] => [Math.cos((k / N) * Math.PI * 2) * w, Math.sin((k / N) * Math.PI * 2) * t]);
    const m: V = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
    sweep(b, [base, m, tip], sec, () => colour, { up: face, round: 0.6, scale: (u) => (u < 0.25 ? 0.75 : u < 0.75 ? 1 : 0.42) });
  };
  const eyes = (s: number, a: number, r: number) => {
    if (lod === 2) return; // (under a pixel from that far)
    for (const sx of [-1, 1]) {
      const e = surf(s, Math.min(1.4, a + 0.26) * sx), p: V = [e.p[0] + e.n[0] * r * 0.25, e.p[1] + e.n[1] * r * 0.25, e.p[2] + e.n[2] * r * 0.25];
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
        if (L.claws && lod === 0) for (const d of [-0.55, 0, 0.55]) blob(b, [x + d * fr, fh * 0.55, z + fr * (1.45 - 0.2 * Math.abs(d))], [fr * 0.13, fr * 0.13, fr * 0.26], () => L.claws!, { rows: 4, cols: 6 });
        if (L.web) leaf([x, fh * 0.5, z - fr * 0.4], [x, fh * 0.35, z + fr * 2.6], fr * 1.6, fh * 0.45, foot, [0, 1, 0]);
        else blob(b, [x, fh, z + (L.hoof ? 0 : fr * 0.35)], [fr, fh, fr * (L.hoof ? 1 : 1.3)], () => foot, { rows: [5, 3, 2][lod]!, cols: [10, 7, 5][lod]! });
      }
    });
  }

  onHead();
  const ctx: Ctx = { b, lod, surf, stations: st, onBody, onHead, onTail, onWing, ball, tube, leaf, eyes };
  c.extra(ctx);
  b.rig = prev;
  b.xf = xf;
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

/** A desert fox: small, sand-pale, with ears as long as its head is wide and a dark-tipped brush. */
const fennec = (): Creature => {
  const q = quad({ len: 0.13, w: 0.048, h: 0.048, hip: 0.06, head: 0.058, up: 0.064, reach: 0.032, muzzle: 0.036, snout: 0.015 });
  const fur = col(0xeab46c), cream = col(0xfff4e0), tip = col(0x5a3a28);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: cream,
    paint: (k, p, up, s) => (s > 5.4 ? mixc(k, cream, smooth(q.hy - 0.004, q.hy - 0.028, p[1])) : mixc(k, cream, smooth(2.6, 3.6, s) * smooth(0.3, -0.2, up))),
    legs: { hip: 0.06, r: 0.012, x: 0.03, front: 0.042, hind: -0.046, colour: fur, foot: cream },
    extra: (c) => {
      c.eyes(6.55, 0.72, 0.012); nose(c, 0.0095);
      ears(c, { a: 0.72, len: 0.11, w: 0.038, out: 0.046, colour: fur, inner: col(0xf0a090), tip: fur });
      tail(c, [[0, 0, 0.016], [0, 0.006, -0.045], [0, 0.03, -0.09], [0, 0.065, -0.115]], [0.018, 0.034, 0.032, 0.006], (t) => (t > 0.72 ? tip : fur));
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

/** A brown bear: one smooth body with a high shoulder hump that flows into a broad head, a short pale muzzle, round ears set wide on top, brows over bright eyes, heavy paws with claws. */
const bear = (): Creature => {
  const fur = col(0x8d5a34), tan = col(0xdcb482), dark = col(0x4e3020);
  const body: Station[] = [
    [-0.14, 0.168, 0.072, 0.072], [-0.082, 0.174, 0.106, 0.103], [-0.008, 0.176, 0.11, 0.108], [0.068, 0.19, 0.109, 0.116],
    [0.128, 0.206, 0.095, 0.097], [0.168, 0.221, 0.093, 0.088], [0.208, 0.226, 0.096, 0.089], [0.244, 0.215, 0.078, 0.072], [0.276, 0.196, 0.048, 0.042], [0.304, 0.19, 0.031, 0.027],
  ];
  return {
    body, neck: [3, 5.4], coat: fur, belly: mixc(fur, tan, 0.45), fine: true, sits: 1.3,
    paint: (k, p, up, s) => {
      // soft clumps of lighter and darker fur, a darker saddle over the hump, a pale muzzle and chest
      const tone = Math.sin(p[0] * 71 + p[2] * 43) * Math.sin(p[1] * 67 - p[2] * 31) * 0.6 + Math.sin(p[0] * 29 - p[1] * 41 + p[2] * 53) * 0.4;
      k = mixc(mulc(k, 1 + 0.07 * tone), dark, 0.25 * smooth(0.55, 1, up) * (1 - smooth(4, 5.5, s)));
      if (s > 2.4 && s < 5) k = mixc(k, tan, 0.55 * smooth(-0.35, -0.85, up));
      return mixc(k, tan, smooth(7.15, 7.75, s) * smooth(0.236, 0.214, p[1]));
    },
    legs: { hip: 0.085, r: 0.037, x: 0.061, front: 0.078, hind: -0.085, colour: mulc(fur, 0.9), foot: mulc(fur, 0.7), claws: col(0xf0dfc0) },
    extra: (c) => {
      c.eyes(6.9, 0.6, 0.0125); nose(c, 0.022);
      for (const sx of [-1, 1]) {
        const brow = c.surf(6.75, sx * 0.6, 1.0), e = c.surf(5.55, sx * 0.78, 0.98);
        c.ball([brow.p[0], brow.p[1] + 0.006, brow.p[2]], [0.019, 0.008, 0.012], mulc(fur, 1.3), 0.7);
        // round ears, cupped to the front
        c.ball([e.p[0] + sx * 0.006, e.p[1] + 0.018, e.p[2]], [0.031, 0.032, 0.017], fur);
        c.ball([e.p[0] + sx * 0.006, e.p[1] + 0.019, e.p[2] + 0.011], [0.019, 0.02, 0.009], tan, 0.8);
      }
      c.tube([[0, 0.175, 0.29], [0, 0.173, 0.3]], [0.004, 0.003], dark, 0.5); // the mouth
      tail(c, [[0, 0.02, 0.012], [0, 0.016, -0.024]], [0.028, 0.022], fur);
    },
  };
};

// ---------------------------------------------------------------------------------------------- birds

export interface Bird { coat: RGB; belly: RGB; head: RGB; beak: RGB; feet: RGB; wing: RGB; /** Body length, half sizes, hip, head radius and height over the body, beak length and width. */ len: number; w: number; h: number; hip: number; r: number; up: number; beakL: number; beakW: number; paint?: Creature['paint']; flying?: boolean; web?: boolean; tailUp?: number; crest?: RGB; size?: number }

/** A bird: tail, round breast, neck, a big head and the beak, all one loft; folded wings on the flanks, or spread ones that beat. */
export const fowl = (o: Bird): Creature => {
  const cy = o.hip + o.h * 0.8, hy = cy + o.up, hz = o.len * 0.42, r = o.r;
  const body: Station[] = [
    [-o.len * 0.62, cy + o.h * (o.tailUp ?? 0.5), o.w * 0.3, o.h * 0.16],
    [-o.len * 0.34, cy + o.h * 0.08, o.w * 0.82, o.h * 0.72],
    [o.len * 0.02, cy - o.h * 0.02, o.w, o.h],
    [o.len * 0.3, cy + o.h * 0.14, o.w * 0.78, o.h * 0.82],
    [(o.len * 0.34 + hz) / 2, (cy + hy) / 2 + o.h * 0.14, r * 0.66, r * 0.66],
    [hz - r * 0.3, hy, r * 0.92, r * 0.9],
    [hz + r * 0.3, hy + r * 0.04, r * 0.94, r * 0.9],
    [hz + r * 0.85, hy - r * 0.14, r * 0.5, r * 0.44],
    [hz + r * 0.9 + o.beakL * 0.25, hy - r * 0.22, o.beakW, o.beakW * 0.55],
    [hz + r * 0.9 + o.beakL, hy - r * 0.3, o.beakW * 0.55, o.beakW * 0.28],
  ];
  return {
    body, neck: [3, 5], coat: o.coat, belly: o.belly, size: o.size,
    paint: (k, p, up, s) => {
      if (s > 7.35) return o.beak;
      if (s > 4) k = mixc(k, o.head, smooth(4, 4.5, s));
      return o.paint ? o.paint(k, p, up, s) : k;
    },
    legs: { hip: o.hip + o.h * 0.1, r: Math.max(0.006, o.w * 0.13), x: o.w * 0.42, front: 0, hind: 0, colour: o.feet, foot: o.feet, biped: true, web: o.web },
    extra: (c) => {
      c.eyes(6.1, 0.92, r * 0.2);
      if (o.crest) c.leaf([0, hy + r * 0.8, hz], [0, hy + r * 1.35, hz - r * 1.2], r * 0.28, r * 0.12, o.crest, [1, 0, 0]);
      for (const sx of [-1, 1]) {
        if (o.flying) {
          c.onWing(sx, o.w * 0.7, cy + o.h * 0.2);
          c.leaf([sx * o.w * 0.6, cy + o.h * 0.25, o.len * 0.04], [sx * (o.w + o.len * 0.75), cy + o.h * 0.3, -o.len * 0.14], o.len * 0.2, o.h * 0.09, o.wing, [0, 1, 0]);
        } else {
          c.onBody();
          c.leaf([sx * o.w * 0.9, cy + o.h * 0.22, o.len * 0.22], [sx * o.w * 0.62, cy + o.h * 0.3, -o.len * 0.46], o.h * 0.56, o.w * 0.2, o.wing, [sx, 0.15, 0]);
        }
      }
      c.onTail(body[0]![0], body[0]![1]);
      c.leaf([0, body[0]![1], body[0]![0] + 0.012], [0, body[0]![1] + o.h * 0.22, body[0]![0] - o.len * 0.26], o.w * 0.52, o.h * 0.1, o.wing, [0, 1, 0]);
      c.onHead();
    },
  };
};

const songbird = (flying = false): Creature => fowl({ size: 0.4, len: 0.11, w: 0.046, h: 0.044, hip: 0.022, r: 0.038, up: 0.036, beakL: 0.02, beakW: 0.011, coat: col(0x5a7fb8), belly: col(0xfae8d0), head: col(0x4f70ac), beak: col(0xf5a630), feet: col(0x8a6248), wing: col(0x3c5a8c), flying, tailUp: 0.75 });
const duckShape = { size: 0.66, len: 0.19, w: 0.066, h: 0.052, hip: 0.028, r: 0.043, up: 0.082, beakL: 0.032, beakW: 0.022, feet: col(0xf08a24), web: true, tailUp: 0.75 };
/** A mallard drake: glossy green head, white collar, chestnut breast, grey flanks, yellow bill. */
const drake = (): Creature => fowl({ ...duckShape, coat: col(0xb9bcc0), belly: col(0xece8e0), head: col(0x1f8a5c), beak: col(0xf6c02c), wing: col(0x808790),
  paint: (k, p, _up, s) => (s > 3.7 && s < 4.25 ? WHITE : s > 2.3 && s <= 3.7 ? mixc(k, col(0x8a4a30), smooth(2.3, 2.9, s)) : p[2] < -0.085 ? col(0x2c2a30) : k) });
/** A white farm duck with an orange bill. */
const duck = (): Creature => fowl({ ...duckShape, coat: col(0xfaf7ee), belly: col(0xefe8da), head: col(0xfbf9f2), beak: col(0xf79a1e), wing: col(0xe6e0d2) });
const duckling = (): Creature => fowl({ ...duckShape, size: 0.45, len: 0.14, hip: 0.022, r: 0.047, up: 0.062, beakL: 0.022, coat: col(0xffd84a), belly: col(0xffe98a), head: col(0xffdc52), beak: col(0xf08a24), wing: col(0xf2c230) });
const heron = (): Creature => fowl({ size: 0.65, len: 0.17, w: 0.048, h: 0.05, hip: 0.14, r: 0.036, up: 0.155, beakL: 0.085, beakW: 0.012, coat: col(0x7f93b8), belly: col(0xe8e8e8), head: col(0xf4f3ee), beak: col(0xeaa630), feet: col(0x9a8660), wing: col(0x54648a), crest: col(0x2e3448), tailUp: 0 });
const cormorant = (): Creature => fowl({ size: 0.65, len: 0.15, w: 0.046, h: 0.05, hip: 0.025, r: 0.033, up: 0.11, beakL: 0.05, beakW: 0.012, coat: col(0x2c3440), belly: col(0x3c4652), head: col(0x2a303c), beak: col(0xe0a640), feet: col(0x3a3438), wing: col(0x1e242e), web: true, tailUp: 0.1 });

/** A herring gull: white with grey wings, a yellow bill with a red spot, pink-orange webbed feet. */
const gull = (flying = false): Creature => fowl({ size: 0.72, len: 0.15, w: 0.054, h: 0.05, hip: 0.038, r: 0.04, up: 0.062, beakL: 0.04, beakW: 0.017, coat: col(0xfbfaf6), belly: col(0xffffff), head: col(0xffffff), beak: col(0xf8b81c), feet: col(0xf0884a), web: true, wing: col(0x8b9bb4), flying, tailUp: 0.4 });
/** A shore crab: a wide red shell, eyes on stalks, two big claws held up, three thin legs a side and two that step. */
const crab = (): Creature => {
  const red = col(0xe8502e), deep = col(0xb83420), pale = col(0xf8b08a);
  const body: Station[] = [[-0.05, 0.05, 0.035, 0.014], [-0.032, 0.056, 0.084, 0.03], [0, 0.06, 0.1, 0.037], [0.03, 0.056, 0.078, 0.03], [0.05, 0.05, 0.03, 0.014]];
  return {
    body, neck: [3, 4], coat: red, belly: pale,
    paint: (k, p, up) => (up > 0.5 && Math.sin(p[0] * 120) * Math.sin(p[2] * 130) > 0.5 ? deep : k),
    legs: { hip: 0.045, r: 0.011, x: 0.06, front: 0.018, hind: -0.028, colour: deep },
    extra: (c) => {
      c.onBody();
      for (const sx of [-1, 1]) {
        c.tube([[sx * 0.025, 0.075, 0.035], [sx * 0.03, 0.125, 0.045]], [0.008, 0.007], red);
        c.ball([sx * 0.03, 0.135, 0.046], [0.017, 0.017, 0.017], WHITE);
        c.ball([sx * 0.03, 0.137, 0.061], [0.008, 0.009, 0.005], DARK, 0.7);
        for (const z of [-0.03, 0.0]) c.tube([[sx * 0.08, 0.055, z], [sx * 0.135, 0.058, z - 0.008], [sx * 0.165, 0.008, z - 0.012]], [0.012, 0.009, 0.005], deep, 0.7);
        // the claw: an arm out and up, a fat palm and two fingers
        c.tube([[sx * 0.07, 0.055, 0.03], [sx * 0.125, 0.065, 0.062], [sx * 0.12, 0.1, 0.085]], [0.014, 0.013, 0.013], red);
        c.ball([sx * 0.12, 0.118, 0.09], [0.033, 0.035, 0.026], red);
        for (const d of [-1, 1]) c.tube([[sx * 0.12 + d * 0.016, 0.135, 0.092], [sx * 0.12 + d * 0.022, 0.166, 0.095], [sx * 0.12 + d * 0.004, 0.182, 0.096]], [0.012, 0.009, 0.003], d * sx > 0 ? red : pale, 0.7);
      }
      c.onHead();
    },
  };
};

// ---------------------------------------------------------------------------------------------- water

/** A fish or koi: one tapering body with fins; `paint` gives the patches. It swims level, so it has no legs. */
const fish = (coat: RGB, belly: RGB, patches?: RGB, len = 0.16): Creature => {
  const y = len * 0.3, h = len * 0.2, w = len * 0.13;
  const body: Station[] = [
    [-len * 0.5, y, w * 0.14, h * 0.26], [-len * 0.3, y, w * 0.55, h * 0.56], [-len * 0.04, y, w, h], [len * 0.2, y, w * 0.98, h * 0.92], [len * 0.36, y - h * 0.04, w * 0.72, h * 0.66], [len * 0.47, y - h * 0.1, w * 0.3, h * 0.26],
  ];
  return {
    body, neck: [4, 5], coat, belly,
    paint: patches ? (k, p) => (Math.sin(p[2] * (11 / len) + 1.2) + Math.sin(p[0] * (26 / len) + p[2] * (5 / len)) > 0.75 && p[1] > y - h * 0.3 ? patches : k) : undefined,
    extra: (c) => {
      c.eyes(3.75, 1.1, len * 0.038);
      c.onBody();
      c.leaf([0, y + h * 0.8, len * 0.06], [0, y + h * 1.55, -len * 0.14], len * 0.1, len * 0.012, patches ?? coat, [1, 0, 0]);
      for (const sx of [-1, 1]) c.leaf([sx * w * 0.8, y - h * 0.45, len * 0.14], [sx * w * 2.1, y - h * 0.8, -len * 0.02], len * 0.07, len * 0.012, patches ?? coat, [0, 1, 0]);
      c.onTail(-len * 0.4, y);
      for (const sy of [-1, 1]) c.leaf([0, y, -len * 0.46], [0, y + sy * h * 1.1, -len * 0.78], len * 0.1, len * 0.012, patches ?? coat, [1, 0, 0]);
      c.onHead();
    },
  };
};

/** A sea turtle: a domed shell with plates, four flippers, a round head. */
const turtle = (): Creature => {
  const green = col(0x8fb47a), shell = col(0x6e6a34), seam = col(0xd9c27a);
  const body: Station[] = [[-0.12, 0.05, 0.03, 0.012], [-0.08, 0.06, 0.1, 0.04], [0, 0.066, 0.13, 0.055], [0.08, 0.06, 0.09, 0.038], [0.11, 0.055, 0.035, 0.028], [0.15, 0.062, 0.045, 0.042], [0.185, 0.06, 0.038, 0.034], [0.21, 0.054, 0.012, 0.012]];
  return {
    body, neck: [3.6, 5], coat: green, belly: col(0xf0e2b8),
    paint: (k, p, up, s) => {
      if (s > 3.6 || up < -0.15) return k;
      if (up < 0.12) return seam;
      const u = p[0] * 42, v = p[2] * 42, hex = Math.min(Math.abs(Math.sin(u)), Math.abs(Math.sin(v + u * 0.5)), Math.abs(Math.sin(v - u * 0.5)));
      return mixc(seam, shell, smooth(0.12, 0.34, hex));
    },
    extra: (c) => {
      c.eyes(5.7, 0.95, 0.0085);
      c.onBody();
      for (const sx of [-1, 1]) {
        c.leaf([sx * 0.095, 0.045, 0.05], [sx * 0.24, 0.028, -0.01], 0.042, 0.01, green, [0, 1, 0]);
        c.leaf([sx * 0.08, 0.045, -0.07], [sx * 0.14, 0.032, -0.16], 0.03, 0.009, green, [0, 1, 0]);
      }
      c.onHead();
    },
  };
};

// ---------------------------------------------------------------------------------------------- farm, road and pack animals

const dog = (): Creature => {
  const q = quad({ len: 0.11, w: 0.042, h: 0.044, hip: 0.05, head: 0.048, up: 0.052, reach: 0.03, muzzle: 0.03, snout: 0.019 });
  const tan = col(0xc98a4a), cream = col(0xf8ead0), brown = col(0x6a4028);
  return {
    body: q.body, neck: q.neck, coat: tan, belly: cream,
    paint: (k, p, up, s) => (s > 6.6 ? mixc(k, cream, smooth(q.hy, q.hy - 0.02, p[1])) : mixc(k, cream, smooth(2, 3, s) * smooth(0.2, -0.2, up))),
    legs: { hip: 0.05, r: 0.013, x: 0.027, front: 0.036, hind: -0.038, colour: tan, foot: cream },
    extra: (c) => {
      c.eyes(6.45, 0.75, 0.0095); nose(c, 0.01);
      for (const sx of [-1, 1]) { const e = c.surf(5.8, sx * 0.85, 0.95).p; c.leaf(e, [e[0] + sx * 0.024, e[1] - 0.038, e[2] - 0.004], 0.018, 0.007, brown); }
      tail(c, [[0, 0.01, 0.008], [0, 0.04, -0.024], [0, 0.074, -0.028]], [0.012, 0.011, 0.006], (t) => (t > 0.6 ? cream : tan));
    },
  };
};

/** A woolly sheep (`lamb`: smaller body, bigger head). */
const sheep = (lamb = false): Creature => {
  const k = lamb ? 0.82 : 1;
  const q = quad({ len: 0.16 * k, w: 0.075 * k, h: 0.07 * k, hip: 0.06, head: 0.046, up: 0.055 * k, reach: 0.032, muzzle: 0.024, snout: 0.019 });
  const wool = col(0xf3ecda), face = col(lamb ? 0xd8c4ae : 0x4a3a36);
  return {
    body: q.body, neck: q.neck, coat: wool, belly: mulc(wool, 0.93),
    paint: (c, _p, _up, s) => mixc(c, face, smooth(4.3, 4.9, s)),
    legs: { hip: 0.06, r: 0.012, x: 0.042 * k, front: 0.05 * k, hind: -0.052 * k, colour: face, foot: col(0x2c2224), hoof: true },
    extra: (c) => {
      c.eyes(6.4, 0.85, 0.0085); nose(c, 0.0085, col(0x2a2022));
      for (const sx of [-1, 1]) { const e = c.surf(5.4, sx * 1.2, 0.9).p; c.leaf(e, [e[0] + sx * 0.042, e[1] - 0.008, e[2] - 0.006], 0.016, 0.007, face); }
      c.ball([0, q.hy + 0.04, q.hz - 0.012], [0.03, 0.022, 0.03], wool);
      // the fleece: soft round locks over the body
      c.onBody();
      const n = c.lod === 0 ? 46 : c.lod === 1 ? 10 : 6, r = (c.lod === 2 ? 0.046 : 0.03) * k;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = c.surf(0.25 + u * 2.9, ((i * 0.618034) % 1) * 4 - 2, 0.9).p; c.ball(e, [r, r * 0.92, r], mulc(wool, 0.96 + 0.06 * ((i * 7) % 3) / 2), 0.6); }
      tail(c, [[0, 0, 0.004], [0, -0.012, -0.022]], [0.022, 0.018], wool);
    },
  };
};

/** A desert goat: lean, a short raised tail, curved horns, long hanging ears and a beard. */
const goat = (coatHex: number, patchHex: number): Creature => {
  const q = quad({ len: 0.15, w: 0.056, h: 0.058, hip: 0.07, head: 0.046, up: 0.074, reach: 0.036, muzzle: 0.03, snout: 0.018 });
  const coat = col(coatHex), patch = col(patchHex), horn = col(0xd8c094), dark = col(0x2c2224);
  return {
    body: q.body, neck: q.neck, coat, belly: mixc(coat, WHITE, 0.25),
    paint: (k, p, _up, s) => mixc(k, patch, Math.max(smooth(1.2, 1.8, s) * (1 - smooth(2.6, 3.2, s)), s > 6.8 ? smooth(q.hy, q.hy - 0.02, p[1]) : 0)),
    legs: { hip: 0.07, r: 0.012, x: 0.034, front: 0.05, hind: -0.052, colour: coat, foot: dark, hoof: true },
    extra: (c) => {
      c.eyes(6.45, 0.85, 0.009); nose(c, 0.0085, dark);
      for (const sx of [-1, 1]) {
        const e = c.surf(5.5, sx * 1.15, 0.9).p; c.leaf(e, [e[0] + sx * 0.044, e[1] - 0.022, e[2] - 0.004], 0.017, 0.007, patch);
        const h = c.surf(6, sx * 0.4, 0.9).p; c.tube([h, [h[0] + sx * 0.012, h[1] + 0.044, h[2] - 0.012], [h[0] + sx * 0.026, h[1] + 0.052, h[2] - 0.05]], [0.011, 0.008, 0.002], horn, 0.7);
      }
      c.leaf([0, q.hy - 0.038, q.hz + 0.028], [0, q.hy - 0.085, q.hz + 0.018], 0.012, 0.007, patch, [1, 0, 0]);
      tail(c, [[0, 0.02, 0.004], [0, 0.05, -0.022], [0, 0.066, -0.016]], [0.014, 0.012, 0.004], patch);
    },
  };
};

const pig = (): Creature => {
  const q = quad({ len: 0.17, w: 0.08, h: 0.072, hip: 0.046, head: 0.062, up: 0.022, reach: 0.034, muzzle: 0.034, snout: 0.028 });
  const pink = col(0xeaa89a), deep = col(0xd07a74);
  return {
    body: q.body, neck: q.neck, coat: pink, belly: col(0xf6c4b4),
    paint: (k, _p, _up, s) => (s > 8.2 ? deep : k),
    legs: { hip: 0.046, r: 0.019, x: 0.048, front: 0.052, hind: -0.054, colour: pink, foot: col(0x6a4a48), hoof: true },
    extra: (c) => {
      c.eyes(6.55, 0.75, 0.0095);
      const t = c.stations[c.stations.length - 1]!;
      for (const sx of [-1, 1]) c.ball([sx * 0.009, t[1], t[0] + t[3] * 0.75], [0.0048, 0.0075, 0.004], col(0x6a3a3a), 0.6);
      ears(c, { s: 5.4, a: 0.7, len: 0.046, w: 0.026, out: 0.028, back: -0.022, colour: pink, inner: deep });
      tail(c, [[0, 0.02, 0.004], [0, 0.034, -0.022], [0.016, 0.02, -0.03], [0, 0.012, -0.02]], [0.007, 0.006, 0.005, 0.003], pink);
    },
  };
};

export interface Coat { coat: RGB; mane?: RGB; /** A band of harness round the chest. */ tack?: RGB }
/** A horse, donkey or ox: the long-legged haulers. */
const hauler = (kind: 'horse' | 'donkey' | 'ox', o: Coat): Creature => {
  const horse = kind === 'horse', oxen = kind === 'ox';
  const hip = horse ? 0.13 : oxen ? 0.095 : 0.1;
  const q = quad(horse ? { len: 0.2, w: 0.064, h: 0.07, hip, head: 0.052, up: 0.15, reach: 0.064, muzzle: 0.05, snout: 0.028, neck: 0.038 }
    : oxen ? { len: 0.22, w: 0.088, h: 0.082, hip, head: 0.062, up: 0.05, reach: 0.064, muzzle: 0.036, snout: 0.036, withers: 0.028, neck: 0.056 }
    : { len: 0.17, w: 0.058, h: 0.062, hip, head: 0.056, up: 0.11, reach: 0.052, muzzle: 0.044, snout: 0.028, neck: 0.036 });
  const mane = o.mane ?? mulc(o.coat, 0.45), pale = col(0xf0e0cc), dark = col(0x2c2224);
  return {
    body: q.body, neck: q.neck, coat: o.coat, belly: mixc(o.coat, pale, 0.3),
    paint: (k, _p, _up, s) => (o.tack && s > 2.8 && s < 3.4 ? o.tack : s > 7.7 ? mixc(k, kind === 'donkey' || oxen ? pale : mane, smooth(7.7, 8.2, s) * 0.9) : k),
    legs: { hip, r: oxen ? 0.027 : 0.019, x: oxen ? 0.054 : 0.038, front: q.body[3]![0], hind: q.body[1]![0], colour: o.coat, foot: dark, hoof: true },
    extra: (c) => {
      c.eyes(6.45, 0.95, 0.0105);
      const t = c.stations[c.stations.length - 1]!;
      for (const sx of [-1, 1]) c.ball([sx * t[2] * 0.6, t[1] + t[3] * 0.45, t[0] + t[3] * 0.55], [0.0048, 0.0055, 0.004], dark, 0.6);
      if (oxen) {
        ears(c, { s: 5.3, a: 1.25, len: 0.012, w: 0.018, out: 0.048, colour: o.coat, inner: col(0xd89a90) });
        for (const sx of [-1, 1]) { const e = c.surf(5.7, sx * 0.75, 0.9).p; c.tube([e, [e[0] + sx * 0.05, e[1] + 0.014, e[2]], [e[0] + sx * 0.062, e[1] + 0.056, e[2] + 0.012]], [0.014, 0.01, 0.002], col(0xf2e6c4)); }
        tail(c, [[0, 0.02, 0.008], [0, -0.01, -0.026], [0, -0.075, -0.026], [0, -0.1, -0.022]], [0.01, 0.007, 0.007, 0.016], (u) => (u > 0.7 ? mane : o.coat));
        return;
      }
      ears(c, { s: 5.5, a: 0.55, len: kind === 'donkey' ? 0.085 : 0.042, w: kind === 'donkey' ? 0.02 : 0.016, out: kind === 'donkey' ? 0.024 : 0.008, colour: o.coat, inner: kind === 'donkey' ? pale : mane });
      // the mane along the crest of the neck, and a forelock
      const n = c.lod === 2 ? 3 : 7;
      for (let i = 0; i < n; i++) { const s = 3.3 + (i * 2.4) / (n - 1), e = c.surf(s, 0, 0.9).p; c.leaf(e, [0, e[1] + (kind === 'donkey' ? 0.028 : 0.022), e[2] - (kind === 'donkey' ? 0.008 : 0.04)], 0.022, 0.012, mane, [1, 0, 0]); }
      if (horse) c.leaf([0, q.hy + 0.052, q.hz - 0.008], [0, q.hy + 0.024, q.hz + 0.058], 0.018, 0.01, mane, [1, 0, 0]);
      tail(c, horse ? [[0, 0.028, 0.012], [0, 0.012, -0.045], [0, -0.06, -0.06], [0, -0.1, -0.052]] : [[0, 0.02, 0.01], [0, -0.01, -0.024], [0, -0.06, -0.028], [0, -0.084, -0.026]], horse ? [0.018, 0.032, 0.028, 0.007] : [0.01, 0.007, 0.018, 0.008], (u) => (horse || u > 0.45 ? mane : o.coat));
    },
  };
};

const camel = (o: Coat): Creature => {
  const q = quad({ len: 0.24, w: 0.07, h: 0.076, hip: 0.17, head: 0.048, up: 0.2, reach: 0.11, muzzle: 0.042, snout: 0.026, neck: 0.03 });
  q.body[4] = [q.hz - 0.075, q.cy + 0.045, 0.032, 0.032]; // (the neck dips before it rises)
  const pale = col(0xf0dcb8);
  return {
    body: q.body, neck: q.neck, coat: o.coat, belly: mixc(o.coat, pale, 0.45),
    paint: (k, _p, _up, s) => (s > 8 ? mixc(k, pale, 0.5) : k),
    legs: { hip: 0.17, r: 0.019, x: 0.042, front: 0.082, hind: -0.09, colour: o.coat, foot: mulc(o.coat, 0.65) },
    extra: (c) => {
      c.eyes(6.5, 0.95, 0.01); nose(c, 0.01, mulc(o.coat, 0.55));
      ears(c, { s: 5.3, a: 0.75, len: 0.028, w: 0.014, out: 0.012, colour: o.coat, inner: pale });
      c.onBody();
      c.ball([0, q.cy + 0.07, -0.008], [0.056, 0.07, 0.07], o.coat); // the hump
      c.ball([0, q.cy + 0.122, -0.008], [0.03, 0.022, 0.038], mulc(o.coat, 0.82), 0.6);
      tail(c, [[0, 0.03, 0.008], [0, -0.02, -0.022], [0, -0.08, -0.022]], [0.011, 0.007, 0.015], (u) => (u > 0.6 ? mulc(o.coat, 0.6) : o.coat));
    },
  };
};

/** A sled dog: pale face mask, pricked ears, a brush curled over the back. */
const husky = (o: Coat): Creature => {
  const q = quad({ len: 0.12, w: 0.044, h: 0.048, hip: 0.056, head: 0.047, up: 0.05, reach: 0.032, muzzle: 0.032, snout: 0.018 });
  const white = col(0xf6f1e6);
  return {
    body: q.body, neck: q.neck, coat: o.coat, belly: white,
    paint: (k, p, up, s) => (o.tack && s > 2.3 && s < 3 ? o.tack : s > 5.3 ? mixc(k, white, smooth(q.hy + 0.012, q.hy - 0.012, p[1])) : mixc(k, white, smooth(1.8, 3, s) * smooth(0.25, -0.2, up))),
    legs: { hip: 0.056, r: 0.013, x: 0.029, front: 0.04, hind: -0.042, colour: mixc(o.coat, white, 0.7), foot: white },
    extra: (c) => {
      c.eyes(6.45, 0.72, 0.0095); nose(c, 0.0105);
      ears(c, { a: 0.62, len: 0.045, w: 0.018, out: 0.01, colour: o.coat, inner: white });
      tail(c, [[0, 0.012, 0.01], [0, 0.04, -0.03], [0, 0.075, -0.022], [0, 0.082, 0.012]], [0.02, 0.026, 0.022, 0.008], (u) => (u > 0.65 ? white : o.coat));
    },
  };
};

const reindeer = (tack?: RGB): Creature => {
  const q = quad({ len: 0.2, w: 0.062, h: 0.07, hip: 0.11, head: 0.052, up: 0.12, reach: 0.064, muzzle: 0.044, snout: 0.028, neck: 0.04 });
  const fur = col(0x8a664e), cream = col(0xf0e6d4);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: cream,
    paint: (k, p, _up, s) => (tack && s > 2.7 && s < 3.3 ? tack : s > 8 ? cream : s > 3.2 && s < 5 ? mixc(k, cream, smooth(q.cy + 0.09, q.cy + 0.02, p[1]) * 0.9) : s < 0.8 ? mixc(k, cream, 0.8) : k),
    legs: { hip: 0.11, r: 0.018, x: 0.036, front: 0.07, hind: -0.074, colour: fur, foot: col(0x35282a), hoof: true },
    extra: (c) => {
      c.eyes(6.4, 0.95, 0.0105); nose(c, 0.012);
      ears(c, { s: 5.3, a: 1.05, len: 0.024, w: 0.018, out: 0.038, colour: fur, inner: cream });
      tail(c, [[0, 0.02, 0.01], [0, 0.026, -0.022], [0, 0.014, -0.032]], [0.02, 0.02, 0.006], cream);
      const bone = col(0xe6d2a8);
      for (const sx of [-1, 1]) {
        const e = c.surf(5.8, 0.4 * sx, 0.9).p, m: V = [e[0] + sx * 0.05, e[1] + 0.07, e[2] - 0.055], t: V = [e[0] + sx * 0.082, e[1] + 0.15, e[2] - 0.008];
        c.tube([e, m, t, [t[0] - sx * 0.012, t[1] + 0.012, t[2] + 0.042]], [0.012, 0.01, 0.008, 0.007], bone);
        c.tube([e, [e[0] + sx * 0.016, e[1] + 0.028, e[2] + 0.06]], [0.008, 0.006], bone, 0.7);
        c.tube([m, [m[0] + sx * 0.012, m[1] + 0.055, m[2] - 0.034]], [0.008, 0.0055], bone, 0.7);
        c.tube([t, [t[0] + sx * 0.026, t[1] + 0.036, t[2]]], [0.007, 0.005], bone, 0.7);
      }
    },
  };
};

// ---------------------------------------------------------------------------------------------- story creatures (R15, Hearthmoor)

/** A tiny round dragon: moss green, cream belly, stubby horns, small wings and a spade on its tail. */
const dragon = (): Creature => {
  const q = quad({ len: 0.09, w: 0.062, h: 0.066, hip: 0.03, head: 0.064, up: 0.078, reach: 0.018, muzzle: 0.028, snout: 0.028, neck: 0.042 });
  const moss = col(0x5f9a3a), cream = col(0xf6e6b4), deep = col(0x3c6a2a), wing = col(0xe8a23c);
  return {
    body: q.body, neck: q.neck, coat: moss, belly: cream,
    paint: (k, p, up, s) => (s > 6.6 ? mixc(k, cream, smooth(q.hy - 0.01, q.hy - 0.032, p[1])) : mixc(k, cream, smooth(1.2, 2.6, s) * smooth(0.5, -0.1, up))),
    legs: { hip: 0.03, r: 0.021, x: 0.042, front: 0.032, hind: -0.034, colour: moss, foot: deep },
    extra: (c) => {
      c.eyes(6.4, 0.8, 0.016);
      const t = c.stations[c.stations.length - 1]!;
      for (const sx of [-1, 1]) {
        c.ball([sx * 0.012, t[1] + t[3] * 0.7, t[0] + t[3] * 0.4], [0.006, 0.006, 0.005], DARK, 0.6);
        const e = c.surf(5.7, sx * 0.55, 0.9).p;
        c.tube([e, [e[0] + sx * 0.014, e[1] + 0.032, e[2] - 0.012], [e[0] + sx * 0.02, e[1] + 0.052, e[2] - 0.034]], [0.013, 0.008, 0.002], cream);
      }
      c.onBody();
      for (const sx of [-1, 1]) {
        const root: V = [sx * 0.044, q.cy + 0.045, -0.004];
        for (const [dx, dy, dz] of [[0.082, 0.078, -0.03], [0.09, 0.036, -0.062], [0.07, 0.004, -0.074]] as const) c.leaf(root, [root[0] + sx * dx, root[1] + dy, root[2] + dz], 0.026, 0.006, wing, [0, 0, 1]);
        c.tube([root, [root[0] + sx * 0.082, root[1] + 0.078, root[2] - 0.03]], [0.009, 0.004], deep, 0.6);
      }
      for (let i = 0; i < 4; i++) { const e = c.surf(0.6 + i, 0, 0.92).p; c.tube([e, [0, e[1] + 0.032, e[2] - 0.012]], [0.014, 0.002], wing, 0.6); }
      tail(c, [[0, -0.004, 0.02], [0, -0.022, -0.05], [0.02, -0.012, -0.1], [0.038, 0.03, -0.114]], [0.034, 0.022, 0.012, 0.006], moss);
      c.onTail(c.stations[0]![0], c.stations[0]![1]);
      const r = c.stations[0]!;
      c.leaf([0.036, r[1] + 0.024, r[0] - 0.112], [0.046, r[1] + 0.078, r[0] - 0.12], 0.024, 0.008, wing, [0, 0, 1]);
      c.onHead();
    },
  };
};

/** A farmyard hen. */
const hen = (coat: number): Creature => {
  const q = quad({ len: 0.065, w: 0.046, h: 0.048, hip: 0.036, head: 0.03, up: 0.07, reach: 0.018, muzzle: 0.01, snout: 0.008, neck: 0.022 });
  const feather = col(coat), red = col(0xd8342a), beak = col(0xf0a828);
  return {
    body: q.body, neck: q.neck, coat: feather, belly: mulc(feather, 1.12), size: 0.64,
    legs: { hip: 0.036, r: 0.007, x: 0.018, front: 0.0, hind: 0, colour: beak, foot: beak, biped: true },
    extra: (c) => {
      c.eyes(6.4, 0.9, 0.0065);
      const t = c.stations[c.stations.length - 1]!;
      c.tube([[0, t[1], t[0]], [0, t[1] - 0.008, t[0] + 0.022]], [0.01, 0.0015], beak, 0.6);
      for (const [dz, r] of [[0.012, 0.01], [-0.004, 0.013], [-0.018, 0.009]] as const) c.ball([0, q.hy + 0.03, q.hz + dz], [0.006, r, r], red, 0.6);
      c.ball([0, t[1] - 0.022, t[0] - 0.012], [0.006, 0.012, 0.007], red, 0.5);
      c.onBody();
      for (const sx of [-1, 1]) c.leaf([sx * 0.046, q.cy + 0.012, 0.016], [sx * 0.042, q.cy + 0.004, -0.05], 0.024, 0.01, mulc(feather, 0.82), [1, 0, 0]);
      for (const a of [-0.022, 0, 0.022]) c.leaf([a * 0.4, q.cy + 0.01, -0.03], [a, q.cy + 0.082, -0.07], 0.018, 0.007, mulc(feather, 0.75));
    },
  };
};

// ---------------------------------------------------------------------------------------------- story creatures (R15, Frostfjord)

/** A seal propped up on its chest: one smooth body from the hind flippers to a round whiskered head. Its fore flippers are the scene's own (they clap). */
const seal = (): Creature => {
  const grey = col(0x66727f), pale = col(0xd8d4c8), spot = col(0x3c4450);
  return {
    body: [[-0.19, 0.022, 0.018, 0.014], [-0.13, 0.045, 0.052, 0.042], [-0.05, 0.072, 0.088, 0.074], [0.025, 0.11, 0.084, 0.082], [0.062, 0.17, 0.062, 0.062], [0.078, 0.218, 0.06, 0.056], [0.096, 0.254, 0.074, 0.068], [0.124, 0.252, 0.062, 0.052], [0.164, 0.236, 0.04, 0.03], [0.188, 0.234, 0.022, 0.017]],
    neck: [3, 5], coat: grey, belly: pale, fine: true,
    paint: (k, p, up) => (up > 0.25 && Math.sin(p[0] * 120 + p[2] * 45) * Math.sin(p[2] * 98 - p[1] * 70) > 0.45 ? mixc(k, spot, 0.8) : k),
    extra: (c) => {
      c.eyes(6.6, 0.75, 0.0165); nose(c, 0.014);
      for (const sx of [-1, 1]) {
        c.ball([sx * 0.02, 0.224, 0.182], [0.022, 0.018, 0.018], pale, 0.7); // the whisker pads
        for (const dy of [0.008, -0.006]) c.tube([[sx * 0.03, 0.224 + dy, 0.19], [sx * 0.082, 0.22 + dy * 2.4, 0.182]], [0.0024, 0.001], WHITE, 0.4);
      }
      c.onBody();
      for (const sx of [-1, 1]) c.leaf([sx * 0.008, 0.022, -0.18], [sx * 0.072, 0.014, -0.258], 0.032, 0.01, spot, [0, 1, 0]);
      c.onHead();
    },
  };
};

/** A raven: glossy black, a heavy beak, a shaggy throat and a wedge tail; `flying` spreads its wings. */
const raven = (flying = false): Creature => {
  const black = col(0x23242c), sheen = col(0x39446a), bill = col(0x4a4a52);
  return {
    body: [[-0.058, 0.056, 0.012, 0.009], [-0.032, 0.062, 0.031, 0.03], [0, 0.07, 0.042, 0.042], [0.024, 0.085, 0.034, 0.035], [0.036, 0.102, 0.026, 0.027], [0.046, 0.119, 0.029, 0.028], [0.06, 0.121, 0.024, 0.022], [0.072, 0.118, 0.014, 0.013]],
    neck: [3, 5], coat: black, belly: mulc(black, 1.15), size: 1.15,
    paint: (k, _p, up) => mixc(k, sheen, smooth(0.35, 1, up) * 0.55),
    legs: flying ? undefined : { hip: 0.038, r: 0.0065, x: 0.019, front: 0.004, hind: 0, colour: bill, foot: bill, biped: true },
    extra: (c) => {
      c.eyes(5.9, 0.95, 0.0075);
      c.tube([[0, 0.121, 0.07], [0, 0.12, 0.094], [0, 0.106, 0.114]], [0.014, 0.0095, 0.0018], bill);
      c.tube([[0, 0.096, 0.052], [0, 0.078, 0.056]], [0.012, 0.002], black, 0.6);
      c.onBody();
      for (const sx of [-1, 1]) {
        if (flying) for (const [dx, dz] of [[0.14, -0.01], [0.128, -0.038], [0.1, -0.056]] as const) c.leaf([sx * 0.026, 0.084, 0.006], [sx * dx, 0.104, dz], 0.024, 0.006, mixc(black, sheen, 0.35), [0, 1, 0]);
        else c.leaf([sx * 0.038, 0.088, 0.018], [sx * 0.026, 0.066, -0.084], 0.024, 0.01, mixc(black, sheen, 0.3), [1, 0, 0]);
      }
      for (const a of [-0.022, 0, 0.022]) c.leaf([a * 0.3, 0.062, -0.048], [a, 0.056, -0.122 + Math.abs(a) * 0.4], 0.016, 0.005, black, [0, 1, 0]);
    },
  };
};

/** Lantern Valley's raccoon dog (tanuki): round and low, a dark mask round the eyes, pale muzzle and brow, dark stockings, a thick ringed tail and its straw travelling hat pushed back off its face. */
const tanuki = (): Creature => {
  const q = quad({ len: 0.11, w: 0.084, h: 0.08, hip: 0.052, head: 0.072, up: 0.085, reach: 0.034, muzzle: 0.028, snout: 0.024, rump: 0.01 });
  const fur = col(0x8c6a4c), cream = col(0xf6ead2), dark = col(0x32231d), straw = col(0xe6c468);
  return {
    body: q.body, neck: q.neck, coat: fur, belly: cream, fine: true,
    paint: (k, p, up, s) => {
      if (s <= 5.2) return mixc(mixc(k, cream, smooth(0, -0.6, up)), dark, smooth(2.2, 3, s) * smooth(4.4, 3.4, s) * smooth(0.2, 0.7, up) * 0.6); // pale belly, a dark saddle over the shoulders
      const eye = Math.hypot((Math.abs(p[0]) - 0.036) * 0.75, p[1] - q.hy + 0.002);
      const face = mixc(k, cream, Math.max(smooth(q.hy - 0.014, q.hy - 0.03, p[1]), smooth(7.1, 7.9, s), smooth(q.hy + 0.02, q.hy + 0.034, p[1]) * smooth(5.6, 6.2, s)));
      return mixc(face, dark, smooth(0.038, 0.026, eye));
    },
    legs: { hip: 0.052, r: 0.025, x: 0.048, front: 0.038, hind: -0.04, colour: dark, foot: dark },
    extra: (c) => {
      c.eyes(6.5, 0.74, 0.0135); nose(c, 0.013);
      ears(c, { s: 5.5, a: 1.3, len: 0.034, w: 0.027, out: 0.032, colour: dark, inner: cream });
      // a woven hat sitting back on the crown: wide brim, red band, round top
      const y = q.hy + 0.062, z = q.hz - 0.024;
      c.ball([0, y, z], [0.068, 0.009, 0.066], mulc(straw, 0.86), 1.2);
      c.ball([0, y + 0.01, z - 0.004], [0.044, 0.016, 0.044], col(0xc03a24), 1.2);
      c.ball([0, y + 0.018, z - 0.006], [0.038, 0.028, 0.038], straw, 1.2);
      tail(c, [[0, 0, 0.02], [0, 0.006, -0.035], [0, 0.026, -0.07], [0, 0.052, -0.092], [0, 0.07, -0.098]], [0.03, 0.048, 0.052, 0.04, 0.024], (t) => (t > 0.78 ? dark : mixc(fur, dark, smooth(0.4, 0.55, Math.sin(t * 19)))));
    },
  };
};

/** Wildwood's species in the order of `residents.species` (household kinds), then the herd animals that are not households. */
export const WILD = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer', 'otter', 'owl', 'mole', 'boar', 'bear'] as const;
export type WildName = (typeof WILD)[number];
export const CREATURES = {
  fennec, fox, rabbit, badger, hedgehog, squirrel, beaver, deer: () => deer('doe'), otter, owl, mole, boar, bear,
  stag: () => deer('stag'), fawn: () => deer('fawn'),
  bird: () => songbird(), 'bird-flying': () => songbird(true), drake, duck, duckling, heron, cormorant,
  fish: () => fish(col(0xf08a5a), col(0xffe2c4)), schoolfish: () => fish(col(0xe8e8e8), col(0xffffff)), turtle, // (schoolfish: pale, tinted per school)
  gull: () => gull(), 'gull-flying': () => gull(true), crab,
  dog, sheep: () => sheep(), lamb: () => sheep(true), pig,
  goat: () => goat(0xf2ebdd, 0x6a4028), 'goat-black': () => goat(0x3a2e2c, 0xe8dcc4), 'goat-brown': () => goat(0xa8642e, 0xf0e2c8), reindeer: () => reindeer(),
  dragon, hen: () => hen(0xf4efe2), 'hen-brown': () => hen(0xb8622c),
  seal, raven: () => raven(), 'raven-flying': () => raven(true),
  tanuki, koi: () => fish(col(0xfbf6ec), col(0xfff2dc), col(0xf2641e), 0.3), 'koi-gold': () => fish(col(0xfcb528), col(0xffe6a0), col(0xfbf6ec), 0.27),
} satisfies Record<string, () => Creature>;
export type CreatureName = keyof typeof CREATURES;

/** The haulers and dogs of the roads, in the coat their owner keeps. */
export const BEASTS = { horse: (o: Coat) => hauler('horse', o), donkey: (o: Coat) => hauler('donkey', o), ox: (o: Coat) => hauler('ox', o), camel, husky, reindeer: (o: Coat) => reindeer(o.tack) };

/** Build an animal at (x, y, z) of the builder, its nose towards `yaw` (0: +z), `k` times its size. */
export function placeCreature(b: Builder, c: Creature, lod: number, o: { x?: number; y?: number; z?: number; yaw?: number; k?: number; fwd?: Forward } = {}): void {
  const xf = b.xf, k = o.k ?? 1, cs = Math.cos(o.yaw ?? 0), sn = Math.sin(o.yaw ?? 0), x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0;
  b.xf = (p: V) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k + y, (-p[0] * sn + p[2] * cs) * k + z]);
  try { buildCreature(b, c, lod, o.fwd ?? 2); } finally { b.xf = xf; }
}

/** Turn what `fn` adds about the lateral axle through (x, y, z) as the vehicle drives (radius r, all in the builder's local units; the vehicle heads +x). */
export function spin(b: Builder, x: number, y: number, z: number, r: number, fn: () => void): void {
  const prev = b.rig, c = b.xf([x, y, z]), t = b.xf([x, y + r, z]);
  b.rig = () => [RIG.WHEEL, c[0], Math.abs(t[1] - c[1]), c[1]];
  try { fn(); } finally { b.rig = prev; }
}

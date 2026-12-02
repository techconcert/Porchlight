import { Kit, norm, rnd, SLOT, stoneSlot, type V3 } from './kit';

/**
 * Flat stacked stone (R4 #47). A strip of wall is laid in irregular courses of flat, elongated, roughly rectangular stones with staggered joints,
 * each a slightly proud slab on a recessed dark mortar plane, with a soft bevel (smooth normals on the face, a sloped top, tapered sides, no sharp edge)
 * and its own tone from the stone palette (`stoneSlot`: cool slate greys, a few buff and ochre, blue hints) plus a small baked shade jitter.
 * Reusable: any plane (a plinth, a tower band, a chimney face, a foundation skirt, a waterfall cheek, a river bank) is a call to `stoneWall`.
 */
export interface StoneWall {
  /** Point on the strip: `s` along it, `z` up, `o` outward from the mortar plane (metres). */
  at: (s: number, z: number, o: number) => V3;
  /** Unit outward normal and unit direction of `s` (metres frame, used for the face normals and the winding). */
  n: V3;
  u: V3;
  s0: number; s1: number; z0: number; z1: number;
  /** Seed: every stone's tone, length, height and proud depth derive from it, so the same wall always looks the same. */
  seed: number;
  /** Target course height (default 0.07). The course count is rounded to fit z0..z1, so a strip is always whole courses. */
  row?: number;
  /** Scale of the stone length (default 1: 0.12 to 0.26 m). */
  len?: number;
  /** How far the stone fronts stand proud of the mortar plane (default 0.02). */
  proud?: number;
  /** Draw the dark mortar plane behind the stones (default true); false when the surface behind is already the dark mortar colour. */
  mortar?: boolean;
}

const GAP = 0.008; // half of the mortar joint (metres)
const UP: V3 = [0, 0, 1];

/** A stone course strip: see `StoneWall`. Triangle cost at tier 0: 6 per stone (face 2, sloped top 2, one per side). Tier 1 (`K.mid`): 2 per stone, bigger stones. */
export function stoneWall(K: Kit, w: StoneWall): void {
  const { at, n, u, s0, s1, z0, z1, seed } = w;
  const mid = K.mid, proud = w.proud ?? 0.02, lenK = (w.len ?? 1) * (mid ? 1.7 : 1);
  const h = z1 - z0, span = s1 - s0;
  if (h < 0.02 || span < 0.03) return;
  const rows = Math.max(1, Math.round(h / ((w.row ?? 0.07) * (mid ? 1.6 : 1))));
  if (w.mortar ?? true) K.quad(at(s0, z0, 0), at(s1, z0, 0), at(s1, z1, 0), at(s0, z1, 0), SLOT.MORTAR, n, [0.8, 0.8, 1, 1]);
  // Course heights: weights 0.8 to 1.25 of the mean, so the courses are uneven.
  const wt = Array.from({ length: rows }, (_, r) => 0.8 + 0.45 * rnd(seed, 900 + r));
  const wsum = wt.reduce((a, b) => a + b, 0);
  const dirTop = norm([n[0] + UP[0], n[1] + UP[1], n[2] + UP[2]]);
  let zc = z0, prev: number[] = [];
  for (let r = 0; r < rows; r++) {
    const za0 = zc, za1 = r === rows - 1 ? z1 : zc + (h * wt[r]!) / wsum, gap = Math.min(GAP, (za1 - za0) * 0.12);
    zc = za1;
    // Joints: the first stone is cut short (alternating long and short) and the rest vary, so no joint lines up with the one below.
    const joints: number[] = [];
    let s = s0 + (r % 2 ? 0.45 : 1) * (0.09 + 0.13 * rnd(seed, 100 + r)) * lenK;
    let j = 0;
    while (s < s1 - 0.06 * lenK) {
      if (prev.some((p) => Math.abs(p - s) < 0.025)) s += 0.03 * lenK;
      joints.push(s);
      s += (0.10 + 0.12 * rnd(seed, 200 + r * 41 + j)) * lenK; j++;
    }
    if (joints.length && s1 - joints[joints.length - 1]! < 0.07 * lenK) joints.pop(); // never a sliver at the end
    const edges = [s0, ...joints, s1];
    prev = joints;
    for (let i = 0; i + 1 < edges.length; i++) {
      const id = seed * 977 + r * 61 + i, rr = (k: number) => rnd(id, k);
      const sa = edges[i]! + gap, sb = edges[i + 1]! - gap;
      // Each stone sits a little inside its course, by its own top and bottom margins, so the mortar line wanders.
      const za = za0 + gap + (za1 - za0) * 0.07 * rr(1), zb = za1 - gap - (za1 - za0) * 0.09 * rr(2);
      if (sb - sa < 0.012 || zb - za < 0.015) continue;
      const slot = stoneSlot(rr(3)), t = 0.8 + 0.35 * rr(4), ph = proud * (0.8 + 0.4 * rr(5));
      if (mid) {
        K.quad(at(sa, za, ph), at(sb, za, ph), at(sb, zb, ph), at(sa, zb, ph), slot, n, [t * 0.85, t * 0.85, t * 1.05, t * 1.05]);
        continue;
      }
      const bs = Math.min(0.011, (sb - sa) * 0.12), bt = Math.min(0.014, (zb - za) * 0.24);
      // Face: inset by the bevel at the sides and the top, with normals leaning outward at the corners (a soft pillow in two triangles).
      const fa = sa + bs, fb = sb - bs, ft = zb - bt, k = 0.7;
      const nn = (ds: number, dz: number): V3 => norm([n[0] + k * ds * u[0], n[1] + k * ds * u[1], n[2] + k * ds * u[2] + k * dz]);
      K.quad(at(fa, za, ph), at(fb, za, ph), at(fb, ft, ph), at(fa, ft, ph), slot, n,
        [t * 0.78, t * 0.78, t * 1.04, t * 1.04], [nn(-1, -0.4), nn(1, -0.4), nn(1, 1), nn(-1, 1)]);
      // Sloped top (catches the light), then one tapering quad per side.
      K.quad(at(sa, zb, 0), at(sb, zb, 0), at(fb, ft, ph), at(fa, ft, ph), slot, dirTop, [t * 0.7, t * 0.7, t * 1.3, t * 1.3]);
      K.quad(at(sa, za, 0), at(sa, zb, 0), at(fa, ft, ph), at(fa, za, ph), slot, [-u[0] + n[0], -u[1] + n[1], -u[2] + n[2]], [t * 0.7, t * 0.75, t, t * 0.9]);
      K.quad(at(sb, zb, 0), at(sb, za, 0), at(fb, za, ph), at(fb, ft, ph), slot, [u[0] + n[0], u[1] + n[1], u[2] + n[2]], [t * 0.75, t * 0.7, t * 0.9, t]);
    }
  }
}

/**
 * Stacked stone drum: a corner stone or pillar built of round courses of the same radius, each turned a little and with its own tone, darker at its foot so
 * the course joints read (8 sides, smooth radial normals, a bevelled and pillowed top), from z0 to z1 at (cx, cy). Replaces the single octagonal prism / domed post of the plinth corners.
 */
export function stoneDrum(K: Kit, cx: number, cy: number, z0: number, z1: number, r: number, seed: number): void {
  const courses = Math.max(2, Math.round((z1 - z0) / 0.07)), N = 8; // tier 0 only: tier 1 uses one toned post (postV2)
  const ring = (rad: number, z: number, rot: number) => Array.from({ length: N }, (_, i): V3 => { const th = rot + (i * 2 * Math.PI) / N; return [cx + Math.cos(th) * rad, cy + Math.sin(th) * rad, z]; });
  const nm = (p: V3): V3 => norm([p[0] - cx, p[1] - cy, 0.12]);
  for (let c = 0; c < courses; c++) {
    const za = z0 + ((z1 - z0) * c) / courses, zb = z0 + ((z1 - z0) * (c + 1)) / courses, last = c === courses - 1;
    const rot = rnd(seed, 40 + c) * (2 * Math.PI / N), slot = stoneSlot(rnd(seed, 80 + c)), t = 0.92 + 0.16 * rnd(seed, 120 + c);
    const lo = ring(r, za, rot), hi = ring(r, last ? zb - 0.008 : zb, rot);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = lo[i]!, b = lo[j]!, d = hi[i]!, e = hi[j]!;
      K.quad(a, b, e, d, slot, [a[0] + b[0] - 2 * cx, a[1] + b[1] - 2 * cy, 0], [t * 0.7, t * 0.7, t, t], [nm(a), nm(b), nm(e), nm(d)]);
    }
    if (last) {
      const top = ring(r * 0.8, zb, rot);
      for (let i = 0; i < N; i++) { const j = (i + 1) % N; K.quad(hi[i]!, hi[j]!, top[j]!, top[i]!, slot, [hi[i]![0] + hi[j]![0] - 2 * cx, hi[i]![1] + hi[j]![1] - 2 * cy, 1], [t, t, t * 1.1, t * 1.1]); }
      K.fan(top, [cx, cy, zb + 0.004], slot, UP, new Array(N).fill(t * 1.1), t * 1.14);
    }
  }
}

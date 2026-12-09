import { Kit, rnd, SLOT, stoneSlot, type V3 } from '../../../modules/kit';

/**
 * Painted stone (R4 #47 v2). A strip of wall is laid in wandering courses of irregular rounded stones of mixed shapes and sizes with staggered joints,
 * each a low-relief cartoon stone (a few mm, soft shading) on a dark mortar plane, with its own tone from the stone palette (`stoneSlot`: cool slate greys, a few buff and ochre, blue hints) plus a small baked shade jitter.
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
  /** Target course height (default 0.1). The course count is rounded to fit z0..z1, so a strip is always whole courses. */
  row?: number;
  /** Scale of the stone length (default 1: 0.12 to 0.26 m). */
  len?: number;
  /** Relief of the stone centres above the mortar plane (capped at 6 mm: the stones read as a painted surface, not boxes). */
  proud?: number;
  /** Draw the dark mortar plane behind the stones (default true); false when the surface behind is already the dark mortar colour. */
  mortar?: boolean;
  /** Colour slot of every stone (a building's `SLOT.STONEB + owner`: one family per building, stones vary only by about 8% in value). Without it the stones mix the whole stone palette (banks, cheeks). */
  slot?: number;
  /** Uncut fieldstone (Viking): rounder, lumpier, bigger stones that stand a little prouder. Default false: the Bay's squared tiles. */
  rough?: boolean;
}

const UP: V3 = [0, 0, 1];
/** Largest side of a mortar quad (metres). */
const MORTAR_CELL = 0.15;
/** The mortar plane lies this far behind the stones' rims (metres): a street corner bends a wall by more than the stones' millimetres of relief, and the mortar must never come out in front of them. */
const MORTAR_BACK = 0.012;

/**
 * The look (variant A of the R4 #47 v2 pick): low-relief painted stones, irregular rounded polygons in wandering courses on a dark mortar plane.
 * `len`: stone length range (m), `p`: superellipse exponent of the outline (2 oval, 8 boxy), `wob`: outline wobble, `wander`: course wobble (m),
 * `split`: chance a cell holds two stacked stones, `short`: chance of a small block, `gap`: half joint (m), `N`: polygon sides, `rowH`: course height (m).
 */
const st = { len: [0.1, 0.26], p: 8, wob: 0.05, wander: 0.007, split: 0.12, short: 0.1, gap: 0.0028, N: 8, rowH: 0.1, relief: 0.004 } as const;

/**
 * A stone course strip: see `StoneWall`. Every stone is a low rounded polygon (a fan from a slightly raised centre, a few millimetres of relief, smooth pillow normals),
 * lit by baked shade (light rim at the top, dark foot) and tone from the palette; joints are the dark mortar plane showing between them.
 * Tier 0 costs N triangles per stone (6 to 8); tier 1 (`K.mid`): 5-gons, bigger stones.
 */
export function stoneWall(K: Kit, w: StoneWall): void {
  const { at, n, u, s0, s1, z0, z1, seed } = w;
  const mid = K.mid, lenK = (w.len ?? 1) * (mid ? 1.7 : 1), relief = Math.min(w.proud ?? (w.rough ? 0.009 : st.relief), w.rough ? 0.011 : 0.006), pExp = w.rough ? 2.9 : st.p, wobK = w.rough ? 0.2 : st.wob;
  const h = z1 - z0, span = s1 - s0, N = mid ? 5 : st.N;
  if (h < 0.02 || span < 0.03) return;
  const rows = Math.max(1, Math.round(h / ((w.row ?? st.rowH) * (mid ? 1.6 : 1))));
  if (w.mortar ?? true) {
    // The mortar plane is cut into small quads and set back: placed on a street bend or a slope the template is warped point by point, and one big quad would cut a chord through the stones (hiding parts of them in straight-edged notches).
    const nc = Math.ceil(span / MORTAR_CELL), nr = Math.ceil(h / MORTAR_CELL);
    for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) {
      const a0 = s0 + (span * c) / nc, a1 = s0 + (span * (c + 1)) / nc, b0 = z0 + (h * r) / nr, b1 = z0 + (h * (r + 1)) / nr;
      K.quad(at(a0, b0, -MORTAR_BACK), at(a1, b0, -MORTAR_BACK), at(a1, b1, -MORTAR_BACK), at(a0, b1, -MORTAR_BACK), SLOT.MORTAR, n, [0.8, 0.8, 1, 1]);
    }
  }
  // Course boundaries: uneven heights (0.7 to 1.5 of the mean) that wander along the wall; the bottom and top of the strip stay straight.
  const wt = Array.from({ length: rows }, (_, r) => 0.7 + 0.8 * rnd(seed, 900 + r));
  const wsum = wt.reduce((a, b) => a + b, 0), base = [z0];
  for (let r = 0; r < rows; r++) base.push(r === rows - 1 ? z1 : base[r]! + (h * wt[r]!) / wsum);
  const line = (b: number, sv: number) => b === 0 || b === rows ? base[b]! : base[b]! + st.wander * Math.sin(sv * 11 + rnd(seed, 950 + b) * 6.28) * (h > 0.15 ? 1 : 0.7);
  let prev: number[] = [];
  for (let r = 0; r < rows; r++) {
    const rh = base[r + 1]! - base[r]!, gap = Math.min(st.gap, rh * 0.1);
    // Joints: stone lengths mixed (long slabs, mid blocks, some short ones), the first stone cut short on alternate courses, no joint above another.
    const joints: number[] = [];
    const L = (k: number) => Math.min(4 * rh / lenK, (rnd(seed, 300 + r * 53 + k) < st.short ? st.len[0] * (0.7 + 0.3 * rnd(seed, 600 + r * 53 + k)) : st.len[0] + (st.len[1] - st.len[0]) * rnd(seed, 200 + r * 41 + k))) * lenK;
    let sj = s0 + (r % 2 ? 0.45 : 0.9) * L(99), k = 0;
    while (sj < s1 - 0.5 * st.len[0] * lenK) {
      if (prev.some((p) => Math.abs(p - sj) < 0.03)) sj += 0.035 * lenK;
      joints.push(sj); sj += L(k); k++;
    }
    if (joints.length && s1 - joints[joints.length - 1]! < 0.6 * st.len[0] * lenK) joints.pop();
    prev = joints;
    const edges = [s0, ...joints, s1];
    for (let i = 0; i + 1 < edges.length; i++) {
      const id = seed * 977 + r * 61 + i, rr = (q: number) => rnd(id, q), sa = edges[i]!, sb = edges[i + 1]!;
      // A cell is one stone, or sometimes two stacked ones (a big stone with a small filler wedged above or below it).
      const pieces: [number, number][] = !mid && rh > 0.07 && sb - sa > 0.09 * lenK && sb - sa < 4 * 0.38 * rh && rr(7) < st.split ? (rr(8) < 0.5 ? [[0, 0.62], [0.62, 1]] : [[0, 0.38], [0.38, 1]]) : [[0, 1]];
      pieces.forEach(([f0, f1], pi) => {
        const bot = (sv: number) => { const lo = line(r, sv), hi = line(r + 1, sv); return lo + (hi - lo) * f0; };
        const top = (sv: number) => { const lo = line(r, sv), hi = line(r + 1, sv); return lo + (hi - lo) * f1; };
        const cs = (sa + sb) / 2, hw = (sb - sa) / 2 - gap;
        if (hw < 0.012) return;
        const slot = w.slot ?? stoneSlot(rr(3 + pi)), t = w.slot !== undefined ? 0.92 + 0.16 * rr(4 + pi) : 0.8 + 0.35 * rr(4 + pi), ph = relief * (0.7 + 0.6 * rr(5 + pi)), ph0 = 0.0008;
        const th0 = rr(9 + pi) * 0.5, ring: V3[] = [], nrm: V3[] = [], sh: number[] = [];
        const pw = 2 / (pExp * (0.85 + 0.3 * rr(10 + pi)));
        let zsum = 0;
        const xy: [number, number][] = [];
        for (let q = 0; q < N; q++) {
          const th = th0 + ((q + 0.35 * (rr(20 + q + pi * 9) - 0.5)) * 2 * Math.PI) / N, c = Math.cos(th), sn = Math.sin(th), wob = 1 + wobK * (rr(40 + q + pi * 9) - 0.5) * 2;
          xy.push([Math.sign(c) * Math.abs(c) ** pw * wob, Math.sign(sn) * Math.abs(sn) ** pw * wob]);
        }
        // Rescale the outline to touch all four sides of its cell (stones fill the wall; only a thin joint is left).
        const mnx = Math.min(...xy.map((v) => v[0])), mxx = Math.max(...xy.map((v) => v[0])), mny = Math.min(...xy.map((v) => v[1])), mxy = Math.max(...xy.map((v) => v[1]));
        for (let q = 0; q < N; q++) {
          const x = (2 * (xy[q]![0] - mnx)) / (mxx - mnx) - 1, y = (2 * (xy[q]![1] - mny)) / (mxy - mny) - 1;
          const sv = cs + hw * Math.max(-1, Math.min(1, x)), lo = bot(sv) + gap, hi = top(sv) - gap, yy = Math.max(-1, Math.min(1, y));
          const z = lo + ((yy + 1) / 2) * (hi - lo);
          zsum += z;
          ring.push(at(sv, z, ph0));
          nrm.push(sm3([n[0] + 0.8 * x * u[0], n[1] + 0.8 * x * u[1], n[2] + 0.8 * x * u[2] + 0.8 * yy]));
          sh.push(t * (yy > 0 ? 1 + 0.22 * yy : 1 + 0.26 * yy));
        }
        const zc = zsum / N, ap = at(cs, zc, ph);
        for (let q = 0; q < N; q++) {
          const q1 = (q + 1) % N;
          K.tri(ring[q]!, ring[q1]!, ap, slot, n, sh[q]!, sh[q1]!, t * 1.04, [nrm[q]!, nrm[q1]!, sm3(n)]);
        }
      });
    }
  }
}

/** Smooth normal of length 3: the town's `sm` flag (the template normal's length) marks it as neither a roof slab (1, which the roof seam tests read) nor a roof tile (2). */
const sm3 = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) / 3 || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * Corner stone / pillar in the same painted low-relief look: two round courses (8 sides, smooth radial normals), each turned a little and slightly different in
 * value, a light rounded top edge and a dark foot, so the crease between courses reads as a joint; from z0 to z1 at (cx, cy). `slot`: the building's stone slot.
 */
export function stoneDrum(K: Kit, cx: number, cy: number, z0: number, z1: number, r: number, seed: number, slot: number = SLOT.STONE): void {
  const courses = Math.max(1, Math.round((z1 - z0) / 0.1)), N = 8, bev = 0.012;
  const ring = (rad: number, z: number, rot: number) => Array.from({ length: N }, (_, i): V3 => { const th = rot + (i * 2 * Math.PI) / N; return [cx + Math.cos(th) * rad, cy + Math.sin(th) * rad, z]; });
  const nm = (p: V3, up: number): V3 => sm3([p[0] - cx, p[1] - cy, up]);
  for (let c = 0; c < courses; c++) {
    const za = z0 + ((z1 - z0) * c) / courses, zb = z0 + ((z1 - z0) * (c + 1)) / courses, last = c === courses - 1;
    const rot = rnd(seed, 40 + c) * (2 * Math.PI / N), t = 0.92 + 0.16 * rnd(seed, 120 + c);
    const rc = r - c * bev * 1.2, lo = ring(rc, za, rot), hi = ring(rc, zb - bev, rot), top = ring(rc - bev * 1.2, zb, rot); // (each course starts where the one below ended: a slight taper, no ledge)
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = lo[i]!, b = lo[j]!, d = hi[i]!, e = hi[j]!, ou: V3 = [a[0] + b[0] - 2 * cx, a[1] + b[1] - 2 * cy, 0];
      K.quad(a, b, e, d, slot, ou, [t * 0.76, t * 0.76, t * 1.02, t * 1.02], [nm(a, 0.1), nm(b, 0.1), nm(e, 0.1), nm(d, 0.1)]);
      K.quad(d, e, top[j]!, top[i]!, slot, [ou[0], ou[1], 1], [t * 1.02, t * 1.02, t * 1.24, t * 1.24], [nm(d, 0.5), nm(e, 0.5), nm(top[j]!, 1.2), nm(top[i]!, 1.2)]);
    }
    if (last) K.fan(top, [cx, cy, zb + 0.003], slot, UP, new Array(N).fill(t * 1.2), t * 1.2);
  }
}

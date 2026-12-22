// Kit v2 (docs/visual-guide.md, M2 round 1): the Bay wall shell and plinth of one wall arm, in metres like walls.ts.
// Each arm is a strip of one continuous surface: the columns at both ends (s = 0 cell centre, s = LM edge midpoint) use the same fixed rows on every arm, so the
// neighbouring arm (in this cell or the next) shares those vertices; openings are real holes with their reveals built from the hole's own rim vertices (no T-junctions).
// Offset courses (plinth, bands) are mitred at a turn, so they meet in one line; the round-corner map (round.ts) then bends them into concentric arcs.
import { Kit, norm, rnd, type NV, type V3 } from '../../../modules/kit';

export interface ArmFrame {
  /** Point at s along the arm, o out of the wall (the swell is added), height z. */
  Pt: (s: number, o: number, z: number) => V3;
  wn: (s: number, z: number) => NV;
  LM: number;
  /** Mitre at the cell centre: -1 convex turn, 1 concave, 0 straight run or end. */
  turn: number;
  U3: V3; N3: V3;
}
export interface ShellHole { a1: number; a2: number; z0: number; /** top at s (springline at the jambs for an arch) */ top: (s: number) => number; /** extra column positions inside the hole (arch) */ cuts: number[] }

const E = 1e-4;
const uniq = (v: number[]): number[] => v.sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1]! > E);
const span = (a: number, b: number, step: number): number[] => { const n = Math.max(1, Math.ceil((b - a) / step - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => (i === n ? b : a + ((b - a) * i) / n)); };

/** Plaster shell of the arm from zb to zt, with at most one hole and its reveals down to -depth. */
export function wallShell(K: Kit, f: ArmFrame, o: { zb: number; zt: number; hole: ShellHole | null; depth: number; slot: number; /** slot of the reveal lining (default: the wall's) */ lining?: number; shade: (z: number) => number; sStep: number; zStep: number }): void {
  const { Pt, wn, LM } = f, h = o.hole, rows = span(o.zb, o.zt, o.zStep);
  const ss = h ? [...span(0, h.a1, o.sStep), ...h.cuts, h.a1, h.a2, ...span(h.a2, LM, o.sStep)] : span(0, LM, o.sStep);
  const S = uniq(ss);
  const inHole = (a: number, b: number) => h !== null && a > h.a1 - E && b < h.a2 + E;
  /** Column of heights at s: the fixed rows, plus the hole's sill and head where s is on the hole. */
  const col = (s: number): number[] => {
    if (!h || s < h.a1 - E || s > h.a2 + E) return rows;
    const t = h.top(s), z0 = Math.max(o.zb, h.z0);
    return uniq([...rows.filter((z) => Math.abs(z - t) > 0.004 && Math.abs(z - z0) > 0.004 || z === o.zb || z === o.zt), z0, t]);
  };
  const V = (s: number, z: number, d = 0): V3 => Pt(s, d, z);
  const tri = (p: [number, number], q: [number, number], r: [number, number]) => K.tri(V(...p), V(...q), V(...r), o.slot, f.N3, o.shade(p[1]), o.shade(q[1]), o.shade(r[1]), [wn(...p), wn(...q), wn(...r)]);
  /** Stitch two columns (sorted heights) into triangles. */
  const zip = (a: number, A: number[], b: number, B: number[]) => {
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      if (j >= B.length - 1 || (i < A.length - 1 && A[i + 1]! <= B[j + 1]!)) { tri([a, A[i]!], [b, B[j]!], [a, A[i + 1]!]); i++; }
      else { tri([a, A[i]!], [b, B[j]!], [b, B[j + 1]!]); j++; }
    }
  };
  for (let i = 0; i + 1 < S.length; i++) {
    const a = S[i]!, b = S[i + 1]!, A = col(a), B = col(b);
    if (!inHole(a, b)) { zip(a, A, b, B); continue; }
    const z0 = Math.max(o.zb, h!.z0), ta = h!.top(a), tb = h!.top(b);
    if (z0 > o.zb + E) zip(a, A.filter((z) => z <= z0 + E), b, B.filter((z) => z <= z0 + E));
    zip(a, A.filter((z) => z >= ta - E), b, B.filter((z) => z >= tb - E));
  }
  if (!h) return;
  const z0 = Math.max(o.zb, h.z0), D = -o.depth;
  const rev = (p: [number, number], q: [number, number], dir: V3, sh: number) => K.quad(V(p[0], p[1]), V(q[0], q[1]), V(q[0], q[1], D), V(p[0], p[1], D), o.lining ?? o.slot, dir, [sh, sh, sh * 0.85, sh * 0.85]);
  for (const [s, sg] of [[h.a1, 1], [h.a2, -1]] as const) {
    const c = col(s).filter((z) => z >= z0 - E && z <= h.top(s) + E);
    for (let i = 0; i + 1 < c.length; i++) rev([s, c[i]!], [s, c[i + 1]!], [f.U3[0] * sg, f.U3[1] * sg, 0], 0.6);
  }
  const R = S.filter((s) => s >= h.a1 - E && s <= h.a2 + E);
  for (let i = 0; i + 1 < R.length; i++) {
    const a = R[i]!, b = R[i + 1]!;
    rev([a, h.top(a)], [b, h.top(b)], [0, 0, -1], 0.52);
    if (h.z0 > E) rev([a, z0], [b, z0], [0, 0, 1], 0.55); // (also on the plinth line: a ground window's sill)
  }
}

export const GABLE_TUCK = 0.035; // the gable's head stops this far under the roof surface (inside the slab, behind the rake fascia)
export const GABLE_SWELL = 0.02; // as the wall below (BULGE)

/** Head height of the gable wall under a roof edge at height z: never below the floor line (a gable that dipped under it poked into the storey below). */
export const gableTop = (z: number): number => Math.max(0, z - GABLE_TUCK);

/** Pillow of the gable: zero on the floor line and under the rake (so it meets the wall below and the roof), flat across the centre line (the other half mirrors it) and zero at the eave end. */
export const gableSwell = (u: number, v: number): number => GABLE_SWELL * Math.max(0, 1 - u * u) * Math.sin(Math.PI * Math.min(1, Math.max(0, v)));

/**
 * One half of a gable end as part of the wall shell: a smooth surface from the floor line up to the roof edge. u runs from the centre line (0) to the eave end (1),
 * `edge(u)` is the roof surface over it, `out` the horizontal unit normal of the wall.
 */
export function gableShell(K: Kit, edge: (u: number) => V3, out: V3, slot: number, nu: number, nv: number): void {
  const at = (u: number, v: number): V3 => { const e = edge(u), b = gableSwell(u, v); return [e[0] + out[0] * b, e[1] + out[1] * b, gableTop(e[2]) * v]; };
  const nrm = (u: number, v: number): NV => {
    // slope of the swell across the wall and up it (the head is the roof edge, so height varies with u)
    const h = gableTop(edge(u)[2]), dv = h > 0.02 ? (gableSwell(u, v + 0.02) - gableSwell(u, v - 0.02)) / (0.04 * h) : 0;
    const e0 = edge(Math.max(0, u - 0.05)), e1 = edge(Math.min(1, u + 0.05)), len = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1;
    const du = (gableSwell(Math.min(1, u + 0.05), v) - gableSwell(Math.max(0, u - 0.05), v)) / len, ax = (e1[0] - e0[0]) / len, ay = (e1[1] - e0[1]) / len;
    const n: NV = norm([out[0] - ax * du, out[1] - ay * du, -dv]), t = 1 - u;
    n.f = [-(t * t * (3 - 2 * t)), 0, out[0], out[1]]; // the wall marker of walls.ts: the same tilt towards the grid edge as the wall below
    return n;
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
    const p = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] as const;
    if (p[2][2] - p[1][2] < 1e-4 && p[3][2] - p[0][2] < 1e-4) continue;
    const sh = (v: number) => 0.97 - 0.14 * v ** 4; // shaded under the rake, as walls are under the eave
    K.quad(p[0], p[1], p[2], p[3], slot, out, [sh(v0), sh(v0), sh(v1), sh(v1)], [nrm(u0, v0), nrm(u1, v0), nrm(u1, v1), nrm(u0, v1)]);
  }
}

/** Canonical s of an offset course: at a turn the line runs on (convex) or stops short (concave) by its own offset, so the two arms meet on the mitre. */
const mitred = (f: ArmFrame, s: number, o: number): number => s + f.turn * o * Math.max(0, 1 - s / 0.25);

/** A smooth grid surface over columns s and a profile of [out, z] points; `outAt` may pull a point back (stone ends). */
function ribbon(K: Kit, f: ArmFrame, S: number[], prof: (s: number) => [number, number][], slot: number, shade: (j: number) => number): void {
  const P = S.map((s) => prof(s).map(([o, z]) => f.Pt(mitred(f, s, o), o, z)));
  const n = S.length, m = P[0]!.length;
  const d = (a: V3, b: V3): V3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const N = P.map((col, i) => col.map((_p, j): NV => {
    const a = d(P[Math.max(0, i - 1)]![j]!, P[Math.min(n - 1, i + 1)]![j]!), b = d(col[Math.max(0, j - 1)]!, col[Math.min(m - 1, j + 1)]!);
    let c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (c[0] * f.N3[0] + c[1] * f.N3[1] + c[2] * (j > m / 2 ? 0.4 : -0.4) < 0) c = [-c[0], -c[1], -c[2]];
    return Math.hypot(c[0], c[1], c[2]) < 1e-12 ? [f.N3[0], f.N3[1], 0] : norm(c);
  }));
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) {
    const nn: [NV, NV, NV, NV] = [N[i]![j]!, N[i + 1]![j]!, N[i + 1]![j + 1]!, N[i]![j + 1]!];
    const dir: V3 = [nn[0][0] + nn[2][0], nn[0][1] + nn[2][1], nn[0][2] + nn[2][2]];
    K.quad(P[i]![j]!, P[i + 1]![j]!, P[i + 1]![j + 1]!, P[i]![j + 1]!, slot, dir, [shade(j), shade(j), shade(j + 1), shade(j + 1)], nn);
  }
}

/** A continuous moulding (head beam, sill band, plinth ledge) along s0..s1 with a half-round section of height 2 rz standing `out` proud at centre height z. */
export function band(K: Kit, f: ArmFrame, s0: number, s1: number, z: number, out: number, rz: number, slot: number, tone: number, segs: number): void {
  const prof: [number, number][] = Array.from({ length: segs + 1 }, (_, i) => { const th = -Math.PI / 2 + (Math.PI * i) / segs; return [i === 0 || i === segs ? -0.006 : out * Math.cos(th), z + rz * Math.sin(th)]; });
  ribbon(K, f, span(s0, s1, 0.24), () => prof, slot, (j) => tone * (0.72 + 0.42 * (j / segs)));
}

/**
 * Cobblestone plinth of the span s0..s1: a mortar plane, courses of rounded stones laid along the wall and the ledge. A stone that starts at s = 0 has no end joint there,
 * so it runs on into the other arm (round the corner or along a straight run); every other end closes into the mortar.
 */
export function plinth2(K: Kit, f: ArmFrame, o: { s0: number; s1: number; top: number; proud: number; slot: number; seed: number; mid: boolean; lod: boolean }): void {
  const { s0, s1, top, proud, slot } = o;
  if (o.lod) { ribbon(K, f, span(s0, s1, 0.5), () => [[proud, 0], [proud, top], [-0.006, top]], slot, (j) => (j ? 1 : 0.78)); return; }
  const MORTAR = 0.002, courses = o.mid ? 1 : 2, ch = (top - 0.008) / courses, g = 0.008;
  ribbon(K, f, span(s0, s1, 0.24), () => [[MORTAR, 0], [MORTAR, top]], slot, () => 0.38);
  for (let c = 0; c < courses; c++) {
    let s = s0, i = 0;
    while (s < s1 - 0.01) {
      let w = (o.mid ? 0.24 : 0.11) + 0.11 * rnd(o.seed + c * 17 + i * 5, 3);
      if (i === 0 && c === 1) w *= 0.6; // break the joints between courses
      if (s1 - (s + w) < 0.09) w = s1 - s;
      const a = s, b = s + w, open = a < E, k = i === 0 ? 0 : i * 7 + Math.round(f.N3[0] * 9);
      // each stone's own head and foot: the joint between the courses wanders like laid cobbles, not ashlar
      const za = c * ch + (c > 0 ? (rnd(o.seed + k, 21) - 0.5) * 0.016 : 0), zz = (c + 1) * ch - g + (c < courses - 1 ? (rnd(o.seed + k, 22) - 0.5) * 0.016 : 0), tone = 0.74 + 0.46 * rnd(o.seed + c * 31 + k, 5);
      const bulge = proud + (rnd(o.seed + c * 13 + k, 9) - 0.5) * 0.012, e = Math.min(0.05, w * 0.42), h = zz - za;
      const ea = open ? a : a + g / 2, eb = b - g / 2;
      const S = uniq([ea, ...(open ? [] : [ea + e * 0.3, ea + e]), (ea + eb) / 2, eb - e, eb - e * 0.3, eb]);
      ribbon(K, f, S, (x) => {
        // the stone's end profile: a rounded fall into the mortar over the last `e`
        const t = Math.min(1, Math.max(0, Math.min(open ? e : x - ea, eb - x) / e)), p = MORTAR + (bulge - MORTAR) * Math.sqrt(t * (2 - t));
        const q = (v: number) => MORTAR + (p - MORTAR) * v, lift = (1 - t) * 0.012;
        return o.mid ? [[MORTAR, za], [p, za + 0.02], [p, zz - 0.02], [MORTAR, zz]] : [[MORTAR, za + lift], [q(0.72), za + lift + h * 0.09], [p, za + h * 0.4], [p, zz - h * 0.4], [q(0.72), zz - lift - h * 0.09], [MORTAR, zz - lift]];
      }, slot, (j) => tone * (j === 0 ? 0.62 : j < 2 ? 0.86 : 1.08));
      s = b; i++;
    }
  }
  band(K, f, s0, s1, top, proud + 0.012, 0.016, slot, 1.12, o.mid ? 2 : 4);
}

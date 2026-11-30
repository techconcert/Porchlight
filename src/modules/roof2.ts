import { QUAD } from '../config';
import { clamp, dot, Kit, mid, norm, P, sub, type NV, type V3 } from './kit';
import type { RoofSurf } from './roof';

/**
 * STYLE_V2 roof parts (rollout stage S2): smooth normals from the analytic height field, a slab patch, and the rolled rim.
 * Normals are in the cell's metric frame (see `Template.nrm`); the renderer maps them onto the real quad.
 */
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Width of the band (in s or t units) in which the cross-border slope fades out at a cell border. */
export const FADE = 0.22;

/**
 * Unfaded normal of the roof surface at (s, t) of corner `k`, with the fade data `f` the renderer applies in WORLD space (it knows the real warp; a fade done in the
 * canonical frame would leave sheared quads with different normals on the two sides). At the two borders that touch another cell (s = 0 and t = 0) and at borders towards another roof quadrant
 * of the same cell the slope ACROSS the border fades to zero, so the normal there depends on the border's own height profile only: both sides compute the same
 * normal and the roof is seam-free (creases at ridges and hips become soft rolled lines, like the ridge caps). Slopes along the border are kept.
 */
export function fieldNormal(S: RoofSurf, k: number): (s: number, t: number) => NV {
  const A = P[k]!, Ma = mid(k), Mb = mid((k + 3) % 4);
  const es: V3 = [(Ma[0] - A[0]) * QUAD, (Ma[1] - A[1]) * QUAD, 0], et: V3 = [(Mb[0] - A[0]) * QUAD, (Mb[1] - A[1]) * QUAD, 0];
  const ls = dot(es, es), lt = dot(et, et), e = 0.01;
  const eu = norm(es);
  return (s, t) => {
    const gs = (S.h(s + e, t) - S.h(s - e, t)) / (2 * e), gt = (S.h(s, t + e) - S.h(s, t - e)) / (2 * e);
    const gx = (es[0] * gs) / ls + (et[0] * gt) / lt, gy = (es[1] * gs) / ls + (et[1] * gt) / lt;
    const n: NV = norm([-gx, -gy, 1]);
    n.f = [sstep(0, FADE, s) * (S.nA && !S.valS ? 1 : 1 - sstep(1 - FADE, 1, s)), sstep(0, FADE, t) * (S.nB && !S.valT ? 1 : 1 - sstep(1 - FADE, 1, t)), eu[0], eu[1]];
    return n;
  };
}

/** Rotate normal n about the axis (unit, horizontal) by blending towards `to`: n cos + to sin. */
export const turn = (n: V3, to: V3, a: number): V3 => norm([n[0] * Math.cos(a) + to[0] * Math.sin(a), n[1] * Math.cos(a) + to[1] * Math.sin(a), n[2] * Math.cos(a) + to[2] * Math.sin(a)]);

/** Class marker: slab normals have length 1, tile normals 2 (set in roof.ts), rim normals 3; the renderer normalises and keeps the class in the `sm` attribute (the border test reads it). */
const x3 = (n: V3): V3 => [n[0] * 3, n[1] * 3, n[2] * 3];
export const RIM_R = 0.03; // rim radius (metres): the slab is twice this thick at the edge

/** Slab patch of one roof corner: `n` x `n` cells following the surface a little under the tiles, smooth normals, shade per vertex from `shadeAt`. */
export function slabV2(K: Kit, S: RoofSurf, NF: (s: number, t: number) => NV, slot: number, n: number, shadeAt: (p: V3) => number): void {
  const node = (i: number, j: number): V3 => { const p = S.p3((i / n) * (S.sMax), (j / n) * S.tMax); return [p[0], p[1], p[2] - 0.012]; };
  const nrm = (i: number, j: number): NV => NF((i / n) * S.sMax, (j / n) * S.tMax);
  const up: V3 = [0, 0, 1];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = node(i, j), b = node(i + 1, j), c = node(i + 1, j + 1), d = node(i, j + 1);
    K.quad(a, b, c, d, slot, up, [shadeAt(a), shadeAt(b), shadeAt(c), shadeAt(d)], [nrm(i, j), nrm(i + 1, j), nrm(i + 1, j + 1), nrm(i, j + 1)]);
  }
}

/**
 * Rolled rim along a free eave border (the border s = sMax when `alongS`, else t = tMax), from t = 0 to the far end: a half round profile from the top of the
 * slab round the front to the underside, as in the hero roofs. The section depends only on the surface at the border, so cells that share the border meet exactly.
 * `out` is the horizontal direction away from the roof.
 */
export function rimV2(K: Kit, S: RoofSurf, NF: (s: number, t: number) => NV, slot: number, alongS: boolean, out: V3, shadeAt: (p: V3) => number, capEnd: boolean): void {
  const ext = alongS ? S.tMax : S.sMax, edge = alongS ? S.sMax : S.tMax, nU = 6, nPhi = 5, r = RIM_R;
  const at = (u: number): [number, number] => (alongS ? [edge, u * ext] : [u * ext, edge]);
  const ring = (u: number, endScale = 1): { p: V3; n: V3 }[] => {
    const [s, t] = at(u), top = S.p3(s, t), nf = NF(s, t), res: { p: V3; n: V3 }[] = [];
    const base: V3 = [top[0], top[1], top[2] - 0.012];
    for (let m = 0; m <= nPhi; m++) {
      const phi = (m / nPhi) * Math.PI, sn = Math.sin(phi), cs = Math.cos(phi);
      res.push({ p: [base[0] + out[0] * r * 1.1 * sn * endScale, base[1] + out[1] * r * 1.1 * sn * endScale, base[2] - r + r * cs * endScale], n: x3(turn(nf, out, phi)) });
    }
    return res;
  };
  const rows = Array.from({ length: nU + 1 }, (_, i) => ring(i / nU));
  const shade = (m: number, p: V3) => shadeAt(p) * (1.08 - 0.45 * (m / nPhi));
  for (let i = 0; i < nU; i++) for (let m = 0; m < nPhi; m++) {
    const a = rows[i]![m]!, b = rows[i + 1]![m]!, c = rows[i + 1]![m + 1]!, d = rows[i]![m + 1]!;
    const dir = norm([a.n[0] + c.n[0], a.n[1] + c.n[1], a.n[2] + c.n[2]]);
    K.quad(a.p, b.p, c.p, d.p, slot, dir, [shade(m, a.p), shade(m, b.p), shade(m + 1, c.p), shade(m + 1, d.p)], [a.n, b.n, c.n, d.n]);
  }
  // Rounded end: a fan over the half round at the far end of the strip (the start is a cell border: the neighbouring cell's rim continues there).
  if (!capEnd) return;
  const row = rows[nU]!, prev = rows[nU - 1]!, mc = (r: { p: V3 }[]): V3 => [(r[0]!.p[0] + r[nPhi]!.p[0]) / 2, (r[0]!.p[1] + r[nPhi]!.p[1]) / 2, (r[0]!.p[2] + r[nPhi]!.p[2]) / 2];
  const ctr = mc(row), tang = norm(sub(ctr, mc(prev))), nn: V3 = x3(tang);
  for (let m = 0; m < nPhi; m++) K.tri(ctr, row[m]!.p, row[m + 1]!.p, slot, nn, shade(m, ctr), shade(m, row[m]!.p), shade(m + 1, row[m + 1]!.p), [nn, row[m]!.n, row[m + 1]!.n]);
}

// Red Dust Outpost (R12 #134): the roof of a habitat cell corner, a shallow printed-regolith dome. Authored per roof corner like the terrace deck it replaces.
// (Flat-shaded facets: per-vertex normals cracked the surface in the renderer's cell warp.) The dome peaks over the vertex (s = t = 0) and falls to the eave line at radius 1 (the cell's inner lines), so a lone vertex is a dome and a wide hab a cluster of domes.
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { Frame, Kit, SLOT, norm, rnd, type NV, type V3 } from '../../../modules/kit';
import type { States } from '../../../modules/select';
import type { RoofSurf } from './roof';
import { extras } from './extras';

const H0 = FLOOR_HEIGHT * 0.42; // dome rise
export function habRoof(K: Kit, S: RoofSurf, _c: States, k: number, seed: number, lod: boolean): void {
  const hull = !!extras().hull, H = hull ? H0 * 1.5 : H0; // (Kelp Hollow: a rounder, taller hull cap)
  const slot = SLOT.ROOF + k, id = (seed * 131 + k * 17) * 1009 + 77;
  const o = S.xy(0, 0), es = S.xy(1, 0);
  const f = (s: number, t: number) => (1 - s * s) * (1 - t * t); // a smooth cap over the cell quadrant with no clamp or kink (so the normals are clean): it meets its neighbours' domes at the eave line, so a block is a cluster of domes
  const z = (s: number, t: number) => hull ? 0.012 * f(s, t) + H * f(s, t) - 0.035 * (1 - f(s, t)) ** 3 : 0.012 + H * f(s, t); // (Kelp hull: the cap rim sinks a little under the wall top, so no dark roof lip shows at the join of stacked storeys)
  const N = lod ? (hull ? 2 : 3) : K.mid ? (hull ? 4 : 4) : hull ? 9 : 8; // (the Kelp hull cap: fewer rings, its normals are analytic and smooth)
  const pt = (s: number, t: number): V3 => { const [x, y] = S.xy(s, t); return [x, y, z(s, t)]; };
  // Smooth normals from the analytic surface (the same function at every shared point, so neighbouring quads and cells agree), and fine print rings (alternating slight shade bands by height).
  const nrm = (s: number, t: number): [number, number, number] => {
    const e = 0.01, a = pt(s + e, t), b = pt(s - e, t), c = pt(s, t + e), d = pt(s, t - e);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n: [number, number, number] = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l];
  };
  const sh = (s: number, t: number) => { const n = nrm(s, t); return 0.8 + 0.28 * Math.max(0, n[0] * 0.35 - n[1] * 0.3 + n[2] * 0.89); }; // baked soft light on the smooth surface (the engine's own normals stay up: per-vertex lit normals cracked under the cell warp)
  // An underlay in the roof colour just under the cap: any hairline between cap triangles under the cell warp shows roof, not the ground.
  K.quad([...S.xy(0, 0), 0.004], [...S.xy(1, 0), 0.004], [...S.xy(1, 1), 0.004], [...S.xy(0, 1), 0.004], slot, [0, 0, 1], [0.86, 0.86, 0.86, 0.86]);
  const UP: [number, number, number] = [0, 0, 1];
  const M = N;
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
    const s0 = i / M, s1 = (i + 1) / M, t0 = j / M, t1 = (j + 1) / M;
    if (hull) { // Kelp hull cap: the analytic surface normal at every vertex (in the metric cell frame, the engine warps it), so the dome shades as one smooth curve; a gentle baked tone only
      const nm = (s: number, t: number): NV => { const e = 0.01, g = (u: number, v: number) => z(u, v), gx = (g(s + e, t) - g(s - e, t)) / (2 * e * QUAD), gy = (g(s, t + e) - g(s, t - e)) / (2 * e * QUAD); const [ax, ay] = S.xy(1, 0), [bx, by] = S.xy(0, 1), dx = ax - o[0], dy = ay - o[1], ex = bx - o[0], ey = by - o[1], det = dx * ey - dy * ex || 1e-9; const px = (gx * ey - gy * dy) / det, py = (-gx * ex + gy * dx) / det; return norm([-px, -py, 1]); }; // (g/s, g/t chain rule onto x and y of the cell frame)
      const tn = (s: number, t: number) => 0.94 + 0.08 * nm(s, t)[2];
      K.quad(pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1), slot, [0, 0, 1], [tn(s0, t0), tn(s1, t0), tn(s1, t1), tn(s0, t1)], [nm(s0, t0), nm(s1, t0), nm(s1, t1), nm(s0, t1)]);
    } else { const pb = ((i + j) % 2 ? 0.93 : 1) * (j === 0 || i === 0 ? 0.97 : 1); K.quad(pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1), slot, [0, 0, 1], [sh(s0, t0) * pb, sh(s1, t0) * pb, sh(s1, t1) * pb, sh(s0, t1) * pb], [UP, UP, UP, UP]); } // (Red Dust: shell panels, a checker of slight tones)
  }
  if (hull && (((extras().mast ?? 0) >> k) & 1)) { // a surface buoy mast on the tallest hulls: a steel mast from the cap, a brass collar, a coral-orange buoy and a cool lamp on top (every quadrant of the vertex draws the same mast)
    const [mx, my, mz] = pt(0, 0), top = mz + 0.62;
    if (!lod) { K.prism(mx, my, 0.032, mz - 0.01, mz + 0.04, SLOT.RAIL, 0.016, 1); K.prism(mx, my, 0.013, mz + 0.03, top, SLOT.RAIL, 0.006, 1); }
    else K.prism(mx, my, 0.014, mz - 0.01, top, SLOT.RAIL, 0.005, 1);
    K.prism(mx, my, 0.055, top - 0.1, top + 0.01, SLOT.AWNING, 0.03, 1.02);
    if (!lod) { K.prism(mx, my, 0.016, top - 0.05, top - 0.02, SLOT.RIB, 0.006, 1.05); K.prism(mx, my, 0.03, top + 0.01, top + 0.05, SLOT.LAMP, 0.015, 1); }
  }
  if (lod || K.mid) return;
  // Roof furniture, one at most per quadrant (a vent, a hatch with a safety-orange beacon, or a short comms mast), in the white and aluminium of the hab.
  if (hull) { // reef growth on the cap in place of furniture: coral heads, a sponge, a kelp tuft (and a brass hatch ring now and then)
    const q = rnd(id, 61), pc = pt(0.3 + 0.3 * rnd(id, 62), 0.3 + 0.3 * rnd(id, 63));
    if (q < 0.3) { K.prism(pc[0], pc[1], 0.05, pc[2] - 0.01, pc[2] + 0.07, SLOT.AWNING, 0.03, 1.05); K.prism(pc[0], pc[1], 0.028, pc[2] + 0.07, pc[2] + 0.11, SLOT.AWNING, 0.02, 1.12); }
    else if (q < 0.5) K.prism(pc[0], pc[1], 0.04, pc[2] - 0.01, pc[2] + 0.05, SLOT.PLANK, 0.03, 1);
    else if (q < 0.7) for (let i = 0; i < 3; i++) K.prism(pc[0] + (i - 1) * 0.03, pc[1] + 0.01 * i, 0.012, pc[2] - 0.01, pc[2] + 0.08 + 0.03 * i, SLOT.LEAF, 0.009, 1);
    else if (q < 0.8) { K.prism(pc[0], pc[1], 0.06, pc[2] - 0.01, pc[2] + 0.03, SLOT.TRIM, 0.02, 1); K.prism(pc[0], pc[1], 0.04, pc[2] + 0.03, pc[2] + 0.045, SLOT.RIB, 0.015, 1.05); }
    return;
  }
  const r = rnd(id, 61), p = pt(0.42, 0.42), [px, py, pz] = p, dl = Math.hypot(es[0] - o[0], es[1] - o[1]) || 1, F = new Frame([px, py, pz], (es[0] - o[0]) / dl, (es[1] - o[1]) / dl);
  const ux = (es[0] - o[0]) / dl, uy = (es[1] - o[1]) / dl, vx = -uy, vy = ux;
  if (r < 0.1) { K.prism(px, py, 0.045, pz - 0.01, pz + 0.05, SLOT.TRIM, 0.02, 1); K.prism(px, py, 0.03, pz + 0.05, pz + 0.075, SLOT.RIB, 0.012, 1.05); }
  else if (r < 0.2) { K.prism(px, py, 0.06, pz - 0.01, pz + 0.035, SLOT.TRIM, 0.025, 1); K.prism(px, py, 0.035, pz + 0.035, pz + 0.05, SLOT.GLASS, 0.015, 1); K.prism(px + 0.05, py, 0.01, pz + 0.035, pz + 0.07, SLOT.AWNING, 0.004, 1.1); }
  else if (r < 0.3) { K.prism(px, py, 0.012, pz - 0.01, pz + 0.38, SLOT.RIB, 0.004, 1); K.box(F, [-0.07, -0.004, pz + 0.27], [0.07, 0.004, pz + 0.3], SLOT.RIB, 1, 'b'); K.prism(px, py, 0.016, pz + 0.38, pz + 0.41, SLOT.AWNING, 0.006, 1.1); } // a comms mast with a beacon
  else if (r < 0.48) { // a solar array: two tilted blue panels on a frame (a pale frame quad under each, so the cell panel reads with a border)
    const tl = 0.05, hw = 0.115, hd = 0.075;
    K.prism(px - ux * 0.07, py - uy * 0.07, 0.008, pz - 0.01, pz + 0.05, SLOT.RIB, 0.003, 1); K.prism(px + ux * 0.07, py + uy * 0.07, 0.008, pz - 0.01, pz + 0.05, SLOT.RIB, 0.003, 1);
    const nn: V3 = norm([-vx * 0.3, -vy * 0.3, 0.95]);
    for (const [sx, oz] of [[-1, 0], [1, 0]] as const) {
      const cx = px + ux * sx * (hw + 0.012), cy = py + uy * sx * (hw + 0.012), z0 = pz + 0.05 + oz;
      const c = (a: number, b: number, e: number): V3 => [cx + ux * a * hw + vx * b * hd, cy + uy * a * hw + vy * b * hd, z0 + tl * (b + 1) / 2 + e];
      K.quad(c(-1, -1, 0), c(1, -1, 0), c(1, 1, 0), c(-1, 1, 0), SLOT.RIB, nn, [1.05, 1.05, 1.05, 1.05]);
      K.quad(c(-0.9, -0.85, 0.003), c(0.9, -0.85, 0.003), c(0.9, 0.85, 0.003), c(-0.9, 0.85, 0.003), SLOT.GLASS, nn, [0.8, 0.8, 1, 1]);
      K.quad(c(-0.02, -0.85, 0.005), c(0.02, -0.85, 0.005), c(0.02, 0.85, 0.005), c(-0.02, 0.85, 0.005), SLOT.RIB, nn, [1, 1, 1, 1]); // the centre cell line
    }
  }
  else if (r < 0.6) { for (let i = 0; i < 5; i++) K.box(F, [-0.1 + i * 0.045, -0.05, -0.01], [-0.1 + i * 0.045 + 0.012, 0.05, 0.1], SLOT.RIB, 1, 'b'); K.box(F, [-0.11, -0.06, -0.01], [0.11, 0.06, 0.025], SLOT.AWNING, 1, 'b'); } // radiator fins on an orange base
  else if (r < 0.72) { // a dish antenna: a short mast and a shallow white bowl on an arm, with a feed
    K.prism(px, py, 0.012, pz - 0.01, pz + 0.12, SLOT.RIB, 0.004, 1);
    const R = 0.085, nb = 12, rim = Array.from({ length: nb }, (_, i) => [px + ux * Math.cos((i / nb) * Math.PI * 2) * R * 0.95 - vx * Math.sin((i / nb) * Math.PI * 2) * R * 0.3 + vx * 0.0, py + uy * Math.cos((i / nb) * Math.PI * 2) * R * 0.95 + vy * Math.sin((i / nb) * Math.PI * 2) * R * 0.95 * 0.3, pz + 0.17 + Math.sin((i / nb) * Math.PI * 2) * R * 0.6] as V3);
    K.fan(rim, [px - ux * 0.0, py, pz + 0.14], SLOT.TRIM, [0.3, 0.3, 0.9], rim.map(() => 1), 1.05);
    K.prism(px + vx * 0.03, py + vy * 0.03, 0.006, pz + 0.15, pz + 0.215, SLOT.RAIL, 0.003, 1);
  }
  else if (r < 0.8) { K.box(F, [-0.1, -0.06, -0.01], [0.1, 0.06, 0.045], SLOT.RIB, 1, 'b'); K.box(F, [-0.09, -0.05, 0.045], [0.09, 0.05, 0.052], SLOT.IRON, 0.8, 'b'); } // a service module
}

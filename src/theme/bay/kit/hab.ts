// Red Dust Outpost (R12 #134): the roof of a habitat cell corner, a shallow printed-regolith dome. Authored per roof corner like the terrace deck it replaces.
// (Flat-shaded facets: per-vertex normals cracked the surface in the renderer's cell warp.) The dome peaks over the vertex (s = t = 0) and falls to the eave line at radius 1 (the cell's inner lines), so a lone vertex is a dome and a wide hab a cluster of domes.
import { FLOOR_HEIGHT } from '../../../config';
import { Frame, Kit, SLOT, rnd, type V3 } from '../../../modules/kit';
import type { States } from '../../../modules/select';
import type { RoofSurf } from './roof';

const H = FLOOR_HEIGHT * 0.42; // dome rise
export function habRoof(K: Kit, S: RoofSurf, _c: States, k: number, seed: number, lod: boolean): void {
  const slot = SLOT.ROOF + k, id = (seed * 131 + k * 17) * 1009 + 77;
  const o = S.xy(0, 0), es = S.xy(1, 0);
  const f = (s: number, t: number) => Math.max(0, 1 - s * s - t * t); // a dome round the vertex, radius half a cell: it meets its neighbours' domes at the eave line, so a block is a cluster of domes
  const z = (s: number, t: number) => 0.012 + H * f(s, t);
  const N = lod ? 2 : K.mid ? 3 : 6;
  const pt = (s: number, t: number): V3 => { const [x, y] = S.xy(s, t); return [x, y, z(s, t)]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const s0 = i / N, s1 = (i + 1) / N, t0 = j / N, t1 = (j + 1) / N, sh = (s: number, t: number) => 0.9 + 0.12 * f(s, t);
    K.quad(pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1), slot, [0, 0, 1], [sh(s0, t0), sh(s1, t0), sh(s1, t1), sh(s0, t1)]);
  }
  if (lod || K.mid) return;
  // Roof furniture, one at most per quadrant (a vent, a hatch with a safety-orange beacon, or a short comms mast), in the white and aluminium of the hab.
  const r = rnd(id, 61), p = pt(0.42, 0.42), [px, py, pz] = p, dl = Math.hypot(es[0] - o[0], es[1] - o[1]) || 1, F = new Frame([px, py, pz], (es[0] - o[0]) / dl, (es[1] - o[1]) / dl);
  if (r < 0.2) { K.prism(px, py, 0.045, pz - 0.01, pz + 0.05, SLOT.TRIM, 0.02, 1); K.prism(px, py, 0.03, pz + 0.05, pz + 0.075, SLOT.RIB, 0.012, 1.05); }
  else if (r < 0.34) { K.prism(px, py, 0.06, pz - 0.01, pz + 0.035, SLOT.TRIM, 0.025, 1); K.prism(px, py, 0.035, pz + 0.035, pz + 0.05, SLOT.GLASS, 0.015, 1); K.prism(px + 0.05, py, 0.01, pz + 0.035, pz + 0.07, SLOT.DOOR, 0.004, 1.1); }
  else if (r < 0.44) { K.prism(px, py, 0.012, pz - 0.01, pz + 0.38, SLOT.RIB, 0.004, 1); K.box(F, [-0.07, -0.004, pz + 0.27], [0.07, 0.004, pz + 0.3], SLOT.RIB, 1, 'b'); K.prism(px, py, 0.016, pz + 0.38, pz + 0.41, SLOT.DOOR, 0.006, 1.1); }
  else if (r < 0.5) { K.box(F, [-0.1, -0.06, -0.01], [0.1, 0.06, 0.045], SLOT.PLANK, 1, 'b'); K.box(F, [-0.09, -0.05, 0.045], [0.09, 0.05, 0.052], SLOT.IRON, 0.8, 'b'); } // a solar blanket / radiator panel
}

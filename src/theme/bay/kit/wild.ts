// Wildwood homes (R13 #171): what each den grows on its earth mound, by home type: 0 sett (dark mouths and spoil heaps), 1 warren (grassy hummocks with small holes), 2 squirrel drey (a trunk with a twig ball and leaves),
// 3 beaver lodge (a mud-and-stick dome), 4 hollow tree (a gnarled trunk with a dark opening), 5 rock outcrop (stacked boulders with a cave). Drawn per roof corner on the surface `S`, near copies only. Everything is a rounded dome or a tapered round trunk (no sharp edges).
import { SLOT, rnd, type Kit, type V3 } from '../../../modules/kit';
import type { RoofSurf } from './roof';

/** A buried ellipsoid dome (upper half only) at (cx, cy) with its centre at height cz: `rows` rings of `cols` facets, soft top shading; `tone` scales the shade. */
function dome(K: Kit, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, slot: number, tone = 1, rows = 3, cols = 9, jit = 0, id = 0): void {
  const pt = (i: number, j: number): V3 => {
    const th = (i / rows) * (Math.PI / 2), ph = (j / cols) * Math.PI * 2, r = jit ? 1 + (rnd(id, i * 31 + (j % cols)) - 0.5) * jit : 1;
    return [cx + Math.cos(th) * Math.cos(ph) * rx * r, cy + Math.cos(th) * Math.sin(ph) * ry * r, cz + Math.sin(th) * rz * r];
  };
  const sh = (i: number) => tone * (0.74 + 0.34 * (i / rows));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j), mx = (a[0] + b[0] + c[0] + d[0]) / 4 - cx, my = (a[1] + b[1] + c[1] + d[1]) / 4 - cy;
    const dir: V3 = [mx, my, (i + 0.5) * (rx + ry) * 0.25];
    if (i === rows - 1) K.tri(a, b, [cx, cy, cz + rz], slot, dir, sh(i), sh(i), sh(rows));
    else K.quad(a, b, c, d, slot, dir, [sh(i), sh(i), sh(i + 1), sh(i + 1)]);
  }
}
/** A round tapered trunk from (x, y, z0) to z1 (radius r0 at the foot, r1 at the top), `n` sides, with a flared root foot. */
function trunk(K: Kit, x: number, y: number, z0: number, z1: number, r0: number, r1: number, slot: number, n = 8, lean = 0): void {
  const ring = (z: number, r: number, off: number) => Array.from({ length: n }, (_, i): V3 => [x + off + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r, z]);
  const lv = [[z0, r0 * 1.35, 0, 0.7], [z0 + (z1 - z0) * 0.12, r0, 0, 0.85], [z0 + (z1 - z0) * 0.55, (r0 + r1) / 2, lean * 0.5, 1], [z1, r1, lean, 1.05]] as const;
  const rs = lv.map(([z, r, o]) => ring(z, r, o));
  for (let l = 0; l + 1 < rs.length; l++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = rs[l]![i]!, b = rs[l]![j]!, c = rs[l + 1]![j]!, d = rs[l + 1]![i]!;
    K.quad(a, b, c, d, slot, [a[0] + b[0] - 2 * x, a[1] + b[1] - 2 * y, 0], [lv[l]![3] * (0.9 + 0.1 * (i % 2)), lv[l]![3] * (0.9 + 0.1 * (j % 2)), lv[l + 1]![3], lv[l + 1]![3]]);
  }
  const top = rs[rs.length - 1]!;
  for (let i = 0; i < n; i++) K.tri(top[i]!, top[(i + 1) % n]!, [x + lean, y, z1 + r1 * 0.35], slot, [0, 0, 1], 1.05, 1.05, 1.1);
}
/** A dark burrow mouth lying on the slope: a flattened dark dome with a ring of earth round it and a spoil heap below it. */
function mouth(K: Kit, x: number, y: number, z: number, r: number, down: [number, number], id: number, heap = true, ring = true): void {
  if (ring) dome(K, x, y, z - r * 0.15, r * 1.35, r * 1.35, r * 0.85, SLOT.PLANK, 1.05, 2, 10, 0.18, id);
  dome(K, x, y, z - r * 0.1, r, r * 0.85, r * 0.7, SLOT.DARK, 0.5, 2, 10);
  if (heap) dome(K, x + down[0] * r * 1.9, y + down[1] * r * 1.9, z - r * 0.45, r * 1.5, r * 1.1, r * 0.5, SLOT.PLANK, 0.95, 2, 9, 0.3, id + 7);
}

export function wildHome(K: Kit, S: RoofSurf, home: number, seed: number, k: number): void {
  const id = (seed * 131 + k * 17) * 1009 + 5, r = (n: number) => rnd(id, n);
  // direction down the slope (outwards from the apex) in the quadrant: from s = t = 0 towards (0.5, 0.5)
  const A = S.p3(0, 0), B = S.p3(0.6, 0.6), dl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, down: [number, number] = [(B[0] - A[0]) / dl, (B[1] - A[1]) / dl];
  const at = (s: number, t: number): V3 => S.p3(s, t);
  if (home === 0) { // sett: two or three dark mouths with spoil heaps
    const n = r(1) < 0.55 ? 2 : 1;
    for (let i = 0; i < n; i++) { const p = at(0.35 + 0.35 * r(2 + i), 0.2 + 0.55 * r(5 + i) + (i ? 0.1 : 0)); mouth(K, p[0], p[1], p[2] + 0.04, 0.12 + 0.04 * r(8 + i), down, id + i * 3); }
  } else if (home === 1) { // warren: low grassy hummocks with several small holes
    for (let i = 0; i < 3; i++) {
      const p = at(0.25 + 0.55 * r(1 + i), 0.15 + 0.7 * r(4 + i));
      dome(K, p[0], p[1], p[2] - 0.03, 0.22 + 0.07 * r(7 + i), 0.18 + 0.07 * r(10 + i), 0.12, SLOT.ROOF + k, 0.95 + 0.1 * i, 2, 9, 0.2, id + i);
      mouth(K, p[0] + down[0] * 0.07, p[1] + down[1] * 0.07, p[2] + 0.05, 0.055, down, id + 11 + i, false, true);
    }
  } else if (home === 2) { // squirrel drey: a leaning trunk from the mound, a twig ball in the fork, leaf tufts
    if (r(1) < 0.55) {
      const p = at(0.28, 0.28), z1 = p[2] + 0.9 + 0.12 * r(2), lean = 0.08 * (r(3) - 0.5);
      trunk(K, p[0], p[1], p[2] - 0.04, z1, 0.085, 0.05, SLOT.TIMBER, 8, lean);
      dome(K, p[0] + lean, p[1], z1 - 0.1, 0.2, 0.2, 0.17, SLOT.TIMBER, 0.85, 3, 9, 0.35, id + 3);
      dome(K, p[0] + lean, p[1] - 0.17, z1 - 0.07, 0.06, 0.04, 0.05, SLOT.DARK, 0.5, 2, 8);
      for (let i = 0; i < 3; i++) dome(K, p[0] + lean + (r(5 + i) - 0.5) * 0.34, p[1] + (r(8 + i) - 0.5) * 0.34, z1 + 0.06 + 0.07 * i, 0.19, 0.17, 0.1, SLOT.LEAF, 0.9 + 0.1 * i, 2, 8, 0.3, id + 20 + i);
    } else { const p = at(0.4, 0.45); dome(K, p[0], p[1], p[2] - 0.03, 0.12, 0.1, 0.07, SLOT.LEAF, 0.9, 2, 8, 0.3, id); } // fallen leaves and twigs
  } else if (home === 3) { // beaver lodge: a mud dome piled with crossing sticks
    const p = at(0.34, 0.34);
    dome(K, p[0], p[1], p[2] - 0.05, 0.3, 0.27, 0.2, SLOT.PLANK, 0.85, 3, 12, 0.14, id);
    for (let i = 0; i < 7; i++) {
      const a = r(1 + i) * 6.2832, rr = 0.12 + 0.14 * r(10 + i), len = 0.16 + 0.1 * r(20 + i), zc = p[2] + 0.12 * (1 - rr / 0.3) + 0.05 + 0.04 * r(30 + i), ca = a + 1.2 * (r(40 + i) - 0.5);
      const cx = p[0] + Math.cos(a) * rr, cy = p[1] + Math.sin(a) * rr, dx = Math.cos(ca) * len / 2, dy = Math.sin(ca) * len / 2;
      K.beam([cx - dx, cy - dy, zc], [cx + dx, cy + dy, zc + 0.03], [0, 0, 1], 0.045, 0.03, SLOT.TIMBER, 0.85 + 0.2 * r(50 + i), 0.012);
    }
    dome(K, p[0] + down[0] * 0.2, p[1] + down[1] * 0.2, p[2] - 0.02, 0.06, 0.05, 0.05, SLOT.DARK, 0.5, 2, 8);
  } else if (home === 4) { // hollow tree: a thick gnarled trunk with a dark opening and root flares
    if (r(1) < 0.65) {
      const p = at(0.3, 0.3), z1 = p[2] + 0.75 + 0.2 * r(2), lean = 0.08 * (r(3) - 0.5);
      trunk(K, p[0], p[1], p[2] - 0.06, z1, 0.2, 0.12, SLOT.TIMBER, 9, lean);
      dome(K, p[0] + down[0] * 0.19, p[1] + down[1] * 0.19, p[2] + 0.18, 0.1, 0.08, 0.14, SLOT.DARK, 0.45, 3, 8);
      for (let i = 0; i < 4; i++) dome(K, p[0] + lean * 0.5 + (r(5 + i) - 0.5) * 0.3, p[1] + (r(9 + i) - 0.5) * 0.3, z1 - 0.02 + 0.05 * (i % 2), 0.22, 0.2, 0.12, SLOT.LEAF, 0.85 + 0.08 * i, 2, 8, 0.3, id + 30 + i);
    }
  } else { // rock outcrop: stacked rounded boulders with a cave
    const p = at(0.3, 0.3);
    dome(K, p[0], p[1], p[2] - 0.08, 0.26, 0.22, 0.2, SLOT.STONE, 0.9, 3, 10, 0.2, id);
    dome(K, p[0] + 0.1, p[1] + 0.16, p[2] - 0.04, 0.17, 0.15, 0.17, SLOT.STONE1, 1.0, 3, 9, 0.2, id + 1);
    dome(K, p[0] - 0.08, p[1] - 0.02, p[2] + 0.12, 0.15, 0.13, 0.12, SLOT.STONE2, 1.05, 2, 9, 0.2, id + 2);
    if (r(3) < 0.7) dome(K, p[0] + down[0] * 0.24, p[1] + down[1] * 0.24, p[2] - 0.05, 0.075, 0.07, 0.085, SLOT.DARK, 0.45, 2, 9);
  }
}

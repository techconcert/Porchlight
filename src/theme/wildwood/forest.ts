// The Wildwood's forest layout: a pure function of the land and what is built on it (no randomness between edits). The engine's small even clumps are re-planted as a real wood: groves of large trees of one
// kind with undergrowth below, looser edges, open glades, willows along the water and a clearing round every den and feeding spot so they can be seen. Planted and courtyard trees stay as they are.
// Only the dressed set is changed: what the generator counts (and so island codes) is untouched.
import type { Grid } from '../../grid/grid';
import { LAND } from '../../grid/grid';
import type { Occupancy } from '../../grid/occupancy';
import type { PlacedTree } from '../../town/props';
import { rnd } from '../geo';

/** Smooth value noise in [0, 1) with features about `size` units across. */
function noise(x: number, y: number, size: number, salt: number): number {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, a = fu * fu * (3 - 2 * fu), b = fv * fv * (3 - 2 * fv);
  const h = (p: number, q: number) => rnd(p + 512, q + 512, salt);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}

/** [kind, variant] of each species (trees.ts). */
const OAK = [0, 0], BEECH = [0, 1], HOLLOW = [0, 2], SPRUCE = [1, 0], FIR = [1, 1], PINE = [1, 2], BIRCH = [2, 0], BIRCHES = [2, 1], WILLOW = [2, 2];
/** The kinds of wood: what grows in a stand of each, the first the most often. */
const STANDS = [[OAK, OAK, OAK, BEECH, HOLLOW], [BEECH, BEECH, BEECH, OAK, BIRCH], [SPRUCE, SPRUCE, FIR, FIR, PINE], [BIRCH, BIRCHES, BIRCHES, BIRCH, PINE]] as const;

export function forest(grid: Grid, occ: Occupancy, nbrs: number[][], trees: PlacedTree[], keep: (v: number) => boolean): PlacedTree[] {
  const P = grid.positions, out = trees.filter((t) => keep(t.v));
  for (let v = 0; v < grid.vertexCount; v++) {
    if (keep(v) || grid.boundary[v] || grid.terrain[v] !== LAND || occ.ground(v) !== 0 || nbrs[v]!.some((n) => grid.terrain[n] !== LAND)) continue;
    const around = nbrs[v]!;
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    const water = around.some((n) => occ.hasRiver(n)), trail = around.some((n) => occ.isLandRoad(n)), byDen = around.some((n) => occ.floors(n) > 0), nearDen = byDen || around.some((n) => nbrs[n]!.some((m) => occ.floors(m) > 0));
    const dense = noise(x, y, 6.5, 3) * 0.75 + noise(x, y, 2.6, 7) * 0.25;
    const stand = STANDS[Math.min(3, Math.floor(noise(x + 40, y - 17, 9, 11) * 4.6 - 0.3))] ?? STANDS[0];
    const add = (sp: readonly number[], scale: number, dx: number, dy: number, k: number) => out.push({ v, x: x + dx, y: y + dy, kind: sp[0] as 0 | 1 | 2, size: 1, scale, seed: 3 * (1 + Math.floor(rnd(v, k, 5) * 300)) + sp[1]! });
    const jx = (rnd(v, 1) - 0.5) * 0.3, jy = (rnd(v, 2) - 0.5) * 0.3, size = rnd(v, 3);
    if (byDen && rnd(v, 13) < 0.6) continue; // (a clearing round a den or feeding spot, with a tree or two at its back)
    if (water && rnd(v, 4) < 0.45) { if (dense > 0.3) add(WILLOW, 0.95 + 0.4 * size, jx * 0.5, jy * 0.5, 0); continue; }
    const sp = rnd(v, 6) < 0.05 ? HOLLOW : stand[Math.floor(rnd(v, 7) * stand.length)]!;
    if (dense > 0.38) {
      // grove: a big tree (smaller beside a trail or a den, so both stay readable) and now and then a young one beneath it
      if (rnd(v, 8) < 0.9) add(sp, (byDen ? 0.55 : trail || water ? 0.85 : nearDen ? 1.05 : 1.3) + 0.6 * size * size, jx, jy, 0);
      if (rnd(v, 9) < 0.35) add(stand[0]!, 0.45 + 0.2 * rnd(v, 10), -jx * 1.6 + 0.22, -jy * 1.6 - 0.14, 1);
    } else if (dense > 0.28) {
      if (rnd(v, 8) < 0.5) add(sp, (trail ? 0.65 : 0.8) + 0.4 * size, jx, jy, 0);
    } else if (rnd(v, 11) < 0.018 && !trail && !nearDen) add(rnd(v, 12) < 0.5 ? OAK : HOLLOW, 1.35 + 0.35 * size, 0, 0, 0); // (a lone old tree in a glade)
  }
  return out;
}

// The Wildwood's forest layout: a pure function of the land and what is built on it (no randomness between edits). Most of the free land is closed forest (big crowns that overlap, young trees and undergrowth
// beneath), broken by a few glades; each glade holds one deliberate thing (a flower meadow, a berry thicket or a great old tree) and nothing else. Trails, water and dens keep a little room so they can be seen.
// Planted and courtyard trees stay as they are. Only the dressed set is changed: what the generator counts (and so island codes) is untouched.
import type { Grid } from '../../grid/grid';
import { LAND } from '../../grid/grid';
import type { Occupancy } from '../../grid/occupancy';
import type { PlacedTree, PlacedYard } from '../../town/props';
import { rnd } from '../geo';
import { YARD } from '../yard';

/** Smooth value noise in [0, 1) with features about `size` units across. */
function noise(x: number, y: number, size: number, salt: number): number {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, a = fu * fu * (3 - 2 * fu), b = fv * fv * (3 - 2 * fv);
  const h = (p: number, q: number) => rnd(p + 512, q + 512, salt);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}

/** [kind, variant] of each species (trees.ts). */
const OAK = [0, 0], BEECH = [0, 1], HOLLOW = [0, 2], SPRUCE = [1, 0], FIR = [1, 1], PINE = [1, 2], BIRCH = [2, 0], MAPLE = [2, 1], WILLOW = [2, 2];
/** The kinds of wood: what grows in a stand of each, the first the most often. */
const STANDS = [[OAK, OAK, OAK, BEECH, HOLLOW], [BEECH, BEECH, BEECH, OAK, BIRCH], [SPRUCE, SPRUCE, FIR, FIR, PINE], [OAK, BIRCH, BIRCH, BEECH, PINE]] as const;

/** What a free vertex is: forest, or a glade (the heart of one carries its feature: 0 flower meadow, 1 berry thicket, 2 great old tree). */
interface Place { open: boolean; water: boolean; trail: boolean; den: boolean; glade: boolean; feature: number }

/** Where the glades are: low spots of a broad noise (about a quarter of the land). */
const isGlade = (grid: Grid, v: number) => noise(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!, 8, 3) * 0.8 + noise(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!, 3.5, 7) * 0.2 < 0.26;

function placeAt(grid: Grid, occ: Occupancy, nbrs: number[][], v: number): Place {
  const around = nbrs[v]!, open = !grid.boundary[v] && grid.terrain[v] === LAND && occ.ground(v) === 0 && around.every((n) => grid.terrain[n] === LAND);
  const water = around.some((n) => occ.hasRiver(n)), trail = around.some((n) => occ.isLandRoad(n)), den = around.some((n) => occ.floors(n) > 0), glade = open && isGlade(grid, v);
  // (the heart of a glade: the lowest hash among the glade vertices two steps round)
  // (one close to a den still gets its heart, but only ever a meadow: nothing tall beside a den)
  const heart = glade && !water && around.every((n) => [n, ...nbrs[n]!].every((m) => m === v || !isGlade(grid, m) || rnd(m, 17) > rnd(v, 17)));
  return { open, water, trail, den, glade, feature: heart ? (den ? 0 : Math.floor(rnd(v, 19) * 3)) : -1 };
}

export function forest(grid: Grid, occ: Occupancy, nbrs: number[][], trees: PlacedTree[], keep: (v: number) => boolean): PlacedTree[] {
  const P = grid.positions, out = trees.filter((t) => keep(t.v)), at: Place[] = Array.from({ length: grid.vertexCount }, (_, v) => placeAt(grid, occ, nbrs, v));
  const wood = (v: number) => at[v]!.open && !at[v]!.glade && !keep(v);
  for (let v = 0; v < grid.vertexCount; v++) {
    const p = at[v]!;
    if (!p.open || keep(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    const stand = STANDS[Math.min(3, Math.floor(noise(x + 40, y - 17, 11, 11) * 4.6 - 0.3))] ?? STANDS[0];
    const add = (sp: readonly number[], scale: number, px: number, py: number, k: number) => out.push({ v, x: px, y: py, kind: sp[0] as 0 | 1 | 2, size: 1, scale, seed: 3 * (1 + Math.floor(rnd(v, k, 5) * 300)) + sp[1]! });
    const jx = x + (rnd(v, 1) - 0.5) * 0.45, jy = y + (rnd(v, 2) - 0.5) * 0.45, size = rnd(v, 3);
    if (p.glade) {
      if (p.feature === 2) add(rnd(v, 12) < 0.5 ? OAK : HOLLOW, 1.75, x, y, 0);
      continue;
    }
    const sp = rnd(v, 6) < 0.035 ? MAPLE : rnd(v, 6) < 0.09 ? HOLLOW : stand[Math.floor(rnd(v, 7) * stand.length)]!;
    if (p.den) {
      // round a den: a smaller tree set back from it, so the den stays in its own little clearing
      if (rnd(v, 13) < 0.88) {
        const d = nbrs[v]!.find((n) => occ.floors(n) > 0)!, dx = x - P[d * 2]!, dy = y - P[d * 2 + 1]!, l = Math.hypot(dx, dy) || 1;
        add(sp, 0.9 + 0.3 * size, x + (dx / l) * 0.65, y + (dy / l) * 0.65, 0);
      }
      continue;
    }
    if (p.water && rnd(v, 4) < 0.35) { add(WILLOW, 0.95 + 0.35 * size, jx, jy, 0); continue; }
    add(sp, (p.water ? 1.15 : p.trail ? 1.35 : 1.45) + 0.4 * size, jx, jy, 0);
    // the middle layer: a young tree beside the big one
    if (rnd(v, 9) < 0.5) { const a = rnd(v, 10) * 6.2832; add(stand[0]!, 0.55 + 0.15 * rnd(v, 14), x + Math.cos(a) * 0.7, y + Math.sin(a) * 0.7, 1); }
    // the gaps between two big trees of the deep wood are closed by a third crown
    if (!p.trail && !p.water) nbrs[v]!.forEach((n, k) => { if (n > v && wood(n) && !at[n]!.trail && !at[n]!.den && !at[n]!.water && rnd(v, n, 15) < 0.7) add(sp, 1.05 + 0.3 * rnd(v, n), (x + P[n * 2]!) / 2, (y + P[n * 2 + 1]!) / 2, 2 + k); });
  }
  return out;
}

/**
 * The forest floor: ferns, bushes, fallen logs, mushrooms and mossy stones under the trees and along the water; in a glade only its one feature. A pure function like `forest`.
 */
export function undergrowth(grid: Grid, occ: Occupancy, nbrs: number[][]): PlacedYard[] {
  const P = grid.positions, out: PlacedYard[] = [], at: Place[] = Array.from({ length: grid.vertexCount }, (_, v) => placeAt(grid, occ, nbrs, v));
  for (let v = 0; v < grid.vertexCount; v++) {
    const p = at[v]!;
    if (!p.open) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    const add = (kind: number, k: number, r0: number, r1: number, s: number, variant = rnd(v, k, 24) < 0.5 ? 0 : 1) => {
      const a = rnd(v, k, 21) * 6.2832, d = r0 + (r1 - r0) * rnd(v, k, 22);
      out.push({ v, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, kind, yaw: rnd(v, k, 23) * 6.2832, s: s * (0.85 + 0.3 * rnd(v, k, 25)), variant });
    };
    if (p.glade) {
      // the meadow or thicket fills its heart and spills onto the glade round it
      const has = (n: number) => at[n]!.feature === 0 || at[n]!.feature === 1;
      const near = has(v) ? v : nbrs[v]!.find(has), heart = near ?? nbrs[v]!.flatMap((n) => nbrs[n]!).find(has);
      if (heart === undefined) continue;
      // (a meadow is wide enough to be seen as one from the play view; its outer ring is thinner)
      const meadow = at[heart]!.feature === 0, many = near === undefined ? (meadow ? 3 : 0) : heart === v ? 8 : 4;
      for (let k = 0; k < many; k++) add(meadow ? YARD.bed : YARD.bush, k, 0.1, 0.85, meadow ? 2 : 1.7, meadow ? k & 1 : 1);
      continue;
    }
    // (a bank carries ferns and stones; under the deep wood two or three things, round a den one)
    if (p.water) { add(rnd(v, 26) < 0.6 ? YARD.fence : YARD.rock, 0, 0.3, 0.6, 1.2); continue; }
    const many = p.den ? 1 : p.trail ? 1 : 2;
    for (let k = 0; k < many; k++) {
      const r = rnd(v, k, 27);
      add(r < 0.5 ? YARD.fence : r < 0.74 ? YARD.bush : r < 0.82 ? YARD.hedge : r < 0.9 ? YARD.store : YARD.rock, k, 0.35, 0.8, 1.35, r < 0.74 ? 0 : undefined);
    }
  }
  return out;
}

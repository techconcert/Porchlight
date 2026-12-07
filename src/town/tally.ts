// Counts of what stands on the island, for the memory book (#78) and the ideas (#77).
import type { Occupancy } from '../grid/occupancy';
import type { Built } from '../theme/keeps';

export type Tally = Record<Built, number> & { bridges: number; painted: number };

export function tally(occ: Occupancy, vertices: number, planted: ReadonlyMap<number, unknown>): Tally {
  const t: Tally = { homes: 0, shops: 0, roads: 0, rivers: 0, piers: 0, trees: planted.size, hills: 0, bridges: 0, painted: 0 };
  for (let v = 0; v < vertices; v++) {
    for (let l = 0; l < occ.floors(v); l++) {
      if (!occ.solid(v, l)) continue;
      if (occ.isShopCell(v, l)) t.shops++; else t.homes++;
      if (occ.paint(v, l) >= 0) t.painted++;
    }
    if (occ.hasRoad(v)) t.roads++;
    if (occ.isBridge(v)) t.bridges++;
    if (occ.hasRiver(v)) t.rivers++;
    if (occ.hasPier(v)) t.piers++;
    t.hills += occ.level(v) - 1;
  }
  return t;
}

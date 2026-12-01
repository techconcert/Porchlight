import type { Grid } from '../../src/grid/grid';
import type { Occupancy } from '../../src/grid/occupancy';
import { shoreRadius } from './shape';

/** Fill the island with a believable small town: a ring road, spokes to the cove and headland, houses of varied heights beside the streets, a few shops, taller in the centre. */
export function populate(grid: Grid, occ: Occupancy, adj: number[][]): void {
  const near = (phi: number, r: number) => {
    const x = Math.cos(phi) * r, y = -Math.sin(phi) * r;
    let best = -1, d = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2]! - x, grid.positions[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } }
    return best;
  };
  const path = (from: number, to: number) => {
    const prev = new Map<number, number>([[from, -1]]);
    const queue = [from];
    while (queue.length) { const v = queue.shift()!; if (v === to) break; for (const n of adj[v]!) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } }
    const out: number[] = [];
    for (let v = to; v !== -1 && v !== undefined; v = prev.get(v)!) out.push(v);
    return out;
  };
  const road = new Set<number>();
  const link = (a: number, b: number) => path(a, b).forEach((v) => road.add(v));
  const centre = near(0, 0);
  const ringAng = [0.2, 1.0, 1.9, 2.8, 3.8, 4.8], ring = ringAng.map((a) => near(a, Math.min(11, shoreRadius(a) - 7)));
  ring.forEach((v, i) => link(v, ring[(i + 1) % ring.length]!));
  for (const a of [1.0, 2.8, 4.8]) link(centre, near(a, Math.min(11, shoreRadius(a) - 7)));
  link(centre, near(1.55, shoreRadius(1.55) - 4.4)); // main street down to the cove and its boardwalk
  link(centre, near(0.25, shoreRadius(0.25) - 4.4)); // out along the headland
  link(ring[3]!, near(3.5, shoreRadius(3.5) - 4.6));
  for (const v of road) occ.addRoad(v);
  const side = new Set<number>();
  for (const r of road) for (const n of adj[r]!) if (!road.has(n) && !grid.boundary[n]) side.add(n);
  const hash = (v: number) => (v * 2654435761 >>> 0) % 1000 / 1000;
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) {
    if (i++ % 6 === 5) continue;
    const r = Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!);
    const base = r < 6 ? 3.4 : r < 11 ? 2.2 : 1.4;
    const floors = Math.max(1, Math.min(4, Math.round(base + hash(v) * 1.6 - 0.6)));
    const shop = r < 13 && i % 7 === 0;
    for (let f = 0; f < floors; f++) if (!occ.addHouse(v, shop)) break;
  }
}

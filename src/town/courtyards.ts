import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import type { PlacedFeature, PlacedGarden, PlacedPath, PlacedTree, Planted } from './props';

/** Largest enclosed area dressed as a courtyard, in vertices (a bigger enclosed meadow stays ordinary meadow). */
export const COURTYARD_MAX = 12;
/** Share of courtyards that get a pond or fountain. */
export const FEATURE_CHANCE = 0.5;

const unit = (v: number, salt: number) => hash(v, salt) / 4294967296;

/**
 * Enclosed courtyards (issue #23): open ground fully enclosed by buildings. A flood fill over empty meadow vertices (no building, road, river, bridge, nothing on the
 * island rim), 4 or more connections apart through the grid's edges; the area is a courtyard when every vertex that touches it is a building and it has at most COURTYARD_MAX vertices.
 * Any road, river, water or rim vertex touching the area leaves it open. Pure function of the town, so it updates by itself when the enclosure changes.
 */
export function findCourtyards(grid: Grid, occ: Occupancy, nbrs: number[][]): number[][] {
  const seen = new Uint8Array(grid.vertexCount), out: number[][] = [];
  const empty = (v: number) => !grid.boundary[v] && occ.ground(v) === 0;
  for (let s = 0; s < grid.vertexCount; s++) {
    if (seen[s] || !empty(s)) continue;
    const region = [s];
    seen[s] = 1;
    let closed = true;
    for (let i = 0; i < region.length; i++) {
      for (const n of nbrs[region[i]!]!) {
        if (empty(n)) { if (!seen[n]) { seen[n] = 1; region.push(n); } } else if (occ.floors(n) === 0) closed = false; // a road, river or rim vertex touches it
      }
      if (region.length > COURTYARD_MAX) { closed = false; }
    }
    if (closed && region.length <= COURTYARD_MAX) out.push(region.sort((a, b) => a - b));
  }
  return out;
}

export interface Dressing { trees: PlacedTree[]; gardens: PlacedGarden[]; paths: PlacedPath[]; features: PlacedFeature[] }

/**
 * Dress a courtyard: stone paths between its vertices (and a flagstone round on each), a pond or fountain at one vertex now and then, and on the rest a tree, a home-garden plot
 * (bed with fence, or flowers with a bench, the same assets as the home gardens, turned towards the nearest wall) or a few small bushes. All choices are hashes of the vertex ids.
 * Nothing leaves the dual cells of the courtyard's own vertices, which no road, water or door ever touches.
 */
export function dressCourtyard(grid: Grid, nbrs: number[][], region: number[], planted: Planted = new Map()): Dressing {
  const P = grid.positions, out: Dressing = { trees: [], gardens: [], paths: [], features: [] };
  const anchor = region[0]!, inRegion = new Set(region);
  const featureAt = unit(anchor, 61) < FEATURE_CHANCE ? region[hash(anchor, 62) % region.length]! : -1;
  const featureKind: 'pond' | 'fountain' = unit(anchor, 63) < 0.55 ? 'pond' : 'fountain';
  for (const v of region) {
    const x = P[v * 2]!, y = P[v * 2 + 1]!;
    // Direction to the nearest wall, and away from the walls as a push.
    let dx = 0, dy = 1, best = Infinity, px = 0, py = 0;
    for (const n of nbrs[v]!) {
      if (inRegion.has(n)) continue;
      const ex = P[n * 2]! - x, ey = P[n * 2 + 1]! - y, l = Math.hypot(ex, ey) || 1;
      px += ex / l; py += ey / l;
      if (l < best) { best = l; dx = ex / l; dy = ey / l; }
    }
    if (v === featureAt) { out.features.push({ v, x, y, kind: featureKind, seed: 1 + (hash(v, 64) % 1000) }); continue; }
    for (const n of nbrs[v]!) if (inRegion.has(n) && n > v) out.paths.push({ x: (x + P[n * 2]!) / 2, y: (y + P[n * 2 + 1]!) / 2, len: Math.hypot(P[n * 2]! - x, P[n * 2 + 1]! - y), yaw: Math.atan2(P[n * 2 + 1]! - y, P[n * 2]! - x) });
    out.paths.push({ x, y, len: 0, yaw: 0 }); // a round of flagstones
    const r = unit(v, 65), plant = planted.get(v);
    if (plant !== undefined || r < 0.28) {
      const k = unit(v, 66), a = unit(v, 67) * Math.PI * 2;
      out.trees.push({ v, x: x + Math.cos(a) * 0.1 - px * 0.06, y: y + Math.sin(a) * 0.1 - py * 0.06, kind: plant ?? (k < 0.5 ? 0 : k < 0.84 ? 1 : 2), size: unit(v, 68) < 0.6 ? 0 : 1, seed: 1 + (hash(v, 69) % 1000) });
    } else if (r < 0.62) {
      // Offset a little away from the nearest wall so the plot (about 0.95 deep towards it) stays in the courtyard.
      out.gardens.push({ home: -1, v, x: x - dx * 0.12, y: y - dy * 0.12, dx, dy, kind: unit(v, 70) < 0.55 ? 1 : 0, seed: 1 + (hash(v, 71) % 1000) });
    } else {
      for (let i = 0; i < 3; i++) {
        const a = unit(v, 72 + i) * Math.PI * 2, d = 0.28 + 0.14 * unit(v, 80 + i);
        out.trees.push({ v, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, kind: 0, size: 0, scale: 0.42 + 0.12 * unit(v, 84 + i), seed: 1 + (hash(v, 88 + i) % 1000) });
      }
    }
  }
  return out;
}

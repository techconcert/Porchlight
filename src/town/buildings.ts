import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { BUILDING_CAPACITY_CAP } from '../config';
import { stairLands } from './stairs';

export interface Door {
  /** Quad holding the door wall, the building's wall vertex and the empty/road vertex across it. */
  q: number;
  v: number;
  n: number;
  /** Grid-space position (halfway between the quad centre and the edge midpoint). */
  x: number;
  y: number;
  /** Storey of the door: 0 on the ground, 1 for a stilt house over water (reached by a short stair down to the pier beside it). */
  level?: number;
}

/** A garage door: a ground wall facing a road edge. Lane `from` -> `to` (road vertices) has the garage on its right, with `to` downstream. (ox, oy) points from the wall out to the street. */
export interface Garage extends Door {
  from: number;
  to: number;
  ox: number;
  oy: number;
}

/** Shortest road edge a garage may face: room to pull in and out between the junction stop line and the door. */
const GARAGE_MIN_EDGE = 1.2;

/**
 * A unit: a connected group of same-kind cells (vertex x level). A block of houses with one shop on top holds a home unit and a
 * shop unit. Residents come from home units, jobs from workplace units.
 */
export interface Building {
  /** Lowest cell index (level * vertexCount + vertex) of the unit; equals the vertex id for a unit that reaches the ground. */
  id: number;
  kind: 'home' | 'workplace';
  /** Distinct vertices of the unit's cells. */
  vertices: number[];
  floors: number;
  /** Filled (vertex, level) cells of this unit. */
  cells: number;
  /** Residents (home) or jobs (workplace). */
  capacity: number;
  /** The one front door; only on a ground wall facing a sidewalk (a road vertex across it). A unit that does not reach the ground shares the door of the unit under its lowest cell, and has none when that cell hangs over a gap. None: not reachable on foot. */
  door: Door | null;
  /** The garage door, a different wall from the door (homes only); drawn when the household owns a car. */
  garage: Garage | null;
  /** Workplaces: the shop's trade, an index into the theme's trades (town/trades.ts `assignTrades`, set by the renderer's town after every edit); -1 or unset until then. */
  trade?: number;
  /** Cell indices (level * vertexCount + vertex) of the unit: only filled in a world with tubes (R13), which link walkways to cells. */
  cellIds?: number[];
}

/**
 * Kind is per cell: a cell is a shop or a house by what was placed there. Units are connected groups of same-kind cells
 * (edge-adjacent at one level, or stacked). Roofs, terraces and the visual building stay per connected block of vertices:
 * `id[v]` is the block id (lowest vertex id) of vertex v, or -1; `unit[level * V + v]` is the unit id of a cell, or -1.
 * The door is one ground wall facing a sidewalk (a road vertex across it).
 */
export function deriveBuildings(grid: Grid, occ: Occupancy, nbrs: number[][]): { buildings: Building[]; id: Int32Array; unit: Int32Array } {
  const V = grid.vertexCount, id = new Int32Array(V).fill(-1), unit = new Int32Array(V * occ.maxFloors).fill(-1), buildings: Building[] = [];
  for (let s = 0; s < V; s++) {
    if (occ.floors(s) === 0 || id[s]! >= 0) continue;
    const list = [s];
    id[s] = s;
    for (let i = 0; i < list.length; i++) for (const n of nbrs[list[i]!]!) if (occ.floors(n) > 0 && id[n]! < 0) { id[n] = s; list.push(n); }
  }
  const P = grid.positions, byId = new Map<number, Building>(), members = new Map<number, number[]>();
  const tubed = occ.hasTubes;
  const shop = (c: number) => occ.isShopCell(c % V, Math.floor(c / V));
  for (let c0 = 0; c0 < unit.length; c0++) {
    const v0 = c0 % V, l0 = Math.floor(c0 / V);
    if (!occ.solid(v0, l0) || unit[c0]! >= 0) continue;
    const cells = [c0], kindShop = shop(c0);
    unit[c0] = c0;
    for (let i = 0; i < cells.length; i++) {
      const v = cells[i]! % V, l = Math.floor(cells[i]! / V);
      const next = [...nbrs[v]!.map((n) => l * V + n), (l - 1) * V + v, (l + 1) * V + v];
      for (const c of next) {
        if (c < 0 || c >= unit.length || !occ.solid(c % V, Math.floor(c / V)) || unit[c]! >= 0 || shop(c) !== kindShop) continue;
        unit[c] = c0;
        cells.push(c);
      }
    }
    const list = [...new Set(cells.map((c) => c % V))], ground = cells.filter((c) => c < V).map((c) => c % V), home = !kindShop;
    let best = Infinity, bestG = Infinity, door: Door | null = null, garage: Garage | null = null;
    // Every ground wall facing a land road vertex faces its sidewalk strip (never water, never a bridge deck): candidates for the door, and (on a road edge) for the garage.
    const cands: { q: number; v: number; n: number; k: number }[] = [];
    for (const v of ground) {
      for (const q of grid.vertexQuads[v]!) {
        const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
        for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (occ.isLandRoad(n)) cands.push({ q, v, n, k });
      }
    }
    // A stilt house over water has its first floor at level 1, so its door (at that floor line, with a short stair down) may face a pier vertex: the only walkable surface beside it.
    const stiltCands: { q: number; v: number; n: number; k: number }[] = [];
    for (const c of cells) {
      const v = c % V;
      if (c < V || c >= 2 * V || !occ.stilted(v, 0)) continue;
      for (const q of grid.vertexQuads[v]!) {
        const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
        for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (occ.hasPier(n) && stairLands(grid, occ, q, k, n === grid.quads[q * 4 + (k + 1) % 4] ? (k + 1) % 4 : (k + 3) % 4)) stiltCands.push({ q, v, n, k });
      }
    }
    const spot = ({ q, v, n }: { q: number; v: number; n: number }): Door => {
      const cx = [0, 1, 2, 3].reduce((a, i) => a + P[grid.quads[q * 4 + i]! * 2]! / 4, 0), cy = [0, 1, 2, 3].reduce((a, i) => a + P[grid.quads[q * 4 + i]! * 2 + 1]! / 4, 0);
      return { q, v, n, x: (cx + (P[v * 2]! + P[n * 2]!) / 2) / 2, y: (cy + (P[v * 2 + 1]! + P[n * 2 + 1]!) / 2) / 2 };
    };
    // Terrain (v4 heights): no door toward a road one level above the house (nothing to walk out on); toward a road one level below the stoop is built taller (render/slope.ts).
    for (const c of cands) { if (occ.level(c.n) > occ.level(c.v)) continue; const score = hash(c.q * 8 + c.k, c.n); if (score < best) { best = score; door = spot(c); } }
    if (!door) for (const c of stiltCands) { const score = hash(c.q * 8 + c.k, c.n); if (score < best) { best = score; door = { ...spot(c), level: 1 }; } }
    if (home) for (const c of cands) {
      const x = grid.quads[c.q * 4 + (c.k + 2) % 4]!;
      // A garage faces a street on the house's own level (a driveway has no step: the car would pop at the door).
      if (!occ.isLandRoad(x) || occ.level(c.n) !== occ.level(c.v) || occ.level(x) !== occ.level(c.v) || (door && door.q === c.q && door.v === c.v && door.n === c.n)) continue;
      const ex = P[c.n * 2]! - P[x * 2]!, ey = P[c.n * 2 + 1]! - P[x * 2 + 1]!, len = Math.hypot(ex, ey);
      // The house must be on the right of the lane x -> n (n downstream), with enough runway.
      if (len < GARAGE_MIN_EDGE || ((P[c.v * 2]! - P[c.n * 2]!) * ey - (P[c.v * 2 + 1]! - P[c.n * 2 + 1]!) * ex) / len <= 0) continue;
      const score = hash(c.q * 8 + c.k, c.n + 7);
      if (score >= bestG) continue;
      bestG = score;
      const ox = P[c.n * 2]! - P[c.v * 2]!, oy = P[c.n * 2 + 1]! - P[c.v * 2 + 1]!, ol = Math.hypot(ox, oy);
      garage = { ...spot(c), from: x, to: c.n, ox: ox / ol, oy: oy / ol };
    }
    const b: Building = { id: c0, kind: home ? 'home' : 'workplace', vertices: list, floors: Math.max(...cells.map((c) => Math.floor(c / V))) + 1, cells: cells.length, capacity: Math.min(cells.length, BUILDING_CAPACITY_CAP), door, garage };
    if (tubed) b.cellIds = cells;
    buildings.push(b);
    byId.set(c0, b);
    members.set(c0, cells);
  }
  // No wall of its own on a sidewalk (an upper-floor unit, or a home whose ground cells all lie behind the shop it sits on): share the door of a unit directly under one of its cells;
  // a unit on stilts (a gap under it) has none, so no door. A lender may itself be waiting for a door, so repeat until nothing changes.
  for (let changed = true; changed;) {
    changed = false;
    for (const b of buildings) {
      if (b.door) continue;
      for (const c of members.get(b.id)!) b.door ??= c >= V ? byId.get(unit[c - V]!)?.door ?? null : null;
      changed ||= !!b.door;
    }
  }
  return { buildings, id, unit };
}

/**
 * Does the wall between a building vertex `own` and the lesser vertex `n` (at building level `level`) face another
 * building within one cell? Only walls onto empty ground count: walls onto a road keep their windows. `comp[v]` is the
 * building id of vertex v (or -1).
 */
export function facesBuilding(occ: Occupancy, nbrs: number[][], comp: Int32Array, own: number, n: number, level: number): boolean {
  return !occ.hasRoad(n) && nbrs[n]!.some((x) => x !== own && occ.solid(x, level) && comp[x]! >= 0 && comp[x] !== comp[own]);
}

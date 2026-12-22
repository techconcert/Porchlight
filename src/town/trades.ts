import { LAND, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { theme } from '../theme';
import type { TradeDef } from '../theme/trades';
import type { Building } from './buildings';
import { WALL_SURFACE, key, wallSlots } from './decor';
import { entryOf } from './names';

/**
 * Shop trades (R6 #70, docs/engine-notes.md). A shop's trade is a pure function of its id, its surroundings and the map seed: every trade of the theme scores
 * `weight * (1 + sum(near[k] * fact[k])) * (0.6 + 0.8 * hash)` and the best wins, with a 6 percent score for a trade a shop within NEIGHBOUR_R already has (shops are taken in id order).
 * The theme owns the trades, their weights and what they favour; this owns the facts and the rules.
 */
export const NEIGHBOUR_R = 4.2, NEIGHBOUR_PENALTY = 0.06;
/** Sign and stand along the door wall, from the door's centre: the sign towards the quad corner (where the street decor's pot is, on the ground), the stand on the lantern side. */
export const SIGN_SIDE = 0.34, STAND_SIDE = 0.3;

const unit = (a: number, b: number) => hash(a, b) / 4294967296;

/** The trade definition of a shop (a workplace building), or null when it has none (a home, or before the town assigned trades). */
export function tradeOf(shop: Building): TradeDef | null {
  return shop.kind === 'workplace' && shop.trade !== undefined ? theme().trades.trades[shop.trade] ?? null : null;
}

export interface TradeFacts { water: number; corner: number; green: number }

/** What lies around a shop: water within two vertices (sea, river, pier), a busy junction (3 or more land roads) next to it, free meadow next to it (a sixth per vertex, up to 1). */
export function tradeFacts(grid: Grid, occ: Occupancy, nbrs: number[][], b: Building): TradeFacts {
  const own = new Set(b.vertices), wet = (u: number) => grid.terrain[u] !== LAND || occ.hasRiver(u) || occ.hasPier(u);
  let water = 0, corner = 0, meadow = 0;
  const seen = new Set<number>();
  for (const v of b.vertices) {
    if (wet(v)) water = 1;
    for (const n of nbrs[v]!) {
      if (wet(n)) water = 1;
      for (const m of nbrs[n]!) if (wet(m)) water = 1;
      if (own.has(n) || seen.has(n)) continue;
      seen.add(n);
      if (occ.isLandRoad(n) && nbrs[n]!.filter((m) => occ.isLandRoad(m)).length >= 3) corner = 1;
      if (grid.terrain[n] === LAND && occ.ground(n) === 0) meadow++;
    }
  }
  return { water, corner, green: Math.min(1, meadow / 6) };
}

/** Give every workplace of `buildings` its trade (`trade`, an index into the theme's trades). Deterministic; see above. `chosen` holds the signs the player picked (#74, by vertex): those shops take them, and their neighbours avoid them. */
export function assignTrades(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[], seed: number, chosen: ReadonlyMap<number, number> = new Map()): void {
  const list = theme().trades.trades, P = grid.positions;
  const shops = buildings.filter((b) => b.kind === 'workplace').sort((a, b) => a.id - b.id);
  const spot = (b: Building) => b.vertices.map((v) => [P[v * 2]!, P[v * 2 + 1]!] as const);
  const done: { pts: (readonly [number, number])[]; trade: number }[] = [];
  const pick = (b: Building) => { const v = entryOf(b, chosen); return v < 0 ? undefined : list[chosen.get(v)!] ? chosen.get(v) : undefined; };
  for (const b of shops) { const t = pick(b); if (t !== undefined) { b.trade = t; done.push({ pts: spot(b), trade: t }); } }
  for (const b of shops) {
    if (pick(b) !== undefined) continue;
    const f = tradeFacts(grid, occ, nbrs, b), pts = spot(b), taken = new Set<number>();
    for (const o of done) if (pts.some(([x, y]) => o.pts.some(([a, c]) => Math.hypot(a - x, c - y) < NEIGHBOUR_R))) taken.add(o.trade);
    let best = -1, bs = -1;
    list.forEach((t, i) => {
      const fit = 1 + (t.near.water ?? 0) * f.water + (t.near.corner ?? 0) * f.corner + (t.near.green ?? 0) * f.green;
      const s = t.weight * fit * (0.6 + 0.8 * unit(hash(b.id, seed), i)) * (taken.has(i) ? NEIGHBOUR_PENALTY : 1);
      if (s > bs) { bs = s; best = i; }
    });
    b.trade = best;
    done.push({ pts, trade: best });
  }
}

/** A sign (hanging from a bracket) or a stand (goods by the door) on a shop's door wall: (x, y) on the wall surface, (nx, ny) the unit direction out into the street (grid space), z the sidewalk height. */
export interface PlacedTrade { trade: number; kind: 'sign' | 'stand'; variant: number; x: number; y: number; nx: number; ny: number; seed: number; z?: number }

/**
 * One sign and one stand per ground-floor shop with a trade whose door wall is a level, road-facing slot of the street decor (town/decor.ts `wallSlots`, here also where the wall ends at a street corner).
 * Every choice is a hash of the shop, so an edit elsewhere changes nothing. `z` is set by `placeProps`.
 */
export function placeTrades(grid: Grid, occ: Occupancy, buildings: Building[], seed = 0): PlacedTrade[] {
  const slots = wallSlots(grid, occ, true), V = grid.vertexCount, out: PlacedTrade[] = [], variants = theme().trades.standVariants;
  for (const b of buildings) {
    if (b.kind !== 'workplace' || b.trade === undefined || b.trade < 0 || b.id >= V || !b.door || (b.door.level ?? 0) !== 0) continue;
    const s = slots.get(key(b.door.q, b.door.v, b.door.n));
    if (!s) continue;
    const h = hash(b.id, seed + 70), at = (off: number) => ({ x: s.sx + s.tx * off + s.nx * WALL_SURFACE, y: s.sy + s.ty * off + s.ny * WALL_SURFACE, nx: s.nx, ny: s.ny });
    out.push({ trade: b.trade, kind: 'sign', variant: 0, seed: 1 + (h % 1000), ...at(-SIGN_SIDE) });
    out.push({ trade: b.trade, kind: 'stand', variant: Math.floor(unit(h, 3) * variants), seed: 1 + (hash(h, 4) % 1000), ...at(STAND_SIDE) });
  }
  return out;
}

// QA: one town of a mesh-check sample, from (world, index) only: a Generate fill or a random edit session on the occupancy (no UI). Shared by the Node checker and the browser focus script.
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { theme } from '../theme';
import { generateTown } from '../town/generate';

export const mulberry = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const strHash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** What one town is: all random choices from (world, town index). */
export interface TownParams { mode: 'generate' | 'session' | 'mixed'; gridSeed: number; genSeed: number; actions: number; actSeed: number }
export function townParams(world: string, i: number): TownParams {
  const r = mulberry(strHash(`${world}:town:${i}`));
  const k = r();
  return { mode: k < 0.4 ? 'generate' : k < 0.8 ? 'session' : 'mixed', gridSeed: 1 + Math.floor(r() * 60000), genSeed: 1 + Math.floor(r() * 60000), actions: 40 + Math.floor(r() * r() * 400), actSeed: Math.floor(r() * 2 ** 31) };
}

/** Fill the town per its params: Generate (the game's generator), and/or random edits like the tools make (house, shop, road, pier, river, raise, lower, demolish, tubes). `nbrs` is `vertexNeighbors(grid)`. */
export function fillTown(grid: Grid, occ: Occupancy, nbrs: number[][], p: TownParams): void {
  if (p.mode === 'generate') { generateTown(grid, occ, nbrs, p.genSeed); return; }
  const rng = mulberry(p.actSeed), pick = <T,>(a: T[]): T => a[Math.floor(rng() * a.length)]!, N = grid.vertexCount;
  const land: number[] = [];
  for (let v = 0; v < N; v++) if (!grid.boundary[v] && (occ.buildable(v) || occ.shallow(v))) land.push(v);
  const wet = land.filter((v) => occ.shallow(v));
  const tubes = theme().build.tubes;
  const walk = (v0: number, len: number) => { const out = [v0]; let prev = -1, v = v0; for (let k = 0; k < len; k++) { const c = nbrs[v]!.filter((n) => n !== prev && !grid.boundary[n] && (occ.buildable(n) || occ.shallow(n))); if (!c.length) break; prev = v; v = pick(c); out.push(v); } return out; };
  const roadsOf = () => { const r: number[] = []; for (let v = 0; v < N; v++) if (occ.hasRoad(v)) r.push(v); return r; };
  for (let a = 0; a < p.actions; a++) {
    const k = rng();
    if (k < 0.2) for (const v of walk(pick(land), 3 + Math.floor(rng() * 14))) occ.addRoad(v);
    else if (k < 0.5) { const roads = roadsOf(), base = roads.length ? pick(roads) : pick(land), vs = [...nbrs[base]!, base]; for (let n = 0; n < 1 + Math.floor(rng() * 4); n++) { const v = pick(vs); const shop = rng() < 0.25, times = rng() < 0.3 ? 1 + Math.floor(rng() * 9) : 1; for (let t = 0; t < times; t++) occ.addHouse(v, shop && t === 0); } }
    else if (k < 0.56) { const run = walk(pick(land), 4 + Math.floor(rng() * 12)); if (!occ.addRivers(run)) for (const v of run) occ.addRiver(v); }
    else if (k < 0.62 && wet.length) for (const v of walk(pick(wet), 2 + Math.floor(rng() * 6))) { occ.addPier(v); if (rng() < 0.3) occ.addHouse(v); }
    else if (k < 0.74) { const v = pick(land); for (let n = 0; n < 1 + Math.floor(rng() * 3); n++) (rng() < 0.6 ? occ.raise(v) : occ.lower(v)); }
    else if (k < 0.82 && tubes) { const v = pick(land); occ.addTube(v, Math.floor(rng() * tubes.maxLevel), tubes.maxLevel); }
    else if (k < 0.9) { const b = land.filter((v) => occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasRiver(v)); if (b.length) occ.removeTop(pick(b)); }
    else for (const v of walk(pick(land), 2 + Math.floor(rng() * 5))) { occ.addRoad(v); occ.addHouse(pick(nbrs[v]!)); }
  }
  if (p.mode === 'mixed') generateTown(grid, occ, nbrs, p.genSeed);
}
void hash;

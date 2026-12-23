import { ROAD_STEP, WATERFALL_DROP } from '../config';
import { LAND, SHALLOW, edgeQuads, type Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash, makeRng } from '../grid/rng';
import { deriveBuildings } from './buildings';
import { clusterSpots, placeProps, treeClear } from './props';
import { stairLands } from './stairs';
import { longhouseRow } from './steads';
import { autoBridges, islandsOf } from './bridges';
import { hasWater } from '../theme/surround';
import { theme } from '../theme';
import { GENERATED } from './stories';

/** Coverage target band (issue #44): the generator tops up until `coverage` is at least COVER_MIN and trims if it is over COVER_MAX; COVER_AIM is the middle it steers to. Park radius (world units) and the number of piers. */
export const COVER_MIN = 0.85, COVER_MAX = 0.9, COVER_AIM = 0.875;
/** Rivers cover this share of the land vertices (v3: about 5%; they are laid until RIVER_MIN, and never past RIVER_MAX); they count as used land in `coverage`, so the town fills the 0.85 to 0.90 band with the rivers inside it. */
export const RIVER_MIN = 0.05, RIVER_MAX = 0.06;
/** Share of the tree-cluster spots (and their neighbours) kept clear of the town, so the rivers take their share from buildings and not from trees. 0.3 gives about 2300 trees over 20 seeds (2060 with no rivers); more trees need a bigger far-view triangle budget (perf.test.ts). */
const GROVE_SHARE = 0.3, MIN_RIVER = 8, PARK_R = 4.2, PIER_CHAINS = [3, 5];
/** Rivers that try to cross a cliff of WATERFALL_DROP levels or more (a waterfall, if the terrain has one where a river fits), and the share of the levels counted as high ground for springs. */
const FALL_RIVERS = 2, SPRING_TOP = 0.15, FALL_REACH = 5;

/** Land vertices the coverage is measured over: land, not the outer boundary. */
const landCount = (grid: Grid) => { let n = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && !grid.boundary[v]) n++; return n; };

/**
 * Share of the land vertices that hold something: a house, road, river or pier tile, or a tree or a garden (the props `placeProps` makes from this town and tree seed). The rest is open meadow.
 * The shallows are not counted (a small seeded share of stilt houses and piers goes there).
 */
export function coverage(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number): number {
  const { buildings } = deriveBuildings(grid, occ, nbrs), props = placeProps(grid, occ, nbrs, buildings, new Map(), seed, undefined, false), used = new Set<number>();
  for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && !grid.boundary[v] && (occ.floors(v) > 0 || occ.ground(v) !== 0)) used.add(v);
  for (const t of props.trees) used.add(t.v);
  for (const g of props.gardens) used.add(g.v);
  for (const c of [...props.courtyards, ...props.plazas]) for (const v of c) used.add(v);
  return used.size / landCount(grid);
}

/**
 * World generator (issue #31): a seeded random town around what the player built. Everything it places is marked as generated in the occupancy (`Occupancy.isGenerated`),
 * and any edit by the player takes the mark off, so a re-roll (`clearGenerated`, then `generateTown` with a new seed) replaces only the generator's own cells.
 * Deterministic per seed and player layout. It only ever writes to empty vertices (and lays roads across its own water as bridges), so player cells stay as they are.
 *
 *  1. Rivers: two or three winding rivers from river mouths on the coast to springs inland, 5 to 6% of the land (RIVER_MIN, RIVER_MAX).
 *  2. Roads: a few hubs (plus a hub beside every player building that has no street) joined by cheapest paths to the network so far, which starts as the player's roads, so the
 *     generated streets connect to theirs; paths reuse roads and cross generated water on bridges.
 *  3. Blocks: houses and shops on the vertices beside a land road (taller and more shops towards the middle), a second row behind them, so every building has a wall on a sidewalk
 *     for its door; windows, doors and garages follow from the usual rules.
 *  4. Top-up to a measured coverage of 0.85 to 0.90 (issue #44), parks left open.
 *  5. A few piers from land streets into the shallows with stilt houses (stairs on the deck).
 *  Trees are not placed here: clusters come from `placeProps`, seeded by the same seed (gardens come with the homes).
 */
export function generateTown(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number, spare: ReadonlySet<number> = new Set()): void { // (`spare`: left alone, under the player's story props)
  const rng = makeRng(seed), P = grid.positions, V = grid.vertexCount;
  const noise = (v: number, salt: number) => hash(v, seed + salt) / 4294967296;
  occ.generating = true;
  const inland = (v: number) => nbrs[v]!.every((n) => grid.terrain[n] === LAND); // not beside the shore
  const free = (v: number) => !spare.has(v) && occ.buildable(v) && occ.ground(v) === 0 && occ.floors(v) === 0; // never on a player's house
  let R = 0;
  for (let v = 0; v < V; v++) if (occ.buildable(v)) R = Math.max(R, Math.hypot(P[v * 2]!, P[v * 2 + 1]!));
  // Floating islands (#203): "the middle" is the middle of each island, so every island gets its own village with shops at its heart.
  const heart = grid.islands ? isleHearts(grid) : null;
  const radius = (v: number) => (heart ? Math.min(1, heart[v]!) : Math.hypot(P[v * 2]!, P[v * 2 + 1]!) / R);
  const nearest = (x: number, y: number, ok: (v: number) => boolean) => {
    let best = -1, bd = Infinity;
    for (let v = 0; v < V; v++) if (ok(v)) { const d = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (d < bd) { bd = d; best = v; } }
    return best;
  };

  // 1. Rivers (a share of the land between RIVER_MIN and RIVER_MAX): each one starts at a river mouth on the coast and winds inland to a spring, as far apart as possible; rivers are added until RIVER_MIN is reached (each one whole, at least MIN_RIVER cells long), and a river stops at RIVER_MAX.
  const water = new Set<number>(), mouths = new Set<number>(), tried = new Set<number>();
  const riverCount = () => { let n = 0; for (let v = 0; v < V; v++) if (grid.terrain[v] === LAND && !grid.boundary[v] && occ.hasRiver(v)) n++; return n; };
  const aim = Math.ceil(RIVER_MIN * landCount(grid)), cap = Math.floor(RIVER_MAX * landCount(grid)), angle = (v: number) => Math.atan2(P[v * 2 + 1]!, P[v * 2]!);
  const wet = (v: number) => nbrs[v]!.some((n) => occ.hasRiver(n)); // beside a river (a player's, or one laid so far): keep a gap, so rivers never merge into a blob
  // Water runs downhill: from the mouth inland the level never drops (the drainage of makeTerrain guarantees such a route from every vertex), and a run is laid whole (`addRivers`: river-river steps are exempt from R1).
  const lvl = (v: number) => occ.level(v);
  const landLevels = Array.from({ length: V }, (_, v) => v).filter((v) => occ.buildable(v) && inland(v)).map(lvl).sort((x, y) => x - y);
  const high = landLevels[Math.floor((1 - SPRING_TOP) * landLevels.length)] ?? 1; // springs are on the top 15% of the land
  const bigs = (u: number, p: number) => nbrs[u]!.filter((n) => n !== p && Math.abs(lvl(n) - lvl(u)) > 1 && !occ.hasRiver(n)).length; // land 2+ levels off that is not water: a river cell has none (a cliff cell is chosen below)
  /** Entry cost of a river cell u from p: free inland land (or a mouth, `ends`), level not falling inland-ward (`up`) or not rising (`!up`), no cliff beside it. */
  const riverCost = (up: boolean, blocked: ReadonlySet<number>, ends: ReadonlySet<number> = none) => (p: number, u: number) =>
    (ends.has(u) || (occ.riverSite(u) && free(u) && inland(u) && !wet(u))) && !blocked.has(u) && (up ? lvl(u) >= lvl(p) : lvl(u) <= lvl(p)) && bigs(u, p) === 0 ? 1 + 2.5 * noise(u, 1) : Infinity;
  const none: ReadonlySet<number> = new Set();
  // Cliff edges where a river fits: hi and lo free with no other cliff beside them, 3+ levels apart, every corner of both quads free land (render/falls.ts fallCode), so the fall is eligible.
  const falls: [number, number][] = [];
  for (let hi = 0; hi < V; hi++) for (const lo of nbrs[hi]!) {
    if (lvl(hi) - lvl(lo) < WATERFALL_DROP || !free(hi) || !free(lo) || !inland(hi) || !inland(lo) || !occ.riverSite(hi) || !occ.riverSite(lo) || bigs(hi, lo) > 0 || bigs(lo, hi) > 0) continue;
    if (edgeQuads(grid, hi, lo).every((q) => [0, 1, 2, 3].every((k) => { const c = grid.quads[q * 4 + k]!; return grid.terrain[c] === LAND && free(c); }))) falls.push([hi, lo]);
  }
  const keep = new Set<number>(); // corners of the fall quads: no road or house there afterwards, so the fall stays eligible
  /** Lay a route (mouth first) whole or not at all; `fall` is the cliff edge [hi, lo] it must contain. */
  const lay1 = (route: number[], fall?: [number, number]): boolean => {
    route = route.slice(0, Math.max(0, cap - riverCount()));
    if (route.length < MIN_RIVER || (fall && !route.includes(fall[0])) || !occ.addRivers(route)) return false;
    for (const v of route) water.add(v);
    mouths.add(route[0]!);
    tried.add(route[0]!);
    if (fall) for (const q of edgeQuads(grid, fall[0], fall[1])) for (let k = 0; k < 4; k++) keep.add(grid.quads[q * 4 + k]!);
    return true;
  };
  const dist2 = (v: number, x: number, y: number) => Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y);
  let wantFalls = FALL_RIVERS;
  for (let have = riverCount(), tries = 0; have < aim && tries < 16; tries++, have = riverCount()) {
    const used = [...tried];
    const cands = Array.from({ length: V }, (_, v) => v).filter((v) => free(v) && occ.canAdd(v, 'river') && occ.mouthSea(v) >= 0 && !wet(v) && !tried.has(v));
    const gap = (v: number) => Math.min(Math.PI, ...used.map((m) => { const d = Math.abs(angle(v) - angle(m)); return Math.min(d, Math.PI * 2 - d); }));
    const mouth = cands.slice().sort((p, q) => gap(q) - gap(p) + (noise(p, 8) - noise(q, 8)) * 0.6)[0];
    if (mouth === undefined) break;
    const a = angle(mouth) + (rng() - 0.5) * 1.6, r = 0.3 * rng() * R, sx = Math.cos(a) * r, sy = Math.sin(a) * r;
    if (wantFalls > 0) {
      // The first rivers cross a cliff, if the terrain has one where a river fits: the open cliff edge nearest to the random point; downstream from its foot the cheapest way to any mouth, upstream from its top on towards high ground.
      const cm = new Set(cands);
      let done = false;
      for (const fall of falls.filter(([hi, lo]) => !wet(hi) && !wet(lo)).sort((p, q) => dist2(p[0], sx, sy) - dist2(q[0], sx, sy)).slice(0, 8)) {
        falls.splice(falls.indexOf(fall), 1);
        const [hi, lo] = fall, down = path(nbrs, lo, (u) => cm.has(u), riverCost(false, none, cm));
        if (!down.length) continue;
        const blocked = new Set([...down, ...down.flatMap((u) => nbrs[u]!)]);
        blocked.delete(hi);
        const reach = (u: number) => lvl(u) >= lvl(hi) && dist2(u, P[hi * 2]!, P[hi * 2 + 1]!) >= FALL_REACH; // upstream of the fall: the cheapest way on to ground at the cliff's level, a few cells away
        const rest = path(nbrs, hi, reach, riverCost(true, blocked)).reverse();
        if (lay1([...down, ...rest], fall)) { done = true; break; }
      }
      wantFalls = done ? wantFalls - 1 : 0;
      if (done) continue;
    }
    tried.add(mouth);
    const spring = nearest(sx, sy, (v) => free(v) && inland(v) && occ.riverSite(v) && !wet(v) && lvl(v) >= high);
    if (spring >= 0) lay1(path(nbrs, mouth, (u) => u === spring, riverCost(true, none)).reverse());
  }

  // Parks: a few open meadows that roads and houses leave alone (cosy, not a solid slab).
  const reserved = new Set<number>(keep);
  for (let i = 0; i < 3; i++) {
    const a = rng() * Math.PI * 2, r = (0.15 + 0.5 * rng()) * R, c = nearest(Math.cos(a) * r, Math.sin(a) * r, (v) => free(v) && !water.has(v) && inland(v));
    if (c >= 0) for (let v = 0; v < V; v++) if (Math.hypot(P[v * 2]! - P[c * 2]!, P[v * 2 + 1]! - P[c * 2 + 1]!) < PARK_R && !occ.hasRoad(v) && !water.has(v)) reserved.add(v);
  }

  const groves: number[][] = []; // one entry per grove spot: its vertices (given back a few at a time in the top-up, if the town cannot reach the coverage band without them)
  // Groves: keep a share of the tree-cluster spots (and their neighbours) clear of streets and houses, so the rivers take their share from the town and not from the trees.
  for (const v of clusterSpots(grid, nbrs, seed).keys()) if (noise(v, 9) < GROVE_SHARE && treeClear(grid, occ, nbrs, v) && !water.has(v)) {
    const g = [v, ...nbrs[v]!].filter((u) => !reserved.has(u) && !occ.hasRoad(u));
    for (const u of g) reserved.add(u);
    if (g.length) groves.push(g);
  }

  // 2. Roads.
  const isRoad = (v: number) => occ.hasRoad(v);
  const roadCost = (p: number, u: number) => (Math.abs(lvl(u) - lvl(p)) > ROAD_STEP ? Infinity : isRoad(u) ? 0.15 : reserved.has(u) || !occ.canAdd(u, 'road') ? Infinity : water.has(u) ? (mouths.has(u) ? Infinity : 9) : free(u) ? 1 + 0.7 * noise(u, 2) + 0.9 * Math.max(0, nbrs[u]!.filter(isRoad).length - 1) + 0.6 * Math.abs(lvl(u) - lvl(p)) : Infinity); // beside two roads already: a fat blob, not a street
  const hubs: number[] = [];
  const hasNet = () => { for (let v = 0; v < V; v++) if (isRoad(v)) return true; return false; };
  // A street end beside every player building that has none.
  const lonely: number[] = [];
  for (let v = 0; v < V; v++) if (occ.floors(v) > 0 && !occ.isGenerated(v) && !nbrs[v]!.some(isRoad)) lonely.push(v);
  lonely.sort((a, b) => hash(a, seed) - hash(b, seed));
  for (const v of lonely.slice(0, 3)) { const n = nbrs[v]!.filter((u) => free(u) && !water.has(u) && !reserved.has(u) && occ.canAdd(u, 'road')); if (n.length) hubs.push(n[Math.floor(rng() * n.length)]!); }
  const count = 8 + Math.floor(rng() * 5);
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = (i === 0 ? 0.1 : 0.2 + 0.4 * rng()) * R;
    const h = nearest(Math.cos(a) * r, Math.sin(a) * r, (v) => free(v) && !water.has(v) && !reserved.has(v) && inland(v) && occ.canAdd(v, 'road'));
    if (h >= 0 && !hubs.includes(h)) hubs.push(h);
  }
  // A route is laid whole or not at all (two route cells that touch without being neighbours on the route can break the level rules once both are roads).
  const lay = (route: number[]) => {
    if (!route.length) return false;
    const added: number[] = [];
    for (const v of route) if (!isRoad(v) && (free(v) || water.has(v))) { if (!occ.addRoad(v)) { for (const u of added) occ.removeTop(u); return false; } added.push(v); }
    return true;
  };
  // Floating islands (#203): every island gets a hub of its own.
  if (grid.islands) {
    const isle = islandsOf(grid), has = new Set(hubs.map((h) => isle[h]));
    for (const v of Array.from({ length: V }, (_, v) => v).sort((a, b) => hash(a, seed + 61) - hash(b, seed + 61)))
      if (isle[v]! >= 0 && !has.has(isle[v]!) && free(v) && !water.has(v) && !reserved.has(v) && inland(v) && occ.canAdd(v, 'road')) { hubs.push(v); has.add(isle[v]!); }
  }
  hubs.forEach((h) => {
    if (!hasNet()) { occ.addRoad(h); return; }
    if (isRoad(h)) return;
    if (!lay(path(nbrs, h, isRoad, roadCost)) && grid.islands) occ.addRoad(h); // (an island with no way there starts its own walk)
  });
  if (grid.islands) {
    autoBridges(grid, occ);
    for (const br of occ.bridges) for (const v of [br.a, br.b]) for (const n of nbrs[v]!) if (!isRoad(n)) reserved.add(n); // (the landings stay open)
  }

  // Streets down to the shore: a few coastal vertices joined to the network, where the piers start.
  const coastal = Array.from({ length: V }, (_, v) => v).filter((v) => free(v) && !water.has(v) && !reserved.has(v) && nbrs[v]!.some((n) => grid.terrain[n] === SHALLOW)).sort((a, b) => hash(a, seed + 44) - hash(b, seed + 44));
  for (const c of coastal.slice(0, 4)) if (!isRoad(c)) lay(path(nbrs, c, isRoad, roadCost));

  // Street network: add streets until every land vertex has one within three hops (cheapest path from the vertex farthest from any street, over open meadow).
  const skip = new Set<number>();
  for (let k = 0; k < 80; k++) {
    const dist = new Int32Array(V).fill(-1), queue: number[] = [];
    for (let v = 0; v < V; v++) if (isRoad(v) && grid.terrain[v] === LAND) { dist[v] = 0; queue.push(v); }
    for (let i = 0; i < queue.length; i++) for (const n of nbrs[queue[i]!]!) if (dist[n]! < 0 && grid.terrain[n] === LAND && !grid.boundary[n]) { dist[n] = dist[queue[i]!]! + 1; queue.push(n); }
    const far = queue.filter((v) => dist[v]! > 3 && !skip.has(v) && free(v) && !water.has(v) && !reserved.has(v) && inland(v)).sort((a, b) => dist[b]! - dist[a]! || hash(a, seed) - hash(b, seed));
    if (!far.length) break;
    const route = path(nbrs, far[0]!, isRoad, roadCost);
    if (!route.length || !lay(route)) skip.add(far[0]!);
  }

  // 3. Blocks: beside the streets, then a row behind.
  const shops = new Set<number>(), placed: number[] = [];
  const landRoadNext = (v: number) => nbrs[v]!.some((n) => occ.isLandRoad(n));
  const served = (v: number) => nbrs[v]!.some((n) => occ.isLandRoad(n) && lvl(n) <= lvl(v)); // a door needs a street on its level or below (no door toward a road above the house)
  const fits0 = (v: number) => free(v) && !water.has(v) && !reserved.has(v) && occ.canAdd(v, 'house') && (!landRoadNext(v) || served(v));
  // Plots (Hearthmoor): a generated house is 1 to `max` cells (rarely one more), kept a free cell away from the next house. "Touching" = sharing a quad (the corner grid merges such houses into one block). Tall (keep) cells are exempt.
  const plots = theme().build.plots;
  const touch = (v: number) => grid.vertexQuads[v]!.flatMap((q) => [0, 1, 2, 3].map((i) => grid.quads[q * 4 + i]!)).filter((u) => u !== v);
  const tallAt = (v: number) => (theme().build.floorsAt?.(noise(v, 5), radius(v), P[v * 2]!, P[v * 2 + 1]!) ?? 1) >= 3;
  const clusterOk = (v: number) => {
    const seen = new Set<number>([v]), stack = [v];
    while (stack.length) for (const u of touch(stack.pop()!)) if (!seen.has(u) && occ.floors(u) > 0) { seen.add(u); stack.push(u); }
    return seen.size <= plots!.max + (noise(v, 11) < plots!.rare ? 1 : 0);
  };
  const fits = (v: number) => fits0(v) && (!plots || tallAt(v) || clusterOk(v));
  const order = Array.from({ length: V }, (_, v) => v).sort((a, b) => hash(a, seed + 3) - hash(b, seed + 3));
  const build = (v: number, rowFloors?: number) => {
    const r = radius(v), shop = served(v) && r < 0.5 && noise(v, 4) < 0.32;
    const floors = rowFloors ?? theme().build.floorsAt?.(noise(v, 5), r, P[v * 2]!, P[v * 2 + 1]!) ?? 1 + Math.floor(noise(v, 5) * 2.4) + (r < 0.3 ? 1 : 0);
    for (let i = 0; i < floors; i++) occ.addHouse(v, shop && i === 0);
    if (shop) shops.add(v);
    placed.push(v);
  };
  const steads = theme().build.steads;
  if (steads) { // farmsteads: halls alone, longhouses in rows of one storey, the ring around each left as yard
    for (const v of order) {
      if (!fits(v) || !landRoadNext(v) || noise(v, 6) >= 0.9 - 0.55 * radius(v)) continue;
      const f = theme().build.floorsAt?.(noise(v, 5), radius(v), P[v * 2]!, P[v * 2 + 1]!) ?? 1;
      const row = f > 1 ? [v] : longhouseRow(P, nbrs, v, steads.minRow + Math.floor(noise(v, 10) * (steads.maxRow - steads.minRow + 1)), (u) => fits(u) && landRoadNext(u));
      row.forEach((u, i) => { if (i === 0 || fits(u)) build(u, f); });
      for (const u of row) for (const n of nbrs[u]!) if (!occ.hasRoad(n) && !row.includes(n)) reserved.add(n);
    }
  } else for (const v of order) if (fits(v) && landRoadNext(v) && noise(v, 6) < 0.9 - 0.55 * radius(v)) build(v);
  if (!steads) for (const v of order) if (fits(v) && !landRoadNext(v) && nbrs[v]!.some((n) => placed.includes(n)) && noise(v, 7) < 0.55 - 0.4 * radius(v)) build(v);
  if (!shops.size) { // a town with no shop has no jobs: turn the ground floor of a street building near the middle into one
    const v = placed.filter(landRoadNext).sort((a, b) => radius(a) - radius(b))[0];
    if (v !== undefined) { const f = occ.floors(v); while (occ.removeTop(v)); for (let i = 0; i < f; i++) occ.addHouse(v, i === 0); }
  }


  // 4. Top-up: add houses beside the streets (and road spurs to the emptiest corners) until coverage reaches the target band; then trim if it overshot.
  const N = landCount(grid);
  const cover = () => coverage(grid, occ, nbrs, seed);
  for (let it = 0; it < 40 && !steads && cover() < COVER_MIN; it++) {
    const need = Math.max(3, Math.ceil((COVER_AIM - cover()) * N * 0.4));
    const spots = order.filter(fits).sort((a, b) => Number(landRoadNext(b)) - Number(landRoadNext(a)));
    if (plots) { let n = 0; for (const v of spots) { if (n >= need) break; if (fits(v)) { build(v); n++; } } } else for (const v of spots.slice(0, need)) build(v);
    // Where the level rules keep houses out (a house on another level shares the quad: R3), a street fills the gap: spurs off the network, thin, along the contours.
    const spurs = plots || spots.length >= need ? [] : order.filter((v) => !fits0(v) && free(v) && !water.has(v) && !reserved.has(v) && occ.canAdd(v, 'road') && nbrs[v]!.some(occ.isLandRoad.bind(occ)) && nbrs[v]!.filter(isRoad).length <= 1 && nbrs[v]!.every((n) => occ.floors(n) === 0 || lvl(n) >= lvl(v)));
    for (const v of spurs.slice(0, need - spots.length)) if (nbrs[v]!.filter(isRoad).length <= 1) occ.addRoad(v); // (a street never lies above a house: no door could face it)
    if (!spots.length && !spurs.length) { // out of room: give back just enough groves for this round
      if (!groves.length) break;
      for (let n = 0; n < need && groves.length; ) { const g = groves.pop()!; for (const u of g) reserved.delete(u); n += g.length; }
    }
  }
  for (let it = 0; it < 8 && cover() > COVER_MAX; it++) {
    const drop = Math.max(1, Math.ceil((cover() - COVER_AIM) * N * 0.5));
    for (const v of placed.slice().reverse().filter((u) => occ.isGenerated(u) && occ.floors(u) > 0).slice(0, drop)) while (occ.removeTop(v));
  }

  // 5. The shallows: a few short piers from a land street, each with a stilt house or two whose stair lands on the deck.
  const stairOk = (s: number) => grid.vertexQuads[s]!.some((q) => {
    const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === s)!;
    return [(k + 1) % 4, (k + 3) % 4].some((kn) => occ.hasPier(grid.quads[q * 4 + kn]!) && stairLands(grid, occ, q, k, kn));
  });
  const joints = Array.from({ length: V }, (_, v) => v).filter((v) => grid.terrain[v] === SHALLOW && !spare.has(v) && nbrs[v]!.some((n) => occ.isLandRoad(n)) && occ.canAdd(v, 'pier')).sort((a, b) => hash(a, seed + 40) - hash(b, seed + 40));
  const chains = hasWater() && !theme().props.wild ?  PIER_CHAINS[0]! + Math.floor(rng() * (PIER_CHAINS[1]! - PIER_CHAINS[0]! + 1)) : 0; // (no water, no piers; Bay unchanged; Wildwood has no human structures)
  let made = 0;
  for (const j of joints) {
    if (made >= chains) break;
    if (nbrs[j]!.some((n) => occ.hasPier(n)) || !occ.addPier(j)) continue;
    made++;
    const pier = [j], len = 1 + Math.floor(rng() * 3);
    while (pier.length <= len) {
      const next = nbrs[pier[pier.length - 1]!]!.filter((n) => grid.terrain[n] === SHALLOW && !spare.has(n) && occ.canAdd(n, 'pier')).sort((a, b) => grid.bed[a]! - grid.bed[b]! + (noise(a, 41) - noise(b, 41)) * 0.3)[0];
      if (next === undefined || !occ.addPier(next)) break;
      pier.push(next);
    }
    let houses = 0;
    for (const p of pier) for (const n of nbrs[p]!) {
      if (houses >= 3 || spare.has(n) || grid.terrain[n] !== SHALLOW || !occ.canAdd(n, 'house') || occ.floors(n) > 0 || !stairOk(n)) continue;
      occ.addHouse(n, noise(n, 42) < 0.2);
      if (noise(n, 43) < 0.5) occ.addHouse(n);
      houses++;
    }
  }
  occ.generating = false;
}

/** Per vertex: how far it is from the middle of its island, as a share of the island's reach (1 off the land). */
function isleHearts(grid: Grid): Float32Array {
  const isle = islandsOf(grid), P = grid.positions, sum = new Map<number, [number, number, number]>(), far = new Map<number, number>(), out = new Float32Array(grid.vertexCount).fill(1);
  for (let v = 0; v < grid.vertexCount; v++) if (isle[v]! >= 0) { const s = sum.get(isle[v]!) ?? [0, 0, 0]; s[0] += P[v * 2]!; s[1] += P[v * 2 + 1]!; s[2]++; sum.set(isle[v]!, s); }
  const from = (v: number) => { const [x, y, n] = sum.get(isle[v]!)!; return Math.hypot(P[v * 2]! - x / n, P[v * 2 + 1]! - y / n); };
  for (let v = 0; v < grid.vertexCount; v++) if (isle[v]! >= 0) far.set(isle[v]!, Math.max(far.get(isle[v]!) ?? 0.1, from(v)));
  for (let v = 0; v < grid.vertexCount; v++) if (isle[v]! >= 0) out[v] = from(v) / far.get(isle[v]!)!;
  return out;
}

/** Remove everything the generator placed (stacks, roads, water, story props) and leave the player's cells alone. */
export function clearGenerated(grid: Grid, occ: Occupancy, stories?: Map<number, number>): void {
  for (const [v, i] of stories ?? []) if (i & GENERATED) stories!.delete(v);
  occ.generating = false;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.isGenerated(v)) while (occ.removeTop(v));
  occ.removeBridges((b) => b.generated);
}

/** Cheapest path (vertex list, from `from` to the first vertex that satisfies `goal`) with an entry cost per edge, `cost(from, to)` (Infinity blocks). Array-scan Dijkstra: the grid is small. */
function path(nbrs: number[][], from: number, goal: (v: number) => boolean, cost: (from: number, to: number) => number): number[] {
  const dist = new Map<number, number>([[from, 0]]), prev = new Map<number, number>(), done = new Set<number>();
  for (;;) {
    let u = -1, best = Infinity;
    for (const [v, d] of dist) if (!done.has(v) && d < best) { best = d; u = v; }
    if (u < 0) return [];
    if (u !== from && goal(u)) { const out = [u]; while (out[out.length - 1] !== from) out.push(prev.get(out[out.length - 1]!)!); return out; }
    done.add(u);
    for (const n of nbrs[u]!) {
      const c = cost(u, n);
      if (done.has(n) || !(c < Infinity)) continue;
      if (best + c < (dist.get(n) ?? Infinity)) { dist.set(n, best + c); prev.set(n, u); }
    }
  }
}

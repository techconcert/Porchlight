import type { RoofCellInfo } from '../../modules/shell/roofinfo';
import type { Grid } from '../../grid/grid';
import { CAUSEWAY, SEA, type Occupancy } from '../../grid/occupancy';
import { hash } from '../../grid/rng';
import { LAND } from '../../grid/grid';
import type { Template } from '../../modules/kit';
import type { PierOpts, PierStair } from '../../modules/layout';
import { groundCode, pickGround, pickModule, type Pick, type States } from '../../modules/select';
import { ownsOutline } from '../../modules/layout';
import { facesBuilding } from '../../town/buildings';
import type { Roofs } from '../../town/roofs';
import { theme } from '../../theme';
import { fallCode } from '../falls';
import { footing, frameOf, type Footing } from '../slope';

/** What the cell specs read of the town: the grid, occupancy and the derived per-cell maps (the town reassigns those on every refresh, so they are read through this view). */
export interface TownCtx {
  readonly grid: Grid;
  readonly occ: Occupancy;
  /** Slots per quad: the ground slot plus one per level. */
  readonly slots: number;
  readonly vertexNeighbors: number[][];
  readonly roofs: Roofs;
  readonly garages: ReadonlyMap<number, number>;
  /** Door edges (packed owner * V + other) per cell: a cell can hold the doors of two buildings. */
  readonly doors: ReadonlyMap<number, readonly number[]>;
  readonly chimneys: ReadonlyMap<number, number>;
  readonly cupolas: ReadonlyMap<number, number>;
  readonly shopCell: Uint8Array;
  /** Building (unit) id per cell (level * V + vertex), -1 none; and the trade of a shop unit (undefined for a home). */
  readonly unit: Int32Array;
  tradeOf(unit: number): number | undefined;
  readonly comp: Int32Array;
  readonly headAt: ReadonlySet<number>;
  readonly quayOf: ReadonlyMap<number, number>;
  /** Per vertex: 0 plain, 1 stone tower, 2 castle keep (only a theme with `build.tall` has any). */
  readonly tallAt: Uint8Array;
  shingleAt(v: number): number;
}

/** A cell's template: cache key, maker, and the canonical pick and vertex order it is placed with. */
export interface CellSpec { key: string; make: () => Template; pick: Pick; vid: number[]; /** The roof plan of a building cell (kit v2 reads it; null for ground and cells with no sloped roof corner). */ roof?: RoofCellInfo | null }

/** Canonical arm of `vid` that lies on the grid edge packed as owner * V + other, or -1. */
export function armOf(ctx: TownCtx, edge: number | undefined, vid: number[]): number {
  if (edge === undefined) return -1;
  const V = ctx.grid.vertexCount, o = Math.floor(edge / V), n = edge % V;
  return [0, 1, 2, 3].find((i) => { const u = vid[i]!, w = vid[(i + 1) % 4]!; return (u === o && w === n) || (u === n && w === o); }) ?? -1;
}

/** Canonical arms of `vid` that lie on the grid edges packed as owner * V + other: a mask of arms, and the first one (-1 if none). */
export function armsOf(ctx: TownCtx, edges: readonly number[] | undefined, vid: number[]): { mask: number; first: number } {
  let mask = 0, first = -1;
  for (const e of edges ?? []) { const a = armOf(ctx, e, vid); if (a >= 0) { mask |= 1 << a; if (first < 0) first = a; } }
  return { mask, first };
}

/** Bit i set: the wall on arm i faces another building across empty ground within one cell, so it gets no windows (road-facing walls keep them). */
export function blindArms(ctx: TownCtx, vid: number[], st: States, level: number): number {
  let m = 0;
  if (!theme().build.facade.windowsOnOpenWallsOnly) return m;
  for (let i = 0; i < 4; i++) {
    const a = st[i]!, b = st[(i + 1) % 4]!;
    if (!((a === 2 && b < 2) || (b === 2 && a < 2))) continue;
    const own = a === 2 ? vid[i]! : vid[(i + 1) % 4]!, n = a === 2 ? vid[(i + 1) % 4]! : vid[i]!;
    if (facesBuilding(ctx.occ, ctx.vertexNeighbors, ctx.comp, own, n, level)) m |= 1 << i;
  }
  return m;
}

/** Gable ends of the roof corners of a cell (see RoofCtx.gable), from each vertex's roof plan (town/roofs.ts). */
export function gableMask(ctx: TownCtx, vid: number[]): number {
  let m = 0;
  for (let k = 0; k < 4; k++) {
    const { ends } = ctx.roofs.roof(vid[k]!);
    if (ends.includes(vid[(k + 1) % 4]!)) m |= 1 << k;
    if (ends.includes(vid[(k + 3) % 4]!)) m |= 1 << (4 + k);
  }
  return m;
}

/** Corner states of a slot (0 = ground slot, n = building level n-1). */
export function states(ctx: TownCtx, q: number, slot: number): States {
  const v = (k: number) => ctx.grid.quads[q * 4 + k]!;
  const s = (k: number) => (slot === 0 ? (ctx.quayOf.has(v(k)) ? CAUSEWAY : ctx.occ.ground(v(k))) : ctx.occ.corner(v(k), slot - 1));
  return [s(0), s(1), s(2), s(3)];
}

export function codes(ctx: TownCtx, q: number): number[] {
  return Array.from({ length: ctx.slots }, (_, s) => {
    const st = states(ctx, q, s);
    return groundCode(st);
  });
}

/** Key and maker of the ground template of quad q (`pick`, `vid`: its canonical pick and the vertices in canonical order). */
export function groundSpec(ctx: TownCtx, q: number, pick: Pick, vid: number[], tier = 0): { key: string; make: () => Template } {
  const { occ } = ctx;
  // Dashed centre line on edges between two road vertices that have exactly two road neighbours each.
  const plain = (v: number) => ctx.vertexNeighbors[v]!.filter((n) => occ.hasRoad(n)).length === 2;
  let lines = 0;
  for (let i = 0; i < 4; i++) {
    const u = vid[i]!, w = vid[(i + 1) % 4]!;
    if (occ.hasRoad(u) && occ.hasRoad(w) && plain(u) && plain(w)) lines |= 1 << i;
  }
  const ga = armOf(ctx, ctx.garages.get(q * ctx.slots + 1), vid), apron = ga < 0 ? 0 : 1 << ga;
  let pier: PierOpts | undefined, pk = '';
  if (vid.some((v) => occ.hasPier(v))) {
    // Deck edges (pier to pier, or pier to a land road: the shore joint); a pier that connects to at most one thing is an end, drawn by the first quad of its vertex; its detail is a lantern or a bollard by hash.
    const link = (v: number, n: number) => occ.hasPier(v) && occ.deckEdge(v, n);
    let edges = 0, ends = 0, endVar = 0;
    for (let i = 0; i < 4; i++) { const u = vid[i]!, w = vid[(i + 1) % 4]!; if (link(u, w) || link(w, u)) edges |= 1 << i; }
    vid.forEach((v, k) => {
      if (!occ.hasPier(v) || ctx.grid.vertexQuads[v]![0] !== q) return;
      if (ctx.vertexNeighbors[v]!.filter((n) => link(v, n)).length <= 1) { ends |= 1 << k; if (hash(v, 61) % 2) endVar |= 1 << k; }
    });
    // The stair of a stilt house door in this cell: the rail leaves a gap exactly there.
    const stairs: PierStair[] = [];
    for (const e of ctx.doors.get(q * ctx.slots + 2) ?? []) { const de = armOf(ctx, e, vid); if (de >= 0) stairs.push({ arm: de, owner: ctx.occ.stilted(vid[de]!, 0) ? de : (de + 1) % 4 }); }
    // Hung docks: a vertex clear of land and houses hangs from balloons at an end, a junction, and every so often along a run (where its hash tops its deck neighbours').
    let hang = 0;
    if (theme().piers?.hung) vid.forEach((v, k) => {
      if (!occ.hasPier(v)) return;
      const near = ctx.vertexNeighbors[v]!, on = near.filter((n) => link(v, n));
      if (near.some((n) => occ.floors(n) > 0 || (ctx.grid.terrain[n] === LAND && !occ.hasPier(n)))) return;
      if (on.length <= 1) hang |= 17 << k;
      else if (on.length > 2 || on.every((n) => hash(n, 67) < hash(v, 67))) hang |= 1 << k;
    });
    pier = { edges, ends, endVar, hang, seed: hash(q, 5) % 16, lod: tier === 2, stairs };
    pk = `:p${edges}.${ends}.${endVar}.${pier.seed}.${hang}.${tier === 2 ? 1 : 0}.${stairs.map((s) => s.arm * 4 + s.owner).join(',')}`;
  }
  const head = vid.reduce((m, v, k) => m | (ctx.headAt.has(v) ? 1 << k : 0), 0);
  // Waterfall edges (render/falls.ts): the code of each canonical edge, base 3.
  let fall = 0;
  if (occ.relief) for (let i = 0; i < 4; i++) fall += fallCode(ctx.grid, occ, vid[i]!, vid[(i + 1) % 4]!) * 3 ** i;
  return { key: `${theme().id}:g${pick.kind}:${lines}:${apron}${pk}${head ? ':h' + head : ''}${fall ? ':f' + fall : ''}`, make: () => theme().kit.ground(pick.canon, lines, apron, pier, head, fall) };
}

/** Wildwood: the home type of the den standing on the lowest-numbered of these vertices, 5 bits per corner (see homeBits): the den type of the species that lives in its building (`SpeciesKit.den`, one household species per building,
 *  so the resident and the den always match), or 12 + trade for a feeding spot (nature only: bush, oak, pool, beehive tree, mushroom ring, rock); undefined when no building stands there. */
export function homeOf(ctx: TownCtx, vs: number[]): number | undefined {
  if (!vs.length) return undefined;
  const v = Math.min(...vs), V = ctx.grid.vertexCount;
  let id = -1;
  for (let l = 0; l < ctx.occ.maxFloors && id < 0; l++) id = ctx.unit[l * V + v] ?? -1;
  if (id < 0) return undefined;
  const t = ctx.tradeOf(id);
  if (t !== undefined) return 12 + t;
  const sp = theme().residents.species;
  return sp?.den ? sp.den[sp.of(id)] : 0;
}

/** The template key and maker of one cell (`pick`, `vid`: its canonical pick and the vertices in canonical order), or null if the cell is empty. `tier`: 0 full detail, 1 mid, 2 far (the light copy). */
export function cellSpec(ctx: TownCtx, q: number, slot: number, tier = 0): CellSpec | null {
  const st = states(ctx, q, slot);
  if (!(st[0] | st[1] | st[2] | st[3]) || (slot === 0 && st.every((x) => x === SEA))) return null; // empty, or open sea (drawn by the scene's sea and seabed)
  const pick = slot === 0 ? pickGround(st) : pickModule(st);
  const level = slot - 1;
  const h = hash(q, slot);
  const variant = h % 3;
  const { quads } = ctx.grid;
  const vid = [0, 1, 2, 3].map((k) => quads[q * 4 + pick.perm[k]!]!);
  const cell = q * ctx.slots + slot;
  let key: string, make: () => Template, roof: RoofCellInfo | null = null;
  if (slot === 0) {
    ({ key, make } = groundSpec(ctx, q, pick, vid, tier));
  } else {
    const { mask: doorMask, first: doorArm } = armsOf(ctx, ctx.doors.get(cell), vid), stair = doorArm >= 0 && slot > 1, garageArm = armOf(ctx, ctx.garages.get(cell), vid);
    let chimney = -1, finial = -1, chimMode = 0, chimSide = 0;
    const cv = ctx.chimneys.get(cell);
    if (cv !== undefined) {
      const k = vid.indexOf(Math.floor(cv / 4)), mode = cv % 4;
      if (mode === 3) finial = k; else { chimney = k; chimMode = mode; }
    }
    const ground = slot === 1;
    const wet = ground ? vid.reduce((m, v, k) => m | (ctx.occ.hasRiver(v) ? 1 << k : 0), 0) : 0;
    const over = theme().build.tiers && slot === 2 ? vid.reduce((m, v, k) => m | (ctx.occ.stilted(v, 0) && ctx.grid.terrain[v] !== LAND ? 1 << k : 0), 0) : 0; // (a world with tiers: the first storey of a house on stilts over the sea, its kit makes a boathouse)
    const work = vid.reduce((m, v, k) => m | (ctx.shopCell[level * ctx.grid.vertexCount + v] ? 1 << k : 0), 0);
    const blind = blindArms(ctx, vid, pick.canon, level);
    const seed = (h >>> 5) % 16, gable = gableMask(ctx, vid), cap = (v: number) => ctx.occ.isGap(v, level), terr = vid.reduce((m, v, k) => m | (pick.canon[k] === 1 && (cap(v) || ctx.roofs.terrace(v)) ? 1 << k : 0), 0); // a storey with a gap above it is capped by a terrace deck, like any roof beside a taller wall
    // Per-vertex roof plan: rise, row-gable valleys, shoulders, tower cones.
    let valley = 0, shoulder = 0, tower = 0;
    const shingle = vid.map((v) => ctx.shingleAt(v));
    const rise = vid.map((v, k) => (pick.canon[k] === 1 ? Math.round(ctx.roofs.roof(v).rise * 20) / 20 : 1));
    vid.forEach((v, k) => {
      if (pick.canon[k] !== 1 || cap(v)) return;
      const r = ctx.roofs.roof(v), sN = vid[(k + 1) % 4]!, tN = vid[(k + 3) % 4]!;
      if (r.valleys.includes(sN)) valley |= 1 << k;
      if (r.valleys.includes(tN)) valley |= 1 << (4 + k);
      if (r.shoulder && r.ends.includes(sN)) shoulder |= 1 << k;
      if (r.shoulder && r.ends.includes(tN)) shoulder |= 1 << (4 + k);
      if (r.kind === 'cone') tower |= 1 << k;
    });
    const riseOf = theme().build.riseOf;
    if (riseOf) rise.forEach((x, k) => { if (pick.canon[k] === 1) rise[k] = riseOf(x, shingle[k]!, ((tower >> k) & 1) === 1); });
    // Gambrel/mansard corners, half-hip ends, wide-hall ridge borders, cupola, dormer probability by archetype, porch over the front door.
    let prof = 0, half = 0, wide = 0, bell = 0, cupola = -1, dormerP = 0.4, porch = false, gw = 0;
    vid.forEach((v, k) => {
      if (pick.canon[k] !== 1 || cap(v) || ctx.roofs.terrace(v)) return;
      const r = ctx.roofs.roof(v), sN = vid[(k + 1) % 4]!, tN = vid[(k + 3) % 4]!;
      if (r.prof) prof |= 1 << k;
      if (r.bell) bell |= 1 << k;
      if (r.half) { if (r.ends.includes(sN)) half |= 1 << k; if (r.ends.includes(tN)) half |= 1 << (4 + k); }
      if (r.wide >= 0) { if (sN === r.wide) wide |= 1 << k; else if (tN === r.wide) wide |= 1 << (4 + k); }
      dormerP = r.arch === 'A' ? 0.55 : r.arch === 'B' ? 0.25 : 0.12;
    });
    // Gable windows: decided per shared quad edge (the wall stands across it), so the two cells that draw halves agree.
    for (let k = 0; k < 4; k++) for (const [bit, a, b] of [[k, vid[k]!, vid[(k + 1) % 4]!], [4 + k, vid[(k + 3) % 4]!, vid[k]!]] as const) {
      if (!((gable >> bit) & 1)) continue;
      const r = hash(Math.min(a, b), Math.max(a, b)) / 4294967296;
      gw |= (r < 0.25 ? 1 : r < 0.5 ? 2 : 0) << (2 * bit);
    }
    const cv2 = ctx.cupolas.get(cell);
    if (cv2 !== undefined) cupola = vid.indexOf(cv2);
    for (let a = 0; a < 4; a++) if ((doorMask >> a) & 1) { const own = pick.canon[a] === 2 ? a : (a + 1) % 4; porch ||= ctx.roofs.roof(vid[own]!).porch && !((work >> own) & 1) && !stair; }
    // Tower walls get a stone band at the top of every second floor, except the top floor: the band is as tall as the wall and would poke through the eave of the roof above it.
    const bands = level % 2 === 1 ? vid.reduce((m, v, k) => m | (pick.canon[k] === 2 && ctx.occ.floors(v) > level + 1 && ctx.roofs.roof(v).kind === 'cone' ? 1 << k : 0), 0) : 0;
    const towerWalls = vid.reduce((m, v, k) => m | (pick.canon[k] === 2 && ctx.roofs.roof(v).kind === 'cone' ? 1 << k : 0), 0);
    if (chimney >= 0 && chimMode === 1) { const pv = ctx.roofs.roof(vid[chimney]!).party; chimSide = pv.includes(vid[(chimney + 1) % 4]!) ? 0 : 1; }
    if (chimney >= 0 && chimMode === 2) chimSide = (gable >> chimney) & 1 ? 0 : 1;
    const ft = ground ? footingOf(ctx, q, pick, vid, doorArm, garageArm, blind, doorMask) : null; // (a hillside ground floor: foundation depth and raised openings, render/slope.ts)
    // A world with stone towers and keeps (theme.build.tall): the corner masks of the cell, in the key only when set, so the Bay's keys are unchanged.
    let tall: { tower: number; keep: number } | undefined, tallKey = '';
    if (theme().build.tall) {
      const tw = vid.reduce((m, v, k) => m | (ctx.tallAt[v]! & 1 ? 1 << k : 0), 0), kp = vid.reduce((m, v, k) => m | (ctx.tallAt[v] === 2 ? 1 << k : 0), 0);
      if (tw | kp) { tall = { tower: tw, keep: kp }; tallKey = `:t${tw}.${kp}`; }
    }
    // a lone tall vertex of a world whose towers taper (Lantern's pagoda): each storey is drawn in towards its corner
    const solo = [0, 1, 2, 3].filter((k) => pick.canon[k]), tk = solo.length === 1 && ctx.tallAt[vid[solo[0]!]!] === 3 ? solo[0]! : -1;
    const shrink: [number, number] | undefined = theme().build.taper && tk >= 0 ? [tk, 1 - theme().build.taper! * level] : undefined;
    if (shrink) tallKey += `:s${level}`;
    const upper = theme().build.tiers ? vid.reduce((m, v, k) => m | (pick.canon[k] === 2 && ctx.occ.floors(v) > level + 1 ? 1 << k : 0), 0) : 0; // (a world whose kit roofs each tier of a stacked building)
    // (Wildwood: the home type of each den or feeding spot vertex, 5 bits per corner. One cell of the vertex draws its parts, so it has one cluster and not four overlapping ones; the others get the bare mound:
    // 18 + home for a den (the mound's height goes with the species), 30 for a fishing pool, whose water every cell draws so that it is one pond, 31 for any other feeding spot or none.)
    const hs = theme().props.wild ? vid.map((v, k) => { const h = pick.canon[k] === 1 ? homeOf(ctx, [v]) ?? 31 : 31; return h === 31 || ctx.grid.vertexQuads[v]![0] === q ? h : h < 12 ? 18 + h : h === 14 ? 30 : 31; }) : [], home = hs.some((h) => h < 31) ? hs.reduce((m, h, k) => m | (h << (5 * k)), 0) : undefined;
    key = `${theme().id}:b${pick.kind}:${variant}:${doorArm}.${doorMask}:${garageArm}:${blind}:${chimney}:${ground ? 1 : 0}:${work}:${seed}:${gable}:${terr}:${valley}:${shoulder}:${tower}:${finial}:${bands}:${towerWalls}:${chimMode}:${chimSide}:${rise.join(',')}:${shingle.join('')}:${prof}:${bell}:${half}:${wide}:${cupola}:${dormerP}:${porch ? 1 : 0}:${gw}:${wet}:${stair ? 1 : 0}${over ? ':o' + over : ''}:${ft ? ft.found + ':' + ft.lifts.map((l) => Math.round(l * 100)).join(',') : ''}:${tier}${tallKey}${upper ? ':u' + upper : ''}${home !== undefined ? ':H' + home + 'L' + level : ''}`;
    make = () => theme().kit.building(pick.canon, variant, { found: ft?.found, lifts: ft?.lifts, home, level: home !== undefined ? level : undefined, doorArm, doorMask, garageArm, blind, chimney, ground, work, seed, gable, terr, valley, shoulder, tower, finial, bands, towerWalls, chimMode, chimSide, rise, shingle, lod: tier === 2, mid: tier === 1, prof, bell, half, wide, cupola, dormerP, porch, gw, wet, stair, tall, upper: upper || undefined, over: over || undefined, shrink });
    if (pick.canon.some((x, k) => x === 1 && !((terr >> k) & 1))) roof = { q, slot, vid, shrink, canon: [...pick.canon], terr, gable, valley, shoulder, tower, prof, half, wide, bell, rise, shingle, seed, dormerP, blind, ...(chimney >= 0 && pick.canon[chimney] === 1 && !((terr >> chimney) & 1) && (chimMode > 0 || pick.canon[(chimney + 1) % 4] === 0 || pick.canon[(chimney + 3) % 4] === 0) ? { chim: { k: chimney, mode: chimMode, side: chimSide } } : {}) };
  }
  return { key, make, pick, vid, roof };
}

/** Foundation and raised openings of the ground floor of quad q on a slope (null on level ground), see `footing`. */
export function footingOf(ctx: TownCtx, q: number, pick: Pick, vid: number[], doorArm: number, garageArm: number, blind: number, doorMask = 0): Footing | null {
  const { occ } = ctx, hq = [0, 1, 2, 3].map((c) => occ.groundY(ctx.grid.quads[q * 4 + c]!));
  if (!occ.relief) return null;
  const baseY = occ.groundY(vid.find((v) => occ.solid(v, 0)) ?? vid.find((v) => occ.floors(v) > 0) ?? vid[0]!);
  return hq.every((h) => h === baseY) ? null : footing(hq, frameOf(pick.perm), baseY, pick.canon, (k) => occ.hasRoad(vid[k]!), doorArm, garageArm, blind, doorMask);
}

/** Stilt frame of a cell: the posts and beams under a floor over a gap (#30). Over water the open level 0 of a house in the shallows is such a gap (#35) and its posts run to the seabed. */
export function stiltSpecs(ctx: TownCtx, q: number, slot: number, tier: number): { key: string; make: () => Template; pick: Pick; vid: number[] }[] {
  const level = slot - 1, { quads, terrain } = ctx.grid, vid = [0, 1, 2, 3].map((k) => quads[q * 4 + k]!);
  const out: { key: string; make: () => Template; pick: Pick; vid: number[] }[] = [];
  // A world of glass habitats (render/domes.ts): the hull wall runs from the ground to the roof whatever stands under the floors, so a frame would be hidden inside it, all but its girders, which cut through the hull.
  if (theme().build.domes) return out;
  // Corners standing in water (or on the dry beach of the shallows): their posts run to the seabed instead of standing on a deck or the meadow.
  const wet = level === 0 ? vid.reduce((m, v, k) => m | (terrain[v] !== LAND ? 1 << k : 0), 0) : 0;
  let open = 0, above = 0;
  vid.forEach((v, k) => { if (ctx.occ.isGap(v, level)) { open |= 1 << k; if (ctx.occ.solid(v, level + 1)) above |= 1 << k; } });
  if (!open) return out;
  // The floor the gap carries: open corners count as floor, so the outline (where the posts and girders go) is known on every level of a tall gap.
  const low = states(ctx, q, slot), foot = level === 0 || low.includes(1); // the posts stand on the ground, or on the deck that caps the storey below
  // The floor an open corner carries is the first solid level above it; its outline (there) is what its posts and the girders follow, on every level of a tall gap.
  const carried = (k: number) => { const v = vid[k]!; let l = level + 1; while (l < ctx.occ.floors(v) && !ctx.occ.solid(v, l)) l++; return l; };
  const as = (k: number) => states(ctx, q, carried(k) + 1).map((x, j) => (j === k || ((open >> j) & 1 && carried(j) === carried(k)) ? 2 : x)) as unknown as States;
  let posts = 0;
  for (let k = 0; k < 4; k++) if ((open >> k) & 1 && ownsOutline(as(k), k)) posts |= 1 << k;
  const lt = Math.min(...[0, 1, 2, 3].filter((k) => (open >> k) & 1).map(carried));
  const up = states(ctx, q, lt + 1).map((x, k) => (((open >> k) & 1) ? 2 : x)) as unknown as States;
  const sink = open & wet, shore = theme().piers?.hung && level === 0 && sink ? 15 & ~wet : 0;
  const key = `${theme().id}:s${open}:${above}:${posts}:${low.join('')}:${up.join('')}:${foot ? 1 : 0}:${sink}:${shore}:${tier}`;
  out.push({ key, make: () => theme().kit.stilt(open, above, up, low, { ground: foot, lod: tier === 2, mid: tier === 1, posts, sink, shore }), pick: { kind: 0, perm: [0, 1, 2, 3], mirror: false, canon: up }, vid });
  return out;
}

/** Every post spec of a quad worth listing: the stilt frames of the ground storey and its gaps (slot >= 1), and the pier cell of the ground slot (slot 0). */
export function postSpecs(ctx: TownCtx, q: number, tier: number): { slot: number; key: string; make: () => Template; vid: number[] }[] {
  const out: { slot: number; key: string; make: () => Template; vid: number[] }[] = [], { quads } = ctx.grid;
  for (let slot = 1; slot < ctx.slots - 1; slot++) for (const s of stiltSpecs(ctx, q, slot, tier)) out.push({ slot, key: s.key, make: s.make, vid: s.vid });
  if ([0, 1, 2, 3].some((k) => ctx.occ.hasPier(quads[q * 4 + k]!))) {
    const st = states(ctx, q, 0), pick = pickGround(st), vid = [0, 1, 2, 3].map((k) => quads[q * 4 + pick.perm[k]!]!), g = groundSpec(ctx, q, pick, vid, tier);
    out.push({ slot: 0, key: g.key, make: g.make, vid });
  }
  return out;
}


import { LAND, SHALLOW, vertexNeighbors, type Grid } from './grid';
import { LEVEL_H, MAX_LEVEL, ROAD_DEPTH, SEA_Y } from '../config';
import { levelPairOk } from './terrain';
import { cross, segDist } from './segments';

/** Corner states (vertex x level). Road and river exist only at ground level; a road on a river vertex is a bridge (water keeps flowing under it). */
export const EMPTY = 0, HOUSE = 1, ROAD = 2, RIVER = 3, BRIDGE = 4;
/** Ground state of a water vertex (shallows or deep) with nothing built on it: the sea. Never EMPTY, so generators and tools that look for empty meadow skip it. */
export const SEA = 5;
/** Ground state of a shallow-water vertex that holds a house stack: it stands on a timber stilt foundation (v3 #35). */
export const STILT = 6;
/** Ground state of a pier vertex: a boardwalk deck for pedestrians (v3 #36), over the shallows or on the land edge where it joins the shore. */
export const PIER = 7;
/** Ground state of a road vertex over the shallows: a level causeway (v3 #37). It is an ordinary road vertex for cars and pedestrians. */
export const CAUSEWAY = 8;
/** How far under the sea the seabed lies at a vertex a pier may stand over (metres). */
export const PIER_WET = 0.2;
/** The shore joint stands on the sand or in the water, never up on the grass: its seabed is at least this far under the meadow (the land edge is at about 0). */
export const JOINT_BED = -0.04;
/** A sky bridge keeps this far from a dock's vertex: half the two decks side by side. */
const DOCK_CLEAR = 0.75;

export interface RawCell { floors: number; road: boolean; river: boolean; pier: boolean; generated: boolean; level: number; shop: number; gap: number }

/**
 * Occupancy lives on grid vertices, not quads. A vertex holds a road or a stack of
 * house floors (grown from the ground; `floors` is the stack height). Storeys in the middle of a stack can be demolished: a gap
 * is an empty level under an occupied one (the floors above stand on stilts). Module cells (quad x level) derive
 * their 4 corners from it; see modules/select.ts.
 */
export class Occupancy {
  private readonly floors_: Uint8Array;
  private readonly road_: Uint8Array;
  /** Bit L: the floor at level L is a shop (kind is per cell, not per building). */
  private readonly shop_: Uint16Array;
  private readonly river_: Uint8Array;
  /** 1 where the vertex's content (stack, road or river) was placed by the world generator and not touched by the player since; any edit with `generating` off makes it the player's. */
  private readonly generated_: Uint8Array;
  /** While true, edits are the generator's (see town/generate.ts). */
  generating = false;
  /** Bit L: level L is a gap (demolished, with floors above it still standing). Always below the top floor. */
  private readonly gap_: Uint16Array;
  /** Wall colour family chosen by the player for the floor at (level * V + vertex): an index into WALL_FAMILIES, or -1 for the district palette (auto). */
  private readonly paint_: Int8Array;
  /** 1 where the vertex shares a quad with a vertex that is not land (a coastal vertex: a river may reach it only as a river mouth, see `mouthSea`). */
  private readonly coastal_: Uint8Array;
  /** 1 where the vertex is the only land corner of some quad (the end of a spit): left as a rounded meadow tip, nothing is built on it. */
  private readonly tip_: Uint8Array;
  /** 1 where the vertex is a pier. */
  private readonly pier_: Uint8Array;
  /** Terrain level of each vertex, 1..MAX_LEVEL (v4 heights). Pinned vertices stay 1. */
  private readonly level_: Uint8Array;
  /** Edge neighbours of each vertex (for house blocks). */
  private readonly nbrs_: number[][];
  /** How many vertices are above level 1. */
  private raised_ = 0;
  /** Bit s: a tube runs through the vertex at storey s (R13 tubes; level n of the picker is storey n - 1). Empty in every world without `Theme.build.tubes`. */
  private readonly tubes_: Uint16Array;
  /** Counts tube edits, so the renderer knows when to rebuild. */
  tubeVersion = 0;

  /** `levels` (optional) are the initial terrain levels; pinned vertices are forced to 1. Default: all 1 (flat). */
  constructor(
    private readonly grid: Grid,
    readonly maxFloors: number,
    levels?: Uint8Array,
  ) {
    this.floors_ = new Uint8Array(grid.vertexCount);
    this.road_ = new Uint8Array(grid.vertexCount);
    this.shop_ = new Uint16Array(grid.vertexCount);
    this.river_ = new Uint8Array(grid.vertexCount);
    this.gap_ = new Uint16Array(grid.vertexCount);
    this.generated_ = new Uint8Array(grid.vertexCount);
    this.paint_ = new Int8Array(grid.vertexCount * maxFloors).fill(-1);
    this.coastal_ = new Uint8Array(grid.vertexCount);
    this.tip_ = new Uint8Array(grid.vertexCount);
    this.pier_ = new Uint8Array(grid.vertexCount);
    this.tubes_ = new Uint16Array(grid.vertexCount);
    for (let q = 0; q < grid.quadCount; q++) {
      const land = [0, 1, 2, 3].filter((k) => grid.terrain[grid.quads[q * 4 + k]!] === LAND);
      if (land.length < 4) for (let k = 0; k < 4; k++) this.coastal_[grid.quads[q * 4 + k]!] = 1;
      if (land.length === 1) this.tip_[grid.quads[q * 4 + land[0]!]!] = 1;
    }
    this.nbrs_ = vertexNeighbors(grid);
    this.level_ = new Uint8Array(grid.vertexCount).fill(1);
    if (levels) {
      for (let v = 0; v < grid.vertexCount; v++) {
        if (this.pinned(v)) continue;
        this.level_[v] = Math.min(Math.max(levels[v]!, 1), MAX_LEVEL);
        if (this.level_[v]! > 1) this.raised_++;
      }
    }
  }

  /** Terrain level of v, 1..MAX_LEVEL (always 1 for pinned vertices). */
  level(v: number): number {
    return this.level_[v]!;
  }
  /** Ground height of v: (level - 1) * LEVEL_H, plus the height its floating island stands at (#203). */
  groundY(v: number): number {
    return (this.level_[v]! - 1) * LEVEL_H + (this.grid.lift?.[v] ?? 0);
  }
  /** Is any vertex above level 1? Flat towns skip all height work. */
  get relief(): boolean {
    return this.raised_ > 0 || this.grid.lift !== undefined;
  }
  /** R0: coastal, tip, boundary and non-land vertices are always level 1. */
  private pinned(v: number): boolean {
    return this.coastal_[v] === 1 || this.tip_[v] === 1 || this.grid.boundary[v] === 1 || this.grid.terrain[v] !== LAND;
  }
  /** Free meadow: nothing built, no river. */
  private free(v: number): boolean {
    return this.floors_[v] === 0 && this.road_[v] === 0 && this.river_[v] === 0 && this.pier_[v] === 0;
  }
  /** R1 and R3 around v at the current levels and contents: every edge neighbour pair, and house corners sharing a quad. */
  private levelsOk(v: number): boolean {
    const L = this.level_[v]!, nb = this.nbrs_[v]!;
    for (let i = 0; i < nb.length; i++) {
      const n = nb[i]!;
      if (!levelPairOk(L, this.level_[n]!, (this.free(v) && this.free(n)) || (this.river_[v] === 1 && this.river_[n] === 1))) return false;
    }
    if (this.floors_[v] === 0) return true;
    const vq = this.grid.vertexQuads[v]!, quads = this.grid.quads;
    for (let i = 0; i < vq.length; i++) for (let k = 0; k < 4; k++) {
      const c = quads[vq[i]! * 4 + k]!;
      if (this.floors_[c]! > 0 && this.level_[c] !== L) return false;
    }
    return true;
  }
  /** Would v pass the level rules if `arr[v]` were set (a house, road or river about to be added)? Restores the array. */
  private levelOkWith(v: number, arr: Uint8Array): boolean {
    if (this.raised_ === 0 || arr[v] !== 0) return true;
    arr[v] = 1;
    const ok = this.levelsOk(v);
    arr[v] = 0;
    return ok;
  }
  /** The connected block of houses containing v (edge-adjacent vertices with floors, as deriveBuildings). */
  private block(v: number): number[] {
    const list = [v], seen = new Set([v]);
    for (let i = 0; i < list.length; i++) for (const n of this.nbrs_[list[i]!]!) if (this.floors_[n]! > 0 && !seen.has(n)) { seen.add(n); list.push(n); }
    return list;
  }
  /** Move v (its whole house block when it holds a house) one level by d, or only test it when `write` is false. */
  private shift(v: number, d: number, write: boolean): boolean {
    if (this.pinned(v) || this.pier_[v] === 1) return false;
    const list = this.floors_[v]! > 0 ? this.block(v) : [v];
    for (const b of list) {
      const l = this.level_[b]! + d;
      if (this.pinned(b) || l < 1 || l > MAX_LEVEL) return false;
    }
    for (const b of list) this.level_[b]! += d;
    let ok = true;
    for (const b of list) if (!this.levelsOk(b)) { ok = false; break; }
    if (ok && write) {
      for (const b of list) {
        const l = this.level_[b]!;
        if (d > 0 && l === 2) this.raised_++;
        else if (d < 0 && l === 1) this.raised_--;
        this.mark(b);
      }
    } else for (const b of list) this.level_[b]! -= d;
    return ok;
  }
  canRaise(v: number): boolean {
    return this.shift(v, 1, false);
  }
  canLower(v: number): boolean {
    return this.shift(v, -1, false);
  }
  /** One level up (the whole house block when v holds a house). False if refused: pinned, pier, past the limits, or R1/R3 would break. */
  raise(v: number): boolean {
    return this.shift(v, 1, true);
  }
  lower(v: number): boolean {
    return this.shift(v, -1, true);
  }

  /** Player-chosen wall family of a floor, or -1 (auto). */
  paint(v: number, level: number): number {
    return this.paint_[level * this.grid.vertexCount + v]!;
  }
  setPaint(v: number, level: number, family: number): void {
    this.paint_[level * this.grid.vertexCount + v] = family;
  }

  /**
   * Land only, and never the outer boundary, so every built vertex has a full dual cell. Roads and rivers need this (roads over the shallows come with v3 #37), and the generator.
   */
  buildable(v: number): boolean {
    return !this.grid.boundary[v] && this.grid.terrain[v] === LAND && !this.tip_[v];
  }
  /** A vertex in the buildable shallows (never deep water, never the outer boundary): houses and shops stand on stilts there (v3 #35). */
  shallow(v: number): boolean {
    return !this.grid.boundary[v] && this.grid.terrain[v] === SHALLOW;
  }
  /** Can a house stack stand here: land, or the shallows. */
  private houseSite(v: number): boolean {
    return (this.buildable(v) || (this.shallow(v) && !this.road_[v] && !this.riverNear(v))) && !this.pier_[v]; // (a causeway takes no house: demolish the road first)
  }
  /** Does a quad of v hold a river vertex? Nothing is built over the water beside a river mouth (the mouth's cells draw the open sea there). */
  private riverNear(v: number): boolean {
    return this.grid.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => this.river_[this.grid.quads[q * 4 + k]!] === 1));
  }
  /** The grid-edge neighbours of v that are not land. */
  private wetNeighbours(v: number): number[] {
    const out: number[] = [], { quads, terrain } = this.grid;
    for (const q of this.grid.vertexQuads[v]!) {
      const k = [0, 1, 2, 3].find((c) => quads[q * 4 + c] === v)!;
      for (const d of [1, 3]) { const n = quads[q * 4 + (k + d) % 4]!; if (terrain[n] !== LAND && !out.includes(n)) out.push(n); }
    }
    return out;
  }
  private built(v: number): boolean {
    return this.floors_[v]! > 0 || this.road_[v] === 1 || this.pier_[v] === 1;
  }
  /**
   * The sea vertex a river at land vertex v opens into, or -1 when v cannot be a river mouth (v #38). A mouth is a land vertex with exactly one non-land edge neighbour w, every quad of v either holding w or all land
   * (a straight stretch of shore, not a neck or a corner), and nothing built on the water vertices of those quads, so the cells there draw open sea beside the river.
   */
  mouthSea(v: number): number {
    if (!this.buildable(v)) return -1;
    const wet = this.wetNeighbours(v);
    if (wet.length !== 1 || this.grid.boundary[wet[0]!]) return -1;
    const w = wet[0]!, { quads, terrain } = this.grid;
    for (const q of this.grid.vertexQuads[v]!) {
      const water = [0, 1, 2, 3].map((k) => quads[q * 4 + k]!).filter((c) => terrain[c] !== LAND);
      if (water.length && !water.includes(w)) return -1;
      if (water.some((c) => this.built(c))) return -1;
    }
    return w;
  }
  /** A river vertex that opens into the sea: no bridge over the last stretch of the mouth (the deck would face open sea). */
  private atMouth(v: number): boolean {
    return this.river_[v] === 1 && this.coastal_[v] === 1;
  }
  /** May a river be added at v: land that is not on the coast, or a river mouth. */
  riverSite(v: number): boolean {
    return this.buildable(v) && (!this.coastal_[v] || this.mouthSea(v) >= 0);
  }
  /** Is v a pier vertex? */
  hasPier(v: number): boolean {
    return this.pier_[v] === 1;
  }
  /** A wet vertex: shallows whose seabed is under the sea by a margin (the dry beach vertices of the shallows are not). Piers stand over these. */
  wet(v: number): boolean {
    return this.grid.terrain[v] === SHALLOW && !this.grid.boundary[v] && this.grid.bed[v]! < SEA_Y - PIER_WET;
  }
  /** Does a quad of v hold a wet vertex? */
  private nearWater(v: number): boolean {
    return this.grid.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => this.wet(this.grid.quads[q * 4 + k]!)));
  }
  /**
   * A pier goes on a wet vertex, or as the shore joint on the one dry vertex (a sandy beach vertex of the shallows) beside the water: never inland, so a deck never runs across grass.
   * Nothing else may stand there.
   */
  private pierSite(v: number): boolean {
    return !this.pier_[v] && this.floors_[v] === 0 && !this.road_[v] && !this.river_[v] && this.shoreSite(v) && !this.riverNear(v) && !this.bridges.some((br) => this.dockMeets(v, br.a, br.b));
  }
  /** Would a dock at v, or a stretch of its deck, meet a sky bridge from a to b? Asked by both sides when building; never by `sound()`, so older towns with such a crossing load whole. */
  dockMeets(v: number, a: number, b: number): boolean {
    const P = this.grid.positions, x = (u: number) => P[u * 2]!, y = (u: number) => P[u * 2 + 1]!;
    return segDist(x(v), y(v), x(a), y(a), x(b), y(b)) < DOCK_CLEAR
      || this.nbrs_[v]!.some((n) => (this.pier_[n] === 1 || this.isLandRoad(n)) && cross(x(a), y(a), x(b), y(b), x(v), y(v), x(n), y(n)));
  }
  /** A wet vertex, or the one dry sandy vertex beside the water (the shore joint): where a pier or a causeway may stand. */
  private shoreSite(v: number): boolean {
    return this.wet(v) || (this.shallow(v) && this.grid.bed[v]! < JOINT_BED && this.nearWater(v));
  }
  /** A causeway (v3 #37) goes where a pier could, and only where the seabed itself is high: at most ROAD_DEPTH under the sea. Nothing else may stand there. */
  private causewaySite(v: number): boolean {
    if (this.grid.islands) return false; // (#203: no stone causeways over the clouds; bridges span them)
    return !this.pier_[v] && this.floors_[v] === 0 && !this.road_[v] && !this.river_[v] && this.grid.bed[v]! >= SEA_Y - ROAD_DEPTH && this.shoreSite(v) && !this.riverNear(v);
  }
  /** Is v a road over the shallows? */
  isCauseway(v: number): boolean {
    return this.road_[v] === 1 && this.grid.terrain[v] !== LAND;
  }
  /** Is the grid edge a to b a stretch of deck? Any two adjacent piers are joined (two shore joints too, so a boardwalk can run along the beach: both stand on sand), and a pier joins a land road (the joint onto a sidewalk). */
  deckEdge(a: number, b: number): boolean {
    return (this.pier_[a] === 1 && (this.pier_[b] === 1 || this.isLandRoad(b))) || (this.pier_[b] === 1 && this.isLandRoad(a));
  }
  /** Was the content of v placed by the generator (and not edited since)? */
  isGenerated(v: number): boolean {
    return this.generated_[v] === 1;
  }
  private mark(v: number): void {
    this.generated_[v] = this.generating ? 1 : 0;
  }

  /** Height of the stack (its top floor + 1); the levels below may have gaps. */
  floors(v: number): number {
    return this.floors_[v]!;
  }
  /** Is level L of the stack at v an occupied floor (not a gap, not above the top)? */
  solid(v: number, level: number): boolean {
    return level >= 0 && level < this.floors_[v]! && ((this.gap_[v]! >> level) & 1) === 0;
  }
  /** Is level L the open stilt storey of a house over water (never filled in, removed with the last floor)? */
  stilted(v: number, level: number): boolean {
    return level === 0 && this.grid.terrain[v] !== LAND && this.isGap(v, 0);
  }
  /** Is level L an empty level under an occupied one (stilts)? */
  isGap(v: number, level: number): boolean {
    return level >= 0 && level < this.floors_[v]! && ((this.gap_[v]! >> level) & 1) === 1;
  }
  /** The occupied level nearest to `level` (a gap resolves upward to the floor it supports; above the top, the top floor). -1 if the vertex holds no floors. */
  storeyAt(v: number, level: number): number {
    const top = this.floors_[v]! - 1;
    for (let l = Math.min(Math.max(level, 0), top); l <= top; l++) if (this.solid(v, l)) return l;
    return top;
  }
  hasRoad(v: number): boolean {
    return this.road_[v] === 1;
  }
  hasRiver(v: number): boolean {
    return this.river_[v] === 1;
  }
  /** A road on a river vertex: a raised deck over the water. */
  isBridge(v: number): boolean {
    return this.road_[v] === 1 && this.river_[v] === 1;
  }
  /** Land road: a road vertex that is not a bridge. */
  isLandRoad(v: number): boolean {
    return this.road_[v] === 1 && this.river_[v] === 0;
  }
  /** Is the floor of vertex v at `level` a shop? Houses and shops mix freely in one stack and block. */
  isShopCell(v: number, level: number): boolean {
    return ((this.shop_[v]! >> level) & 1) === 1;
  }

  /** Ground-slot state of a vertex. */
  ground(v: number): number {
    if (this.grid.terrain[v] !== LAND) return this.floors_[v]! > 0 ? STILT : this.pier_[v] ? PIER : this.road_[v] ? CAUSEWAY : SEA;
    return this.floors_[v]! > 0 ? HOUSE : this.road_[v] ? (this.river_[v] ? BRIDGE : ROAD) : this.river_[v] ? RIVER : this.pier_[v] ? PIER : EMPTY;
  }

  /**
   * Corner state of vertex v for building cell level L (cell between layers L and L+1,
   * layer 0 being the ground): 2 = wall continues up, 1 = roof level (the top of the stack, or the cap of a storey with a gap above it), 0 = empty (above the stack, or higher in a gap).
   */
  corner(v: number, level: number): number {
    const h = this.floors_[v]!;
    return this.solid(v, level) ? 2 : (level === h && h > 0) || (level > 0 && this.isGap(v, level) && this.solid(v, level - 1)) ? 1 : 0;
  }

  /** Add a floor (replacing a road); `shop` makes just this new floor a shop. Returns false if not allowed. */
  addHouse(v: number, shop = false): boolean {
    if (!this.houseSite(v) || this.river_[v] || this.floors_[v]! >= this.maxFloors || !this.levelOkWith(v, this.floors_)) return false;
    if (this.floors_[v] === 0 && this.grid.terrain[v] !== LAND) {
      // Over water level 0 is an open stilt storey (a gap, like #30) and the first floor stands on it at level 1; the stilt storey counts towards the floor cap.
      if (this.maxFloors < 2) return false;
      this.floors_[v] = 2;
      this.gap_[v]! |= 1;
      if (shop) this.shop_[v]! |= 2;
      this.mark(v);
      return true;
    }
    this.road_[v] = 0;
    if (shop) this.shop_[v]! |= 1 << this.floors_[v]!;
    this.floors_[v]!++;
    this.mark(v);
    return true;
  }

  /** Rebuild a demolished storey in the middle of a stack (the stilts and deck under it go). `shop` makes just this floor a shop. Returns false if level is not a gap. */
  fillGap(v: number, level: number, shop = false): boolean {
    if (!this.isGap(v, level) || this.stilted(v, level)) return false;
    this.gap_[v]! &= ~(1 << level);
    if (shop) this.shop_[v]! |= 1 << level;
    this.mark(v);
    return true;
  }

  /** Would adding `kind` at v succeed? (The hover glow shows only for edits that can happen.) */
  canAdd(v: number, kind: 'house' | 'road' | 'river' | 'pier'): boolean {
    if (kind !== 'house' && this.tubeOnGround(v)) return false;
    if (kind === 'pier') return this.pierSite(v);
    if (kind === 'road' && !this.buildable(v)) return this.causewaySite(v);
    if (kind === 'house') return this.houseSite(v) && !this.river_[v] && this.floors_[v]! < this.maxFloors && this.levelOkWith(v, this.floors_);
    if (!this.buildable(v)) return false;
    if (kind === 'road') return this.floors_[v] === 0 && !this.road_[v] && !this.pier_[v] && !this.atMouth(v) && this.levelOkWith(v, this.road_);
    return this.floors_[v] === 0 && !this.river_[v] && this.riverSite(v) && !this.pier_[v] && this.levelOkWith(v, this.river_);
  }

  addRoad(v: number): boolean {
    if (this.tubeOnGround(v)) return false;
    if (!this.buildable(v) && this.causewaySite(v)) {
      this.road_[v] = 1;
      this.mark(v);
      return true;
    }
    if (!this.buildable(v) || this.floors_[v]! > 0 || this.road_[v] || this.pier_[v] || this.atMouth(v) || !this.levelOkWith(v, this.road_)) return false;
    this.road_[v] = 1;
    this.mark(v);
    return true;
  }

  /** Water on an empty or road vertex (a road becomes a bridge). Never under a house. */
  addRiver(v: number): boolean {
    if (this.tubeOnGround(v)) return false;
    if (!this.riverSite(v) || this.floors_[v]! > 0 || this.river_[v] || this.pier_[v] || !this.levelOkWith(v, this.river_)) return false;
    this.river_[v] = 1;
    this.mark(v);
    return true;
  }

  /**
   * Water on a whole run of vertices at once, or on none: R1 holds for the run as a whole (river-river pairs are exempt), which one-by-one `addRiver` cannot say for a run that steps down a cliff
   * (each end alone sits beside a free vertex three levels away). Same site rules as `addRiver` for every vertex.
   */
  addRivers(vs: readonly number[]): boolean {
    if (vs.some((v) => !this.riverSite(v) || this.floors_[v]! > 0 || this.river_[v] || this.pier_[v])) return false;
    for (const v of vs) this.river_[v] = 1;
    if (!vs.every((v) => this.levelsOk(v))) { for (const v of vs) this.river_[v] = 0; return false; }
    for (const v of vs) this.mark(v);
    return true;
  }

  addPier(v: number): boolean {
    if (this.tubeOnGround(v)) return false;
    if (!this.pierSite(v)) return false;
    this.pier_[v] = 1;
    this.mark(v);
    return true;
  }

  /** Remove the top floor (and any gaps it leaves on top), else the road (a bridge becomes water again), else the river. */
  removeTop(v: number): boolean {
    if (this.floors_[v]! > 0) {
      do { this.clearLevel(v, --this.floors_[v]!); this.gap_[v]! &= ~(1 << this.floors_[v]!); } while (this.floors_[v]! > 0 && this.isGap(v, this.floors_[v]! - 1));
    } else if (this.road_[v]) this.road_[v] = 0;
    else if (this.river_[v]) {
      // Without the water the vertex is plain ground: refuse when that would leave a gap of more than one level to a neighbour (R1 exempts only river-river pairs).
      this.river_[v] = 0;
      if (this.raised_ > 0 && !this.levelsOk(v)) { this.river_[v] = 1; return false; }
    }
    else if (this.pier_[v]) this.pier_[v] = 0;
    else return false;
    this.mark(v);
    return true;
  }

  /** Demolish one storey: the top one as `removeTop`, one below it leaves a gap (the floors above stay up on stilts). A level that is already a gap: no change. */
  removeAt(v: number, level: number): boolean {
    const h = this.floors_[v]!;
    if (h === 0 || level >= h - 1) return this.removeTop(v);
    if (!this.solid(v, level)) return false;
    this.gap_[v]! |= 1 << level;
    this.clearLevel(v, level);
    this.mark(v);
    return true;
  }

  // ---- sky bridges (#203): pairs of landing vertices on different islands. The rules of what may be joined are in town/bridges.ts.
  bridges: { a: number; b: number; generated: boolean }[] = [];
  /** Counts bridge edits, so the renderer and the walk graph know when to rebuild. */
  bridgeVersion = 0;
  addBridge(a: number, b: number): void { this.bridges.push({ a, b, generated: this.generating }); this.bridgeVersion++; }
  removeBridges(drop: (br: { a: number; b: number; generated: boolean }) => boolean): number {
    const n = this.bridges.length;
    this.bridges = this.bridges.filter((br) => !drop(br));
    if (n !== this.bridges.length) this.bridgeVersion++;
    return n - this.bridges.length;
  }
  /** After the land changed under a town (#203): clear every vertex whose content may no longer stand there, until everything left passes `sound()`. */
  prune(): void {
    for (let again = true; again; ) {
      again = false;
      for (let v = 0; v < this.grid.vertexCount; v++) {
        if (this.soundAt(v)) continue;
        let n = this.floors_[v]!;
        const sink = this.level_[v]! > 1 && this.pinned(v);
        const had = sink || n > 0 || this.gap_[v]! + this.shop_[v]! + this.road_[v]! + this.river_[v]! + this.pier_[v]! > 0;
        while (n > 0) this.clearLevel(v, --n);
        this.floors_[v] = 0; this.gap_[v] = 0; this.shop_[v] = 0; this.road_[v] = 0; this.river_[v] = 0; this.pier_[v] = 0;
        if (sink) { this.level_[v] = 1; this.raised_--; }
        if (had) again = true; // (nothing left to clear: what is still unsound is for `sound()` to say)
      }
    }
  }
  /** Copy every cell, paint and bridge from another occupancy of the same grid. */
  copyFrom(o: Occupancy): void {
    for (let v = 0; v < this.grid.vertexCount; v++) {
      this.setRaw(v, o.raw(v));
      for (let l = 0; l < this.maxFloors; l++) this.setPaint(v, l, o.paint(v, l));
    }
    this.bridges = o.bridges.map((b) => ({ ...b }));
    this.bridgeVersion++;
  }

  // ---- tubes (R13): level-aware walkways. Storey s of a tube is the storey of the buildings it touches (0 = ground floor); nothing about them touches the rules of roads, houses or the Bay.
  /** Bit mask of the storeys with a tube at v. */
  tubeMask(v: number): number { return this.tubes_[v]!; }
  hasTube(v: number, storey: number): boolean { return ((this.tubes_[v]! >> storey) & 1) === 1; }
  /** Does any vertex hold a tube? */
  get hasTubes(): boolean { for (let v = 0; v < this.tubes_.length; v++) if (this.tubes_[v]) return true; return false; }
  /** A ground-storey tube stands on empty ground: no road, river or pier may be added there. */
  private tubeOnGround(v: number): boolean { return (this.tubes_[v]! & 1) === 1 && this.floors_[v] === 0; }
  /** May a tube at storey `s` (below `max`) pass through v? Ground and shallows; the ground storey needs free ground, a higher one may pass over anything short and touches a building that reaches it (never a gap). */
  canAddTube(v: number, s: number, max: number): boolean {
    if (s < 0 || s >= max || s >= this.maxFloors || this.hasTube(v, s) || (!this.buildable(v) && !this.shallow(v))) return false;
    const n = this.floors_[v]!;
    if (s === 0) return n === 0 && !this.road_[v] && !this.river_[v] && !this.pier_[v];
    return !(n > s && !this.solid(v, s));
  }
  addTube(v: number, s: number, max: number): boolean {
    if (!this.canAddTube(v, s, max)) return false;
    this.tubes_[v]! |= 1 << s;
    this.tubeVersion++;
    return true;
  }
  /** Remove the highest tube at v. */
  removeTube(v: number): boolean {
    const m = this.tubes_[v]!;
    if (!m) return false;
    this.tubes_[v]! &= ~(1 << (31 - Math.clz32(m)));
    this.tubeVersion++;
    return true;
  }
  /** Every vertex with a tube, as [vertex, storey mask], by vertex. */
  tubeList(): [number, number][] {
    const out: [number, number][] = [];
    for (let v = 0; v < this.tubes_.length; v++) if (this.tubes_[v]) out.push([v, this.tubes_[v]!]);
    return out;
  }
  /** Write the tubes of v with no rules applied (island codes); check `tubesSound` afterwards. */
  setTubes(v: number, mask: number): void { this.tubes_[v] = mask; this.tubeVersion++; }
  /**
   * Is every stored tube one the editor could have left there? Only its storey and its ground are checked: the rules of `canAddTube` hold at the moment a tube is laid, and a later build
   * or demolish may break them (a house over a ground tube, a demolished storey a tube ran through). Such a town is the player's and must load.
   */
  tubesSound(max: number): boolean {
    return this.tubes_.every((m, v) => !m || (!(m >> max) && (this.buildable(v) || this.shallow(v))));
  }

  /** The stored state of v, for island codes (#80). */
  raw(v: number): RawCell {
    return { floors: this.floors_[v]!, road: this.road_[v] === 1, river: this.river_[v] === 1, pier: this.pier_[v] === 1, generated: this.generated_[v] === 1, level: this.level_[v]!, shop: this.shop_[v]!, gap: this.gap_[v]! };
  }
  /** Write the state of v with no rules applied (loading an island code): check `sound()` once every vertex is written. */
  setRaw(v: number, c: RawCell): void {
    this.raised_ += +(c.level > 1) - +(this.level_[v]! > 1);
    this.floors_[v] = c.floors; this.road_[v] = +c.road; this.river_[v] = +c.river; this.pier_[v] = +c.pier; this.generated_[v] = +c.generated; this.level_[v] = c.level; this.shop_[v] = c.shop; this.gap_[v] = c.gap;
  }
  /** Does everything stored satisfy the building rules? For state that did not come through the edit methods. */
  sound(): boolean {
    for (let v = 0; v < this.grid.vertexCount; v++) if (!this.soundAt(v)) return false;
    return true;
  }
  private soundAt(v: number): boolean {
    const n = this.floors_[v]!, road = this.road_[v] === 1, river = this.river_[v] === 1, pier = this.pier_[v] === 1, land = this.grid.terrain[v] === LAND;
    const level = this.level_[v]!, built = n > 0 || road || river || pier;
    if (n > this.maxFloors || level < 1 || level > MAX_LEVEL || (level > 1 && this.pinned(v))) return false;
    if (built && !this.buildable(v) && !this.shallow(v)) return false;
    const gap = this.gap_[v]!, solid = n ? ((1 << n) - 1) & ~gap : 0;
    if ((gap & ~(n ? (1 << (n - 1)) - 1 : 0)) !== 0 || (this.shop_[v]! & ~solid) !== 0) return false;
    if (n > 0 && (road || river || pier || (!land && (n < 2 || (gap & 1) === 0 || this.riverNear(v))))) return false;
    if (pier && (road || river || !this.shoreSite(v) || this.riverNear(v))) return false;
    if (river && !this.riverSite(v)) return false;
    if (road && !land && (this.grid.islands || this.grid.bed[v]! < SEA_Y - ROAD_DEPTH || !this.shoreSite(v) || this.riverNear(v))) return false;
    return this.levelsOk(v);
  }

  private clearLevel(v: number, level: number): void {
    this.shop_[v]! &= ~(1 << level);
    this.paint_[level * this.grid.vertexCount + v] = -1;
  }
}

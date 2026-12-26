import { BackSide, BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, NearestFilter, RedFormat, Mesh, MeshLambertMaterial, Vector2, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import { SEA, type Occupancy } from '../grid/occupancy';
import type { Template } from '../modules/kit';
import { mouthCorner } from '../modules/layout';
import { SLOT, stoneFamily } from '../modules/kit';
import { pickGround } from '../modules/select';
import { hash } from '../grid/rng';
import { LAND, vertexNeighbors } from '../grid/grid';
import { makeGroundAt } from '../grid/terrain';
import { deriveBuildings, type Building } from '../town/buildings';
import { assignTrades } from '../town/trades';
import { CHUNK_SIZE, FLOOR_HEIGHT, TIERS, TIER_MODE } from '../config';
import { theme, themed } from '../theme';
import { MAT } from '../theme/surfaces';
import { smoothNormals } from './surface';
import { assignTiers, NearMesh, QATTRS, vertsOf, type QGeo } from './tiers';
import { upRuns } from './shadowlod';
import { assignColours, parcelColours, type BuildingInfo, type Colours } from '../town/palette';
import { districtOf, shingleOfDistrict } from '../town/district';
import { angularRing, makeRoofs, type Roofs } from '../town/roofs';
import { appendRoof, cellBid, cellWarp, newGeo, place, type Geo, type PlaceCtx } from './town/place';
import { shellOn, buildRoof, roofCeiling, TILE_W } from '../theme/bay/kit/roof2';
import type { RoofCellInfo } from '../modules/shell/roofinfo';
import { OCC_WIDTH, patchTownMaterial } from './town/shader';
import { capDepthMaterial } from './season';
import { cellSpec, codes, groundSpec, postSpecs, states, stiltSpecs, type TownCtx } from './town/specs';

/** The Bay's roofs: steeper, and a flat deck only on this share of the lower parts that lean on a taller wall. */
const BAY_ROOFS = { deckShare: 0.3, rise: 1.25 };
/** The Bay: a large merged block takes several roof and wall colours, one per parcel (town/palette.ts). (By id, as other worlds spread the Bay's build rules.) */
const parcels = () => theme().id === 'bay';
/** A chunk of quads: `lod` is its far copy (ground and tier 2, merged from the per-quad parts); `merge` marks it for re-merging. */
interface Chunk { quads: number[]; lod: Mesh | null; merge?: boolean; /** The far copy draws its small parts (all of it) now; see `updateDetail`. */ full?: boolean; /** Beyond the closest look: its small parts cast no shadow. */ coarse?: boolean }
interface Anim { mesh: Mesh; t0: number; dur: number; add: boolean; cells: number[] }

const baked = () => theme().palette.baked;

/** Linear RGB of each trade's awning in the theme. */
const awnings = themed((t) => t.trades.trades.map((d) => new Color(d.awning).toArray() as [number, number, number]));

const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

/**
 * Renders the town: for every quad, a ground slot plus one building slot per level, each
 * resolved from its 4 corner states and deformed onto the quad. All cells of a chunk are
 * merged into one mesh; only chunks touched by an edit are rebuilt. The cells an edit
 * changes animate as a small separate mesh (pop-in / pop-out) and merge back afterwards.
 */
/** Lambert everywhere; Red Dust's metal shells get a soft specular sheen (Phong with a dim specular colour). */

export class Town {
  readonly group = new Group();
  private readonly chunks: Chunk[] = [];
  private readonly chunkOf: number[];
  private readonly slots: number;
  private readonly excluded = new Set<number>();
  private readonly anims: Anim[] = [];
  private readonly cache = new Map<string, Template>();
  /** The town as the cell specs (render/town/specs.ts) see it (tests call the specs with it). */
  readonly ctx: TownCtx;
  /** The town as `place` (render/town/place.ts) sees it. */
  private readonly pctx: PlaceCtx;
  /** Colours per building (anchor = lowest vertex id) and a per-vertex signature of them, to rebuild exactly the cells whose colours changed. */
  private colours = new Map<number, Colours>();
  /** Seed of the shops' trades (the world's map seed, set by createWorld); trade per shop unit id (R6 #70). */
  tradeSeed = 0;
  private trades = new Map<number, number>();
  private colourSig = new Int32Array(0);
  /** Per vertex: 0 plain, 1 stone tower, 2 castle keep (a theme with `build.tall`; see `refreshTall`). */
  private tallAt = new Uint8Array(0);
  private readonly vertexNeighbors: number[][];
  /** Neighbours of each vertex in angular order (used to pick a gable axis). */
  private readonly ring: number[][];
  private readonly roofs_: Roofs;
  private camera = { x: 0, y: 0, z: 0 };
  /** Connected building (lowest vertex id) per vertex, or -1. */
  private comp: Int32Array;
  /** Derived buildings; `version` counts rebuilds so the data layer knows when to refresh its graphs. */
  buildings: Building[] = [];
  version = 0;
  /** Shop flag and unit id per cell (level * V + vertex), to know which cells to rebuild when an edit changes them. */
  private shopCell = new Uint8Array(0);
  private unit: Int32Array = new Int32Array(0);
  /** The roof vents of the town (a chimney, or a smoke louvre in a world with `look.rustic`), for smoke: quad, vertex, mode (0 slope, 1 party wall, 2 shoulder) and the roof level; a cone finial is not a vent. Identity of `chimneyMap` changes when they do. */
  get chimneyMap(): ReadonlyMap<number, number> { return this.chimneys; }
  get slotCount(): number { return this.slots; }

  /** Cell (quad * slots + slot) -> vertex carrying the building's one chimney / edge (owner * V + other) holding its one door. */
  private chimneys = new Map<number, number>();
  /** Cell (quad * slots + slot) -> vertex whose apex carries the building's cupola (archetype D). */
  private cupolas = new Map<number, number>();
  /** Per vertex, the roof plan fields that shape its cells; a change (a block grew, an archetype flipped) rebuilds the cells of the vertex. */
  private roofSigs = new Map<number, string>();
  private doors = new Map<number, number[]>();
  /** Same for garage doors, only for homes in `garageHomes` (households that own a car). */
  private garages = new Map<number, number>();
  private garageHomes = new Set<number>();
  /** Lambert in both looks: MeshStandardMaterial (roughness 0.85) cost 0.7 ms more per frame at the street camera (docs/engine-notes.md) for no visible gain on matte vertex-coloured plaster. */
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly glow = { uHome: { value: 0 }, uShop: { value: 0 }, uGlow: { value: new Color(theme().palette.lamp).multiplyScalar(1.5) }, uOcc: { value: null as unknown as DataTexture }, uOccN: { value: new Vector2(1, 1) }, uTier: { value: null as unknown as DataTexture }, uTierN: { value: 1 }, uTime: { value: 0 }, uWater: { value: new Color(theme().palette.water) }, uGround: { value: new Color(1, 1, 1) } };
  private readonly occTex: DataTexture;

  // ---- Distance tiers (see tiers.ts) ----
  /** Per quad column: tier shown, tier wanted (by distance), building cells (0 = ground only), and the bits of the near geometries that went stale (still shown until rebuilt). */
  private qTier = new Uint8Array(0);
  private qWant: Uint8Array = new Uint8Array(0);
  private qCells = new Uint8Array(0);
  private qStale = new Uint8Array(0);
  /** Quad centre (world x, z) and half height of its tallest column. */
  private qPos = new Float32Array(0);
  private qHalf = new Float32Array(0);
  /** Ground height anywhere (grid space), for the cell placement. */
  private readonly groundAt: (x: number, y: number) => number;
  private qDirty = new Set<number>();
  /** Land vertices with a non-land vertex in one of their quads: where a road can end at the coast (v3 #38). */
  private coastLand: number[] = [];
  /** Sea vertex -> the dead-end land road vertex whose quay head it carries (the ground cells there are drawn as a causeway end, see `refreshEnds`). */
  private quayOf = new Map<number, number>();
  /** Dead-end land road vertices at the coast with a turning head. */
  private headAt = new Set<number>();
  /** Quads of an edit: their mid build is made in the frame after the click, whatever the budget. */
  private syncQ = new Set<number>();
  private qGround: (QGeo | undefined)[] = [];
  /** Building geometry per tier and quad: tier 2 always, tiers 0 and 1 while the column is near. */
  private qGeo: (QGeo | undefined)[][] = [[], [], []];
  private near!: [NearMesh, NearMesh];
  private tierData: Uint8Array<ArrayBuffer> = new Uint8Array(0);
  private tierTex!: DataTexture;
  private pinned: number | null = null;
  private assignCam = { x: 1e9, y: 0, z: 0 };
  private assignDirty = true;
  private nearDirty = false;
  private nearAge = 0;
  /** Idle build budget per frame in ms (tier 1 and 0 geometry of quads that moved into a ring). */
  budgetMs = TIERS.budgetMs;


  constructor(private readonly grid: Grid, private readonly occ: Occupancy, scene: Scene) {
    scene.add(this.group);
    this.groundAt = makeGroundAt(grid, occ);
    const ground = scene.userData.groundColor as Color | undefined; // (the scene's ground material colour: its night tint, shared by reference)
    if (ground) this.glow.uGround.value = ground;
    // (2D: one row would be 17k texels on the big island, over the GPU's 16k limit, and no home window ever lit)
    const occRows = Math.ceil((grid.vertexCount * occ.maxFloors) / OCC_WIDTH);
    this.occTex = new DataTexture(new Uint8Array(OCC_WIDTH * occRows).fill(255), OCC_WIDTH, occRows, RedFormat);
    this.occTex.unpackAlignment = 1;
    this.occTex.minFilter = this.occTex.magFilter = NearestFilter;
    this.occTex.needsUpdate = true;
    this.glow.uOcc.value = this.occTex;
    this.glow.uOccN.value.set(OCC_WIDTH, occRows);
    patchTownMaterial(this.material, this.glow, null);
    this.slots = occ.maxFloors + 2; // ground slot + levels 0..maxFloors (top level is the roof)
    const byKey = new Map<string, Chunk>();
    this.chunkOf = new Array<number>(grid.quadCount);
    for (let q = 0; q < grid.quadCount; q++) {
      let cx = 0, cy = 0;
      for (let k = 0; k < 4; k++) {
        cx += grid.positions[grid.quads[q * 4 + k]! * 2]! / 4;
        cy += grid.positions[grid.quads[q * 4 + k]! * 2 + 1]! / 4;
      }
      const key = `${Math.floor(cx / CHUNK_SIZE)},${Math.floor(cy / CHUNK_SIZE)}`;
      let c = byKey.get(key);
      if (!c) {
        c = { quads: [], lod: null };
        byKey.set(key, c);
        this.chunks.push(c);
      }
      c.quads.push(q);
    }
    // Slivers at the grid's rim would cost two draw calls apiece (far copy and its shadow) for a few quads: they join the nearest full chunk.
    const full = Math.max(...this.chunks.map((c) => c.quads.length)) / 2;
    const centre = (c: Chunk) => [0, 1].map((a) => c.quads.reduce((sum, q) => sum + [0, 1, 2, 3].reduce((t, k) => t + grid.positions[grid.quads[q * 4 + k]! * 2 + a]!, 0) / 4, 0) / c.quads.length);
    const big = this.chunks.filter((c) => c.quads.length >= full).map((c) => ({ c, at: centre(c) }));
    for (const c of this.chunks.filter((c) => c.quads.length < full)) {
      const [x, y] = centre(c), d = (at: number[]) => Math.hypot(at[0]! - x!, at[1]! - y!);
      big.reduce((a, b) => (d(b.at) < d(a.at) ? b : a)).c.quads.push(...c.quads);
      this.chunks.splice(this.chunks.indexOf(c), 1);
    }
    this.chunks.forEach((c, i) => { for (const q of c.quads) this.chunkOf[q] = i; });
    this.colourSig = new Int32Array(grid.vertexCount);
    this.tallAt = new Uint8Array(grid.vertexCount);
    this.vertexNeighbors = vertexNeighbors(grid);
    this.ring = angularRing(grid.positions, this.vertexNeighbors);
    this.roofs_ = makeRoofs(this.ring, (v) => occ.floors(v), undefined, (v) => occ.hasRoad(v), theme().build.tall?.coneFloors ?? theme().build.tall?.towerFloors, theme().build.terraces === false, theme().id === 'bay' ? BAY_ROOFS : { bowed: theme().build.bowed, straight: theme().id === 'hearthmoor' });
    this.shopCell = new Uint8Array(grid.vertexCount * occ.maxFloors);
    this.unit = new Int32Array(grid.vertexCount * occ.maxFloors).fill(-1);
    this.comp = new Int32Array(grid.vertexCount).fill(-1);
    this.initTiers();
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && grid.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== LAND))) this.coastLand.push(v);
    // The scene cuts the plinth out under every quad with a water vertex and the terrain mesh (render/sea.ts) is the meadow there; the town reports those holes from its first build, not only after an edit nearby.
    for (let q = 0; q < grid.quadCount; q++) if ([0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== LAND)) this.qDirty.add(q);
    const t = this;
    this.pctx = {
      grid, occ, slots: this.slots, cache: this.cache, groundAt: this.groundAt, wallColour: (v, l) => this.wallColour(v, l), stoneRgb: (v) => this.stoneRgb(v), roofRgb: (v) => this.roofRgb(v), shingleAt: (v) => this.shingleAt(v), awningRgb: (v) => this.awningRgb(v),
      get unit() { return t.unit; },
    };
    this.ctx = {
      grid, occ, slots: this.slots, vertexNeighbors: this.vertexNeighbors, roofs: this.roofs_, shingleAt: (v) => this.shingleAt(v),
      get garages() { return t.garages; }, get doors() { return t.doors; }, get chimneys() { return t.chimneys; }, get cupolas() { return t.cupolas; }, get shopCell() { return t.shopCell; }, get unit() { return t.unit; }, tradeOf: (u) => this.trades.get(u),
      get tallAt() { return t.tallAt; }, get comp() { return t.comp; }, get headAt() { return t.headAt; }, get quayOf() { return t.quayOf; },
    };
  }

  /**
   * Stone towers and castle keeps (`theme().build.tall`, Hearthmoor): a vertex of `towerFloors` or more storeys is a tower; a connected cluster of `keepCells` or more vertices of `keepFloors` or more storeys
   * is a keep. The cells of a vertex whose class changed are rebuilt.
   */
  private refreshTall(blocks: Map<number, number[]>): void {
    const tl = theme().build.tall;
    if (!tl) return;
    const { grid, occ } = this, next = new Uint8Array(grid.vertexCount);
    for (const vs of blocks.values()) {
      const tall = new Set(vs.filter((v) => occ.floors(v) >= tl.keepFloors)), seen = new Set<number>();
      for (const v0 of tall) {
        if (seen.has(v0)) continue;
        const cluster = [v0];
        seen.add(v0);
        for (let i = 0; i < cluster.length; i++) for (const n of this.vertexNeighbors[cluster[i]!]!) if (tall.has(n) && !seen.has(n)) { seen.add(n); cluster.push(n); }
        if (cluster.length >= tl.keepCells) for (const v of cluster) next[v] = 2;
      }
      for (const v of vs) if (next[v] === 0 && occ.floors(v) >= tl.towerFloors) next[v] = this.vertexNeighbors[v]!.every((n) => !occ.floors(n)) ? 3 : 1;
    }
    for (let v = 0; v < next.length; v++) if (next[v] !== this.tallAt[v]) for (const q of grid.vertexQuads[v]!) this.markDirty(q);
    this.tallAt = next;
  }

  /** Roof plan (kinds, terraces) for tests and the browser scripts. */
  get roofPlan(): Roofs {
    return this.roofs_;
  }

  /** Water tint (follows the time of day like the sea). */
  setWater(c: Color): void {
    this.glow.uWater.value.copy(c);
  }

  /** Called per quad when a chunk is rebuilt: true while the quad's ground cell holds water, so the scene can cut the plinth out under it. */
  onHole: ((q: number, on: boolean) => void) | null = null;
  /**
   * Called with the ground cell of every quad that is rebuilt: `mask` has bit k set for the corners whose quadrant holds river water (the shore plane is cut out there), `edges` the river mouths in the quad
   * (river vertex, sea vertex): the sea opens a channel for each (render/sea.ts). Both are empty for a quad with no river beside the sea.
   */
  onMouth: ((q: number, mask: number, edges: [number, number][]) => void) | null = null;
  /** River water corners and mouth edges of quad q (see `onMouth`). */
  mouthInfo(q: number): { mask: number; edges: [number, number][] } {
    const { quads, terrain } = this.grid, { occ } = this, v = [0, 1, 2, 3].map((k) => quads[q * 4 + k]!), edges: [number, number][] = [];
    let mask = 0;
    if (v.some((x) => occ.hasRiver(x)) && v.some((x) => terrain[x] !== LAND)) {
      const st = states(this.ctx, q, 0);
      for (let k = 0; k < 4; k++) {
        const a = v[(k + 1) % 4]!, b = v[(k + 3) % 4]!;
        if (mouthCorner(st, k)) { /* a mouth cell is plain land: the shore plane draws it and the channel carves it */ } else if (occ.hasRiver(v[k]!) || (occ.hasRiver(a) && occ.hasRiver(b) && occ.ground(v[k]!) !== SEA)) mask |= 1 << k;
        if (occ.hasRiver(v[k]!)) for (const n of [a, b]) if (occ.ground(n) === SEA) edges.push([v[k]!, n]);
      }
    }
    return { mask, edges };
  }

  /** Window light levels 0..1 for homes and workplaces (each window switches on at its own level). */
  setNight(home: number, shop: number): void {
    this.glow.uHome.value = home;
    this.glow.uShop.value = shop;
  }

  /** Per building id, 1 if its windows may light at night (see Pedestrians.occupied). */
  setHomeOccupied(flags: Uint8Array): void {
    (this.occTex.image.data as Uint8Array).set(flags.subarray(0, this.grid.vertexCount * this.occ.maxFloors).map((f) => f * 255));
    this.occTex.needsUpdate = true;
  }

  private markDirty(q: number): void {
    this.qDirty.add(q);
    this.roofDirty.add(q);
  }

  // ---- Kit v2 roofs (docs/visual-guide.md M1): one roof per building, drawn with the geometry of its anchor quad column (the lowest quad id of the roof).
  private roofDirty = new Set<number>();
  private roofCells = new Map<number, RoofCellInfo>();
  private roofIdx: { groups: { anchor: number; cells: RoofCellInfo[] }[]; byAnchor: Map<number, number[]>; ofQuad: Map<number, number[]> } | null = null;

  private anchorsOf(q: number, out: Set<number>): void {
    const idx = this.roofIdx; if (!idx) return;
    for (const gi of idx.ofQuad.get(q) ?? []) out.add(idx.groups[gi]!.anchor);
  }

  /** Re-read the roof plan of the dirty quads (all of them the first time), regroup the roofs by connectivity and dirty the anchors of every roof the edit touched (before and after). */
  private refreshRoofs(): void {
    const { grid, slots } = this, V = grid.vertexCount, hit = new Set<number>();
    const all = this.roofIdx === null, qs = all ? Array.from({ length: grid.quadCount }, (_, i) => i) : [...this.roofDirty];
    for (const q of qs) { this.anchorsOf(q, hit); for (let s = 1; s < slots; s++) { const sp = cellSpec(this.ctx, q, s, 0); if (sp?.roof) this.roofCells.set(q * slots + s, sp.roof); else this.roofCells.delete(q * slots + s); } }
    // regroup: union the roof corners of a cell that touch along a border, and every corner standing on the same vertex
    const parent = new Map<number, number>(), find = (a: number): number => { let r = a; while ((parent.get(r) ?? r) !== r) r = parent.get(r)!; parent.set(a, r); return r; }, uni = (a: number, b: number) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
    for (const c of this.roofCells.values()) {
      const act = [0, 1, 2, 3].filter((k) => c.canon[k] === 1 && !((c.terr >> k) & 1));
      for (const k of act) { parent.has(c.slot * V + c.vid[k]!) || parent.set(c.slot * V + c.vid[k]!, c.slot * V + c.vid[k]!); if (act.includes((k + 1) % 4)) uni(c.slot * V + c.vid[k]!, c.slot * V + c.vid[(k + 1) % 4]!); }
    }
    const groups: { anchor: number; cells: RoofCellInfo[] }[] = [], byRoot = new Map<number, Map<number, RoofCellInfo>>(), rootOf = new Map<number, number>();
    for (const c of this.roofCells.values()) {
      const roots = new Map<number, number>();
      for (const k of [0, 1, 2, 3]) if (c.canon[k] === 1 && !((c.terr >> k) & 1)) { const r = find(c.slot * V + c.vid[k]!); roots.set(r, (roots.get(r) ?? 0) | (1 << k)); }
      for (const [r, use] of roots) { const m = byRoot.get(r) ?? byRoot.set(r, new Map()).get(r)!; m.set(c.q * slots + c.slot, { ...c, use }); }
    }
    void rootOf;
    const byAnchor = new Map<number, number[]>(), ofQuad = new Map<number, number[]>();
    for (const m of byRoot.values()) {
      const cells = [...m.values()].sort((a, b) => a.q - b.q || a.slot - b.slot), gi = groups.length, anchor = cells[0]!.q;
      groups.push({ anchor, cells });
      (byAnchor.get(anchor) ?? byAnchor.set(anchor, []).get(anchor)!).push(gi);
      for (const c of cells) (ofQuad.get(c.q) ?? ofQuad.set(c.q, []).get(c.q)!).push(gi);
    }
    this.roofIdx = { groups, byAnchor, ofQuad };
    for (const q of qs) this.anchorsOf(q, hit);
    for (const a of hit) this.qDirty.add(a);
    this.roofDirty.clear();
  }

  /** The geometry of one roof group (kit v2): the cells `take` picks, by default those that are not animating. */
  private appendRoofGroup(gi: number, g: Geo, tier: number, take = (k: number) => !this.excluded.has(k)): boolean {
    const grp = this.roofIdx?.groups[gi]; if (!grp) return false;
    const cells = grp.cells.filter((c) => take(c.q * this.slots + c.slot));
    if (!cells.length) return false;
    const warps = cells.map((c) => cellWarp(this.pctx, c.q, c.slot, c.vid)), c0 = cells[0]!, k0 = [0, 1, 2, 3].find((k) => ((c0.use ?? 15) >> k) & 1 && c0.canon[k] === 1)!;
    const v0 = c0.vid[k0]!, mat = theme().surfaces.roof[this.tallAt[v0] ? 1 : this.shingleAt(v0)] ?? 'scallop'; // (stone towers and keeps are slated, as their cell templates are)
    const norse = theme().build.bowed ? { great: this.occ.floors(v0) > 1 } : undefined; // (bowed halls: snow, turf tufts and crossed gable boards; dragon heads on the great halls)
    const colour = this.groupRoofRgb(grp.cells);
    appendRoof(g, buildRoof(cells, warps, tier, TILE_W[mat] ?? 0.16, { thatch: mat === 'thatch', turf: mat === 'turf', norse }), () => colour, cellBid(this.pctx, c0.slot, c0.vid), MAT[mat]);
    return true;
  }

  /** One colour per roof: the one most of its corners take (a block's parcels have their own, and a slope changed colour half way along). Over all cells, so an animating cell does not repaint it. */
  private groupRoofRgb(cells: readonly RoofCellInfo[]): [number, number, number] {
    const n = new Map<[number, number, number], number>();
    for (const c of cells) for (let k = 0; k < 4; k++) if (((c.use ?? 15) >> k) & 1 && c.canon[k] === 1 && !((c.terr >> k) & 1)) { const rgb = this.roofRgb(c.vid[k]!); n.set(rgb, (n.get(rgb) ?? 0) + 1); }
    return [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  }

  /** The roofs over the cells `keys`, for the mesh that pops them in or out (a roof belongs to its building, not to a cell, so `appendCell` has none). */
  private appendRoofsOf(keys: number[], g: Geo, tier: number): void {
    if (!shellOn() || !this.roofIdx) return;
    const want = new Set(keys), groups = new Set(keys.flatMap((k) => this.roofIdx!.ofQuad.get(Math.floor(k / this.slots)) ?? []));
    for (const gi of groups) this.appendRoofGroup(gi, g, tier, (k) => want.has(k));
  }

  /** Mesh checker: the roof groups that have a cell in `quads`, as ids for `appendRoofGroup`. */
  roofGroupsOf(quads: number[]): number[] {
    if (!this.roofIdx) this.refreshRoofs();
    return [...new Set(quads.flatMap((q) => this.roofIdx!.ofQuad.get(q) ?? []))];
  }

  /**
   * Road ends at the coast (v3 #38): a land road that stops at the shore (a dead end, or a lone road vertex, beside no pier) gets an end piece, chosen by the vertex hash: a turning head (a paved roundel in the
   * end of the road), or, when the sea vertex ahead of it could carry a causeway, a short stone quay head: that sea vertex is drawn as the rounded end of a causeway (the existing road, kerb, embankment and foam of #37)
   * though occupancy holds nothing there (nothing walks or drives out on it; a pier, a house or a real causeway on that vertex replaces it). Marks the quads of whatever changed dirty.
   */
  private refreshEnds(): void {
    const { occ, grid } = this, P = grid.positions, quay = new Map<number, number>(), head = new Set<number>();
    for (const v of this.coastLand) {
      if (!occ.isLandRoad(v)) continue;
      const nb = this.vertexNeighbors[v]!, roads = nb.filter((n) => occ.hasRoad(n));
      if (roads.length > 1 || nb.some((n) => occ.hasPier(n))) continue;
      const ux = roads.length ? P[v * 2]! - P[roads[0]! * 2]! : 0, uy = roads.length ? P[v * 2 + 1]! - P[roads[0]! * 2 + 1]! : 0, ul = Math.hypot(ux, uy) || 1;
      let w = -1, best = roads.length ? 0.5 : -2;
      for (const n of nb) {
        if (grid.terrain[n] === LAND || quay.has(n) || !occ.canAdd(n, 'road') || this.vertexNeighbors[n]!.some((m) => m !== v && (occ.hasPier(m) || occ.hasRoad(m) || (grid.terrain[m] !== LAND && occ.ground(m) !== SEA)))) continue;
        const dx = P[n * 2]! - P[v * 2]!, dy = P[n * 2 + 1]! - P[v * 2 + 1]!, d = (dx * ux + dy * uy) / (ul * (Math.hypot(dx, dy) || 1));
        if (d > best) { best = d; w = n; }
      }
      if (w >= 0 && !grid.islands && hash(v, 83) % 2 === 0) quay.set(w, v); else head.add(v); // (#203: no stone quay head sticking out into the clouds)
    }
    const dirty = (v: number) => { for (const q of grid.vertexQuads[v]!) this.markDirty(q); };
    for (const [w, v] of quay) if (this.quayOf.get(w) !== v) { dirty(w); dirty(v); }
    for (const [w, v] of this.quayOf) if (quay.get(w) !== v) { dirty(w); dirty(v); }
    for (const v of head) if (!this.headAt.has(v)) dirty(v);
    for (const v of this.headAt) if (!head.has(v)) dirty(v);
    this.quayOf = quay; this.headAt = head;
  }

  /** The end pieces of the roads at the coast (tests and the browser scripts): [sea vertex, road vertex] of every quay head, and the road vertices with a turning head. */
  endPieces(): { quay: [number, number][]; head: number[] } {
    return { quay: [...this.quayOf], head: [...this.headAt] };
  }

  /**
   * Recompute buildings and, per building, its one chimney (the roof corner with the lowest hash).
   * Cells whose building colour, workplace look, chimney or door changed are marked dirty.
   */
  private refreshBuildings(): void {
    const { grid, occ } = this;
    const V = grid.vertexCount;
    this.refreshEnds();
    this.roofs_.reset();
    const { buildings, id: comp, unit } = deriveBuildings(grid, occ, this.vertexNeighbors);
    // Trades (R6 #70): a shop's awning takes its trade's colour, so the cells of a shop whose trade changed are rebuilt.
    assignTrades(grid, occ, this.vertexNeighbors, buildings, this.tradeSeed, this.signs);
    const trades = new Map<number, number>();
    for (const b of buildings) if (b.kind === 'workplace') { trades.set(b.id, b.trade!); if (this.trades.get(b.id) !== b.trade) for (const v of b.vertices) for (const q of grid.vertexQuads[v]!) this.markDirty(q); }
    this.trades = trades;
    // Roofs, chimneys and colour stay per connected block of vertices; kind and doors are per unit (see town/buildings.ts).
    const blocks = new Map<number, number[]>();
    for (let v = 0; v < V; v++) if (comp[v]! >= 0) (blocks.get(comp[v]!) ?? blocks.set(comp[v]!, []).get(comp[v]!)!).push(v);
    // Colours: per block, district-biased and different from neighbouring blocks (town/palette.ts).
    const P = grid.positions, infos: BuildingInfo[] = [], near = new Map<number, number[]>();
    for (const [anchor, vs] of blocks) {
      infos.push({ anchor, district: districtOf(P[anchor * 2]!, P[anchor * 2 + 1]!), tower: vs.some((v) => this.roofs_.roof(v).kind === 'cone'), floors: Math.max(...vs.map((v) => occ.floors(v))) });
      const around = new Set<number>();
      for (const v of vs) for (const n of this.vertexNeighbors[v]!) { if (comp[n]! >= 0) around.add(comp[n]!); for (const m of this.vertexNeighbors[n]!) if (comp[m]! >= 0) around.add(comp[m]!); }
      around.delete(anchor);
      near.set(anchor, [...around]);
    }
    this.colours = assignColours(infos, (a) => near.get(a) ?? []);
    this.refreshTall(blocks);
    for (let v = 0; v < V; v++) {
      const c = comp[v]! >= 0 ? this.coloursOf(comp[v]!, v) : undefined, sig = c ? (c.wall + 1) | ((c.upper + 1) << 4) | (c.roof << 8) | (1 << 16) | (this.stoneFamilyOf(comp[v]!) << 17) : 0;
      if (sig !== this.colourSig[v]) { this.colourSig[v] = sig; for (const q of grid.vertexQuads[v]!) this.markDirty(q); }
    }
    const shopCell = new Uint8Array(V * occ.maxFloors);
    for (let l = 0; l < occ.maxFloors; l++) for (let v = 0; v < V; v++) if (occ.solid(v, l) && occ.isShopCell(v, l)) shopCell[l * V + v] = 1;
    const chimneys = new Map<number, number>(), doors = new Map<number, number[]>(), cupolas = new Map<number, number>();
    const slots = this.slots;
    for (const bv of blocks.values()) {
      // Chimney (value: vertex * 4 + mode, mode 0 slope, 1 party wall, 2 shoulder, 3 finial of a tower cone): special roofs place their own; otherwise the roof corner with the lowest hash.
      let special = false, gabled = false;
      const put = (v: number, q: number, mode: number) => { chimneys.set(q * slots + occ.floors(v) + 1, v * 4 + mode); special = true; };
      for (const v of bv) {
        if (this.roofs_.terrace(v)) continue;
        const r = this.roofs_.roof(v), vq = grid.vertexQuads[v]!;
        for (const w of r.party) { const q = vq.find((x) => [0, 1, 2, 3].some((i) => grid.quads[x * 4 + i] === w)); if (q !== undefined) put(v, q, 1); }
        if (r.kind === 'cone') put(v, vq[0]!, 3);
        else if (r.ends.length && (r.shoulder || hash(v, 97) % 100 < theme().build.chimney.gable * 100)) {
          let best = Infinity, bq = -1;
          for (const q of vq) {
            const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
            if (!r.ends.includes(grid.quads[q * 4 + (k + 1) % 4]!) && !r.ends.includes(grid.quads[q * 4 + (k + 3) % 4]!)) continue;
            const score = hash(q * 8 + k, 98);
            if (score < best) { best = score; bq = q; }
          }
          if (bq >= 0) put(v, bq, 2);
        } else if (r.ends.length) gabled = true;
      }
      let bestC = Infinity, cellC = -1, vertC = -1;
      // Hip-only buildings get a slope chimney now and then; a gabled building that did not roll a gable-end chimney gets none.
      if (!special && !gabled && hash(bv[0]!, 98) % 100 < theme().build.chimney.hip * 100) for (const v of bv) {
        const roofSlot = occ.floors(v) + 1;
        for (const q of grid.vertexQuads[v]!) {
          const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
          const st = states(this.ctx, q, roofSlot);
          if (st[k] === 1 && (st[(k + 1) % 4] === 0 || st[(k + 3) % 4] === 0) && !this.roofs_.terrace(v)) {
            const score = hash(q * 8 + k, 99);
            if (score < bestC) { bestC = score; cellC = q * this.slots + roofSlot; vertC = v; }
          }
        }
      }
      if (cellC >= 0) chimneys.set(cellC, vertC * 4);
    }
    for (const bv of blocks.values()) for (const v of bv) if (!this.roofs_.terrace(v) && this.roofs_.roof(v).cupola) cupolas.set(grid.vertexQuads[v]![0]! * slots + occ.floors(v) + 1, v);
    const sigs = new Map<number, string>();
    for (const bv of blocks.values()) for (const v of bv) { const r = this.roofs_.roof(v); sigs.set(v, `${this.roofs_.terrace(v) ? 't' : r.kind}${r.rise}${r.arch}${+r.prof}${+r.half}${r.wide}${+r.cupola}${+r.porch}${+r.bell}${+r.shoulder}${r.ends}|${r.valleys}`); }
    for (const [v, sg] of sigs) if (this.roofSigs.get(v) !== sg) for (const q of grid.vertexQuads[v]!) this.markDirty(q);
    for (const v of this.roofSigs.keys()) if (!sigs.has(v)) for (const q of grid.vertexQuads[v]!) this.markDirty(q);
    this.roofSigs = sigs;
    for (const b of buildings) if (b.door) { const k = b.door.q * this.slots + 1 + (b.door.level ?? 0); (doors.get(k) ?? doors.set(k, []).get(k)!).push(b.door.v * V + b.door.n); } // (a cell draws every door chosen in it, two buildings can have theirs in one quad)
    const diff = (a: Map<number, number | number[]>, b: Map<number, number | number[]>) => {
      for (const [key, val] of a) if (String(b.get(key)) !== String(val)) this.markDirty(Math.floor(key / this.slots));
    };
    diff(chimneys, this.chimneys); diff(this.chimneys, chimneys);
    diff(cupolas, this.cupolas); diff(this.cupolas, cupolas);
    diff(doors, this.doors); diff(this.doors, doors);
    this.buildings = buildings;
    const garages = this.garageMap();
    diff(garages, this.garages); diff(this.garages, garages);
    this.garages = garages;
    for (let c = 0; c < unit.length; c++) if (unit[c] !== this.unit[c] || shopCell[c] !== this.shopCell[c] || comp[c % V] !== this.comp[c % V]) for (const q of grid.vertexQuads[c % V]!) this.markDirty(q);
    for (let v = 0; v < V; v++) if (comp[v] !== this.comp[v]) for (const q of grid.vertexQuads[v]!) this.markDirty(q);
    this.comp = comp;
    this.unit = unit;
    this.shopCell = shopCell;
    this.buildings = buildings;
    this.chimneys = chimneys;
    this.cupolas = cupolas;
    this.doors = doors;
    this.version++;
  }

  private garageMap(): Map<number, number> {
    const V = this.grid.vertexCount, out = new Map<number, number>();
    for (const b of this.buildings) if (b.garage && this.garageHomes.has(b.id)) out.set(b.garage.q * this.slots + 1, b.garage.v * V + b.garage.n);
    return out;
  }

  /** Building ids whose household owns a car: they show a garage door (and a dropped curb in front of it). */
  setGarages(homes: Set<number>): void {
    if (homes.size === this.garageHomes.size && [...homes].every((h) => this.garageHomes.has(h))) return;
    this.garageHomes = homes;
    const next = this.garageMap();
    for (const [key, val] of next) if (this.garages.get(key) !== val) this.markDirty(Math.floor(key / this.slots));
    for (const [key, val] of this.garages) if (next.get(key) !== val) this.markDirty(Math.floor(key / this.slots));
    this.garages = next;
  }

  /** Shingle style of the building holding vertex v: by the district of its anchor (lowest vertex id), so a street reads coherently. */
  shingleAt(v: number): number {
    const c = this.comp[v]!;
    if (c < 0) return 0;
    const d = districtOf(this.grid.positions[c * 2]!, this.grid.positions[c * 2 + 1]!), rs = theme().build.roofStyle; // (a world may tie the roof style to the roof colour)
    return rs ? rs(this.colours.get(c)?.roof ?? 0, d) : shingleOfDistrict(d);
  }

  /** Stone family of the building holding vertex v (one family per building, from its anchor): an index into the palette's `baked.stone`. */
  private stoneFamilyAt(v: number): number {
    return this.stoneFamilyOf(this.comp[v]!);
  }

  private stoneFamilyOf(c: number): number {
    return c < 0 ? 0 : stoneFamily((hash(c, 77) % 1000) / 1000);
  }

  private stoneRgb(v: number): [number, number, number] {
    return baked().stone[this.stoneFamilyAt(v)]!;
  }

  /** Awning colour of the shop on the ground cell of vertex v: its trade's, else the palette's. */
  private awningRgb(v: number): [number, number, number] {
    const t = this.trades.get(this.unit[v]!);
    return t === undefined ? theme().palette.baked.slots[SLOT.AWNING]! : awnings()[t] ?? theme().palette.baked.slots[SLOT.AWNING]!;
  }

  private roofRgb(v: number): [number, number, number] {
    const tl = theme().build.tall;
    return baked().roof[tl && this.tallAt[v] ? tl.roof : this.coloursOf(this.comp[v]!, v)?.roof ?? 0]!;
  }

  /**
   * Paint tool: give every floor of the building (connected block) holding vertex v the wall family `family` (an index into the palette's `wallFamilies`), or -1 to return it to the
   * district palette. The choice is per floor, so the building keeps it through later edits and a new floor on top is auto unless the player has a colour selected.
   * Returns false when nothing changed.
   */
  paintBuilding(v: number, family: number): boolean {
    const c = this.comp[v]!;
    if (c < 0) return false;
    let changed = false;
    for (let u = 0; u < this.grid.vertexCount; u++) {
      if (this.comp[u] !== c) continue;
      for (let l = 0; l < this.occ.floors(u); l++) if (this.occ.paint(u, l) !== family) { this.occ.setPaint(u, l, family); changed = true; }
      if (changed) for (const q of this.grid.vertexQuads[u]!) this.markDirty(q);
    }
    return changed;
  }

  /** Colours chosen for the building holding vertex v (tests and the browser scripts). */
  colourAt(v: number): Colours | undefined {
    return this.coloursOf(this.comp[v]!, v);
  }

  /** The colours of vertex v in the block anchored at `block`: the block's own, except in a world with parcels, where a large block reads as several houses. */
  private coloursOf(block: number, v: number): Colours | undefined {
    const c = this.colours.get(block);
    // (a lean-to takes the colour of the taller house it leans on: one slope never changes colour half way down)
    const at = c && parcels() && this.roofs_.roof(v).kind === 'lean' ? this.vertexNeighbors[v]!.reduce((a, n) => (this.occ.floors(n) > this.occ.floors(a) ? n : a), v) : v;
    return c && parcels() ? parcelColours(c, this.grid.positions[at * 2]!, this.grid.positions[at * 2 + 1]!, this.grid.positions[block * 2]!, this.grid.positions[block * 2 + 1]!) : c;
  }

  /** Wall colour of vertex v at a level: its building's family (the upper family from the second floor up on two-tone buildings), one of three tones by vertex hash. */
  wallColour(v: number, level: number): [number, number, number] {
    const c = this.coloursOf(this.comp[v]!, v), painted = this.occ.paint(v, level);
    const fam = painted >= 0 ? painted : c ? (level >= 1 && c.upper >= 0 ? c.upper : c.wall) : 0;
    return baked().wall[fam]![hash(v, 1) % 3]!;
  }

  /** The doors and garage mouths of the town for shell buildings (render/shells.ts): the middle of the wall half they stand on, and the way they face. */
  doorSpots(): { x: number; z: number; nx: number; nz: number; v: number; level: number; garage: boolean }[] {
    const out: { x: number; z: number; nx: number; nz: number; v: number; level: number; garage: boolean }[] = [], V = this.grid.vertexCount, P = this.grid.positions, Q = this.grid.quads;
    const add = (key: number, edge: number, garage: boolean) => {
      const q = Math.floor(key / this.slots), v = Math.floor(edge / V), n = edge % V, level = garage ? 0 : (key % this.slots) - 1;
      let cx = 0, cy = 0;
      for (let k = 0; k < 4; k++) { cx += P[Q[q * 4 + k]! * 2]! / 4; cy += P[Q[q * 4 + k]! * 2 + 1]! / 4; }
      const mx = (P[v * 2]! + P[n * 2]!) / 2, my = (P[v * 2 + 1]! + P[n * 2 + 1]!) / 2, dx = cx - mx, dy = cy - my, l = Math.hypot(dx, dy) || 1;
      let ox = -dy / l, oy = dx / l;
      if (ox * (P[n * 2]! - P[v * 2]!) + oy * (P[n * 2 + 1]! - P[v * 2 + 1]!) < 0) { ox = -ox; oy = -oy; }
      out.push({ x: (mx + cx) / 2, z: -(my + cy) / 2, nx: ox, nz: -oy, v, level, garage });
    };
    for (const [key, edges] of this.doors) for (const e of edges) add(key, e, false);
    for (const [key, edge] of this.garages) add(key, edge, true);
    return out;
  }

  /** Append the geometry of one cell. Returns false if the cell is empty. */
  private appendCell(q: number, slot: number, g: Geo, tier = 0): boolean {
    const s = cellSpec(this.ctx, q, slot, tier);
    return s ? place(this.pctx, s.key, s.make, q, slot, s.pick, s.vid, g, slot > 0 ? this.ceilingOver(q, slot, tier) : undefined) : false;
  }

  private ceilings = new WeakMap<RoofCellInfo, ((x: number, z: number) => number)[]>();
  /** The roof standing on cell (q, slot), if any, as a height limit for the cell's parts. */
  private ceilingOver(q: number, slot: number, tier: number): ((x: number, z: number) => number) | undefined {
    const up = slot + 1 < this.slots && shellOn() ? this.roofCells.get(q * this.slots + slot + 1) : undefined;
    if (!up || this.excluded.has(q * this.slots + up.slot)) return undefined;
    const made = this.ceilings.get(up) ?? this.ceilings.set(up, []).get(up)!;
    return (made[tier] ??= roofCeiling(up, cellWarp(this.pctx, q, up.slot, up.vid), tier));
  }

  /** Stilts of a cell: posts, beams and the soffit under the floor above (theme/bay/kit/stilts.ts). Returns false if the cell holds none. */
  private appendStilts(q: number, slot: number, g: Geo, tier: number): boolean {
    let any = false;
    for (const s of stiltSpecs(this.ctx, q, slot, tier)) any = place(this.pctx, s.key, s.make, q, slot, s.pick, s.vid, g) || any;
    return any;
  }

  /** World position of the base of every stilt and pier post (tests): the centre of the post at its foot height and the height of its top; `wet` for a post that runs down to the seabed. */
  stiltFeet(): { x: number; y: number; top: number; z: number; q: number; level: number; wet: boolean; pier: boolean }[] {
    const out: { x: number; y: number; top: number; z: number; q: number; level: number; wet: boolean; pier: boolean }[] = [], gp = this.grid.positions;
    for (let q = 0; q < this.grid.quadCount; q++) for (const s of postSpecs(this.ctx, q, 0)) {
      let tpl = this.cache.get(s.key);
      if (!tpl) { tpl = s.make(); this.cache.set(s.key, tpl); }
      for (const p of tpl.posts ?? []) {
        const w = [(1 - p.x) * (1 - p.y), p.x * (1 - p.y), p.x * p.y, (1 - p.x) * p.y], base = s.slot === 0 ? 0 : s.slot - 1;
        const sv = s.vid.find((v) => this.occ.solid(v, s.slot - 1)), fv = s.vid.find((v) => this.occ.floors(v) > 0), lift = this.occ.relief && s.slot > 0 ? this.occ.groundY(sv ?? fv ?? s.vid[0]!) : 0; // (as in `place`: a building cell stands on the ground of its base)
        out.push({ x: w.reduce((a, c, k) => a + c * gp[s.vid[k]! * 2]!, 0), y: (base + p.z) * FLOOR_HEIGHT + lift, top: (base + (p.top ?? p.z)) * FLOOR_HEIGHT + lift, z: -w.reduce((a, c, k) => a + c * gp[s.vid[k]! * 2 + 1]!, 0), q, level: s.slot - 1, wet: p.z < 0, pier: s.slot === 0 });
      }
    }
    return out;
  }

  /** World (x, z) of every stilt post that stands in water: the sea draws a foam ring at each. */
  wetPosts(): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = [], gp = this.grid.positions;
    for (let q = 0; q < this.grid.quadCount; q++) {
      if (![0, 1, 2, 3].some((k) => { const v = this.grid.quads[q * 4 + k]!; return this.occ.hasPier(v) || (this.grid.terrain[v] !== LAND && this.occ.floors(v) > 0); })) continue;
      for (const s of postSpecs(this.ctx, q, 0)) { // (tier 0: the post positions of the far copy differ a little on arcs)
        let tpl = this.cache.get(s.key);
        if (!tpl) { tpl = s.make(); this.cache.set(s.key, tpl); }
        for (const p of tpl.posts ?? []) {
          if (p.z >= 0) continue;
          const w = [(1 - p.x) * (1 - p.y), p.x * (1 - p.y), p.x * p.y, (1 - p.x) * p.y];
          out.push({ x: w.reduce((a, c, k) => a + c * gp[s.vid[k]! * 2]!, 0), z: -w.reduce((a, c, k) => a + c * gp[s.vid[k]! * 2 + 1]!, 0) });
        }
      }
    }
    return out;
  }

  /** Foam ribbons along the waterline of every causeway embankment, in world (x, z): per wall a polyline of stations with the inner and outer point (the sea draws a soft band between them). */
  foamLines(): { x: number; z: number; ox: number; oz: number }[][] {
    const out: { x: number; z: number; ox: number; oz: number }[][] = [], gp = this.grid.positions;
    for (let q = 0; q < this.grid.quadCount; q++) {
      if (![0, 1, 2, 3].some((k) => this.occ.isCauseway(this.grid.quads[q * 4 + k]!))) continue;
      const st = states(this.ctx, q, 0), pick = pickGround(st), vid = [0, 1, 2, 3].map((k) => this.grid.quads[q * 4 + pick.perm[k]!]!), g = groundSpec(this.ctx, q, pick, vid, 0);
      let tpl = this.cache.get(g.key);
      if (!tpl) { tpl = g.make(); this.cache.set(g.key, tpl); }
      const at = (x: number, y: number, c: 0 | 1) => { const w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y]; return w.reduce((a, k, j) => a + k * gp[vid[j]! * 2 + c]!, 0); };
      for (const line of tpl.foam ?? []) out.push(line.map((p) => ({ x: at(p.x, p.y, 0), z: -at(p.x, p.y, 1), ox: at(p.ox, p.oy, 0), oz: -at(p.ox, p.oy, 1) })));
    }
    return out;
  }

  private toMesh(g: Geo, ox = 0, oy = 0, oz = 0): Mesh | null {
    if (!g.pos.length) return null;
    const geo = new BufferGeometry();
    const pos = g.pos.slice();
    for (let i = 0; i < pos.length; i += 3) { pos[i]! -= ox; pos[i + 1]! -= oy; pos[i + 2]! -= oz; }
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(g.nor, 3));
    geo.setAttribute('color', new Float32BufferAttribute(g.col, 3));
    geo.setAttribute('lit', new Float32BufferAttribute(g.lit, 1));
    geo.setAttribute('bid', new Float32BufferAttribute(g.bid, 1));
    geo.setAttribute('sm', new Float32BufferAttribute(g.sm, 1)); // 1 on vertices with a smooth (analytic) normal: roofs; the border test reads it
    geo.setAttribute('srf', new Float32BufferAttribute(g.srf, 1));
    geo.setAttribute('suv', new Float32BufferAttribute(g.suv, 2));
    geo.computeBoundingSphere();
    const mesh = new Mesh(geo, this.material);
    mesh.receiveShadow = true; mesh.castShadow = !theme().build.shells?.bareCells;
    if (theme().id === 'frostfjord') mesh.customDepthMaterial = capDepthMaterial();
    mesh.position.set(ox, oy, oz);
    return mesh;
  }

  /**
   * One stand-in per way a building is drawn (the popping cells, the far copy, both near meshes), made as the real ones are, with all corners in one point: nothing shows.
   * An empty town has none of these meshes, so without them the shaders are built at the first house, which freezes a phone for seconds. Draw them once, under the map.
   */
  standIns(): Group {
    const g = newGeo();
    for (const [, key, size] of QATTRS) g[key].push(...new Array<number>(3 * size).fill(0));
    const popping = this.toMesh(g)!, geo = popping.geometry.clone();
    geo.setAttribute('tq', new Float32BufferAttribute(new Float32Array(3), 1));
    const far = new Mesh(geo, this.chunkMat);
    far.receiveShadow = true; far.castShadow = popping.castShadow;
    const near = this.near.map(({ mesh }) => { const m = new Mesh(popping.geometry, mesh.material); m.receiveShadow = true; m.castShadow = mesh.castShadow; return m; });
    const out = new Group();
    out.add(popping, far, ...near);
    for (const m of out.children) m.frustumCulled = false;
    return out;
  }

  /** Camera position, for the distance tiers. */
  setCamera(x: number, y: number, z: number): void {
    this.camera.x = x; this.camera.y = y; this.camera.z = z;
  }

  // ---- Distance tiers ----

  private initTiers(): void {
    const { grid } = this, Q = grid.quadCount, P = grid.positions;
    this.qTier = new Uint8Array(Q).fill(2); this.qWant = new Uint8Array(Q).fill(2); this.qCells = new Uint8Array(Q); this.qStale = new Uint8Array(Q);
    this.qPos = new Float32Array(Q * 2); this.qHalf = new Float32Array(Q);
    for (let q = 0; q < Q; q++) for (let k = 0; k < 4; k++) { this.qPos[q * 2]! += P[grid.quads[q * 4 + k]! * 2]! / 4; this.qPos[q * 2 + 1]! -= P[grid.quads[q * 4 + k]! * 2 + 1]! / 4; }
    this.tierData = new Uint8Array(Q + 1); // the last entry (always 0) belongs to the ground slot
    this.tierTex = new DataTexture(this.tierData, Q + 1, 1, RedFormat);
    this.tierTex.unpackAlignment = 1;
    this.tierTex.minFilter = this.tierTex.magFilter = NearestFilter;
    this.tierTex.needsUpdate = true;
    this.glow.uTier.value = this.tierTex;
    this.glow.uTierN.value = Q + 1;
    const tex = TIER_MODE === 'texture', mat = (clip: number | null) => { const m = new MeshLambertMaterial({ vertexColors: true }); patchTownMaterial(m, this.glow, clip); return m; };
    const m0 = mat(null), m1 = mat(null);
    this.chunkMat = mat(tex ? 0.25 : null);
    // Shadows come from the far copy (cheapest geometry, a whole silhouette) everywhere; only in chunk mode, where a finer chunk hides its far copy, do the near meshes cast.
    this.near = [new NearMesh(m0, !tex), new NearMesh(m1, !tex)];
    this.group.add(this.near[0].mesh, this.near[1].mesh);
  }
  private chunkMat!: MeshLambertMaterial;

  private toQ(g: Geo): QGeo {
    const d = g.det, cat = <K extends keyof Geo & ('pos' | 'nor' | 'col' | 'lit' | 'bid' | 'sm' | 'srf' | 'suv')>(k: K) => {
      const a = new Float32Array(g[k].length + (d?.[k].length ?? 0)); // (`set`, not a spread through the iterator: this is every vertex of the town)
      a.set(g[k]); if (d) a.set(d[k], g[k].length);
      return a;
    };
    return { pos: cat('pos'), nor: cat('nor'), col: cat('col'), lit: cat('lit'), bid: cat('bid'), sm: cat('sm'), srf: cat('srf'), suv: cat('suv'), core: d ? g.pos.length / 3 : undefined };
  }

  /** Geometry of quad column q: its ground slot (`ground`) or its building cells at `tier`. Cells that are animating are left out. */
  private buildQuad(q: number, tier: number, ground = false): QGeo {
    const g = newGeo();
    g.split = tier === 2 && !ground;
    let maxH = 0, any = false;
    if (ground && this.onMouth) { const m = this.mouthInfo(q); this.onMouth(q, m.mask, m.edges); }
    if (ground) this.onHole?.(q, !this.excluded.has(q * this.slots) && [0, 1, 2, 3].some((k) => (!theme().props.vents && this.occ.hasRiver(this.grid.quads[q * 4 + k]!)) || this.grid.terrain[this.grid.quads[q * 4 + k]!] !== LAND)); // water cells and coast cells draw their own ground (a vent line lies on the plain sand: render/vents.ts)
    for (let k = 0; k < 4; k++) {
      const v = this.grid.quads[q * 4 + k]!;
      maxH = Math.max(maxH, this.occ.floors(v));
      any ||= this.occ.ground(v) !== 0;
    }
    if (any) for (let s = ground ? 0 : 1; s <= (ground ? 0 : maxH + 1); s++) if (!this.excluded.has(q * this.slots + s)) { this.appendCell(q, s, g, tier); if (s > 0) this.appendStilts(q, s, g, tier); }
    if (!ground && shellOn() && this.roofIdx) for (const gi of this.roofIdx.byAnchor.get(q) ?? []) this.appendRoofGroup(gi, g, tier);
    const out = this.toQ(g);
    if (tier === 1 && !ground) smoothNormals(out.pos, out.nor, out.srf); // (tier 2 is smoothed over the whole chunk in `mergeFar`)
    return out;
  }

  /** (Re)build what quad q shows at tier 2 (ground and far buildings, cheap) and flag its near geometry stale. */
  private computeQuad(q: number): void {
    const { grid, occ } = this;
    let maxH = 0;
    for (let k = 0; k < 4; k++) maxH = Math.max(maxH, occ.floors(grid.quads[q * 4 + k]!));
    let cells = 0;
    for (let s = 1; s <= maxH + 1; s++) if (states(this.ctx, q, s).some((x) => x !== 0)) cells++;
    this.qCells[q] = cells; this.qHalf[q] = 0.5 * (maxH + 1) * FLOOR_HEIGHT + (occ.groundY(grid.quads[q * 4]!) + occ.groundY(grid.quads[q * 4 + 1]!) + occ.groundY(grid.quads[q * 4 + 2]!) + occ.groundY(grid.quads[q * 4 + 3]!)) / 4;
    this.qGround[q] = this.buildQuad(q, 2, true);
    this.qGeo[2]![q] = this.buildQuad(q, 2);
    for (const t of [0, 1]) if (this.qGeo[t]![q]) this.qStale[q]! |= 1 << t;
    this.chunks[this.chunkOf[q]!]!.merge = true;
  }

  private processDirty(): void {
    if (shellOn() && (this.roofIdx === null || this.roofDirty.size)) this.refreshRoofs();
    for (const q of this.qDirty) this.computeQuad(q);
    this.qDirty.clear();
    this.assignDirty = this.nearDirty = true;
  }

  /** Far copy of a chunk: ground and tier 2 of its quads in one mesh; `tq` (quad id) lets the tier texture clip the columns shown at a finer tier. */
  private mergeFar(c: Chunk): void {
    c.merge = false;
    const parts: QGeo[] = [], ids: number[] = [], Q = this.grid.quadCount;
    for (const q of c.quads) { if (!this.qGround[q]) this.computeQuad(q); parts.push(this.qGround[q]!, this.qGeo[2]![q]!); ids.push(Q, q); }
    if (c.lod) { this.group.remove(c.lod); c.lod.geometry.dispose(); }
    const geo = new BufferGeometry();
    let n = 0;
    for (const p of parts) n += vertsOf(p);
    // Order: the core of every part, then the small parts of every part (DETAIL_SLOTS); drawing only the first `core` vertices leaves them out.
    // Within that, the faces looking up come first in the core and last in the small parts, so the shadow pass can draw the one stretch without them (upRuns).
    const coreOf = (p: QGeo) => p.core ?? vertsOf(p);
    const split = parts.map((p) => ({ core: upRuns(p.pos, 0, coreOf(p)), small: upRuns(p.pos, coreOf(p), vertsOf(p)) }));
    const order: [part: number, from: number, to: number][] = [];
    const ends = ([['core', 'up'], ['core', 'rest'], ['small', 'rest'], ['small', 'up']] as const).map(([a, b]) => {
      split.forEach((r, i) => { for (const [from, to] of r[a][b]) order.push([i, from, to]); });
      return order.reduce((s, [, from, to]) => s + to - from, 0);
    });
    const coreUp = ends[0]!, core = ends[1]!, cast = ends[2]!;
    const copy = (arr: Float32Array, size: number, from: (part: number) => Float32Array) => {
      let o = 0;
      for (const [i, a, b] of order) { arr.set(from(i).subarray(a * size, b * size), o); o += (b - a) * size; }
    };
    for (const [name, key, size] of QATTRS) {
      const arr = new Float32Array(n * size);
      copy(arr, size, (i) => parts[i]![key]);
      geo.setAttribute(name, new Float32BufferAttribute(arr, size));
    }
    if (TIER_MODE === 'texture') {
      const tq = new Float32Array(n);
      let o = 0;
      for (const [i, a, b] of order) { tq.fill(ids[i]!, o, o + b - a); o += b - a; }
      geo.setAttribute('tq', new Float32BufferAttribute(tq, 1));
    }
    geo.userData.core = core;
    smoothNormals(geo.getAttribute('position').array, geo.getAttribute('normal').array, geo.getAttribute('srf').array);
    geo.computeBoundingSphere();
    c.lod = n ? new Mesh(geo, this.chunkMat) : null;
    c.full = undefined;
    if (c.lod) {
      c.lod.receiveShadow = true; c.lod.castShadow = !theme().build.shells?.bareCells;
      // away from the closest look, the far copy's small parts cast no shadow: their shadows do not show, and the shadow pass is the town's biggest cost
      // (Frostfjord casts both faces, so its level faces stay in)
      const skip = this.chunkMat.shadowSide === BackSide ? coreUp : 0, end = skip ? cast : n;
      c.lod.onBeforeShadow = () => geo.setDrawRange(skip, (c.coarse || c.full === false ? core : end) - skip);
      c.lod.onAfterShadow = () => geo.setDrawRange(0, c.full === false ? core : Infinity);
      this.group.add(c.lod);
    } else geo.dispose();
  }

  /** Tier wanted per quad from the camera (or the pinned tier). */
  private assign(): void {
    const { qPos, qHalf, qCells, camera: c } = this, Q = qCells.length, dist = new Float32Array(Q);
    this.assignCam = { ...c }; this.assignDirty = false;
    if (this.pinned !== null) { for (let q = 0; q < Q; q++) this.qWant[q] = qCells[q]! > 0 ? this.pinned : 2; return; }
    for (let q = 0; q < Q; q++) dist[q] = Math.hypot(qPos[q * 2]! - c.x, qHalf[q]! - c.y, qPos[q * 2 + 1]! - c.z);
    this.qWant = assignTiers(dist, qCells, this.qWant, TIERS);
    this.dist = dist;
  }
  private dist = new Float32Array(0);

  private fresh(t: number, q: number): boolean {
    return !!this.qGeo[t]![q] && !((this.qStale[q]! >> t) & 1);
  }

  /** Bring quad q's shown tier to the wanted one, building what is missing. Returns true if it built geometry. */
  private settle(q: number): boolean {
    const w = this.qWant[q]!, cur = this.qTier[q]!;
    const show = (t: number) => { this.nearDirty = true; this.qTier[q] = t; };
    if (w === 2) {
      if (cur !== 2) show(2);
      this.qGeo[0]![q] = this.qGeo[1]![q] = undefined; this.qStale[q] = 0;
      return false;
    }
    if (w === 1) {
      if (this.fresh(1, q)) { if (cur !== 1) show(1); this.qGeo[0]![q] = undefined; this.qStale[q]! &= ~1; return false; }
      this.qGeo[1]![q] = this.buildQuad(q, 1); this.qStale[q]! &= ~2; show(1); this.qGeo[0]![q] = undefined; this.qStale[q]! &= ~1;
      return true;
    }
    if (this.fresh(0, q)) { if (cur !== 0) show(0); return false; }
    if (cur === 2 && !this.qGeo[1]![q]) { this.qGeo[1]![q] = this.buildQuad(q, 1); this.qStale[q]! &= ~2; show(1); return true; } // pop in at tier 1, refine below
    this.qGeo[0]![q] = this.buildQuad(q, 0); this.qStale[q]! &= ~1; show(0);
    return true;
  }

  /** The near meshes and the tier texture from the shown tiers (and, in chunk mode, which far copies stay hidden). */
  private applyTiers(): void {
    const Q = this.qTier.length, p0: QGeo[] = [], p1: QGeo[] = [];
    for (let q = 0; q < Q; q++) {
      const t = this.qTier[q]!;
      this.tierData[q] = t === 0 ? 255 : t === 1 ? 128 : 0;
      if (t === 0) p0.push(this.qGeo[0]![q]!); else if (t === 1) p1.push(this.qGeo[1]![q]!);
    }
    if (TIER_MODE === 'chunk') {
      for (const c of this.chunks) {
        const hide = c.quads.some((q) => this.qTier[q]! < 2);
        if (c.lod) c.lod.visible = !hide;
        if (hide) for (const q of c.quads) { p1.push(this.qGround[q]!); if (this.qTier[q] === 2) p1.push(this.qGeo[2]![q]!); }
      }
    }
    this.near[0].set(p0); this.near[1].set(p1);
    this.tierTex.needsUpdate = true;
    this.nearDirty = false; this.nearAge = 0;
  }

  /** Per frame: rebuild dirty quads at tier 2, assign tiers from the camera, build near geometry nearest first within the budget, then publish. */
  private updateTiers(): void {
    if (this.qDirty.size) this.processDirty();
    for (const ch of this.chunks) if (ch.merge) { this.mergeFar(ch); this.nearDirty = this.assignDirty = true; } // also computes quads nobody marked yet
    const c = this.camera;
    if (this.assignDirty || Math.hypot(c.x - this.assignCam.x, c.y - this.assignCam.y, c.z - this.assignCam.z) > 0.25) this.assign();
    const t0 = performance.now(), Q = this.qTier.length;
    const urgent = this.syncQ.size > 0;
    for (const q of this.syncQ) if (this.qWant[q]! < 2 && this.qCells[q]! > 0) { this.qGeo[1]![q] = this.buildQuad(q, 1); this.qStale[q]! &= ~2; this.qTier[q] = 1; this.nearDirty = true; if (this.qWant[q] === 1) { this.qGeo[0]![q] = undefined; this.qStale[q]! &= ~1; } }
    this.syncQ.clear();
    // Work list: columns whose shown tier or geometry is not what is wanted, nearest first.
    const todo: number[] = [];
    for (let q = 0; q < Q; q++) {
      const w = this.qWant[q]!;
      if (this.qTier[q] !== w || (w < 2 && !this.fresh(w, q)) || (w === 2 && (this.qGeo[0]![q] || this.qGeo[1]![q]))) todo.push(q);
    }
    if (todo.length) {
      if (this.dist.length === Q) todo.sort((a, b) => this.dist[a]! - this.dist[b]!);
      for (const q of todo) {
        if (this.settle(q) && performance.now() - t0 > this.budgetMs) break;
      }
    }
    // Publish at most every 4th frame (copying the merged buffers is the cost), at once after an edit.
    if (this.nearDirty && (urgent || ++this.nearAge >= 4)) this.applyTiers();
  }

  /** Pin every built column to one tier (tests and shots), or null to follow the camera. */
  pinTier(t: number | null): void { this.pinned = t; this.assignDirty = true; }

  /** Build everything pending and publish (tests and shots; no budget). */
  flush(): void {
    const b = this.budgetMs;
    this.budgetMs = Infinity;
    for (let i = 0; i < 4; i++) { this.nearAge = 4; this.updateTiers(); }
    this.budgetMs = b;
    this.applyTiers();
  }

  /** Tier of each quad column shown now and wanted (debug and tests). */
  get tiers(): { shown: Uint8Array; want: Uint8Array } { return { shown: this.qTier, want: this.qWant }; }


  /** The shop signs the player picked, by vertex (#74); call `resign` after changing them. */
  readonly signs = new Map<number, number>();
  resign(): void {
    this.refreshBuildings();
    for (const q of this.qDirty) this.syncQ.add(q);
  }

  /** Mark everything for rebuild (after bulk changes to occupancy). */
  rebuildAll(): void {
    this.refreshBuildings();
    for (let q = 0; q < this.grid.quadCount; q++) this.qDirty.add(q);
  }

  /**
   * Apply an occupancy change at vertex v (mutate returns false if nothing changed) and
   * animate the cells it changed. Only the quads around v can change.
   */
  edit(v: number, mode: 'add' | 'remove', mutate: () => boolean, now: number): boolean {
    const qs = this.grid.vertexQuads[v]!;
    this.finishAnims(qs);
    const before = qs.map((q) => codes(this.ctx, q));
    const animTier = 1; // the pop animation shows the mid build: cheap enough to make on the click
    const oldCells = mode === 'remove' ? qs.map((q) => Array.from({ length: this.slots }, (_, s) => { const g = newGeo(); if (s > 0) { this.appendCell(q, s, g, animTier); this.appendRoofsOf([q * this.slots + s], g, animTier); } return g.pos.length ? g : null; })) : null;
    if (!mutate()) return false;
    this.refreshBuildings();
    // Walls facing the edited vertex across one cell gain or lose windows: rebuild the quads around its neighbours too.
    // Windows, gable ends and terraces (a small annex two vertices from a taller wall) depend on vertices up to two rings away.
    for (const n of this.vertexNeighbors[v]!) for (const q of this.grid.vertexQuads[n]!) this.markDirty(q);
    for (const n of this.vertexNeighbors[v]!) for (const m of this.vertexNeighbors[n]!) for (const q of this.grid.vertexQuads[m]!) this.markDirty(q);
    // A row of houses (gable run) can change roof type along its whole length: rebuild every building near the edit.
    const near = new Set<number>([v, ...this.vertexNeighbors[v]!].map((x) => this.comp[x]!).filter((c) => c >= 0));
    for (const b of this.buildings) if (near.has(b.id)) for (const u of b.vertices) for (const q of this.grid.vertexQuads[u]!) this.markDirty(q);

    for (const q of qs) this.markDirty(q);
    if (mode === 'add' && shellOn()) this.refreshRoofs(); // (the new roofs, now: they pop in with their walls)
    const cells: number[] = [];
    const anim = newGeo();
    let lowest = this.slots;
    qs.forEach((q, i) => {
      const after = codes(this.ctx, q);
      this.syncQ.add(q);
      // Only floors that appear or vanish pop; the ground (slot 0) and cells that merely change shape (a neighbour gaining a partner) swap at once.
      // An animating cell is left out of the static geometry and its pop starts tiny, so animating ground or an existing house would show the meadow plane through the hole (issue #19).
      for (let s = 1; s < this.slots; s++) {
        if (after[s] === before[i]![s] || (before[i]![s] !== 0 && after[s] !== 0)) continue;
        cells.push(q * this.slots + s);
        lowest = Math.min(lowest, s);
        if (mode === 'add') this.appendCell(q, s, anim, animTier);
        else {
          const og = oldCells![i]![s];
          if (og) { anim.pos.push(...og.pos); anim.nor.push(...og.nor); anim.col.push(...og.col); anim.lit.push(...og.lit); anim.bid.push(...og.bid); anim.sm.push(...og.sm); anim.srf.push(...og.srf); anim.suv.push(...og.suv); }
        }
      }
    });
    if (mode === 'add') this.appendRoofsOf(cells, anim, animTier);
    // Every quad this edit changed (neighbours too) gets its mid build in the next frame, so no stale neighbour shows next to the new building.
    for (const q of this.qDirty) this.syncQ.add(q);
    for (const k of cells) this.excluded.add(k);
    const mesh = this.toMesh(anim, this.grid.positions[v * 2]!, Math.max(0, lowest - 1) * FLOOR_HEIGHT, -this.grid.positions[v * 2 + 1]!);
    if (mesh) {
      smoothNormals(mesh.geometry.getAttribute('position').array, mesh.geometry.getAttribute('normal').array, mesh.geometry.getAttribute('srf').array); // (as the mid build it hands over to)
      mesh.scale.setScalar(0.001);
      this.group.add(mesh);
      this.anims.push({ mesh, t0: now, dur: mode === 'add' ? 220 : 120, add: mode === 'add', cells });
    } else for (const k of cells) this.excluded.delete(k);
    return true;
  }

  /** Rebuild the quads around `vs` and two rings of neighbours (a block of houses that moved one terrain level: edit() only reaches around its clicked vertex). */
  touch(vs: Iterable<number>): void {
    for (const v of vs) {
      for (const q of this.grid.vertexQuads[v]!) this.markDirty(q);
      for (const n of this.vertexNeighbors[v]!) {
        for (const q of this.grid.vertexQuads[n]!) this.markDirty(q);
        for (const m of this.vertexNeighbors[n]!) for (const q of this.grid.vertexQuads[m]!) this.markDirty(q);
      }
    }
    for (const q of this.qDirty) this.syncQ.add(q);
  }

  private finishAnims(quads: number[]): void {
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i]!;
      if (a.cells.some((k) => quads.includes(Math.floor(k / this.slots)))) this.endAnim(i);
    }
  }

  private endAnim(i: number): void {
    const a = this.anims[i]!;
    this.anims.splice(i, 1);
    this.group.remove(a.mesh);
    a.mesh.geometry.dispose();
    for (const k of a.cells) {
      this.excluded.delete(k);
      const q = Math.floor(k / this.slots);
      this.markDirty(q);
      this.syncQ.add(q); // the finished animation hands over to the mid build in the same frame
    }
  }

  /** Remove every mesh from the scene and free geometries, material and texture. */
  dispose(): void {
    while (this.anims.length) this.endAnim(this.anims.length - 1);
    for (const c of this.chunks) c.lod?.geometry.dispose();
    for (const n of this.near) n.dispose();
    this.tierTex.dispose();
    this.chunkMat.dispose();
    this.group.removeFromParent();
    this.group.clear();
    this.material.dispose();
    this.occTex.dispose();
  }

  /** Advance animations (pop-in easeOutBack 220 ms, pop-out easeInQuad 120 ms) and rebuild dirty chunks. */
  update(now: number): void {
    this.glow.uTime.value = now / 1000;
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i]!;
      const t = Math.min((now - a.t0) / a.dur, 1);
      if (t >= 1) this.endAnim(i);
      else a.mesh.scale.setScalar(Math.max(0.001, a.add ? easeOutBack(t) : 1 - t * t));
    }
    this.updateTiers();
    this.updateDetail();
  }

  /** The far copy of a chunk stops short of its small parts (the tail of the buffer, see mergeFar) when it is farther than TIERS.detail from the camera: sub-pixel there, and they cost about a quarter of the far copy (and of its shadow pass). */
  private updateDetail(): void {
    const c = this.camera;
    for (const ch of this.chunks) {
      const m = ch.lod; if (!m) continue;
      const bs = m.geometry.boundingSphere!, d = Math.hypot(bs.center.x - c.x, bs.center.y - c.y, bs.center.z - c.z) - bs.radius * 0.7;
      const full = d < TIERS.detail * (ch.full ? 1 + TIERS.hyst : 1 - TIERS.hyst);
      ch.coarse = d > TIERS.r0;
      if (full !== ch.full || ch.full === undefined) { ch.full = full; m.geometry.setDrawRange(0, full ? Infinity : (m.geometry.userData.core as number)); }
    }
  }
}

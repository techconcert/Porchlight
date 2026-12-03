import { BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, NearestFilter, RedFormat, Mesh, MeshBasicMaterial, MeshLambertMaterial, DoubleSide, Vector4, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import { CAUSEWAY, SEA, type Occupancy } from '../grid/occupancy';
import { buildingTemplate, groundTemplate, SLOT, type Template } from '../modules/build';
import { mouthCorner } from '../modules/ground';
import { sandMix, stoneFamily } from '../modules/kit';
import type { PierOpts, PierStair } from '../modules/pier';
import { groundCode, pickGround, pickModule, type Pick, type States } from '../modules/select';
import { ownsOutline, stiltTemplate } from '../modules/stilts';
import { hash } from '../grid/rng';
import { LAND, vertexNeighbors } from '../grid/grid';
import { latticeField, makeGroundAt } from '../grid/terrain';
import { deriveBuildings, facesBuilding, type Building } from '../town/buildings';
import { CHIMNEY_GABLE_CHANCE, CHIMNEY_HIP_CHANCE, CHUNK_SIZE, FLOOR_HEIGHT, PALETTE, QUAD, ROOF_COLOURS, TIERS, TIER_MODE, WALL_FAMILIES } from '../config';
import { assignTiers, NearMesh, QATTRS, vertsOf, type QGeo } from './tiers';
import { assignColours, type BuildingInfo, type Colours } from '../town/palette';
import { districtOf, shingleOfDistrict } from '../town/district';
import { meadowColor } from './meadow';
import { angularRing, makeRoofs, type Roofs } from '../town/roofs';
import { bendField } from './bend';
import { fallCode, fallEdges, fallLift, liftWeight, subdivide } from './falls';
import { creaseMask, footing, FOUND_SINK, frameOf, KEEP_WHOLE, refineTemplate, type Footing } from './slope';

/** `lit` per vertex: 0 for most surfaces; window glass carries a switch-on threshold (negative for workplaces). */
/** `bid`: building id of the cell (index into the home-occupied texture). */
interface Geo { pos: number[]; nor: number[]; col: number[]; lit: number[]; bid: number[]; sm: number[]; /** Set while building tier 2 buildings: small parts go to `det`. */ split?: boolean; /** Tier 2 buildings: the triangles of the small parts (DETAIL_SLOTS) go here and follow the rest in the far copy, which stops short of them at a distance. */ det?: Geo }
const newGeo = (): Geo => ({ pos: [], nor: [], col: [], lit: [], bid: [], sm: [] });
/** Parts too small to see from afar (timber, rails, shutters, iron, steps, lanterns, blooms, foliage): the far copy of a chunk draws them only within TIERS.detail of the camera. */
const DETAIL_SLOTS = new Set<number>([SLOT.TRIM, SLOT.SHUTTER, SLOT.LINE, SLOT.RIB, SLOT.TIMBER, SLOT.IRON, SLOT.STEP, SLOT.LEAF, SLOT.RAIL, SLOT.BLOOM, SLOT.LAMP]);
/** A chunk of quads: `lod` is its far copy (ground and tier 2, merged from the per-quad parts); `merge` marks it for re-merging. */
interface Chunk { quads: number[]; lod: Mesh | null; merge?: boolean; /** The far copy draws its small parts (all of it) now; see `updateDetail`. */ full?: boolean }
interface Anim { mesh: Mesh; t0: number; dur: number; add: boolean; cells: number[] }

const rgb = (hex: number) => new Color(hex).toArray() as [number, number, number];
const FIXED: Record<number, [number, number, number]> = {
  [SLOT.TRIM]: rgb(PALETTE.trim), [SLOT.GLASS]: rgb(PALETTE.glass), [SLOT.SHOPGLASS]: rgb(PALETTE.glass), [SLOT.AWNING]: rgb(PALETTE.awning), [SLOT.DOOR]: rgb(PALETTE.door),
  [SLOT.SHUTTER]: rgb(PALETTE.shutter), [SLOT.TIMBER]: rgb(PALETTE.timber), [SLOT.IRON]: rgb(PALETTE.iron), [SLOT.STEP]: rgb(PALETTE.stone), [SLOT.STONE]: rgb(PALETTE.stone), [SLOT.CHIMNEY]: rgb(PALETTE.chimney), [SLOT.ROAD]: rgb(PALETTE.road),
  [SLOT.GARAGE]: rgb(PALETTE.garage), [SLOT.RIB]: rgb(PALETTE.rib), [SLOT.SIDEWALK]: rgb(PALETTE.sidewalk), [SLOT.CURB]: rgb(PALETTE.curb), [SLOT.LINE]: rgb(PALETTE.line), [SLOT.WATER]: rgb(PALETTE.water), [SLOT.LEAF]: rgb(PALETTE.leaf), [SLOT.RAIL]: rgb(PALETTE.iron), [SLOT.BLOOM]: rgb(0xf08aa8), [SLOT.LAMP]: rgb(0xffcf80), [SLOT.DARK]: rgb(PALETTE.beam), [SLOT.PLANK]: rgb(PALETTE.plank), [SLOT.SAND]: rgb(0xf1dcaa),
  [SLOT.BANKMIX]: rgb(PALETTE.stone), [SLOT.BANKWET]: rgb(PALETTE.stone).map((x) => x * 0.62) as [number, number, number],
  [SLOT.STONE1]: rgb(PALETTE.stones[0]!), [SLOT.STONE2]: rgb(PALETTE.stones[1]!), [SLOT.STONE3]: rgb(PALETTE.stones[2]!), [SLOT.STONE4]: rgb(PALETTE.stones[3]!), [SLOT.STONE5]: rgb(PALETTE.stones[4]!), [SLOT.MORTAR]: rgb(PALETTE.mortar),
};

const tmp = new Color();
/** What a bank or meadow vertex mixes toward as its sand mix rises (kit.ts `sandMix`): the dry beach (its strip beside a river mouth is the shore plane's sand), and the wet sand at the water. */
const SAND_RGB = new Color(0xf1dcaa), WET_RGB = new Color(0xcfb888);
const MIX_TO: Record<number, Color> = { [SLOT.MEADOW]: SAND_RGB, [SLOT.BANKMIX]: SAND_RGB, [SLOT.BANKWET]: WET_RGB };
/** The slots of a waterfall quad that are cut finer (the meadow beside the fall). */
const FALL_MEADOW: ReadonlySet<number> = new Set([SLOT.MEADOW]);
const TWIST_LIMIT = 0.65;
const AO_Z = 0.2;

/**
 * River colour from its depth d (vertex colour red, 1 mid-stream, 0 at the bank): shallow warm turquoise near the stone ledge with a pale foam line
 * right at the bank, deep blue toward the middle.
 */
export const RIVER_TINT = `vec3 riverTint(vec3 w, float d) {
  d = clamp(d, 0.0, 1.0);
  vec3 c = mix(w * vec3(1.1, 1.08, 1.0), w * vec3(0.62, 0.74, 0.86), smoothstep(0.05, 0.9, d));
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.62) * vec3(0.97, 1.0, 1.05); // softer: less saturated
  return mix(c, w * vec3(1.55, 1.55, 1.5), (1.0 - smoothstep(0.0, 0.16, d)) * 0.6); // light shore highlight
}
/**
 * The living surface (issue #20), all in this fragment, no extra geometry or draw call: soft broad colour undulation, fine wind-ripple patches that fade in and out, glints that twinkle in place,
 * and a gentle pulsing foam edge at the bank. \`w\` is the water tint of the hour, so everything dims at night (moonlit glints stay, softer).
 * p: world position, t: seconds.
 */
vec3 riverFxV(vec3 w, vec3 vc, vec3 p, float t) {
  float d = vc.r;
  float day = smoothstep(0.08, 0.3, dot(w, vec3(0.3, 0.59, 0.11))), lvl = mix(0.3, 1.0, day);
  vec3 c = riverTint(w, d);
  c *= 1.0 + 0.03 * (sin(p.x * 4.0 + t * 0.9) + sin(p.z * 3.3 - t * 0.7) + sin((p.x - p.z) * 6.5 + t * 1.3));
  vec2 q = p.xz;
  // Broad soft undulation of colour (cool and warm drift, no shapes), wind-ripple patches that fade in and out, and fine glints that twinkle in place.
  float swell = (sin(q.x * 0.9 + sin(q.y * 0.7 + t * 0.2) * 1.6 + t * 0.25) + sin(q.y * 0.8 - sin(q.x * 0.6 - t * 0.17) * 1.4 - t * 0.2) + sin((q.x + q.y) * 0.55 + t * 0.15)) / 3.0;
  c *= 1.0 + 0.06 * swell;
  c += vec3(-0.012, 0.008, 0.03) * swell * lvl;
  float gust = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(q.x * 0.45 + sin(q.y * 0.5 + t * 0.1) * 2.0 - t * 0.08) * sin(q.y * 0.4 - q.x * 0.2 + t * 0.07));
  float rip = 0.5 * (sin(dot(q, vec2(11.0, 7.0)) + 2.5 * sin(q.y * 3.1 + t * 0.4) + 2.0 * sin(q.x * 2.3 - t * 0.3)) + sin(dot(q, vec2(-8.0, 12.0)) + 2.5 * sin(q.x * 2.7 - t * 0.35) + 2.0 * sin(q.y * 2.1 + t * 0.25)));
  c += vec3(0.05, 0.06, 0.07) * pow(0.5 + 0.5 * rip, 3.0) * gust * lvl * (0.5 + 0.5 * d);
  vec2 g = q * 9.0, id = floor(g), f = fract(g) - 0.5;
  vec3 h = fract(sin(vec3(dot(id, vec2(12.9, 78.2)), dot(id, vec2(39.3, 11.1)), dot(id, vec2(27.7, 53.9)))) * 43758.5);
  float glint = smoothstep(0.14, 0.0, length(f - (h.xy - 0.5) * 0.5)) * pow(max(0.0, sin(t * (1.2 + 1.6 * h.z) + h.x * 40.0)), 14.0) * step(0.8, h.y);
  c += vec3(0.5, 0.55, 0.55) * glint * mix(0.3, 1.0, day) * (0.4 + 0.6 * d);
  float foam = 1.0 - smoothstep(0.0, 0.07 + 0.07 * (0.5 + 0.5 * sin(p.x * 5.0 + p.z * 4.3 + t * 1.1)), d);
  float lace = 0.55 + 0.45 * sin(p.x * 11.0 - t * 0.8) * sin(p.z * 9.0 + t * 0.7);
  c = mix(c, w * vec3(1.9, 1.9, 1.8), foam * lace * 0.5 * mix(0.5, 1.0, day));
  // White water. Rapids: the slope of the land under the water, carried in the vertex colour (blue; zero on flat water, so flat towns are untouched). A waterfall quad carries the direction the water runs instead (green, blue),
  // its steepness comes from the surface under the pixel, the steep face gets streaks that run down it, and the churn of the plunge pool (the depth near the foot of the fall is small) is broken white.
  float fall = step(0.001, vc.g);
  vec3 sn = cross(dFdx(p), dFdy(p));
  float steep = mix(smoothstep(0.1, 0.45, vc.b), smoothstep(0.02, 0.12, 1.0 - abs(sn.y) / max(length(sn), 1e-6)), fall);
  vec2 dir = normalize(vc.gb * 2.0 - 1.0 + 1e-5);
  float blot = 0.5 + 0.5 * sin(p.x * 7.0 + 2.0 * sin(p.z * 5.0 + t * 1.3)) * sin(p.z * 6.5 + t * 0.9 + 1.7 * sin(p.x * 4.0 - t));
  float across = dot(p.xz, vec2(-dir.y, dir.x)), streak = mix(blot, 0.5 + 0.5 * sin(across * 30.0 + 1.6 * sin(p.y * 9.0 + t * 2.4) + 2.0 * sin(across * 8.0)), fall);
  vec3 white = mix(w * 1.85, vec3(1.0), 0.8) * mix(0.45, 1.0, day);
  float dayF = mix(0.7, 1.0, day), sk = pow(streak, 2.2);
  // The face of a fall: the blue of the water shows through, with bright streaks running down it and a bright rounded highlight where it rolls over the lip.
  c = mix(c, w * vec3(0.55, 0.78, 1.05), fall * steep * 0.6);
  c = mix(c, white, steep * mix(0.5 + 0.4 * streak, 0.12 + 0.88 * sk, fall) * dayF);
  c += vec3(0.5, 0.55, 0.55) * fall * 4.0 * steep * (1.0 - steep) * 0.5 * dayF;
  // The plunge pool: a solid white core at the foot and soft round blobs of foam that thin out downstream (the depth value grows with the distance from the foot).
  float churn = fall * (1.0 - smoothstep(0.0, 0.85, d)), core = fall * (1.0 - smoothstep(0.0, 0.22, d));
  return mix(c, white, max(core * 0.9, churn * smoothstep(0.55, 0.8, blot * 0.9 + churn * 0.45)) * dayF);
}
vec3 riverFx(vec3 w, float d, vec3 p, float t) {
  return riverFxV(w, vec3(d, 0.0, 0.0), p, t);
}
`;
/** `lit` value that marks water vertices (animated and tinted in the shader; window thresholds are below 1). */
const WATER_LIT = 100;
/** `lit` value that marks meadow and sand tops: the fragment shader multiplies them by the ground's night tint (`uGround`, the very Color the scene's plinth and shore plane use), so they match the plinth and the shore plane at every hour. */
export const GROUND_LIT = 200;
/** `lit` of a bank vertex with no sand in it (stone: no ground tint); the value rises to GROUND_LIT with the sand mix, and the fragment shader scales the tint by it. Above 150, so it never takes the river's branch. */
const BANK_LIT = 151;
const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

/**
 * Renders the town: for every quad, a ground slot plus one building slot per level, each
 * resolved from its 4 corner states and deformed onto the quad. All cells of a chunk are
 * merged into one mesh; only chunks touched by an edit are rebuilt. The cells an edit
 * changes animate as a small separate mesh (pop-in / pop-out) and merge back afterwards.
 */
/** Roof colours are lifted (slate blue also towards the hero periwinkle); the baked tile tone then varies around 1. */
const ROOF_LIFT = 1.16;
export class Town {
  readonly group = new Group();
  private readonly chunks: Chunk[] = [];
  private readonly chunkOf: number[];
  private readonly slots: number;
  private readonly excluded = new Set<number>();
  private readonly anims: Anim[] = [];
  private readonly cache = new Map<string, Template>();
  /** Colours per building (anchor = lowest vertex id) and a per-vertex signature of them, to rebuild exactly the cells whose colours changed. */
  private colours = new Map<number, Colours>();
  private colourSig = new Int32Array(0);
  private readonly stoneTones = [PALETTE.stone, ...PALETTE.stones].map(rgb);
  private readonly wallTones = WALL_FAMILIES.map((f) => f.tones.map(rgb));
  private readonly roofTones = ROOF_COLOURS.map((r, k) => rgb(r.rgb).map((x, i) => Math.min(1, x * ROOF_LIFT) * (k === 0 ? 0.8 : 1) + (k === 0 ? [0.68, 0.8, 0.99][i]! * 0.2 : 0)) as [number, number, number]);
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
  /** Cell (quad * slots + slot) -> vertex carrying the building's one chimney / edge (owner * V + other) holding its one door. */
  private chimneys = new Map<number, number>();
  /** Cell (quad * slots + slot) -> vertex whose apex carries the building's cupola (archetype D). */
  private cupolas = new Map<number, number>();
  /** Per vertex, the roof plan fields that shape its cells; a change (a block grew, an archetype flipped) rebuilds the cells of the vertex. */
  private roofSigs = new Map<number, string>();
  private doors = new Map<number, number>();
  /** Same for garage doors, only for homes in `garageHomes` (households that own a car). */
  private garages = new Map<number, number>();
  private garageHomes = new Set<number>();
  /** Lambert in both looks: MeshStandardMaterial (roughness 0.85) cost 0.7 ms more per frame at the street camera (docs/status/rollout-s1.md) for no visible gain on matte vertex-coloured plaster. */
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly glow = { uHome: { value: 0 }, uShop: { value: 0 }, uGlow: { value: new Color(PALETTE.lamp).multiplyScalar(1.5) }, uOcc: { value: null as unknown as DataTexture }, uOccN: { value: 1 }, uTier: { value: null as unknown as DataTexture }, uTierN: { value: 1 }, uTime: { value: 0 }, uWater: { value: new Color(PALETTE.water) }, uGround: { value: new Color(1, 1, 1) } };
  private readonly occTex: DataTexture;
  /** Contact shadows: one soft dark ring on the grass around every building footprint (alpha vertex colours, one draw call). */
  private contact: Mesh | null = null;
  private contactDirty = false;
  private readonly contactMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  // ---- Distance tiers (see tiers.ts) ----
  /** Per quad column: tier shown, tier wanted (by distance), building cells (0 = ground only), and the bits of the near geometries that went stale (still shown until rebuilt). */
  private qTier = new Uint8Array(0);
  private qWant: Uint8Array = new Uint8Array(0);
  private qCells = new Uint8Array(0);
  private qStale = new Uint8Array(0);
  /** Quad centre (world x, z) and half height of its tallest column. */
  private qPos = new Float32Array(0);
  private qHalf = new Float32Array(0);
  /** Ground height anywhere (grid space), for the contact rings. */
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
  private tints!: { value: Vector4 }[];
  private pinned: number | null = null;
  private assignCam = { x: 1e9, y: 0, z: 0 };
  private assignDirty = true;
  private nearDirty = false;
  private nearAge = 0;
  /** Idle build budget per frame in ms (tier 1 and 0 geometry of quads that moved into a ring). */
  budgetMs = TIERS.budgetMs;

  /**
   * Lit windows: emissive Lamp Glow on glass whose per-window threshold is below the current level, and the river tint. `clip` (far copy) is the tier threshold
   * above which a column is not drawn: its triangles are collapsed in the vertex shader (tier texture, indexed by the `tq` attribute), so no fragment ever discards.
   * `tint` (debug) replaces the colour by (rgb, mix amount).
   */
  private patch(m: MeshLambertMaterial, clip: number | null, tint: { value: Vector4 } | null): void {
    m.customProgramCacheKey = () => `town${clip ?? 'x'}${tint ? 't' : ''}`;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.glow);
      if (tint) sh.uniforms.uTint = tint;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float lit;\nattribute float bid;\nvarying float vLit;\nvarying float vBid;\nvarying vec3 vWp;\n' + (clip === null ? '' : 'attribute float tq;\nuniform sampler2D uTier;\nuniform float uTierN;\n'))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;\nvBid = bid;\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;');
      if (clip !== null) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nif (texture2D(uTier, vec2((floor(tq + 0.5) + 0.5) / uTierN, 0.5)).r > ${clip.toFixed(2)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + RIVER_TINT + 'varying float vLit;\nvarying float vBid;\nuniform sampler2D uOcc;\nuniform float uOccN;\nuniform float uHome;\nuniform float uShop;\nuniform vec3 uGlow;\nvarying vec3 vWp;\nuniform float uTime;\nuniform vec3 uWater;\nuniform vec3 uGround;' + (tint ? '\nuniform vec4 uTint;' : ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (vLit > 150.0) diffuseColor.rgb *= mix(vec3(1.0), uGround, clamp((vLit - 150.0) / 50.0, 0.0, 1.0));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat kLit = abs(vLit);\nfloat occ = vLit < 0.0 ? 1.0 : texture2D(uOcc, vec2((floor(vBid + 0.5) + 0.5) / uOccN, 0.5)).r;\ntotalEmissiveRadiance += (vLit == 0.0 || vLit > 50.0) ? vec3(0.0) : uGlow * occ * smoothstep(kLit - 0.08, kLit, vLit < 0.0 ? uShop : uHome);')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (vLit > 50.0 && vLit < 150.0) gl_FragColor.rgb = riverFxV(uWater, vColor.rgb, vWp, uTime);' + (tint ? '\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uTint.rgb, uTint.a);' : ''));
    };
  }

  constructor(private readonly grid: Grid, private readonly occ: Occupancy, scene: Scene) {
    scene.add(this.group);
    this.groundAt = makeGroundAt(grid, occ);
    const ground = scene.userData.groundColor as Color | undefined; // (the scene's ground material colour: its night tint, shared by reference)
    if (ground) this.glow.uGround.value = ground;
    this.occTex = new DataTexture(new Uint8Array(grid.vertexCount * occ.maxFloors).fill(255), grid.vertexCount * occ.maxFloors, 1, RedFormat);
    this.occTex.unpackAlignment = 1;
    this.occTex.minFilter = this.occTex.magFilter = NearestFilter;
    this.occTex.needsUpdate = true;
    this.glow.uOcc.value = this.occTex;
    this.glow.uOccN.value = grid.vertexCount * occ.maxFloors;
    this.patch(this.material, null, null);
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
      this.chunkOf[q] = this.chunks.indexOf(c);
    }
    this.colourSig = new Int32Array(grid.vertexCount);
    this.vertexNeighbors = vertexNeighbors(grid);
    this.ring = angularRing(grid.positions, this.vertexNeighbors);
    this.roofs_ = makeRoofs(this.ring, (v) => occ.floors(v), undefined, (v) => occ.hasRoad(v));
    this.shopCell = new Uint8Array(grid.vertexCount * occ.maxFloors);
    this.unit = new Int32Array(grid.vertexCount * occ.maxFloors).fill(-1);
    this.comp = new Int32Array(grid.vertexCount).fill(-1);
    this.initTiers();
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === LAND && grid.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== LAND))) this.coastLand.push(v);
    // The scene cuts the plinth out under every quad with a water vertex and the terrain mesh (render/sea.ts) is the meadow there; the town reports those holes from its first build, not only after an edit nearby.
    for (let q = 0; q < grid.quadCount; q++) if ([0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== LAND)) this.qDirty.add(q);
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
      const st = this.states(q, 0);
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
      if (w >= 0 && hash(v, 83) % 2 === 0) quay.set(w, v); else head.add(v);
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
    for (let v = 0; v < V; v++) {
      const c = comp[v]! >= 0 ? this.colours.get(comp[v]!) : undefined, sig = c ? (c.wall + 1) | ((c.upper + 1) << 4) | (c.roof << 8) | (1 << 16) | (this.stoneFamilyOf(comp[v]!) << 17) : 0;
      if (sig !== this.colourSig[v]) { this.colourSig[v] = sig; for (const q of grid.vertexQuads[v]!) this.markDirty(q); }
    }
    const shopCell = new Uint8Array(V * occ.maxFloors);
    for (let l = 0; l < occ.maxFloors; l++) for (let v = 0; v < V; v++) if (occ.solid(v, l) && occ.isShopCell(v, l)) shopCell[l * V + v] = 1;
    const chimneys = new Map<number, number>(), doors = new Map<number, number>(), cupolas = new Map<number, number>();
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
        else if (r.ends.length && (r.shoulder || hash(v, 97) % 100 < CHIMNEY_GABLE_CHANCE * 100)) {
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
      if (!special && !gabled && hash(bv[0]!, 98) % 100 < CHIMNEY_HIP_CHANCE * 100) for (const v of bv) {
        const roofSlot = occ.floors(v) + 1;
        for (const q of grid.vertexQuads[v]!) {
          const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
          const st = this.states(q, roofSlot);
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
    for (const b of buildings) if (b.door) doors.set(b.door.q * this.slots + 1 + (b.door.level ?? 0), b.door.v * V + b.door.n);
    const diff = (a: Map<number, number>, b: Map<number, number>) => {
      for (const [key, val] of a) if (b.get(key) !== val) this.markDirty(Math.floor(key / this.slots));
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
    this.contactDirty = true;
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

  /** Canonical arm of `vid` that lies on the grid edge packed as owner * V + other, or -1. */
  private armOf(edge: number | undefined, vid: number[]): number {
    if (edge === undefined) return -1;
    const V = this.grid.vertexCount, o = Math.floor(edge / V), n = edge % V;
    return [0, 1, 2, 3].find((i) => { const u = vid[i]!, w = vid[(i + 1) % 4]!; return (u === o && w === n) || (u === n && w === o); }) ?? -1;
  }

  /** Bit i set: the wall on arm i faces another building across empty ground within one cell, so it gets no windows (road-facing walls keep them). */
  private blindArms(vid: number[], st: States, level: number): number {
    let m = 0;
    for (let i = 0; i < 4; i++) {
      const a = st[i]!, b = st[(i + 1) % 4]!;
      if (!((a === 2 && b < 2) || (b === 2 && a < 2))) continue;
      const own = a === 2 ? vid[i]! : vid[(i + 1) % 4]!, n = a === 2 ? vid[(i + 1) % 4]! : vid[i]!;
      if (facesBuilding(this.occ, this.vertexNeighbors, this.comp, own, n, level)) m |= 1 << i;
    }
    return m;
  }

  /** Gable ends of the roof corners of a cell (see RoofCtx.gable), from each vertex's roof plan (town/roofs.ts). */
  private gableMask(vid: number[]): number {
    let m = 0;
    for (let k = 0; k < 4; k++) {
      const { ends } = this.roofs_.roof(vid[k]!);
      if (ends.includes(vid[(k + 1) % 4]!)) m |= 1 << k;
      if (ends.includes(vid[(k + 3) % 4]!)) m |= 1 << (4 + k);
    }
    return m;
  }

  /** Shingle style of the building holding vertex v: by the district of its anchor (lowest vertex id), so a street reads coherently. */
  shingleAt(v: number): number {
    const c = this.comp[v]!;
    return c < 0 ? 0 : shingleOfDistrict(districtOf(this.grid.positions[c * 2]!, this.grid.positions[c * 2 + 1]!));
  }

  /** Stone family of the building holding vertex v (one family per building, from its anchor): an index into `PALETTE.stone` + `PALETTE.stones`. */
  private stoneFamilyAt(v: number): number {
    return this.stoneFamilyOf(this.comp[v]!);
  }

  private stoneFamilyOf(c: number): number {
    return c < 0 ? 0 : stoneFamily((hash(c, 77) % 1000) / 1000);
  }

  private stoneRgb(v: number): [number, number, number] {
    return this.stoneTones[this.stoneFamilyAt(v)]!;
  }

  private roofRgb(v: number): [number, number, number] {
    return this.roofTones[this.colours.get(this.comp[v]!)?.roof ?? 0]!;
  }

  /**
   * Paint tool: give every floor of the building (connected block) holding vertex v the wall family `family` (an index into WALL_FAMILIES), or -1 to return it to the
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
    return this.colours.get(this.comp[v]!);
  }

  /** Wall colour of vertex v at a level: its building's family (the upper family from the second floor up on two-tone buildings), one of three tones by vertex hash. */
  wallColour(v: number, level: number): [number, number, number] {
    const c = this.colours.get(this.comp[v]!), painted = this.occ.paint(v, level);
    const fam = painted >= 0 ? painted : c ? (level >= 1 && c.upper >= 0 ? c.upper : c.wall) : 0;
    return this.wallTones[fam]![hash(v, 1) % 3]! as [number, number, number];
  }

  /** Corner states of a slot (0 = ground slot, n = building level n-1). */
  private states(q: number, slot: number): States {
    const v = (k: number) => this.grid.quads[q * 4 + k]!;
    const s = (k: number) => (slot === 0 ? (this.quayOf.has(v(k)) ? CAUSEWAY : this.occ.ground(v(k))) : this.occ.corner(v(k), slot - 1));
    return [s(0), s(1), s(2), s(3)];
  }

  private codes(q: number): number[] {
    return Array.from({ length: this.slots }, (_, s) => {
      const st = this.states(q, s);
      return groundCode(st);
    });
  }

  /** Key and maker of the ground template of quad q (`pick`, `vid`: its canonical pick and the vertices in canonical order). */
  private groundSpec(q: number, pick: Pick, vid: number[], tier = 0): { key: string; make: () => Template } {
    const { occ } = this;
    // Dashed centre line on edges between two road vertices that have exactly two road neighbours each.
    const plain = (v: number) => this.vertexNeighbors[v]!.filter((n) => occ.hasRoad(n)).length === 2;
    let lines = 0;
    for (let i = 0; i < 4; i++) {
      const u = vid[i]!, w = vid[(i + 1) % 4]!;
      if (occ.hasRoad(u) && occ.hasRoad(w) && plain(u) && plain(w)) lines |= 1 << i;
    }
    const ga = this.armOf(this.garages.get(q * this.slots + 1), vid), apron = ga < 0 ? 0 : 1 << ga;
    let pier: PierOpts | undefined, pk = '';
    if (vid.some((v) => occ.hasPier(v))) {
      // Deck edges (pier to pier, or pier to a land road: the shore joint); a pier that connects to at most one thing is an end, drawn by the first quad of its vertex; its detail is a lantern or a bollard by hash.
      const link = (v: number, n: number) => occ.hasPier(v) && occ.deckEdge(v, n);
      let edges = 0, ends = 0, endVar = 0;
      for (let i = 0; i < 4; i++) { const u = vid[i]!, w = vid[(i + 1) % 4]!; if (link(u, w) || link(w, u)) edges |= 1 << i; }
      vid.forEach((v, k) => {
        if (!occ.hasPier(v) || this.grid.vertexQuads[v]![0] !== q) return;
        if (this.vertexNeighbors[v]!.filter((n) => link(v, n)).length <= 1) { ends |= 1 << k; if (hash(v, 61) % 2) endVar |= 1 << k; }
      });
      // The stair of a stilt house door in this cell: the rail leaves a gap exactly there.
      const stairs: PierStair[] = [], de = this.armOf(this.doors.get(q * this.slots + 2), vid);
      if (de >= 0) stairs.push({ arm: de, owner: this.occ.stilted(vid[de]!, 0) ? de : (de + 1) % 4 });
      pier = { edges, ends, endVar, seed: hash(q, 5) % 16, lod: tier === 2, stairs };
      pk = `:p${edges}.${ends}.${endVar}.${pier.seed}.${tier === 2 ? 1 : 0}.${stairs.map((s) => s.arm * 4 + s.owner).join(',')}`;
    }
    const head = vid.reduce((m, v, k) => m | (this.headAt.has(v) ? 1 << k : 0), 0);
    // Waterfall edges (render/falls.ts): the code of each canonical edge, base 3.
    let fall = 0;
    if (occ.relief) for (let i = 0; i < 4; i++) fall += fallCode(this.grid, occ, vid[i]!, vid[(i + 1) % 4]!) * 3 ** i;
    // River mouths (#60): the banks of the last river quads before a mouth ease into the beach; the code is 1 + the river steps from the mouth vertex of each corner, base 4 (modules/ground.ts).
    let blend = 0;
    if (vid.some((v) => occ.hasRiver(v))) vid.forEach((v, k) => { const g = this.mouthSteps(v); if (g >= 0) blend += (g + 1) * 4 ** k; });
    return { key: `g${pick.kind}:${lines}:${apron}${pk}${head ? ':h' + head : ''}${fall ? ':f' + fall : ''}${blend ? ':m' + blend : ''}`, make: () => groundTemplate(pick.canon, lines, apron, pier, head, fall, blend) };
  }

  /** River steps from river vertex v to the nearest river mouth (0 at the mouth vertex itself), up to two; -1 when v is no river or too far. */
  private mouthSteps(v: number): number {
    const { occ } = this;
    if (!occ.hasRiver(v)) return -1;
    if (occ.mouthSea(v) >= 0) return 0;
    const near = this.vertexNeighbors[v]!.filter((n) => occ.hasRiver(n));
    if (near.some((n) => occ.mouthSea(n) >= 0)) return 1;
    return near.some((n) => this.vertexNeighbors[n]!.some((m) => occ.hasRiver(m) && occ.mouthSea(m) >= 0)) ? 2 : -1;
  }

  /** Append the geometry of one cell. Returns false if the cell is empty. */
  /** `tier`: 0 full detail, 1 mid, 2 far (the light copy). */
  private appendCell(q: number, slot: number, g: Geo, tier = 0): boolean {
    const st = this.states(q, slot);
    if (!(st[0] | st[1] | st[2] | st[3]) || (slot === 0 && st.every((x) => x === SEA))) return false; // empty, or open sea (drawn by the scene's sea and seabed)
    const pick = slot === 0 ? pickGround(st) : pickModule(st);
    const level = slot - 1;
    const h = hash(q, slot);
    const variant = h % 3;
    const { quads } = this.grid;
    const vid = [0, 1, 2, 3].map((k) => quads[q * 4 + pick.perm[k]!]!);
    const cell = q * this.slots + slot;
    let key: string, make: () => Template;
    if (slot === 0) {
      ({ key, make } = this.groundSpec(q, pick, vid, tier));
    } else {
      const doorArm = this.armOf(this.doors.get(cell), vid), stair = doorArm >= 0 && slot > 1, garageArm = this.armOf(this.garages.get(cell), vid);
      let chimney = -1, finial = -1, chimMode = 0, chimSide = 0;
      const cv = this.chimneys.get(cell);
      if (cv !== undefined) {
        const k = vid.indexOf(Math.floor(cv / 4)), mode = cv % 4;
        if (mode === 3) finial = k; else { chimney = k; chimMode = mode; }
      }
      const ground = slot === 1;
      const wet = ground ? vid.reduce((m, v, k) => m | (this.occ.hasRiver(v) ? 1 << k : 0), 0) : 0;
      const work = vid.reduce((m, v, k) => m | (this.shopCell[level * this.grid.vertexCount + v] ? 1 << k : 0), 0);
      const blind = this.blindArms(vid, pick.canon, level);
      const seed = (h >>> 5) % 16, gable = this.gableMask(vid), cap = (v: number) => this.occ.isGap(v, level), terr = vid.reduce((m, v, k) => m | (pick.canon[k] === 1 && (cap(v) || this.roofs_.terrace(v)) ? 1 << k : 0), 0); // a storey with a gap above it is capped by a terrace deck, like any roof beside a taller wall
      // Per-vertex roof plan: rise, row-gable valleys, shoulders, tower cones.
      let valley = 0, shoulder = 0, tower = 0;
      const shingle = vid.map((v) => this.shingleAt(v));
      const rise = vid.map((v, k) => (pick.canon[k] === 1 ? Math.round(this.roofs_.roof(v).rise * 20) / 20 : 1));
      vid.forEach((v, k) => {
        if (pick.canon[k] !== 1 || cap(v)) return;
        const r = this.roofs_.roof(v), sN = vid[(k + 1) % 4]!, tN = vid[(k + 3) % 4]!;
        if (r.valleys.includes(sN)) valley |= 1 << k;
        if (r.valleys.includes(tN)) valley |= 1 << (4 + k);
        if (r.shoulder && r.ends.includes(sN)) shoulder |= 1 << k;
        if (r.shoulder && r.ends.includes(tN)) shoulder |= 1 << (4 + k);
        if (r.kind === 'cone') tower |= 1 << k;
      });
      // Gambrel/mansard corners, half-hip ends, wide-hall ridge borders, cupola, dormer probability by archetype, porch over the front door.
      let prof = 0, half = 0, wide = 0, bell = 0, cupola = -1, dormerP = 0.4, porch = false, gw = 0;
      vid.forEach((v, k) => {
        if (pick.canon[k] !== 1 || cap(v) || this.roofs_.terrace(v)) return;
        const r = this.roofs_.roof(v), sN = vid[(k + 1) % 4]!, tN = vid[(k + 3) % 4]!;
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
      const cv2 = this.cupolas.get(cell);
      if (cv2 !== undefined) cupola = vid.indexOf(cv2);
      if (doorArm >= 0) { const own = pick.canon[doorArm] === 2 ? doorArm : (doorArm + 1) % 4; porch = this.roofs_.roof(vid[own]!).porch && !((work >> own) & 1) && !stair; }
      // Tower walls get a stone band at the top of every second floor, except the top floor: the band is as tall as the wall and would poke through the eave of the roof above it.
      const bands = level % 2 === 1 ? vid.reduce((m, v, k) => m | (pick.canon[k] === 2 && this.occ.floors(v) > level + 1 && this.roofs_.roof(v).kind === 'cone' ? 1 << k : 0), 0) : 0;
      const towerWalls = vid.reduce((m, v, k) => m | (pick.canon[k] === 2 && this.roofs_.roof(v).kind === 'cone' ? 1 << k : 0), 0);
      if (chimney >= 0 && chimMode === 1) { const pv = this.roofs_.roof(vid[chimney]!).party; chimSide = pv.includes(vid[(chimney + 1) % 4]!) ? 0 : 1; }
      if (chimney >= 0 && chimMode === 2) chimSide = (gable >> chimney) & 1 ? 0 : 1;
      const ft = ground ? this.footingOf(q, pick, vid, doorArm, garageArm, blind) : null; // (a hillside ground floor: foundation depth and raised openings, render/slope.ts)
      key = `b${pick.kind}:${variant}:${doorArm}:${garageArm}:${blind}:${chimney}:${ground ? 1 : 0}:${work}:${seed}:${gable}:${terr}:${valley}:${shoulder}:${tower}:${finial}:${bands}:${towerWalls}:${chimMode}:${chimSide}:${rise.join(',')}:${shingle.join('')}:${prof}:${bell}:${half}:${wide}:${cupola}:${dormerP}:${porch ? 1 : 0}:${gw}:${wet}:${stair ? 1 : 0}:${ft ? ft.found + ':' + ft.lifts.map((l) => Math.round(l * 100)).join(',') : ''}:${tier}`;
      make = () => buildingTemplate(pick.canon, variant, { found: ft?.found, lifts: ft?.lifts, doorArm, garageArm, blind, chimney, ground, work, seed, gable, terr, valley, shoulder, tower, finial, bands, towerWalls, chimMode, chimSide, rise, shingle, lod: tier === 2, mid: tier === 1, prof, bell, half, wide, cupola, dormerP, porch, gw, wet, stair });
    }
    return this.place(key, make, q, slot, pick, vid, g);
  }

  /** Foundation and raised openings of the ground floor of quad q on a slope (null on level ground), see `footing`. */
  private footingOf(q: number, pick: Pick, vid: number[], doorArm: number, garageArm: number, blind: number): Footing | null {
    const { occ } = this, hq = [0, 1, 2, 3].map((c) => occ.groundY(this.grid.quads[q * 4 + c]!));
    if (!occ.relief) return null;
    const baseY = occ.groundY(vid.find((v) => occ.solid(v, 0)) ?? vid.find((v) => occ.floors(v) > 0) ?? vid[0]!);
    return hq.every((h) => h === baseY) ? null : footing(hq, frameOf(pick.perm), baseY, pick.canon, (k) => occ.hasRoad(vid[k]!), doorArm, garageArm, blind);
  }

  /** Stilt frame of a cell: the posts and beams under a floor over a gap (#30). Over water the open level 0 of a house in the shallows is such a gap (#35) and its posts run to the seabed. */
  private stiltSpecs(q: number, slot: number, tier: number): { key: string; make: () => Template; pick: Pick; vid: number[] }[] {
    const level = slot - 1, { quads, terrain } = this.grid, vid = [0, 1, 2, 3].map((k) => quads[q * 4 + k]!);
    const out: { key: string; make: () => Template; pick: Pick; vid: number[] }[] = [];
    // Corners standing in water (or on the dry beach of the shallows): their posts run to the seabed instead of standing on a deck or the meadow.
    const wet = level === 0 ? vid.reduce((m, v, k) => m | (terrain[v] !== LAND ? 1 << k : 0), 0) : 0;
    let open = 0, above = 0;
    vid.forEach((v, k) => { if (this.occ.isGap(v, level)) { open |= 1 << k; if (this.occ.solid(v, level + 1)) above |= 1 << k; } });
    if (!open) return out;
    // The floor the gap carries: open corners count as floor, so the outline (where the posts and girders go) is known on every level of a tall gap.
    const low = this.states(q, slot), foot = level === 0 || low.includes(1); // the posts stand on the ground, or on the deck that caps the storey below
    // The floor an open corner carries is the first solid level above it; its outline (there) is what its posts and the girders follow, on every level of a tall gap.
    const carried = (k: number) => { const v = vid[k]!; let l = level + 1; while (l < this.occ.floors(v) && !this.occ.solid(v, l)) l++; return l; };
    const as = (k: number) => this.states(q, carried(k) + 1).map((x, j) => (j === k || ((open >> j) & 1 && carried(j) === carried(k)) ? 2 : x)) as unknown as States;
    let posts = 0;
    for (let k = 0; k < 4; k++) if ((open >> k) & 1 && ownsOutline(as(k), k)) posts |= 1 << k;
    const lt = Math.min(...[0, 1, 2, 3].filter((k) => (open >> k) & 1).map(carried));
    const up = this.states(q, lt + 1).map((x, k) => (((open >> k) & 1) ? 2 : x)) as unknown as States;
    const sink = open & wet;
    const key = `s${open}:${above}:${posts}:${low.join('')}:${up.join('')}:${foot ? 1 : 0}:${sink}:${tier}`;
    out.push({ key, make: () => stiltTemplate(open, above, up, low, { ground: foot, lod: tier === 2, mid: tier === 1, posts, sink }), pick: { kind: 0, perm: [0, 1, 2, 3], mirror: false, canon: up }, vid });
    return out;
  }

  /** Stilts of a cell: posts, beams and the soffit under the floor above (modules/stilts.ts). Returns false if the cell holds none. */
  private appendStilts(q: number, slot: number, g: Geo, tier: number): boolean {
    let any = false;
    for (const s of this.stiltSpecs(q, slot, tier)) any = this.place(s.key, s.make, q, slot, s.pick, s.vid, g) || any;
    return any;
  }

  /** Every post spec of a quad worth listing: the stilt frames of the ground storey and its gaps (slot >= 1), and the pier cell of the ground slot (slot 0). */
  private postSpecs(q: number, tier: number): { slot: number; key: string; make: () => Template; vid: number[] }[] {
    const out: { slot: number; key: string; make: () => Template; vid: number[] }[] = [], { quads } = this.grid;
    for (let slot = 1; slot < this.slots - 1; slot++) for (const s of this.stiltSpecs(q, slot, tier)) out.push({ slot, key: s.key, make: s.make, vid: s.vid });
    if ([0, 1, 2, 3].some((k) => this.occ.hasPier(quads[q * 4 + k]!))) {
      const st = this.states(q, 0), pick = pickGround(st), vid = [0, 1, 2, 3].map((k) => quads[q * 4 + pick.perm[k]!]!), g = this.groundSpec(q, pick, vid, tier);
      out.push({ slot: 0, key: g.key, make: g.make, vid });
    }
    return out;
  }

  /** World position of the base of every stilt and pier post (tests): the centre of the post at its foot height and the height of its top; `wet` for a post that runs down to the seabed. */
  stiltFeet(): { x: number; y: number; top: number; z: number; q: number; level: number; wet: boolean; pier: boolean }[] {
    const out: { x: number; y: number; top: number; z: number; q: number; level: number; wet: boolean; pier: boolean }[] = [], gp = this.grid.positions;
    for (let q = 0; q < this.grid.quadCount; q++) for (const s of this.postSpecs(q, 0)) {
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
      for (const s of this.postSpecs(q, 0)) { // (tier 0: the post positions of the far copy differ a little on arcs)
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
      const st = this.states(q, 0), pick = pickGround(st), vid = [0, 1, 2, 3].map((k) => this.grid.quads[q * 4 + pick.perm[k]!]!), g = this.groundSpec(q, pick, vid, 0);
      let tpl = this.cache.get(g.key);
      if (!tpl) { tpl = g.make(); this.cache.set(g.key, tpl); }
      const at = (x: number, y: number, c: 0 | 1) => { const w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y]; return w.reduce((a, k, j) => a + k * gp[vid[j]! * 2 + c]!, 0); };
      for (const line of tpl.foam ?? []) out.push(line.map((p) => ({ x: at(p.x, p.y, 0), z: -at(p.x, p.y, 1), ox: at(p.ox, p.oy, 0), oz: -at(p.ox, p.oy, 1) })));
    }
    return out;
  }

  /** Map the template of `key` (built by `make` the first time) onto quad q at `slot`; the corners of the template sit on quad vertices vid[pick.perm]. */
  private place(key: string, make: () => Template, q: number, slot: number, pick: Pick, vid: number[], g: Geo): boolean {
    const { positions: gp } = this.grid, level = slot - 1, cell = q * this.slots + slot;
    let tpl = this.cache.get(key);
    if (!tpl) {
      tpl = make();
      this.cache.set(key, tpl);
    }
    if (!tpl.slot.length) return true;
    const V = this.grid.vertexCount, sv = vid.find((v) => this.occ.solid(v, level)), fv = vid.find((v) => this.occ.floors(v) > 0);
    const bid = slot === 0 ? 0 : sv !== undefined ? Math.max(0, this.unit[level * V + sv]!) : fv === undefined ? 0 : Math.max(0, this.unit[(this.occ.floors(fv) - 1) * V + fv]!);

    // Heights (v4 heights spec 2.3, 6.1): ground cells ride the smooth ground field of their four corners, building cells stand flat on the constant base of their level.
    const relief = this.occ.relief, hc = relief && slot === 0 ? vid.map((v) => this.occ.groundY(v)) : null;
    const flatG = hc !== null && hc[0] === hc[1] && hc[1] === hc[2] && hc[2] === hc[3], baseY = relief && slot > 0 ? this.occ.groundY(sv ?? fv ?? vid[0]!) : 0;
    // On a slope the ground template is cut along the creases of the plinth surface (render/slope.ts) and its vertices ride that surface (`latticeField`, in the quad's own frame `fr` with corner heights `hq`).
    const fr = hc !== null && !flatG ? frameOf(pick.perm) : null;
    const hq = fr ? [0, 1, 2, 3].map((c) => this.occ.groundY(this.grid.quads[q * 4 + c]!)) : null;
    if (fr) {
      const mask = creaseMask(hq!);
      if (mask) {
        const rk = `${key}|${fr.x0}${fr.ax}${fr.ay}${fr.y0}${fr.bx}${fr.by}|${mask}`;
        let rt = this.cache.get(rk);
        if (!rt) { rt = refineTemplate(tpl, fr, mask, KEEP_WHOLE); this.cache.set(rk, rt); }
        tpl = rt;
      }
    }
    // A waterfall quad: the water, its banks and the meadow beside them are lifted off the ground field (render/falls.ts), and the meadow is cut fine enough to follow.
    const fe = fr ? fallEdges(this.grid, this.occ, q) : null, lf = [0, 0], lg = [0, 0, 0, 0, 0, 0], lgOn = [false, false, false], fdir = fe ? this.fallDir(q, fe) : null;
    if (fe) {
      const sk = `${key}|${fr!.x0}${fr!.ax}${fr!.ay}${fr!.y0}${fr!.bx}${fr!.by}|${creaseMask(hq!)}|S`;
      let st = this.cache.get(sk);
      if (!st) { st = subdivide(tpl, FALL_MEADOW, 2); this.cache.set(sk, st); }
      tpl = st;
    }
    // A ground floor on a slope: the part of its template below the floor line (the foundation, the lower treads of a stoop) is cut at the plinth surface under it, and the contact shade rides that surface (`bfr`, `bhq`).
    const bfr = hc === null && relief && slot === 1 ? frameOf(pick.perm) : null, bhq = bfr ? [0, 1, 2, 3].map((c) => this.occ.groundY(this.grid.quads[q * 4 + c]!)) : null, onSlope = bhq !== null && !bhq.every((h) => h === baseY);
    const gx = vid.map((v) => gp[v * 2]!), gy = vid.map((v) => gp[v * 2 + 1]!);
    const bend = bendField(this.grid, q, vid, gx, gy), dq = [0, 0];
    // Quads with a strong bilinear twist would pull wall details off the wall: drop the loose ones (shutters, trim, ribs, steps); timber and iron stay so frames, posts, awnings and lanterns survive.
    const mean = (Math.hypot(gx[1]! - gx[0]!, gy[1]! - gy[0]!) + Math.hypot(gx[2]! - gx[1]!, gy[2]! - gy[1]!) + Math.hypot(gx[3]! - gx[2]!, gy[3]! - gy[2]!) + Math.hypot(gx[0]! - gx[3]!, gy[0]! - gy[3]!)) / 4;
    const twisted = Math.hypot(gx[0]! - gx[1]! + gx[2]! - gx[3]!, gy[0]! - gy[1]! + gy[2]! - gy[3]!) > TWIST_LIMIT * mean;
    // Meadow tops in water cells blend the plinth's per-corner colours (the scene's plinth is cut out under them).
    const corner = tpl.slot.includes(SLOT.MEADOW) ? vid.map((_v, k) => this.plinthColor(gx[k]!, -gy[k]!)) : null;
    const mc = [0, 0, 0, 0, 0, 0, 0, 0, 0], sn = [0, 0, 0, 0, 0, 0, 0, 0, 0], tn = tpl.nrm, tf = tpl.fade, QM = 1 / QUAD, smc = [0, 0, 0];
    const t = tpl.pos, w = [0, 0, 0, 0], p = new Array<number>(9), zs = [0, 0, 0];
    for (let i = 0; i < tpl.slot.length; i++) {
      const isMeadow = tpl.slot[i] === SLOT.MEADOW;
      for (let j = 0; j < 3; j++) {
        const X = t[(i * 3 + j) * 3]!, Y = t[(i * 3 + j) * 3 + 1]!, Z = t[(i * 3 + j) * 3 + 2]!;
        w[0] = (1 - X) * (1 - Y); w[1] = X * (1 - Y); w[2] = X * Y; w[3] = (1 - X) * Y;
        const jj = pick.mirror ? (j === 0 ? 0 : 3 - j) : j; // mirrored placement flips winding
        lgOn[jj] = false;
        p[jj * 3] = w[0]! * gx[0]! + w[1]! * gx[1]! + w[2]! * gx[2]! + w[3]! * gx[3]!;
        p[jj * 3 + 2] = -(w[0]! * gy[0]! + w[1]! * gy[1]! + w[2]! * gy[2]! + w[3]! * gy[3]!);
        if (bend) { bend(X, Y, dq); p[jj * 3] = p[jj * 3]! + dq[0]!; p[jj * 3 + 2] = p[jj * 3 + 2]! - dq[1]!; }
        if (fr) {
          // The land under the point after the street bend moved it sideways: the cell coordinates it now sits at (one Jacobian step of the bilinear warp).
          let sX = X, sY = Y;
          if (bend) {
            const xX = (1 - Y) * (gx[1]! - gx[0]!) + Y * (gx[2]! - gx[3]!), xY = (1 - X) * (gx[3]! - gx[0]!) + X * (gx[2]! - gx[1]!), yX = (1 - Y) * (gy[1]! - gy[0]!) + Y * (gy[2]! - gy[3]!), yY = (1 - X) * (gy[3]! - gy[0]!) + X * (gy[2]! - gy[1]!);
            const dj = xX * yY - xY * yX || 1e-9;
            sX += (yY * dq[0]! - xY * dq[1]!) / dj; sY += (-yX * dq[0]! + xX * dq[1]!) / dj;
          }
          const xq = fr.x0 + fr.ax * sX + fr.ay * sY, yq = fr.y0 + fr.bx * sX + fr.by * sY;
          p[jj * 3 + 1] = Z + latticeField(hq![0]!, hq![1]!, hq![2]!, hq![3]!, xq, yq);
          if (fe) {
            const lw = liftWeight(tpl.slot[i]!, Z);
            if (lw >= 0) { fallLift(hq!, fe, xq, yq, lf); p[jj * 3 + 1] = p[jj * 3 + 1]! + lf[0]! + lw * (lf[1]! - lf[0]!); }
            if (tpl.slot[i] === SLOT.MEADOW) { lgOn[jj] = true; this.liftGrad(hq!, fe, q, xq, yq, lg, jj * 2); } // (the lifted meadow shades smooth)
          }
        } else {
          p[jj * 3 + 1] = slot === 0 ? Z + (hc === null ? 0 : hc[0]!) : baseY + (level + Z) * FLOOR_HEIGHT;
          if (onSlope && (Z < -1e-6 || tpl.slot[i] === SLOT.SKIRT)) {
            let sX = X, sY = Y;
            if (bend) { // (the land under the point after the street bend moved it, as for ground cells)
              const xX = (1 - Y) * (gx[1]! - gx[0]!) + Y * (gx[2]! - gx[3]!), xY = (1 - X) * (gx[3]! - gx[0]!) + X * (gx[2]! - gx[1]!), yX = (1 - Y) * (gy[1]! - gy[0]!) + Y * (gy[2]! - gy[3]!), yY = (1 - X) * (gy[3]! - gy[0]!) + X * (gy[2]! - gy[1]!);
              const dj = xX * yY - xY * yX || 1e-9;
              sX += (yY * dq[0]! - xY * dq[1]!) / dj; sY += (-yX * dq[0]! + xX * dq[1]!) / dj;
            }
            const g = latticeField(bhq![0]!, bhq![1]!, bhq![2]!, bhq![3]!, bfr!.x0 + bfr!.ax * sX + bfr!.ay * sY, bfr!.y0 + bfr!.bx * sX + bfr!.by * sY);
            p[jj * 3 + 1] = Z < -1e-6 ? Math.max(p[jj * 3 + 1]!, g - FOUND_SINK) : g + Z * FLOOR_HEIGHT;
          }
        }
        zs[jj] = Z;
        sn[jj * 3] = 0; sn[jj * 3 + 1] = 0; sn[jj * 3 + 2] = 0; smc[jj] = 0;
        if (tn) {
          const mx = tn[(i * 3 + j) * 3]!, my = tn[(i * 3 + j) * 3 + 1]!, mz = tn[(i * 3 + j) * 3 + 2]!;
          if (mx !== 0 || my !== 0 || mz !== 0) {
            // Smooth normal (metric cell frame) onto the real quad: inverse transpose of the bilinear warp's Jacobian.
            const a = ((1 - Y) * (gx[1]! - gx[0]!) + Y * (gx[2]! - gx[3]!)) * QM, b = ((1 - X) * (gx[3]! - gx[0]!) + X * (gx[2]! - gx[1]!)) * QM;
            const c = ((1 - Y) * (gy[1]! - gy[0]!) + Y * (gy[2]! - gy[3]!)) * QM, d = ((1 - X) * (gy[3]! - gy[0]!) + X * (gy[2]! - gy[1]!)) * QM;
            const det = a * d - b * c || 1e-9;
            smc[jj] = Math.round(Math.hypot(mx, my, mz));
            let hx = (d * mx - c * my) / det, hy = (-b * mx + a * my) / det;
            // Border fade in world space: remove (1 - f) of the slope across the world line of the border (the world perpendicular to the border's own direction, the same
            // for both cells that share it), keeping the slope along it: the normal on a shared border then depends on the border alone.
            const fo = (i * 3 + j) * 4, esx = tf?.[fo + 2] ?? 0, esy = tf?.[fo + 3] ?? 0;
            if (tf && tf[fo]! < 0) {
              // Plaster: towards the middle of the wall edge tilt the horizontal normal onto the world direction of the grid edge, which both cells that share the wall agree on (their arms meet at an angle on the irregular grid).
              const ex = a * esx + b * esy, ey = c * esx + d * esy, el = Math.hypot(ex, ey) || 1, hl = Math.hypot(hx, hy) || 1, k = -tf[fo]!;
              let tx = (1 - k) * (hx / hl) + k * (ex / el), ty = (1 - k) * (hy / hl) + k * (ey / el);
              const tl = Math.hypot(tx, ty) || 1;
              hx = (tx / tl) * hl; hy = (ty / tl) * hl;
            } else if (esx !== 0 || esy !== 0) {
              const cut = (ux: number, uy: number, keep: number) => { // u: canonical unit direction of the border line
                const ex = a * ux + b * uy, ey = c * ux + d * uy, el = Math.hypot(ex, ey) || 1, px = -ey / el, py = ex / el, dp = hx * px + hy * py;
                hx -= (1 - keep) * dp * px; hy -= (1 - keep) * dp * py;
              };
              cut(-esy, esx, tf![fo]!); // s = 0 border runs along the t axis (the s axis turned 90 degrees)
              cut(esx, esy, tf![fo + 1]!); // t = 0 border runs along the s axis
              const m = Math.max(tf![fo]!, tf![fo + 1]!); // near a corner of the border grid both borders are close: the roof flattens (the same factor from every cell that shares the corner)
              hx *= m; hy *= m;
            }
            smc[jj] = Math.round(Math.hypot(mx, my, mz));
            sn[jj * 3] = hx; sn[jj * 3 + 1] = mz; sn[jj * 3 + 2] = -hy;
          }
        }
        if (isMeadow) for (let n = 0; n < 3; n++) mc[jj * 3 + n] = w[0]! * corner![0]![n]! + w[1]! * corner![1]![n]! + w[2]! * corner![2]![n]! + w[3]! * corner![3]![n]!;
      }
      const ux = p[3]! - p[0]!, uy = p[4]! - p[1]!, uz = p[5]! - p[2]!, vx = p[6]! - p[0]!, vy = p[7]! - p[1]!, vz = p[8]! - p[2]!;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-12) continue;
      nx /= nl; ny /= nl; nz /= nl;
      const s = tpl.slot[i]!;
      if (twisted && (s === SLOT.SHUTTER || s === SLOT.TRIM || s === SLOT.RIB || s === SLOT.STEP)) continue;
      const roof = s >= 4 && s < 8, skirt = s === SLOT.SKIRT;
      // Up-facing ground on a slope (road, kerb and sidewalk tops, lane lines, meadow) takes the plinth's smooth normal from the slope of the ground field, so the pieces it was cut into shade as one surface (and match the plinth). Ground cells with level corners take it too (it is straight up there): a road template's slight camber tilts single triangles by a few degrees, and flat shading shows them as facets at a low sun (R5 #87 follow-up).
      const lie = (fr !== null || slot === 0) && ny > 0.9 && (s === SLOT.ROAD || s === SLOT.SIDEWALK || s === SLOT.CURB || s === SLOT.LINE || s === SLOT.MEADOW);
      const o = g.split && DETAIL_SLOTS.has(s) ? (g.det ??= newGeo()) : g;
      const lit = s === SLOT.WATER ? WATER_LIT : s === SLOT.MEADOW || s === SLOT.SAND || s === SLOT.BANKMIX || s === SLOT.BANKWET ? GROUND_LIT : s === SLOT.GLASS || s === SLOT.SHOPGLASS ? (s === SLOT.GLASS ? 1 : -1) * (0.1 + 0.9 * ((hash(cell, i >> 1) % 1000) / 1000)) : s === SLOT.LAMP ? 0.04 + 0.1 * ((hash(cell, i >> 1) % 1000) / 1000) : 0;
      const base = s < 4 ? this.wallColour(vid[s]!, level) : s >= SLOT.STONEB && s < SLOT.STONEB + 4 ? this.stoneRgb(vid[s - SLOT.STONEB]!) : roof ? this.roofRgb(vid[s - 4]!) : skirt ? null : s === SLOT.MEADOW ? null : FIXED[s]!;
      for (let j = 0; j < 3; j++) {
        // Baked ambient occlusion (warm, not grey): wall bases, the ground beside them; roofs and parts carry their own in `shade`.
        let occl = 0;
        let c = base ?? meadowColor(p[j * 3]!, p[j * 3 + 2]!, tmp).toArray(); // (meadow tops take the ground field at every vertex, as the shore plane does per pixel: no corner blend that could differ from it)
        if (skirt) occl = 0.7 * Math.min(1, Math.max(0, (zs[j]! - 0.02) / 0.01));
        else if (slot === 1 && s !== SLOT.ROAD && !roof) occl = 0.85 * Math.max(0, 1 - Math.max(0, zs[j]!) / AO_Z);
        let sh = tpl.shade[i * 3 + (j === 0 ? 0 : pick.mirror ? 3 - j : j)]!, mix = 0;
        if (s === SLOT.MEADOW || s === SLOT.BANKMIX || s === SLOT.BANKWET) { mix = sandMix(sh); sh = 1; } // (the shade of these carries the sand mix of a river bank easing into the beach)
        occl += Math.max(0, 1 - sh);
        const lighter = Math.max(1, sh);
        if (mix > 0) { const to = MIX_TO[s]!; c = [c[0]! + (to.r - c[0]!) * mix, c[1]! + (to.g - c[1]!) * mix, c[2]! + (to.b - c[2]!) * mix]; }
        o.pos.push(p[j * 3]!, p[j * 3 + 1]!, p[j * 3 + 2]!);
        const k3 = j * 3, sl = Math.hypot(sn[k3]!, sn[k3 + 1]!, sn[k3 + 2]!);
        if (sl > 1e-9 && (sn[k3]! * nx + sn[k3 + 1]! * ny + sn[k3 + 2]! * nz) > 0) { o.nor.push(sn[k3]! / sl, sn[k3 + 1]! / sl, sn[k3 + 2]! / sl); o.sm.push(smc[j]!); }
        else if (lgOn[j]) { const sx = p[j * 3]!, sy = -p[j * 3 + 2]!, gX = (this.groundAt(sx + 0.02, sy) - this.groundAt(sx - 0.02, sy)) / 0.04 + lg[j * 2]!, gZ = (this.groundAt(sx, sy - 0.02) - this.groundAt(sx, sy + 0.02)) / 0.04 - lg[j * 2 + 1]!, gl = Math.hypot(gX, 1, gZ); o.nor.push(-gX / gl, 1 / gl, -gZ / gl); o.sm.push(0); }
        else if (lie) { const sx = p[j * 3]!, sy = -p[j * 3 + 2]!, gX = (this.groundAt(sx + 0.02, sy) - this.groundAt(sx - 0.02, sy)) / 0.04, gZ = (this.groundAt(sx, sy - 0.02) - this.groundAt(sx, sy + 0.02)) / 0.04, gl = Math.hypot(gX, 1, gZ); o.nor.push(-gX / gl, 1 / gl, -gZ / gl); o.sm.push(0); }
        else { o.nor.push(nx, ny, nz); o.sm.push(0); }
        o.lit.push(s === SLOT.BANKMIX || s === SLOT.BANKWET ? BANK_LIT + (GROUND_LIT - BANK_LIT) * mix : lit); // (a bank takes the ground's night tint only as far as it has turned to sand: its stone part is lit like every other stone)
        o.bid.push(bid);
        if (s === SLOT.WATER) {
          // River depth in red. Green and blue (see RIVER_TINT): on a waterfall quad the direction the water runs (world x, z); elsewhere green is 0 and blue the slope of the land the water follows (the rapids' foam).
          let cg = 0, cb = 0;
          if (fdir) { cg = Math.max(0.01, 0.5 + 0.5 * fdir[0]); cb = 0.5 + 0.5 * fdir[1]; }
          else if (relief) { const sx = p[j * 3]!, sy = -p[j * 3 + 2]!; cb = Math.min(1, Math.hypot((this.groundAt(sx + 0.05, sy) - this.groundAt(sx - 0.05, sy)) / 0.1, (this.groundAt(sx, sy + 0.05) - this.groundAt(sx, sy - 0.05)) / 0.1)); }
          o.col.push(sh, cg, cb);
        }
        else o.col.push(Math.min(1, c[0]! * lighter) * (1 - 0.2 * occl), Math.min(1, c[1]! * lighter) * (1 - 0.27 * occl), Math.min(1, c[2]! * lighter) * (1 - 0.34 * occl));
      }
    }
    return true;
  }

  /** The direction the water runs over the first fall edge of quad q (unit vector in world x, z). */
  private fallDir(q: number, fe: readonly number[]): [number, number] {
    const e = fe.findIndex((c) => c > 0), { quads, positions: gp } = this.grid, u = quads[q * 4 + e]!, w = quads[q * 4 + (e + 1) % 4]!, sg = fe[e] === 1 ? 1 : -1;
    const dx = (gp[w * 2]! - gp[u * 2]!) * sg, dz = -(gp[w * 2 + 1]! - gp[u * 2 + 1]!) * sg, l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  }

  /** Slope of the bank-class lift of fall quad q at quad coordinates (x, y) in grid x, y (written to out[at], out[at + 1]): finite differences, mapped through the quad's bilinear warp. */
  private liftGrad(h: readonly number[], fe: readonly number[], q: number, x: number, y: number, out: number[], at: number): void {
    const E = 0.01, a = [0, 0], b = [0, 0], x0 = Math.max(0, x - E), x1 = Math.min(1, x + E), y0 = Math.max(0, y - E), y1 = Math.min(1, y + E);
    fallLift(h, fe, x1, y, a); fallLift(h, fe, x0, y, b);
    const lx = (a[1]! - b[1]!) / (x1 - x0 || 1);
    fallLift(h, fe, x, y1, a); fallLift(h, fe, x, y0, b);
    const ly = (a[1]! - b[1]!) / (y1 - y0 || 1);
    const { quads, positions: gp } = this.grid, P = (c: number, k: number) => gp[quads[q * 4 + c]! * 2 + k]!;
    const px = [0, 1].map((k) => (1 - y) * (P(1, k) - P(0, k)) + y * (P(2, k) - P(3, k))), py = [0, 1].map((k) => (1 - x) * (P(3, k) - P(0, k)) + x * (P(2, k) - P(1, k)));
    const det = px[0]! * py[1]! - py[0]! * px[1]! || 1e-9;
    out[at] = (py[1]! * lx - px[1]! * ly) / det; out[at + 1] = (-py[0]! * lx + px[0]! * ly) / det;
  }

  /** Meadow colour at world (x, z), as the plinth draws it. */
  private plinthColor(x: number, z: number): number[] {
    return meadowColor(x, z).toArray();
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
    geo.computeBoundingSphere();
    const mesh = new Mesh(geo, this.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(ox, oy, oz);
    return mesh;
  }

  /**
   * Soft ring around the dual cell of every built vertex (walls stand on its border): alpha 0.42 at the wall fading to 0 a third of a cell further out.
   * Quads that hold river water are skipped (the ring would float over the water).
   */
  private buildContact(): void {
    this.contactDirty = false;
    const { grid, occ } = this, P = grid.positions, pos: number[] = [], col: number[] = [], F = 0.5, A = 0.55, ink = new Color(0x1c3a14).toArray();
    for (let v = 0; v < grid.vertexCount; v++) {
      if (occ.floors(v) === 0) continue;
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
      for (const q of grid.vertexQuads[v]!) {
        if ([0, 1, 2, 3].some((k) => occ.hasRiver(grid.quads[q * 4 + k]!) || grid.terrain[grid.quads[q * 4 + k]!] !== LAND)) continue;
        const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!;
        const px = (i: number) => P[grid.quads[q * 4 + (i + 4) % 4]! * 2]!, pz = (i: number) => -P[grid.quads[q * 4 + (i + 4) % 4]! * 2 + 1]!;
        const pts = [[(px(k) + px(k - 1)) / 2, (pz(k) + pz(k - 1)) / 2], [(px(0) + px(1) + px(2) + px(3)) / 4, (pz(0) + pz(1) + pz(2) + pz(3)) / 4], [(px(k) + px(k + 1)) / 2, (pz(k) + pz(k + 1)) / 2]] as const;
        const out = (p: readonly number[]) => [vx + (p[0]! - vx) * (1 + F), vz + (p[1]! - vz) * (1 + F)] as const;
        for (let i = 0; i < 2; i++) {
          const a = pts[i]!, b = pts[i + 1]!, oa = out(a), ob = out(b);
          for (const [p, al] of [[a, A], [b, A], [ob, 0], [a, A], [ob, 0], [oa, 0]] as [readonly number[], number][]) { pos.push(p[0]!, this.groundAt(p[0]!, -p[1]!) + 0.004, p[1]!); col.push(ink[0]!, ink[1]!, ink[2]!, al); }
        }
      }
    }
    if (this.contact) { this.group.remove(this.contact); this.contact.geometry.dispose(); this.contact = null; }
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 4));
    this.contact = new Mesh(g, this.contactMat);
    this.contact.raycast = () => {};
    this.contact.renderOrder = 1;
    this.group.add(this.contact);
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
    this.tints = [0, 1, 2].map(() => ({ value: new Vector4(0, 0, 0, 0) }));
    const tex = TIER_MODE === 'texture', mat = (clip: number | null, tint: { value: Vector4 }) => { const m = new MeshLambertMaterial({ vertexColors: true }); this.patch(m, clip, tint); return m; };
    const m0 = mat(null, this.tints[0]!), m1 = mat(null, this.tints[1]!);
    this.chunkMat = mat(tex ? 0.25 : null, this.tints[2]!);
    // Shadows come from the far copy (cheapest geometry, a whole silhouette) everywhere; only in chunk mode, where a finer chunk hides its far copy, do the near meshes cast.
    this.near = [new NearMesh(m0, !tex), new NearMesh(m1, !tex)];
    this.group.add(this.near[0].mesh, this.near[1].mesh);
  }
  private chunkMat!: MeshLambertMaterial;

  private toQ(g: Geo): QGeo {
    const d = g.det, cat = <K extends keyof Geo & ('pos' | 'nor' | 'col' | 'lit' | 'bid' | 'sm')>(k: K) => Float32Array.from(d ? [...g[k], ...d[k]] : g[k]);
    return { pos: cat('pos'), nor: cat('nor'), col: cat('col'), lit: cat('lit'), bid: cat('bid'), sm: cat('sm'), core: d ? g.pos.length / 3 : undefined };
  }

  /** Geometry of quad column q: its ground slot (`ground`) or its building cells at `tier`. Cells that are animating are left out. */
  private buildQuad(q: number, tier: number, ground = false): QGeo {
    const g = newGeo();
    g.split = tier === 2 && !ground;
    let maxH = 0, any = false;
    if (ground && this.onMouth) { const m = this.mouthInfo(q); this.onMouth(q, m.mask, m.edges); }
    if (ground) this.onHole?.(q, !this.excluded.has(q * this.slots) && [0, 1, 2, 3].some((k) => this.occ.hasRiver(this.grid.quads[q * 4 + k]!) || this.grid.terrain[this.grid.quads[q * 4 + k]!] !== LAND)); // water cells and coast cells draw their own ground
    for (let k = 0; k < 4; k++) {
      const v = this.grid.quads[q * 4 + k]!;
      maxH = Math.max(maxH, this.occ.floors(v));
      any ||= this.occ.ground(v) !== 0;
    }
    if (any) for (let s = ground ? 0 : 1; s <= (ground ? 0 : maxH + 1); s++) if (!this.excluded.has(q * this.slots + s)) { this.appendCell(q, s, g, tier); if (s > 0) this.appendStilts(q, s, g, tier); }
    return this.toQ(g);
  }

  /** (Re)build what quad q shows at tier 2 (ground and far buildings, cheap) and flag its near geometry stale. */
  private computeQuad(q: number): void {
    const { grid, occ } = this;
    let maxH = 0;
    for (let k = 0; k < 4; k++) maxH = Math.max(maxH, occ.floors(grid.quads[q * 4 + k]!));
    let cells = 0;
    for (let s = 1; s <= maxH + 1; s++) if (this.states(q, s).some((x) => x !== 0)) cells++;
    this.qCells[q] = cells; this.qHalf[q] = 0.5 * (maxH + 1) * FLOOR_HEIGHT + (occ.groundY(grid.quads[q * 4]!) + occ.groundY(grid.quads[q * 4 + 1]!) + occ.groundY(grid.quads[q * 4 + 2]!) + occ.groundY(grid.quads[q * 4 + 3]!)) / 4;
    this.qGround[q] = this.buildQuad(q, 2, true);
    this.qGeo[2]![q] = this.buildQuad(q, 2);
    for (const t of [0, 1]) if (this.qGeo[t]![q]) this.qStale[q]! |= 1 << t;
    this.chunks[this.chunkOf[q]!]!.merge = true;
  }

  private processDirty(): void {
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
    const coreOf = (p: QGeo) => p.core ?? vertsOf(p);
    let core = 0;
    for (const p of parts) core += coreOf(p);
    for (const [name, key, size] of QATTRS) {
      const arr = new Float32Array(n * size);
      let o = 0, od = core * size;
      for (const p of parts) { const k = coreOf(p) * size; arr.set(p[key].subarray(0, k), o); arr.set(p[key].subarray(k), od); o += k; od += p[key].length - k; }
      geo.setAttribute(name, new Float32BufferAttribute(arr, size));
    }
    if (TIER_MODE === 'texture') {
      const tq = new Float32Array(n);
      let o = 0, od = core;
      parts.forEach((p, i) => { const k = coreOf(p), m = vertsOf(p) - k; tq.fill(ids[i]!, o, o + k); tq.fill(ids[i]!, od, od + m); o += k; od += m; });
      geo.setAttribute('tq', new Float32BufferAttribute(tq, 1));
    }
    geo.userData.core = core;
    geo.computeBoundingSphere();
    c.lod = n ? new Mesh(geo, this.chunkMat) : null;
    c.full = undefined;
    if (c.lod) {
      c.lod.castShadow = c.lod.receiveShadow = true;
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

  /** Colour the town by tier: 0 red, 1 yellow, 2 blue (flat tint over the shading). */
  tierDebug(on: boolean): void {
    const cols = [[1, 0.2, 0.15], [1, 0.85, 0.15], [0.25, 0.5, 1]];
    this.tints.forEach((t, i) => t.value.set(cols[i]![0]!, cols[i]![1]!, cols[i]![2]!, on ? 0.55 : 0));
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
    const before = qs.map((q) => this.codes(q));
    const animTier = 1; // the pop animation shows the mid build: cheap enough to make on the click
    const oldCells = mode === 'remove' ? qs.map((q) => Array.from({ length: this.slots }, (_, s) => { const g = newGeo(); return s > 0 && this.appendCell(q, s, g, animTier) ? g : null; })) : null;
    if (!mutate()) return false;
    this.refreshBuildings();
    // Walls facing the edited vertex across one cell gain or lose windows: rebuild the quads around its neighbours too.
    // Windows, gable ends and terraces (a small annex two vertices from a taller wall) depend on vertices up to two rings away.
    for (const n of this.vertexNeighbors[v]!) for (const q of this.grid.vertexQuads[n]!) this.markDirty(q);
    for (const n of this.vertexNeighbors[v]!) for (const m of this.vertexNeighbors[n]!) for (const q of this.grid.vertexQuads[m]!) this.markDirty(q);
    // A row of houses (gable run) can change roof type along its whole length: rebuild every building near the edit.
    const near = new Set<number>([v, ...this.vertexNeighbors[v]!].map((x) => this.comp[x]!).filter((c) => c >= 0));
    for (const b of this.buildings) if (near.has(b.id)) for (const u of b.vertices) for (const q of this.grid.vertexQuads[u]!) this.markDirty(q);

    const cells: number[] = [];
    const anim = newGeo();
    let lowest = this.slots;
    qs.forEach((q, i) => {
      const after = this.codes(q);
      this.markDirty(q);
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
          if (og) { anim.pos.push(...og.pos); anim.nor.push(...og.nor); anim.col.push(...og.col); anim.lit.push(...og.lit); anim.bid.push(...og.bid); anim.sm.push(...og.sm); }
        }
      }
    });
    // Every quad this edit changed (neighbours too) gets its mid build in the next frame, so no stale neighbour shows next to the new building.
    for (const q of this.qDirty) this.syncQ.add(q);
    for (const k of cells) this.excluded.add(k);
    const mesh = this.toMesh(anim, this.grid.positions[v * 2]!, Math.max(0, lowest - 1) * FLOOR_HEIGHT, -this.grid.positions[v * 2 + 1]!);
    if (mesh) {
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
    this.contact?.geometry.dispose();
    this.contactMat.dispose();
    this.material.dispose();
    this.occTex.dispose();
  }

  /** Advance animations (pop-in easeOutBack 220 ms, pop-out easeInQuad 120 ms) and rebuild dirty chunks. */
  update(now: number): void {
    this.glow.uTime.value = now / 1000;
    if (this.contactDirty) this.buildContact();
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
      if (full !== ch.full || ch.full === undefined) { ch.full = full; m.geometry.setDrawRange(0, full ? Infinity : (m.geometry.userData.core as number)); }
    }
  }
}

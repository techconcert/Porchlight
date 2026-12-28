// Engine-owned layout contract between the engine and any theme's kit (R9-TS-03, R9-PB-01): the cell-state predicates, the geometry of road lift, river mouths, door stairs and stilt outlines
// that the renderer and the town code share, and the option bags the engine passes to a kit's factories (`Theme.kit`). No theme-specific look lives here.
import { DECK_H, DOOR_W, QUAD } from '../config';
import { mid, P } from './kit';
import type { States } from './select';

/** Ground corner states: 0 empty, 1 house, 2 road, 3 river, 4 bridge (road over river), 5 sea (water vertex with nothing built), 6 stilt house (a house in the shallows; the ground layer treats it as a house), 7 pier (theme/bay/kit/pier.ts), 8 causeway (a road over the shallows, level with land roads). */
export const isRoad = (s: number) => s === 2 || s === 4 || s === 8;
export const isRiver = (s: number) => s === 3 || s === 4;
export const isSea = (s: number) => s === 5;

/**
 * Rise of the road surface above ground at cell point (x, y): the bilinear weights of the road corners only, renormalised, applied to
 * their heights (DECK_H on bridge corners, 0 on land). It ignores non-road corners, so the surface is level across a road, slopes along
 * it, and the value on any edge depends only on that edge's own road corners (neighbouring cells always agree).
 */
export function liftAt(s: States, x: number, y: number): number {
  const base = liftBase(s, x, y);
  if (BRIDGE_HUMP === 0) return base;
  // A humped bridge (Lantern Valley): the ramp swells above the straight slope between the road and the deck (a convex arch), zero at both ends of the ramp (depends only on the road corners of an edge, so cells still agree).
  const f = base / DECK_H;
  return base + BRIDGE_HUMP * 4 * f * (1 - f) * (f > 0 && f < 1 ? 1 : 0);
}
let BRIDGE_HUMP = 0;
/** A world whose bridges are arched (Lantern Valley) sets the extra height (metres) of the ramp's swell; the Bay leaves it 0. */
export const setBridgeHump = (h: number): void => { BRIDGE_HUMP = h; };
function liftBase(s: States, x: number, y: number): number {
  const w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y];
  let num = 0, den = 0;
  for (let k = 0; k < 4; k++) if (isRoad(s[k]!)) { num += w[k]! * (s[k] === 4 ? DECK_H : 0); den += w[k]!; }
  return den > 1e-9 ? num / den : 0;
}

/** The water shade value the river tiles end on at a mouth (the pale tint of open shallows); the sea's channel starts from the river shader at the same value. */
export const MOUTH_D = 0.5;
/**
 * A river corner whose neighbours are the open sea on one side and land on the other: the river's mouth cell (v3 #38). Its ground is plain land that the shore system (render/sea.ts) carves: the channel
 * (render/mouth.ts) starts on the cell's edge to the land neighbour, where the river tile ends, and the shore plane, the beach, the foam and the seabed are all cut by the one shore distance. The cell builds no ground of its own.
 */
export const mouthCorner = (s: States, k: number): boolean => isRiver(s[k]!) && [1, 3].some((j) => isSea(s[(k + j) % 4]!) && !isRiver(s[(k + 4 - j) % 4]!) && !isSea(s[(k + 4 - j) % 4]!));

/** The stair of a stilt house door (walls.ts draws it): run out from the wall and half width, in metres. */
export const STAIR_RUN = 0.86, STAIR_HW = DOOR_W / 2 + 0.07;
export interface PierStair { arm: number; owner: number }

/**
 * Frame of the stair of the door on wall arm `arm` of a cell, owned by corner `owner`, in cell metres: D the foot of the stair at the sill (the door stands halfway along the arm from the centre), `n` the unit direction it runs
 * (straight out from the wall, towards the neighbouring corner), `u` the unit direction along the wall.
 */
export function stairFrame(arm: number, owner: number): { d: [number, number]; n: [number, number]; u: [number, number] } {
  const M = mid(arm), C: UT = [0.5, 0.5], ux = (M[0] - C[0]) / 0.5, uy = (M[1] - C[1]) / 0.5, other = owner === arm ? (arm + 1) % 4 : arm;
  let nx = (P[other]![0] - P[owner]![0]) / 2, ny = (P[other]![1] - P[owner]![1]) / 2;
  const l = Math.hypot(nx, ny); nx /= l; ny /= l;
  const ac = (0.5 * QUAD) / 2;
  return { d: [C[0] * QUAD + ux * ac, C[1] * QUAD + uy * ac], n: [nx, ny], u: [ux, uy] };
}

type UT = [number, number];

export interface PierOpts {
  /** Bit i: grid edge i (corner i to i + 1) carries deck (both ends pier, or one end pier and the other a land road). */
  edges: number;
  /** Bit k: corner k is the end of a pier and this cell draws its end detail; `endVar` bit k picks the lantern post (1) or the mooring bollard (0). */
  ends: number;
  endVar: number;
  /** Cell seed (board tones). */
  seed: number;
  /** The far copy: fewer segments on the arcs, one rail, thinner posts, two boards a strip. */
  lod?: boolean;
  /** `hung` docks: bit k set where corner k is out over open cloud and hangs from balloons, bit 4 + k where it is also a dock end. */
  hang?: number;
  /** The stairs of stilt house doors in this cell: the rail leaves a gap exactly where a stair comes down. */
  stairs?: PierStair[];
}

/** `posts`: bit k set where open corner k needs a post in this cell (see `ownsOutline`). `sink`: bit k set where corner k stands in water (post runs to the seabed). */
export interface StiltOpts { ground: boolean; lod: boolean; mid: boolean; posts: number; sink?: number; /** Hung docks: corners that are land, to brace back to. */ shore?: number }

export const isWall = (s: States, i: number) => { const a = s[i]!, b = s[(i + 1) % 4]!; return (a === 2 && b < 2) || (b === 2 && a < 2); };
/** Does corner k own a wall of the floor pattern `up` (an outline arm with the floor on corner k's side)? Then the floor of corner k needs a post here. */
export const ownsOutline = (up: States, k: number): boolean => [0, 1, 2, 3].some((i) => isWall(up, i) && (up[i] === 2 ? i : (i + 1) % 4) === k);

export interface BuildingOpts {
  /** A tapering tower (`BuildRules.taper`): the corner it stands on and the scale of this storey towards it. */
  shrink?: readonly [number, number];
  /** Canonical arm that holds the door, or -1. */
  doorArm?: number;
  /** Bit i set: arm i is a door as well (two buildings can have their doors on two arms of one cell). */
  doorMask?: number;
  /** Canonical arm that holds the garage door, or -1. */
  garageArm?: number;
  /** Bit i set: arm i faces another building closely, so it gets no windows. */
  blind?: number;
  /** Canonical roof corner that carries the chimney, or -1. */
  chimney?: number;
  /** Ground floor: contact shade at the wall base. */
  ground?: boolean;
  /** Bit k set: canonical corner k belongs to a workplace (shop windows; shopfront and awning on the ground floor). */
  work?: number;
  /** Detail level: false = shingles, stones and timber; true = simplified slabs with baked colour. */
  lod?: boolean;
  /** Tier 1 (see Kit.mid). */
  mid?: boolean;
  /** Stable jitter seed (0..15) from the cell position. */
  seed?: number;
  /** Wildwood: the floor index of this cell (0 = ground floor); a den stack is one hill drawn by its top cell. */
  level?: number;
  /** Wildwood: the home type of each roof corner of the den, 5 bits per canonical corner (0 sett, 1 warren, 2 drey, 3 lodge, 4 hollow tree, 5 rock cave, 6 fox earth, 7 otter holt, 8 molehills, 9 boar wallow, 10 hedgehog nest, 11 deer bed, 12 to 17 feeding spots by trade, 31 none); absent in every other world. */
  home?: number;
  /** Bit k: canonical corner k is water at ground level (a wall facing it gets no skirt over the bank). */
  wet?: number;
  /** Bit k: canonical corner k stands on stilts over the sea (first storey of a stilt house; a world may make a boathouse of it). */
  over?: number;
  /** The door (if any) is above the ground (a stilt house): a short stair runs down from it to the pier beside the wall. */
  stair?: boolean;
  /** Roof gable ends (see `RoofCtx.gable`). */
  gable?: number;
  /** Gable windows (see `RoofCtx.gw`). */
  gw?: number;
  /** Bit k: canonical corner k is a terrace (flat deck: the vertex has a taller neighbour). */
  terr?: number;
  /** Roof rise multiplier per canonical corner (default 1). */
  rise?: readonly number[];
  /** Row-gable valleys, shoulder ends and tower cones (see `RoofCtx`). */
  valley?: number;
  shoulder?: number;
  tower?: number;
  /** Bit k: canonical corner k is a tower vertex (all levels): the wall builder gets its window-column hook. */
  towerWalls?: number;
  /** Bit k: canonical corner k is a tower vertex whose wall gets a stone band at the top of this floor. */
  bands?: number;
  /** Canonical corner that draws the cone's finial, or -1. */
  finial?: number;
  /** Chimney placement on the roof corner `chimney`: 0 slope, 1 party wall, 2 shoulder; `chimSide` is the border (0 s, 1 t). */
  chimMode?: number;
  chimSide?: number;
  /** Shingle style per canonical corner (0 scallop, 1 square slate, 2 wood shake). */
  shingle?: readonly number[];
  /** Roof profile corners (gambrel, mansard), half-hip gable ends, wide-hall ridge borders (see `Mods`), the corner that draws the cupola (-1 none), dormer probability, porch over the door. */
  prof?: number; bell?: number; half?: number; wide?: number; cupola?: number; dormerP?: number; porch?: boolean;
  /** Hillside ground floor (v4 #56): foundation depth below the floor line (metres), and per arm the lowest start of an opening above the floor line (metres, 0 = the usual). */
  found?: number; lifts?: readonly number[];
  /** Bit k: canonical corner k stands on a floor with more floors above it (only a theme with `build.tiers` asks; the kit may roof each tier). */
  upper?: number;
  /** A world's own look of a building (Hearthmoor; the Bay passes none): see `BuildLook`. */
  look?: BuildLook;
  /** Corner masks the world's kit derives its look from (see `BuildRules.tall`): bit k set when corner k belongs to a stone tower (`tower`) or a castle keep (`keep`). Both 0 in the Bay. */
  tall?: { tower: number; keep: number };
}

/** Wall and roof options the kit passes to the Bay's builders; all default to the Bay's look. */
export interface BuildLook {
  /** Upper floors stand this far (metres) out over a bressummer, except on blind walls. */
  jet?: number;
  /** Corner mask: walls owned by these corners are rough masonry with small arched windows. */
  stone?: number;
  /** Timber framing pattern of the building: 1 close studding, 2 rail and braces, 3 cross. */
  frame?: number;
  /** Terrace decks of this cell are crenellated. */
  crenel?: boolean;
  /** Bit k: the deck of corner k lies under the building's shell roof. */
  roofed?: number;
  /** Medieval peasant building (Hearthmoor): daub walls on a rubble footing, no glass (dark openings, plank shutters), a counter hatch for a shop, a smoke louvre in place of the chimney, no awning or lantern. */
  rustic?: boolean;
}

/** The sidewalk top: a pier joins a sidewalk flush (the Bay's build.ts SIDEWALK_Z). */
export const DECK_Z = 0.07;

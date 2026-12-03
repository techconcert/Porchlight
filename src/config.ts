/** Maximum stacked floors per vertex. The only place this number lives (works up to 10). */
export const MAX_FLOORS = 10;

/**
 * Scale bible (docs/design-guidelines.md, "Scale"). One person's height P is the unit; every size below is a ratio of it.
 * The street cross-section (two lanes, two sidewalks, a curbside bay) fixes how wide a quad must be, so the grid is
 * scaled to fit the people and cars rather than the other way round.
 */
export const P = 0.25;
/** Scale bible (spec art-direction section 9): person 1.3 P, door 1.9 P, hatchback 2.3 P (cars and vans 1.15x the old size). */
export const PERSON_H = 1.3 * P;
/** Terrain levels (v4 heights, docs/specs/v4-heights.md section 2.2): the highest level, the height of one level (one person), the river drop in levels that makes a waterfall, the largest level step between connected road vertices. */
export const MAX_LEVEL = 5;
/** Largest level step between a terrain vertex and its downhill parent in `makeTerrain` (a 3-step cliff can carry a waterfall, never more). */
export const STEP_MAX = 3;
export const LEVEL_H = PERSON_H;
/** Plinth subdivisions per quad edge (v4 heights spec 7): the terrain mesh and its grid lines. */
export const TERRAIN_SEG = 4;
export const WATERFALL_DROP = 3;
/** Width of a waterfall's drop as a share of the river edge (v4 #57): the water goes from the high level to the low one inside this band round the edge midpoint (about 0.3 world units). */
export const FALL_BAND = 0.16;
export const ROAD_STEP = 1;
export const CAR_L = 2.3 * P;
export const CAR_W = 0.98 * P;
export const CAR_H = 0.8 * P;
export const VAN_L = 2.65 * P;
export const VAN_H = 1.09 * P;
/** Driving lane width, and the bay (car footprint plus margin) that fits fully outside both lanes. */
export const LANE_W = 1.2 * CAR_W;
export const BAY_W = CAR_W + 0.04;
export const BAY_L = VAN_L + 0.08;
/** Sidewalk: two people side by side, raised by a visible curb. */
export const SIDEWALK_M = 1.3 * P;
export const CURB_H = 0.2 * P;
/** Doors, garage doors and ground-floor windows (width x height, sill height), in world units. */
export const DOOR_W = 1.1 * P;
export const DOOR_H = 1.9 * P;
export const GARAGE_W = 2.2 * P;
export const GARAGE_H = DOOR_H;
export const WINDOW_W = 1.3 * P;
export const WINDOW_H = 1.1 * P;
export const WINDOW_SILL = 0.8 * P;

/** River: water surface height (the bed lies below ground, banks are stone walls), bridge deck rise above ground at a bridge vertex, deck slab thickness, parapet height. */
export const WATER_Y = -0.14;
/** Sea level: the same plane as the river surface, so a river meets the sea without a step. */
export const SEA_Y = WATER_Y;
export const DECK_H = 0.18;
export const SLAB_T = 0.07;
export const PARAPET_H = 0.1;
export const PARAPET_W = 0.05;

/** Nominal quad edge in world units: 7.6 P so that two lanes, two sidewalks and a bay on each side fit between building walls. */
export const QUAD = 7.6 * P;
/** Lattice bound (hex radius in triangles per side): only a bound now, the coastline mask (grid/shore.ts) decides which triangles exist. */
export const GRID_RADIUS = 17;
export const GRID_SEED = 1;
/** World size of one lattice triangle edge; after relaxing, the median quad edge is 0.453 of it. */
export const LATTICE_EDGE = QUAD / 0.453;
export const RELAX_ITERATIONS = 200;
/**
 * v3 coastline (docs/specs/v3-infinity-island.md 1 and 2). LEGACY_RIM: the largest radius of the v2 round island (hex radius 7 pulled toward a circle by 0.85), the land never gets smaller than this disc.
 * SHALLOW_QUADS: width of the buildable shallows in quads. BUILD_DEPTH: seabed depth below the sea at the limit of the shallows (houses, piers, stilts); ROAD_DEPTH: causeways (v3 #37).
 * LAND_BED: seabed height at the land edge (the terrain mesh is the meadow there: same height, same colour, so the cells' raw outline never shows); BEACH_DROP: how far the beach falls from there to the waterline and a little beyond.
 */
export const LEGACY_RIM = 7 * LATTICE_EDGE * (0.15 + 0.85 * Math.sqrt(3) / 2);
/** v4 #48: the whole coastline field is scaled by this (25 percent more land area). */
export const ISLAND_SCALE = Math.sqrt(1.25);
export const SHALLOW_QUADS = 3;
export const BUILD_DEPTH = 0.8;
export const ROAD_DEPTH = 0.4;
/** Stilt posts (v3 #35) are one fixed length: from the floor line (y = 0) down to this depth, the sea floor at the limit of the shallows plus a margin that keeps every foot inside the opaque seabed. */
export const STILT_FOOT_MARGIN = 0.25;
export const STILT_DEPTH = -SEA_Y + BUILD_DEPTH + STILT_FOOT_MARGIN;
export const LAND_BED = 0;
export const BEACH_DROP = 0.2;

/** World height of one floor (2.6 P: the 1.9 P door is most of a storey, chunky). */
export const FLOOR_HEIGHT = 2.6 * P;
/** Roof rise above the top floor, in floors. Shared by every roof piece so neighbours always meet. */
export const ROOF_RISE = 1.05;
/**
 * Terraces (step rule, spec 2.3): where a lower section meets a taller one the lower top is a flat cobble deck, never a slope.
 * Coping band (rounded cap in the roof colour) height and overhang, thin iron rail height, probability of one small prop per deck quadrant,
 * and the highest point of anything on a deck (rail or prop), all in world units.
 */
export const TERRACE_COPE_H = 0.12 * 0.25;
export const TERRACE_COPE_OVER = 0.14 * 0.25;
export const TERRACE_RAIL_H = 0.45 * 0.25;
export const TERRACE_PROP_CHANCE = 0.8;
export const TERRACE_MAX_H = 0.2;
/** Window columns on a tower face (spec R6: 4 to 5); the hook is read by the wall builder, the windows themselves arrive with the openings stage. */
export const TOWER_WINDOW_COLS = 4;
/**
 * Districts (low-frequency hash over a coarse square grid of the map): the unit that shingle styles and, in stage 4, palettes are assigned by,
 * so a street reads coherently. Edge in world units (about 5 quads).
 */
export const DISTRICT_SIZE = 5 * QUAD;
/**
 * Shingle styles (at most three): 0 rounded scallop, 1 square slate, 2 rough wood shake. Weights per district; columns per quadrant side
 * relative to COURSES (slate tiles are wider); the tile lengths and tones are in roof.ts.
 */
export const SHINGLE_WEIGHTS = [45, 35, 20] as const;
export const SHINGLE_COLS = [1, 0.8, 0.75] as const;
/** Chance that a gable end (not a shoulder) carries a chimney, and that a building with only hips does (about 40 percent of houses overall). */
export const CHIMNEY_GABLE_CHANCE = 0.5;
export const CHIMNEY_HIP_CHANCE = 0.25;
/** Render chunk edge length in world units (one merged mesh per chunk). */
export const CHUNK_SIZE = 11.8;

/**
 * Distance tiers per quad column (docs/specs/art-rollout.md 5.2): ring radii in world units from the camera, hysteresis (fraction of the radius),
 * caps in building cells (quad x floor) shown at tier 0 and tier 1 at once, and the idle build budget per frame in ms. `detail`: distance (world units) beyond which a far copy leaves out its small parts (timber, rails, shutters).
 */
/** Detail rings of the props (world units from the camera): trees, gardens, people, cars; same camera distance rule and hysteresis idea as the buildings. */
export const PROP_RINGS = { tree: [9, 24], garden: 10, gardenFar: 30, person: [5, 12], car: [8, 18], hyst: 1.5 } as const;
export const TIERS = { r0: 10, r1: 28, hyst: 0.12, cap0: 36, cap1: 300, budgetMs: 3, detail: 50 };
/** 'texture': the far copy clips the columns shown at a finer tier (one vertex texture lookup). 'chunk': fallback with no lookup, a chunk with any finer column draws no far copy. URL ?tiers=chunk. */
export const TIER_MODE: 'texture' | 'chunk' = typeof location !== 'undefined' && new URLSearchParams(location.search).get('tiers') === 'chunk' ? 'chunk' : 'texture';

/** Residents of a home / jobs of a workplace = filled (vertex, level) cells, capped per building. */
export const BUILDING_CAPACITY_CAP = 16;

/** Pedestrians: walking speed (world units per second at 1x), visible figure cap. */
export const WALK_SPEED = 0.8;
export const MAX_VISIBLE_WALKERS = 120;

/** Sidewalk strip width as a fraction of the quad edge (ground templates and graphs work in quad units); asphalt keeps the rest of the road. */
export const SIDEWALK_W = SIDEWALK_M / QUAD;
/** Cars: at most this many, one household in CAR_ONE_IN owns one. Body size in world units. */
export const MAX_CARS = 40;
export const CAR_ONE_IN = 3;
/** Residents of a home are grouped into households of this size; a household may own one car. */
export const HOUSEHOLD = 2;

/** One game day in real seconds, and the hour the town starts at. */
export const DAY_SECONDS = 240;
export const START_HOUR = 10;

/** TEMPORARY (R5 #65 phase B): src/render/town.ts still reads the palette from here; it moves to `theme().palette` when town.ts is split. */
import { palette } from './theme/default/palette';
export const PALETTE = palette;
export const WALL_FAMILIES = palette.wallFamilies;
export const ROOF_COLOURS = palette.roofColours;

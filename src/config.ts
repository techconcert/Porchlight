/**
 * Art rollout flag (docs/specs/art-rollout.md): the new look (standard material, tone mapping, golden light, sky, water, lush ground).
 * Off by default until the rollout ends; switch with the URL param ?v2 (on) or ?v2=0 (off), or flip STYLE_V2_DEFAULT.
 */
export const STYLE_V2_DEFAULT = false;
const v2Param = typeof location === 'undefined' ? (import.meta.env?.VITE_STYLE_V2 ?? null) : new URLSearchParams(location.search).get('v2');
export const STYLE_V2 = v2Param === null ? STYLE_V2_DEFAULT : v2Param !== '0';

/** Maximum stacked floors per vertex. The only place this number lives (works up to 10). */
export const MAX_FLOORS = 3;

/**
 * Scale bible (docs/design-guidelines.md, "Scale"). One person's height P is the unit; every size below is a ratio of it.
 * The street cross-section (two lanes, two sidewalks, a curbside bay) fixes how wide a quad must be, so the grid is
 * scaled to fit the people and cars rather than the other way round.
 */
export const P = 0.25;
/** Scale bible v2 (art rollout, spec art-direction section 9): person 1.3 P, door 1.9 P, hatchback 2.3 P (cars and vans 1.15x the old size). */
export const PERSON_H = 1.3 * P;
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
export const WATER_Y = STYLE_V2 ? -0.14 : -0.07;
export const DECK_H = 0.18;
export const SLAB_T = 0.07;
export const PARAPET_H = STYLE_V2 ? 0.1 : 0.05;
export const PARAPET_W = STYLE_V2 ? 0.05 : 0.035;

/** Nominal quad edge in world units: 7.6 P so that two lanes, two sidewalks and a bay on each side fit between building walls. */
export const QUAD = 7.6 * P;
/** Hex region radius, in triangles per side. 7 gives roughly 500-700 quads. */
export const GRID_RADIUS = 7;
export const GRID_SEED = 1;
/** World size of one lattice triangle edge; after relaxing, the median quad edge is 0.453 of it. */
export const LATTICE_EDGE = QUAD / 0.453;
export const RELAX_ITERATIONS = 200;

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
/** Chunks whose centre is farther than this from the camera draw their simplified (slab) copy. */
export const LOD_DISTANCE = 13;
/** Render chunk edge length in world units (one merged mesh per chunk). */
export const CHUNK_SIZE = 7;

/**
 * STYLE_V2 distance tiers per quad column (docs/specs/art-rollout.md 5.2): ring radii in world units from the camera, hysteresis (fraction of the radius),
 * caps in building cells (quad x floor) shown at tier 0 and tier 1 at once, and the idle build budget per frame in ms.
 */
/** Detail rings of the props (world units from the camera): trees, gardens, people, cars; same camera distance rule and hysteresis idea as the buildings. */
export const PROP_RINGS = { tree: [12, 48], garden: 10, person: [6, 15], car: [9, 22], hyst: 1.5 } as const;
export const TIERS = { r0: 10, r1: 28, hyst: 0.12, cap0: 36, cap1: 300, budgetMs: 3 };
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

/**
 * Named palettes (stage 4, spec 5.2). Wall families carry the variety: three close tones each (picked per vertex), a selection weight, and cool
 * families (white, sky, sage) are weighted down against our cool roofs. `pale` families are only for civic buildings (towers, halls).
 * Roofs are one dominant slate-blue family of four close shades (the icon's greyer slate) plus rare accents; hex values are the main tone.
 */
export interface WallFamily { name: string; tones: readonly [number, number, number]; weight: number; cool?: boolean; pale?: boolean }
export const WALL_FAMILIES: readonly WallFamily[] = [
  { name: 'Cream', tones: [0xfbe2ae, 0xf6d79c, 0xfdeac2], weight: 13 },
  { name: 'Oat', tones: [0xf0d8a8, 0xe7cc96, 0xf6e3be], weight: 6 },
  { name: 'Chalk', tones: [0xf6f6f2, 0xeaeae6, 0xfffffb], weight: 8, cool: true, pale: true },
  { name: 'Pale stone', tones: [0xdcdcda, 0xcfcfcc, 0xe8e8e5], weight: 0, cool: true, pale: true },
  { name: 'Butter', tones: [0xf8d152, 0xf2c23e, 0xffde72], weight: 14 },
  { name: 'Peach', tones: [0xf6a872, 0xee9660, 0xfbbd8a], weight: 12 },
  { name: 'Blush', tones: [0xee8f86, 0xe37b72, 0xf5a59c], weight: 8 },
  { name: 'Sage plaster', tones: [0xb4d98a, 0xa4cc78, 0xc4e5a2], weight: 10, cool: true },
  { name: 'Sky wash', tones: [0x8ec8e0, 0x7abad6, 0xa4d6ea], weight: 8, cool: true },
  { name: 'Seafoam', tones: [0x7cc4b0, 0x6bb6a2, 0x92d2c2], weight: 5, cool: true },
  { name: 'Clay', tones: [0xd98458, 0xcc7448, 0xe49a70], weight: 8 },
];
/** Roof families (docs/specs/art-direction.md 7): `rgb` is the mid tile tone; `weight` is the share target in percent. */
export interface RoofColour { name: string; rgb: number; weight: number }
export const ROOF_COLOURS: readonly RoofColour[] = [
  { name: 'Slate Blue', rgb: 0x6c82ba, weight: 25 },
  { name: 'Terracotta', rgb: 0xb5573f, weight: 20 },
  { name: 'Brick Red', rgb: 0xa33f3d, weight: 10 },
  { name: 'Moss Green', rgb: 0x6d8a58, weight: 10 },
  { name: 'Teal', rgb: 0x5e8199, weight: 12 },
  { name: 'Warm Brown', rgb: 0x856442, weight: 13 },
  { name: 'Grey Slate', rgb: 0x838894, weight: 10 },
];
/** Hard hue pairings that never occur: [roof name, wall name]. Pairs with a luma difference under ROOF_WALL_LUMA are excluded as well (palette.ts). */
export const COLOUR_EXCLUSIONS: readonly (readonly [string, string])[] = [
  ['Terracotta', 'Clay'], ['Terracotta', 'Blush'], ['Brick Red', 'Clay'], ['Brick Red', 'Blush'], ['Moss Green', 'Sage plaster'], ['Teal', 'Seafoam'], ['Teal', 'Sky wash'], ['Slate Blue', 'Sky wash'], ['Warm Brown', 'Clay'],
];
export const ROOF_WALL_LUMA = 0.1;
/** Share of buildings that are pale civic (towers always, tall and wide ones more often), two-tone floors, and share of a district on its dominant wall and roof. */
export const PALE_CHANCE = { tower: 1, tall: 0.35, other: 0.15 } as const;
export const TWO_TONE_CHANCE = 0.17;
export const DISTRICT_WALL_SHARE = [0.68, 0.17] as const;
export const DISTRICT_ROOF_SHARE = 0.7;

export const PALETTE = {
  sky: 0xc4dde0,
  skyTop: 0xa5c9d8,
  water: 0xa3d0d6,
  meadow: 0xcbd6a4,
  sand: 0xf0dfbf,
  gridLine: 0xb4be8e,
  hover: 0xffb86b,
  walls: [0xfff3d6, 0xfbeacb, 0xfffaea, 0xf6e4c0],
  roofs: [0x6c82ba, 0x6076b0, 0x7a8ec4],
  timber: 0xd99552,
  stone: 0x94adda,
  iron: 0x3c3a48,
  rib: 0xe8b774,
  trim: 0xf6ecd9,
  glass: 0x8fc4de,
  door: 0x9a6035,
  garage: 0xc58a4c,
  shutter: 0x7d9a86,
  chimney: 0xb5573f,
  leaf: 0x86a864,
  awning: 0xd9694f,
  bay: 0xb4adb0,
  lamp: 0xffd98a,
  coats: [0xd9694f, 0x5d6b7a, 0xf0c27b, 0x7d9a86, 0xd98c7a, 0x6b5b73, 0xf6ecd9, 0xe9a57a],
  pants: [0x4a4358, 0x5d6b7a, 0x8a5a44, 0x6b5b73],
  skin: [0xf2c9a5, 0xdfaa84, 0xb98060, 0x8a5a44],
  cars: [0xd9694f, 0xf0c27b, 0x7d9a86, 0x5d6b7a, 0xf6ecd9, 0xa9c4a0, 0xd98c7a, 0x6b5b73],
  carGlass: 0x2c3442,
  wheel: 0x3a3542,
  tail: 0xff6a58,
  nightBlue: 0x26304a,
  road: 0x8d8794,
  sidewalk: 0xe6dac6,
  curb: 0xd2c6b0,
  line: 0xf3dca0,
  sun: 0xfff0d6,
  skyLight: 0xfbe3c8,
  groundLight: 0xb9a58c,
  debugRoad: 0xd9694f,
  debugWalk: 0x3f7f8a,
  debugPark: 0xffb86b,
  danger: 0xc4543f,
  dangerGlow: 0xff4a36,
  ui: 0x6b5b73,
  uiBg: 0xfff7ea,
} as const;

/**
 * Time-of-day keyframes (hour 0..24, wrapping). Sun/moon colour and intensity, hemisphere light,
 * sky dome horizon and zenith (fog follows the horizon), and the water tint.
 */
export interface SkyKey { exp?: number; h: number; horizon: number; top: number; sun: number; sunI: number; hemiSky: number; hemiGround: number; hemiI: number; water: number }
const NIGHT = { horizon: 0x3a4670, top: PALETTE.nightBlue, sun: 0xa9bce8, sunI: 0.75, hemiSky: 0x8896c8, hemiGround: 0x564f6a, hemiI: 1.15, water: 0x3f5478 };
export const SKY_KEYS: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 5, ...NIGHT },
  { h: 6.5, horizon: 0xf2cdb0, top: 0x9fbbd0, sun: 0xffc998, sunI: 1.5, hemiSky: 0xf6d6c0, hemiGround: 0xa8938c, hemiI: 1.15, water: 0xb2cdd0 },
  { h: 8.5, horizon: PALETTE.sky, top: PALETTE.skyTop, sun: PALETTE.sun, sunI: 1.7, hemiSky: PALETTE.skyLight, hemiGround: PALETTE.groundLight, hemiI: 1.55, water: PALETTE.water },
  { h: 16.5, horizon: PALETTE.sky, top: PALETTE.skyTop, sun: PALETTE.sun, sunI: 1.7, hemiSky: PALETTE.skyLight, hemiGround: PALETTE.groundLight, hemiI: 1.55, water: PALETTE.water },
  { h: 18.5, horizon: 0xf0b494, top: 0x8c92b4, sun: 0xffd08c, sunI: 2.1, hemiSky: 0xffdccc, hemiGround: 0xf0cdb8, hemiI: 1.9, water: 0xaeb2c0 },
  { h: 19.6, horizon: 0xe6a4a0, top: 0x6f7aa5, sun: 0xffc89c, sunI: 1.7, hemiSky: 0xf6c8cc, hemiGround: 0xd4aab8, hemiI: 1.85, water: 0x8f9ab8 },
  { h: 20.5, ...NIGHT },
  { h: 24, ...NIGHT },
];

/**
 * STYLE_V2 sky and light keys (hero grade, docs/specs/art-direction.md 2.6): blue top over a warm horizon, warm key, cool lavender fill, golden hour
 * from 17 to 19, teal-violet dusk. `exp` is the tone mapping exposure.
 */
const NIGHT2 = { horizon: 0x2a3558, top: 0x141b36, sun: 0x8fa2d8, sunI: 1.0, hemiSky: 0x56648c, hemiGround: 0x5a4a5e, hemiI: 1.15, water: 0x2f4468, exp: 1.15 };
const DAY2 = { horizon: 0xf3e2c4, top: 0x5f9fe0, sun: 0xffe2bc, sunI: 2.5, hemiSky: 0xbcd2f0, hemiGround: 0xf6dcc0, hemiI: 1.6, water: 0x66bfd0, exp: 1.05 };
export const SKY_KEYS_V2: SkyKey[] = [
  { h: 0, ...NIGHT2 },
  { h: 5, ...NIGHT2 },
  { h: 6.5, horizon: 0xf6c9a0, top: 0x7f9fd0, sun: 0xffb98a, sunI: 1.7, hemiSky: 0xc8c4e0, hemiGround: 0xf0c4a0, hemiI: 1.25, water: 0x7fb6c4, exp: 1.05 },
  { h: 8.5, ...DAY2 },
  { h: 14.5, ...DAY2 },
  { h: 17.2, horizon: 0xf8cf9c, top: 0x6f9ede, sun: 0xffb06e, sunI: 3.0, hemiSky: 0xb4ccf2, hemiGround: 0xf2b88c, hemiI: 1.6, water: 0x6ab0c6, exp: 1.05 },
  { h: 18.8, horizon: 0xf2a47e, top: 0x6f84c4, sun: 0xff9a60, sunI: 2.4, hemiSky: 0xd8b8d8, hemiGround: 0xe8a890, hemiI: 1.5, water: 0x7a98b8, exp: 1.1 },
  { h: 19.8, horizon: 0xc27a94, top: 0x4a5a9a, sun: 0xf0a090, sunI: 1.5, hemiSky: 0xa098c8, hemiGround: 0x8a6a80, hemiI: 1.3, water: 0x4f6690, exp: 1.15 },
  { h: 20.6, ...NIGHT2 },
  { h: 24, ...NIGHT2 },
];

/** STYLE_V2 ground: saturated grass (icon: #7DBE4E to #5FA03C), darker edge, soil and earth cross-section on the island rim. */
export const GROUND_V2 = { grass: 0x7ac04a, warm: 0x92cc50, cool: 0x62ae40, edge: 0x4c9a33, gridLine: 0x5a9a36, soil: [0x8a5a3c, 0x6b4430, 0x4a2f22, 0x33211a] as const, oceanY: -0.8 };

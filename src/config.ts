/** Maximum stacked floors per vertex. The only place this number lives (works up to 10). */
export const MAX_FLOORS = 3;

/** Hex region radius, in triangles per side. 7 gives roughly 500-700 quads. */
export const GRID_RADIUS = 7;
export const GRID_SEED = 1;
/** World size of one lattice triangle edge; relaxed quads come out about half of this. */
export const LATTICE_EDGE = 2;
export const RELAX_ITERATIONS = 200;

/** World height of one floor. */
export const FLOOR_HEIGHT = 0.8;
/** Roof rise above the top floor, in floors. Shared by every roof piece so neighbours always meet. */
export const ROOF_RISE = 0.75;
/** Render chunk edge length in world units (one merged mesh per chunk). */
export const CHUNK_SIZE = 7;

/** Residents of a home / jobs of a workplace = filled (vertex, level) cells, capped per building. */
export const BUILDING_CAPACITY_CAP = 16;

/** Pedestrians: walking speed (world units per second at 1x), visible figure cap. */
export const WALK_SPEED = 0.6;
export const MAX_VISIBLE_WALKERS = 120;

/** Sidewalk strip width in quad units (the quad edge is 1); asphalt keeps the rest of the road. */
export const SIDEWALK_W = 0.2;
/** Cars: at most this many, one household in CAR_ONE_IN owns one. Body size in world units. */
export const MAX_CARS = 40;
export const CAR_ONE_IN = 3;
/** Residents of a home are grouped into households of this size; a household may own one car. */
export const HOUSEHOLD = 2;
export const CAR_W = 0.11;
export const CAR_L = 0.24;

/** One game day in real seconds, and the hour the town starts at. */
export const DAY_SECONDS = 240;
export const START_HOUR = 10;

export const PALETTE = {
  sky: 0xc4dde0,
  skyTop: 0xa5c9d8,
  water: 0xa3d0d6,
  meadow: 0xcbd6a4,
  sand: 0xf0dfbf,
  gridLine: 0xb4be8e,
  hover: 0xffb86b,
  walls: [0xe9a57a, 0xf0c27b, 0xd98c7a, 0xa9c4a0],
  roofs: [0xb5573f, 0x6b5b73],
  trim: 0xf6ecd9,
  glass: 0x5d6b7a,
  door: 0x8a5a44,
  shutter: 0x7d9a86,
  chimney: 0x9a4a38,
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
  ui: 0x6b5b73,
  uiBg: 0xfff7ea,
} as const;

/**
 * Time-of-day keyframes (hour 0..24, wrapping). Sun/moon colour and intensity, hemisphere light,
 * sky dome horizon and zenith (fog follows the horizon), and the water tint.
 */
export interface SkyKey { h: number; horizon: number; top: number; sun: number; sunI: number; hemiSky: number; hemiGround: number; hemiI: number; water: number }
const NIGHT = { horizon: 0x3a4670, top: PALETTE.nightBlue, sun: 0xa9bce8, sunI: 0.75, hemiSky: 0x8896c8, hemiGround: 0x564f6a, hemiI: 1.15, water: 0x3f5478 };
export const SKY_KEYS: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 5, ...NIGHT },
  { h: 6.5, horizon: 0xf2cdb0, top: 0x9fbbd0, sun: 0xffc998, sunI: 1.5, hemiSky: 0xf6d6c0, hemiGround: 0xa8938c, hemiI: 1.15, water: 0xb2cdd0 },
  { h: 8.5, horizon: PALETTE.sky, top: PALETTE.skyTop, sun: PALETTE.sun, sunI: 1.9, hemiSky: PALETTE.skyLight, hemiGround: PALETTE.groundLight, hemiI: 1.3, water: PALETTE.water },
  { h: 16.5, horizon: PALETTE.sky, top: PALETTE.skyTop, sun: PALETTE.sun, sunI: 1.9, hemiSky: PALETTE.skyLight, hemiGround: PALETTE.groundLight, hemiI: 1.3, water: PALETTE.water },
  { h: 18.5, horizon: 0xf0b494, top: 0x8c92b4, sun: 0xffd08c, sunI: 2.1, hemiSky: 0xffdccc, hemiGround: 0xf0cdb8, hemiI: 1.9, water: 0xaeb2c0 },
  { h: 19.6, horizon: 0xe6a4a0, top: 0x6f7aa5, sun: 0xffc89c, sunI: 1.7, hemiSky: 0xf6c8cc, hemiGround: 0xd4aab8, hemiI: 1.85, water: 0x8f9ab8 },
  { h: 20.5, ...NIGHT },
  { h: 24, ...NIGHT },
];

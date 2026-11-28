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
  road: 0x8d8794,
  sidewalk: 0xe6dac6,
  curb: 0xd2c6b0,
  line: 0xf3dca0,
  sun: 0xfff0d6,
  skyLight: 0xfbe3c8,
  groundLight: 0xb9a58c,
  ui: 0x6b5b73,
  uiBg: 0xfff7ea,
} as const;

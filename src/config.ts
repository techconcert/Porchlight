/** Maximum stacked floors per quad. The only place this number lives. */
export const MAX_FLOORS = 3;

/** Hex region radius, in triangles per side. 7 gives roughly 500-700 quads. */
export const GRID_RADIUS = 7;
export const GRID_SEED = 1;
/** World size of one lattice triangle edge; relaxed quads come out about half of this. */
export const LATTICE_EDGE = 2;
export const RELAX_ITERATIONS = 200;

/** World height of one floor. */
export const FLOOR_HEIGHT = 1;

export const PALETTE = {
  sky: 0xc4dde0,
  ground: 0xf0dfbf,
  gridLine: 0xc2a67e,
  hover: 0xffb86b,
  walls: [0xe9a57a, 0xf0c27b, 0xd98c7a, 0xa9c4a0],
  sun: 0xfff0d6,
  skyLight: 0xfbe3c8,
  groundLight: 0xb9a58c,
} as const;

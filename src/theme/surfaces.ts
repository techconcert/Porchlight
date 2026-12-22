// Surface materials (docs/visual-guide.md section 5): which one each part of a world's buildings and streets is made of. The patterns are drawn by render/surface.ts.

/** Material codes of the `srf` vertex attribute (0 plain). */
export const MAT = { none: 0, scallop: 1, slate: 2, shake: 3, thatch: 4, turf: 5, pan: 6, plaster: 7, mudbrick: 8, rubble: 9, ashlar: 10, planks: 11, metal: 12, paving: 13, earth: 14 } as const;
export type Mat = keyof typeof MAT;

export interface SurfaceKit {
  /** By the building's shingle style (0..3, `BuildRules.roofStyle` or its district's). */
  roof: readonly [Mat, Mat, Mat, Mat];
  wall: Mat;
  stone: Mat;
  plank: Mat;
  /** Sidewalks and kerbs. */
  walk: Mat;
  road: Mat;
}

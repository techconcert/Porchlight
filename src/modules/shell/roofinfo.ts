// Kit v2 (M1): what a building cell tells the roof compiler (the per-corner roof plan `cellSpec` already works out), and how a canonical cell point maps into the world.
export interface RoofCellInfo {
  q: number; slot: number;
  /** Quad vertices in canonical order. */
  vid: number[];
  /** Corner states in canonical order (1 = roof, 2 = wall, 0 = empty). */
  canon: number[];
  terr: number; gable: number; valley: number; shoulder: number; tower: number; prof: number; half: number; wide: number; bell: number;
  /** Bit k: corner k belongs to this building's roof (a cell can hold corners of two roofs). Absent: all roof corners. */
  use?: number;
  /** A tapering tower: the corner and the scale of this storey towards it. */
  shrink?: readonly [number, number];
  rise: number[]; shingle: number[]; seed: number;
  /** The chimney of this cell (corner k, placement mode 1 party wall / 2 gable end / 0 ridge, side), when the cell has one. */
  chim?: { k: number; mode: number; side: number };
  /** Dormer chance of the roof archetype and the blind arm mask (as the per-corner kit reads them). */
  dormerP?: number; blind?: number;
}
/** Canonical cell coordinates (X, Y in 0..1 over the quad, Z in floors) to a world point (x, y up, z); writes into `out`. */
export type Warp = (X: number, Y: number, Z: number, out: number[]) => void;

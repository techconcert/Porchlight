// The Bay's building rules and cottage tunables (R9-TS-11), moved from src/config.ts with today's values.
import type { BuildRules } from '../kits';

export const rules: BuildRules = {
  facade: { doorsFaceSidewalk: true, garagesFaceStreet: true, windowsOnOpenWallsOnly: true },
  roofRise: 1.05,
  parcels: true,
  terrace: { copeH: 0.12 * 0.25, copeOver: 0.14 * 0.25, railH: 0.45 * 0.25, propChance: 0.8, maxH: 0.45 },
  towerWindowCols: 4,
  // Shingle styles (at most three): 0 rounded scallop, 1 square slate, 2 rough wood shake. Columns per quadrant side relative to COURSES (slate tiles are wider).
  shingle: { weights: [45, 35, 20], cols: [1, 0.8, 0.75] },
  chimney: { gable: 0.75, hip: 0.45 },
};

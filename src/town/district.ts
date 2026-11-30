import { DISTRICT_SIZE, SHINGLE_WEIGHTS } from '../config';
import { hash } from '../grid/rng';

/** District id of a world position: a hash of the coarse square it falls in (fixed by coordinates, so edits never move a district). */
export const districtOf = (x: number, y: number): number => hash(Math.floor(x / DISTRICT_SIZE) + 4096, Math.floor(y / DISTRICT_SIZE) + 4096);

/** Shingle style of a district (weighted by SHINGLE_WEIGHTS). */
export function shingleOfDistrict(d: number): number {
  const total = SHINGLE_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = (hash(d, 61) % 1000) / 1000 * total;
  for (let i = 0; i < SHINGLE_WEIGHTS.length; i++) { if (r < SHINGLE_WEIGHTS[i]!) return i; r -= SHINGLE_WEIGHTS[i]!; }
  return 0;
}

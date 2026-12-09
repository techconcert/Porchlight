import { DISTRICT_SIZE } from '../config';
import { theme } from '../theme';
import { hash } from '../grid/rng';

/** District id of a world position: a hash of the coarse square it falls in (fixed by coordinates, so edits never move a district). */
export const districtOf = (x: number, y: number): number => hash(Math.floor(x / DISTRICT_SIZE) + 4096, Math.floor(y / DISTRICT_SIZE) + 4096);

/** Shingle style of a district (weighted by the theme's shingle weights). */
export function shingleOfDistrict(d: number): number {
  const W = theme().build.shingle.weights, total = W.reduce((a, b) => a + b, 0);
  let r = (hash(d, 61) % 1000) / 1000 * total;
  for (let i = 0; i < W.length; i++) { if (r < W[i]!) return i; r -= W[i]!; }
  return 0;
}

// Small building helpers for the casts' clothes and items (theme/<world>/cast.ts). Shapes only: every look lives in its world. Model units: hips 0.096, waist 0.108, chest 0.128, shoulders 0.153, neck 0.167,
// head centre `c.headY`; the hands are `c.handAt(±1)`. Everything must touch the body, the head or a hand.
import type { RGB, V } from './geo';
import type { PersonCtx } from './people';

/** A point on the body's front (or with a negative `out` side -1: back) surface at height y and sideways x, `out` proud of it. */
export function surf(c: PersonCtx, y: number, x = 0, out = 0.003, back = false): V {
  const [rx, rz] = c.girthAt(y), z = rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + out;
  return [x, y, back ? -z : z];
}
/** A strap over the body through (x, y) stations, down the front or the back. */
export function strap(c: PersonCtx, way: readonly (readonly [number, number])[], colour: RGB, r = 0.0042, back = false): void {
  c.on('body', () => c.tube(way.map(([x, y]) => surf(c, y, x, 0.002, back)), way.map(() => r), colour));
}
/** A row of buttons (or beads) down the front. */
export function buttons(c: PersonCtx, ys: readonly number[], colour: RGB, x = 0, r = 0.0042): void {
  if (c.lod < 2) for (const y of ys) c.on('body', () => c.ell(surf(c, y, x, 0.0015), [r, r, r * 0.6], colour, 0.5));
}
/** A straight rod (a staff, a stick, a haft). */
export function rod(c: PersonCtx, a: V, z: V, r: number, colour: RGB): void { c.tube([a, z], [r, r], colour); }
/** A ring-shaped run of tube in the plane across axis `n` (0 x, 1 y, 2 z): hoops, coils, rims. */
export function hoop(c: PersonCtx, at: V, rx: number, ry: number, n: 0 | 1 | 2, r: number, colour: RGB, seg = 12): void {
  const k = c.lod === 2 ? Math.max(6, seg >> 1) : seg;
  c.tube(Array.from({ length: k + 1 }, (_, i): V => { const a = (i / k) * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return n === 0 ? [at[0], at[1] + v, at[2] + u] : n === 1 ? [at[0] + u, at[1], at[2] + v] : [at[0] + u, at[1] + v, at[2]]; }), Array<number>(k + 1).fill(r), colour);
}
/** The points of an oval outline in the plane across axis `n`. */
export function oval(c: PersonCtx, at: V, rx: number, ry: number, n: 0 | 1 | 2, seg = 12): V[] {
  const k = c.lod === 2 ? Math.max(6, seg >> 1) : seg;
  return Array.from({ length: k }, (_, i): V => { const a = (i / k) * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return n === 0 ? [at[0], at[1] + v, at[2] + u] : n === 1 ? [at[0] + u, at[1], at[2] + v] : [at[0] + u, at[1] + v, at[2]]; });
}
/** Build something held in a hand (-1 left, 1 right): it swings with the arm. A figure placed in a scene or a vehicle holds nothing of its own. */
export function held(c: PersonCtx, side: -1 | 1, build: (at: V) => void): void {
  if (!c.placed) c.on(side, () => build(c.handAt(side)));
}
export const add = (p: V, x: number, y: number, z: number): V => [p[0] + x, p[1] + y, p[2] + z];

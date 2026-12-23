// Shared by the Bay's story props (R15 #222).
import { col, type Builder, type RGB, type V } from '../geo';
import type { Stage, StoryProp } from '../stories';

export { ball, icon, rod, CREAM, DARK, PALEWOOD, TAU, WOOD } from '../wildwood/storykit';

export const RED = col(0xd8453a), WHITE = col(0xfbf7ee), WICKER = col(0xc08a48), YELLOW = col(0xf6c22c), NAVY = col(0x2f3f68), MINT = col(0x7fc8b4), PINK = col(0xf08aa0), SAND = col(0xe8c887);

/** A flat quad on the ground, y high. */
export const flat = (b: Builder, x0: number, z0: number, x1: number, z1: number, y: number, colour: RGB): void => { b.add([[[x0, y, z0], [x1, y, z0]], [[x0, y, z1], [x1, y, z1]]], () => colour, { out: [0, 1, 0] }); };
/** A parasol: gores of two colours from the tip to a rim, on a pole from the ground. */
export function parasol(b: Builder, at: V, r: number, drop: number, one: RGB, two: RGB, gores = 8): void {
  const [x, y, z] = at, p = (a: number, k: number): V => [x + Math.sin(a) * r * k, y - drop * k * k, z + Math.cos(a) * r * k];
  for (let g = 0; g < gores; g++) {
    const a0 = (g / gores) * Math.PI * 2, a1 = ((g + 1) / gores) * Math.PI * 2, am = (a0 + a1) / 2;
    b.add([0.02, 0.4, 0.75, 1].map((k) => [p(a0, k), p(am, k === 1 ? 0.9 : k), p(a1, k)]), () => (g % 2 ? two : one), { out: [0, 1, 0] });
  }
}
/** Put a moving part (or keep it) at this offset from where it is built, now. */
export const put = (s: Stage, name: string, x: number, y: number, z: number) => s.part(name).move(-1, -1, x, y, z);
/** 0 before t0, 1 after t1, eased. */
export const ramp = (t: number, t0: number, t1: number): number => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return u * u * (3 - 2 * u); };
/** A standing prop from further off: the same shapes, every grid thinned to every other ring and column (lod 1) or every third (lod 2), never below five. */
export function thinned<T extends StoryProp>(prop: T): T {
  return { ...prop, build(b, o) {
    if (!o.lod) return prop.build(b, o);
    const add = b.add, step = o.lod + 1;
    const keep = (n: number) => { const k = Math.min(step, Math.max(1, Math.floor((n - 1) / 4))), out: number[] = []; for (let i = 0; i < n - 1; i += k) out.push(i); out.push(n - 1); return out; };
    b.add = (P, colorAt, opts) => { if (opts?.group === 'sand') return add.call(b, P, colorAt, opts); const rows = keep(P.length), cols = keep(P[0]!.length); add.call(b, rows.map((i) => cols.map((j) => P[i]![j]!)), (i, j, p) => colorAt(rows[i]!, cols[j]!, p), opts); };
    try { prop.build(b, o); } finally { b.add = add; }
  } };
}

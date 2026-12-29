// A cheap shadow for what is seen from mid distance: the shadow pass draws a coarse copy kept in the same geometry, the colour pass the full one. Still one draw call each.
import type { BufferGeometry, Mesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * One indexed geometry of `drawn` followed by `after`: the colour pass shows `drawn`, the shadow pass the last `cast` indices of the whole
 * (`after`, plus whatever end of `drawn` casts as it is).
 */
export function withShadowCopy(drawn: BufferGeometry[], after: BufferGeometry[], cast: (total: number) => number): { geo: BufferGeometry; onMesh: (m: Mesh) => void } {
  const geo = mergeGeometries([...drawn, ...after])!, total = geo.index!.count, seen = drawn.reduce((n, g) => n + g.index!.count, 0), shadow = cast(total);
  geo.setDrawRange(0, seen);
  return {
    geo,
    onMesh: (m) => {
      m.onBeforeShadow = () => geo.setDrawRange(total - shadow, shadow);
      m.onAfterShadow = () => geo.setDrawRange(0, seen);
    },
  };
}

/** A face this close to level (its winding's normal y) always looks at the sun or moon: they never stand lower than 18 degrees (daylight.ts). */
const LEVEL = Math.cos((14 * Math.PI) / 180);

/**
 * Where a mesh that casts its back faces only (shadowSide BackSide) can spare the shadow pass: a face looking up is turned to the light at every hour, so the pass
 * cuts it away and it draws nothing there, at the price of its triangle. The runs `[from, to)` (in vertices) of `pos`, a triangle list, between `from` and `to`:
 * `up` the faces looking up, `rest` all the others, each in their old order.
 */
export function upRuns(pos: ArrayLike<number>, from: number, to: number): { up: [number, number][]; rest: [number, number][] } {
  const up: [number, number][] = [], rest: [number, number][] = [];
  for (let v = from; v < to; v += 3) {
    const i = v * 3, ux = pos[i + 3]! - pos[i]!, uy = pos[i + 4]! - pos[i + 1]!, uz = pos[i + 5]! - pos[i + 2]!, wx = pos[i + 6]! - pos[i]!, wy = pos[i + 7]! - pos[i + 1]!, wz = pos[i + 8]! - pos[i + 2]!;
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const runs = ny > 0 && ny * ny > LEVEL * LEVEL * (nx * nx + ny * ny + nz * nz) ? up : rest, last = runs[runs.length - 1];
    if (last && last[1] === v) last[1] = v + 3; else runs.push([v, v + 3]);
  }
  return { up, rest };
}

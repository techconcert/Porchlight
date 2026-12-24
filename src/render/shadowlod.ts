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

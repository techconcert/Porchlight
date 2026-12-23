import { Color, DataTexture, LinearFilter, RGBAFormat, Vector3, type Material } from 'three';
import type { Grid } from '../grid/grid';
import { LAND } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { makeGroundAt } from '../grid/terrain';
import type { Building } from '../town/buildings';
import type { PropSet } from '../town/props';
import { ANCHOR_H } from '../town/decor';
import { SEA_Y } from '../config';
import { theme } from '../theme';

/**
 * Warm light pools at night (R7 #92, docs/engine-notes.md): no real lights. Every street lamp, string of bulbs, porch and ground-floor window wall paints a soft disc into one top-down map of the island
 * (red lamps, green homes, blue shops, alpha the height of the ground it lies on); the town, ground, water, prop and figure materials add `albedo * pool colour * map` as emissive light, fading with the
 * height above that ground, so it washes up the walls and stops there. One texture sample per pixel, no extra draw call or triangle.
 */

export const POOL_SIZE = 512;
/** Height encoding of the alpha channel: (y + LOW) / SPAN. */
const LOW = 2, SPAN = 8;

export interface PoolSource { x: number; y: number; z: number; r: number; k: number; ch: 0 | 1 | 2 }

const uniforms = {
  uPool: { value: new DataTexture(new Uint8Array(POOL_SIZE * POOL_SIZE * 4), POOL_SIZE, POOL_SIZE, RGBAFormat) },
  /** World x and z of the map's corner, and one over its width. */
  uPoolMap: { value: new Vector3(0, 0, 1) },
  /** Strength of the lamp, home and shop channels now. */
  uPoolK: { value: new Vector3() },
  uPoolColor: { value: new Color() },
};
uniforms.uPool.value.minFilter = uniforms.uPool.value.magFilter = LinearFilter;

export const POOL_PARS = `uniform sampler2D uPool; uniform vec3 uPoolMap, uPoolK, uPoolColor;
float poolAt(vec3 p) {
  vec4 t = texture2D(uPool, (p.xz - uPoolMap.xy) * uPoolMap.z);
  float dy = p.y - (t.a * ${SPAN.toFixed(1)} - ${LOW.toFixed(1)});
  return dot(t.rgb, uPoolK) * (1.0 - smoothstep(0.2, 1.25, dy)) * smoothstep(-0.55, -0.25, dy);
}
`;

/** Uniforms to share with a hand written ShaderMaterial that uses POOL_PARS (the sea). */
export const poolUniforms = () => uniforms;

/**
 * Add the pools to a lit material (Lambert), keeping whatever patch it already has: call after its own onBeforeCompile is set. `water`: the town material, whose river pixels replace the lit colour,
 * so the pool is added to them again at the end.
 */
export function withPools<M extends Material>(m: M, water = false): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(); // (read before replacing: the default key is the source of onBeforeCompile)
  m.customProgramCacheKey = () => key + (water ? 'poolw' : 'pool');
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPoolW;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
{ vec4 pw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
pw = instanceMatrix * pw;
#endif
#ifdef USE_BATCHING
pw = batchingMatrix * pw;
#endif
vPoolW = (modelMatrix * pw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPoolW;\n${POOL_PARS}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uPoolColor * poolAt(vPoolW);');
    if (water) sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'if (vLit > 90.0 && vLit < 150.0) gl_FragColor.rgb += uPoolColor * poolAt(vPoolW) * 0.12 * (0.75 + 0.25 * sin(vPoolW.x * 13.0 + uTime * 1.7) * sin(vPoolW.z * 11.0 - uTime * 1.3));\n#include <tonemapping_fragment>');
  };
  return m;
}

/** Where the light comes from: lamps and strings (channel 0), the porch and ground-floor window walls of occupied homes (1) and of shops (2); a stilt house over water throws a fainter pool on the water. */
export function poolSources(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[], props: PropSet, occupied: ArrayLike<number>): PoolSource[] {
  const P = grid.positions, ground = makeGroundAt(grid, occ), out: PoolSource[] = [], rs = theme().palette.poolScale ?? 1;
  for (const l of props.lamps) out.push({ x: l.x, y: l.y, z: l.z ?? 0, r: 1.7, k: 1, ch: 0 });
  for (const s of props.strings) if (s.kind === 'lights') for (const t of [0.25, 0.5, 0.75]) out.push({ x: s.ax + (s.bx - s.ax) * t, y: s.ay + (s.by - s.ay) * t, z: (s.z ?? 0) + ANCHOR_H - 0.6, r: 1, k: 0.4, ch: 0 });
  for (const b of buildings) {
    const home = b.kind === 'home';
    if (home && !occupied[b.id]) continue; // (a dark house throws no light)
    const ch = home ? 1 : 2;
    if (b.door && !b.door.level) out.push({ x: b.door.x, y: b.door.y, z: ground(b.door.x, b.door.y), r: 1.1, k: 0.8, ch });
    for (const v of b.vertices) {
      const level = occ.solid(v, 0) ? 0 : grid.terrain[v] !== LAND && occ.solid(v, 1) ? 1 : -1;
      if (level < 0) continue;
      for (const n of nbrs[v]!) {
        if (occ.solid(n, level)) continue; // (no window on a wall that touches a building)
        const x = P[v * 2]! + (P[n * 2]! - P[v * 2]!) * 0.62, y = P[v * 2 + 1]! + (P[n * 2 + 1]! - P[v * 2 + 1]!) * 0.62;
        out.push({ x, y, z: level ? SEA_Y : ground(x, y), r: home ? 0.95 : 1.25, k: (home ? 0.5 : 0.65) * (level ? 0.7 : 1), ch });
      }
    }
  }
  if (rs !== 1) for (const o of out) o.r *= rs;
  return out;
}

/** Paint the sources into `data` (RGBA, size x size) covering the square from world (x0, z0) of width `width`; grid y is world -z. Returns nothing; pure. */
export function paintPools(sources: readonly PoolSource[], data: Uint8Array, size: number, x0: number, z0: number, width: number): void {
  data.fill(0);
  for (let i = 3; i < data.length; i += 4) data[i] = Math.round((LOW / SPAN) * 255);
  const best = new Float32Array(size * size), t = width / size;
  for (const s of sources) {
    const cx = (s.x - x0) / t - 0.5, cz = (-s.y - z0) / t - 0.5, rr = s.r / t, a = Math.round(((s.z + LOW) / SPAN) * 255);
    for (let j = Math.max(0, Math.ceil(cz - rr)); j <= Math.min(size - 1, cz + rr); j++) for (let i = Math.max(0, Math.ceil(cx - rr)); i <= Math.min(size - 1, cx + rr); i++) {
      const d = ((i - cx) ** 2 + (j - cz) ** 2) / (rr * rr);
      if (d >= 1) continue;
      const w = s.k * (1 - d) ** 2, p = j * size + i;
      data[p * 4 + s.ch] = Math.min(255, data[p * 4 + s.ch]! + Math.round(w * 255));
      if (w > best[p]!) { best[p] = w; data[p * 4 + 3] = a; }
    }
  }
}

/** The game's pool map: `set` after any edit (it repaints lazily, only when the pools are visible), `touch` when the lights in the homes change, `update` every frame with the night levels. */
export function createPools() {
  let src: { grid: Grid; occ: Occupancy; nbrs: number[][]; buildings: Building[]; props: PropSet; occupied: () => ArrayLike<number> } | null = null, dirty = false;
  uniforms.uPoolColor.value.set(theme().palette.pool).multiplyScalar(1.15);
  const tex = uniforms.uPool.value;
  return {
    set(next: NonNullable<typeof src>) { src = next; dirty = true; },
    touch() { dirty = true; },
    update(home: number, shop: number) {
      const g = theme().palette.poolGain ?? 1;
      uniforms.uPoolK.value.set(home * g, home * g, shop * g);
      if (theme().palette.noPools) return;
      if (!dirty || !src || (home <= 0.01 && shop <= 0.01)) return;
      dirty = false;
      let r = 1;
      for (let i = 0; i < src.grid.positions.length; i++) r = Math.max(r, Math.abs(src.grid.positions[i]!));
      r += 2;
      uniforms.uPoolMap.value.set(-r, -r, 1 / (2 * r));
      paintPools(poolSources(src.grid, src.occ, src.nbrs, src.buildings, src.props, src.occupied()), tex.image.data as Uint8Array, POOL_SIZE, -r, -r, 2 * r);
      tex.needsUpdate = true;
    },
  };
}

import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type Scene, type Vector3 } from 'three';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { FLOOR_HEIGHT } from '../config';
import type { Season } from '../town/season';

/** Soft smoke wisps from the roof vents (smoke louvres) of a world that asks for them (`VillageKit.smoke`; the Bay has none, so nothing here is ever created there).
 *  Everything is in the vertex shader: one instanced billboard mesh, PUFFS per vent, age from the clock, so the CPU only sets four uniforms per frame and rebuilds the
 *  buffer when the vents change. Puffs fade out between NEAR and FAR from the camera. */
const PUFFS = 8, NEAR = 17, FAR = 34;

const VERT = `
attribute vec4 aBase;
uniform float uTime, uStr;
varying vec2 vUv; varying float vA, vAge;
void main() {
  float ph = aBase.w, age = fract(uTime * 0.045 + ph), rise = age * (0.95 + 0.5 * fract(ph * 7.31));
  vec3 c = aBase.xyz + vec3(0.0, 0.05 + rise, 0.0);
  c += vec3(0.42, 0.0, 0.2) * age * age + vec3(sin(age * 5.0 + ph * 40.0), 0.0, cos(age * 4.0 + ph * 31.0)) * 0.035 * age;
  float size = mix(0.07, 0.42, sqrt(age)) * (0.9 + 0.3 * fract(ph * 13.7));
  float d = distance(c, cameraPosition);
  vA = smoothstep(0.0, 0.14, age) * pow(1.0 - age, 1.6) * uStr * (1.0 - smoothstep(${NEAR.toFixed(1)}, ${FAR.toFixed(1)}, d)) * smoothstep(0.2, 0.7, d);
  vAge = age; vUv = position.xy * 2.0;
  vec4 mv = viewMatrix * vec4(c, 1.0);
  mv.xy += position.xy * size;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform vec3 uColor;
varying vec2 vUv; varying float vA, vAge;
void main() {
  float r = length(vUv), a = (1.0 - smoothstep(0.15, 1.0, r)); a *= a * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor * (0.92 + 0.2 * vAge), a * 1.1);
}`;

export function createSmoke(scene: Scene, color: number, base: number) {
  const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: DoubleSide, fog: false, uniforms: { uTime: { value: 0 }, uStr: { value: 0 }, uColor: { value: new Color(color) } } });
  const quad = new PlaneGeometry(1, 1);
  /** One quad per puff; made even with no vents yet, so the warm draw under the map builds its shader (standins.ts). */
  function puffs(base: Float32Array, count: number): InstancedBufferGeometry {
    const g = new InstancedBufferGeometry();
    g.index = quad.index; g.setAttribute('position', quad.getAttribute('position'));
    g.setAttribute('aBase', new InstancedBufferAttribute(base.length ? base : new Float32Array(4), 4)); g.instanceCount = count; // (never an empty buffer: the warm draw shows one puff)
    return g;
  }
  const mesh = new Mesh(puffs(new Float32Array(0), 0), mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; scene.add(mesh);
  let ids: number[] = [], vents: Float32Array = new Float32Array(0), lastMap: unknown = null, n = 0;
  const tint = new Color(color), lit = new Color();

  /** Louvre positions from the town's vent map: the roof corner's quadrant point (the same spot the kit puts the louvre), unit cell -> bilinear in the quad. */
  function rebuild(grid: Grid, occ: Occupancy, map: ReadonlyMap<number, number>, slots: number, rise: (v: number) => number): void {
    const out: number[] = [], P = grid.positions; ids = [];
    const C = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
    for (const [cell, val] of map) {
      const mode = val % 4;
      if (mode === 3) continue;
      const q = Math.floor(cell / slots), v = Math.floor(val / 4), k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v);
      if (k === undefined || occ.floors(v) === 0) continue;
      const [s, t] = mode === 1 ? [1, 0.45] : mode === 2 ? [1, 0.3] : [0.28, 0.28], a = C[k]!, b = C[(k + 1) % 4]!, c = C[(k + 3) % 4]!;
      const u = a[0] + 0.5 * s * (b[0] - a[0]) + 0.5 * t * (c[0] - a[0]), w = a[1] + 0.5 * s * (b[1] - a[1]) + 0.5 * t * (c[1] - a[1]);
      let x = 0, y = 0;
      for (let i = 0; i < 4; i++) { const f = (i === 0 ? (1 - u) * (1 - w) : i === 1 ? u * (1 - w) : i === 2 ? u * w : (1 - u) * w), id = grid.quads[q * 4 + i]!; x += f * P[id * 2]!; y += f * P[id * 2 + 1]!; }
      // measured against the town's own meshes (raycast): a gable-end or party-wall vent stands at eave level, a slope vent about half the roof's rise above it
      const z = occ.groundY(v) + occ.floors(v) * FLOOR_HEIGHT + (mode === 0 ? 0.5 * rise(v) + 0.04 : 0.06);
      ids.push(v, mode);
      out.push(x, z, -y, (hash(q, v + 5) % 1000) / 1000);
    }
    n = out.length / 4; vents = Float32Array.from(out);
    const arr = new Float32Array(n * PUFFS * 4);
    for (let e = 0; e < n; e++) for (let p = 0; p < PUFFS; p++) { const o = (e * PUFFS + p) * 4; arr[o] = vents[e * 4]!; arr[o + 1] = vents[e * 4 + 1]!; arr[o + 2] = vents[e * 4 + 2]!; arr[o + 3] = (vents[e * 4 + 3]! + p / PUFFS) % 1; }
    mesh.geometry.dispose(); mesh.geometry = puffs(arr, n * PUFFS); mesh.visible = n > 0;
  }

  /** `cold` 0..1 (summer 0 .. winter 1), `hour` of the day. */
  function update(grid: Grid, occ: Occupancy, map: ReadonlyMap<number, number>, slots: number, rise: (v: number) => number, seconds: number, hour: number, season: Season, cam: Vector3): void {
    if (map !== lastMap) { lastMap = map; rebuild(grid, occ, map, slots, rise); }
    if (!n) return;
    const cold = season === 'winter' ? 1 : season === 'autumn' ? 0.6 : season === 'spring' ? 0.4 : 0.1;
    const day = Math.min(1, Math.max(0, (hour - 5) / 4)) * Math.min(1, Math.max(0, (21 - hour) / 4)); // 0 at night, 1 by day
    const evening = (hour >= 16 ? Math.min(1, (hour - 16) / 3) : 0) + (hour < 9 ? Math.min(1, (9 - hour) / 3) * 0.7 : 0); // fires are lit for supper and for the morning
    const u = mat.uniforms;
    u.uTime!.value = seconds; u.uStr!.value = Math.min(1, base * (0.45 + 0.7 * cold) * (0.75 + 0.55 * Math.min(1, evening)));
    lit.copy(tint).multiplyScalar(0.42 + 0.58 * day); (u.uColor!.value as Color).copy(lit);
    void cam;
  }
  return { update, get count() { return n; }, get list() { return vents; }, get ids() { return ids; } };
}

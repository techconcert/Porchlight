import { Color, DataTexture, LinearFilter, RGBAFormat, Vector3, type Material } from 'three';
import { LAND, type Grid } from '../grid/grid';
import { SEA, type Occupancy } from '../grid/occupancy';
import { canopyRadius } from '../town/props';
import { FLOOR_HEIGHT, SEA_Y, WATER_Y } from '../config';
import { theme } from '../theme';
import { withLite } from './lite';

/**
 * Height-map occlusion (docs/visual-guide.md 4), no extra render pass: one top-down map of the island holds the ground height (red), the height of what stands there, lightly blurred (green) and widely
 * blurred (blue), and the density of tree crowns (alpha). A fragment looks at it in a few directions to see how much sky it has and darkens only its indirect light, slightly towards cool.
 */
export const SKY_SIZE = 1024;
const LOW = 2, SPAN = 12;
/** A building's painted height stops at its eave, so its own roof never sees it; this much is added so the wall just below still does. */
const EAVE = 0.05;

const uniforms = {
  uSky: { value: new DataTexture(new Uint8Array(SKY_SIZE * SKY_SIZE * 4), SKY_SIZE, SKY_SIZE, RGBAFormat) },
  /** World x and z of the map's corner, and one over its width. */
  uSkyMap: { value: new Vector3(0, 0, 1) },
};
uniforms.uSky.value.minFilter = uniforms.uSky.value.magFilter = LinearFilter;

const f = (x: number) => x.toFixed(3);
/** One ring of `count` taps at radius `r`, turned by `a`, reading channel `c`, each counted `w` times. */
const ring = (r: number, a: number, c: 'g' | 'b', count = 4, w = 1) => Array.from({ length: count }, (_, k) => { const t = a + (k * 2 * Math.PI) / count; return `o += ${f(w)} * skyTap(p, n, vec2(${f(r * Math.cos(t))}, ${f(r * Math.sin(t))})).${c};`; }).join('\n    ');
const PARS = `uniform sampler2D uSky; uniform vec3 uSkyMap;
/** How much of the sky the occluder seen at horizontal offset q takes: its elevation over the surface's own plane (so slopes and walls never darken themselves). */
vec3 skyTap(vec3 p, vec3 n, vec2 q) {
  vec2 d = q + n.xz * 0.14;
  vec3 h = texture2D(uSky, (p.xz + d - uSkyMap.xy) * uSkyMap.z).rgb * ${f(SPAN)} - ${f(LOW)};
  vec3 vg = vec3(d.x, h.g - p.y, d.y), vb = vec3(d.x, h.b - p.y, d.y);
  float g = smoothstep(0.03, 0.25, vg.y) * max(dot(normalize(vg), n), 0.0);
  float b = smoothstep(0.03, 0.25, vb.y) * max(dot(normalize(vb), n), 0.0);
  return vec3(0.0, g, b);
}
float skyOcc(vec3 p, vec3 n) {
  float o = 0.0;
  if (uLite < 0.5) {
    ${ring(0.3, 0.3, 'g')}
    ${ring(0.8, 1.1, 'b')}
    ${ring(1.6, 0.7, 'b')}
  } else { /* five taps for the twelve, weighted to the same average darkening (measured over a generated town's ground and walls) */
    ${ring(0.25, 1.9, 'g', 2, 2)}
    ${ring(1.1, 0.9, 'b', 3, 8 / 3)}
  }
  o = clamp(o * 0.17, 0.0, 1.0);
  vec4 t = texture2D(uSky, (p.xz - uSkyMap.xy) * uSkyMap.z);
  float crown = t.a * 0.6 * (1.0 - smoothstep(0.1, 1.1, p.y - (t.r * ${f(SPAN)} - ${f(LOW)})));
  return 1.0 - (1.0 - o) * (1.0 - crown);
}
`;

/**
 * Add the occlusion to a lit material (Lambert or Phong), keeping whatever patch it already has: call after its own onBeforeCompile is set. `water`: the town material, whose river pixels replace the
 * lit colour, so they are shaded again at the end.
 */
export function withSkyOcc<M extends Material>(m: M, water = false, ground = water): M {
  // (Wildwood: the green ground under the crowns turns into a warm litter of leaves and moss)
  const floor = ground ? theme().palette.canopyFloor : undefined;
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + (water ? 'skyw' : 'sky') + (floor === undefined ? '' : 'floor');
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, uniforms);
    withLite(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSkyW;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
{ vec4 sw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
sw = instanceMatrix * sw;
#endif
#ifdef USE_BATCHING
sw = batchingMatrix * sw;
#endif
vSkyW = (modelMatrix * sw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSkyW;\n${PARS}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nfloat skyK = skyOcc(vSkyW, inverseTransformDirection(normal, viewMatrix));\nreflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.56, 0.59, 0.68), skyK);');
    if (floor !== undefined) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_fragment>', `{
  vec4 ft = texture2D(uSky, (vSkyW.xz - uSkyMap.xy) * uSkyMap.z);
  float green = smoothstep(1.02, 1.15, diffuseColor.g / max(max(diffuseColor.r, diffuseColor.b), 0.001));
  float low = 1.0 - smoothstep(0.06, 0.2, abs(vSkyW.y - (ft.r * ${f(SPAN)} - ${f(LOW)})));
  float speck = 0.5 + 0.5 * sin(vSkyW.x * 11.0 + 2.6 * sin(vSkyW.z * 7.3)) * sin(vSkyW.z * 13.0 + 2.2 * sin(vSkyW.x * 6.1));
  float wave = sin(vSkyW.x * 2.3 + sin(vSkyW.z * 1.7) * 1.6) * sin(vSkyW.z * 2.9 + sin(vSkyW.x * 1.3) * 1.4);
  float under = smoothstep(0.04, 0.5, ft.a + wave * 0.12) * green * low;
  vec3 litter = vec3(${new Color(floor).toArray().map(f).join(', ')}) * (0.9 + 0.2 * smoothstep(0.25, 0.8, speck));
  diffuseColor.rgb = mix(diffuseColor.rgb, litter, under * 0.85);
}
#include <lights_lambert_fragment>`);
    if (water) sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'if (vLit > 90.0 && vLit < 150.0) gl_FragColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.68, 0.8), skyK);\n#include <tonemapping_fragment>');
  };
  return m;
}

/** A running-mean blur of the rectangle [x0,x1) x [y0,y1) of `src` into `out`, radius r texels, both ways. */
function blur(src: Float32Array, out: Float32Array, tmp: Float32Array, r: number, x0: number, y0: number, x1: number, y1: number): void {
  const N = SKY_SIZE, at = (i: number) => Math.max(0, Math.min(N - 1, i)), w = 1 / (2 * r + 1);
  for (let y = at(y0 - r); y < at(y1 + r - 1) + 1; y++) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += src[y * N + at(x0 + i)]!;
    for (let x = x0; x < x1; x++) { tmp[y * N + x] = s * w; s += src[y * N + at(x + r + 1)]! - src[y * N + at(x - r)]!; }
  }
  for (let x = x0; x < x1; x++) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += tmp[at(y0 + i) * N + x]!;
    for (let y = y0; y < y1; y++) { out[y * N + x] = s * w; s += tmp[at(y + r + 1) * N + x]! - tmp[at(y - r) * N + x]!; }
  }
}

/** The game's occlusion map: `set` after any edit repaints the part of the map that changed. */
export function createSkyOcc() {
  const N = SKY_SIZE, gnd = new Float32Array(N * N), top = new Float32Array(N * N), tree = new Float32Array(N * N), near = new Float32Array(N * N), far = new Float32Array(N * N), tmp = new Float32Array(N * N);
  const tex = uniforms.uSky.value, data = tex.image.data as Uint8Array, empty = SEA_Y - 0.5;
  let grid: Grid | null = null, seenG = new Float32Array(0), seenT = new Float32Array(0), trees = new Map<string, [number, number, number]>();
  let x0 = 0, z0 = 0, texel = 1;
  let box = [N, N, 0, 0];
  const px = (x: number) => (x - x0) / texel - 0.5, pz = (y: number) => (-y - z0) / texel - 0.5;
  const dirty = (x: number, y: number, r: number) => { box = [Math.min(box[0]!, px(x - r)), Math.min(box[1]!, pz(y + r)), Math.max(box[2]!, px(x + r)), Math.max(box[3]!, pz(y - r))]; };

  /** Paint one triangle of texel coordinates with heights a, b, c (ground) or a flat `h` (what stands there) into the clip rectangle. */
  function triangle(p: number[], h: number[], stand: number | null, clip: number[]) {
    const [ax, ay, bx, by, cx, cy] = p as [number, number, number, number, number, number];
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) return;
    for (let y = Math.max(clip[1]!, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(clip[3]! - 1, Math.floor(Math.max(ay, by, cy))); y++) for (let x = Math.max(clip[0]!, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(clip[2]! - 1, Math.floor(Math.max(ax, bx, cx))); x++) {
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const g = u * h[0]! + v * h[1]! + w * h[2]!;
      gnd[y * N + x] = g; top[y * N + x] = stand ?? g;
    }
  }

  return {
    set(next: { grid: Grid; occ: Occupancy; trees: readonly { x: number; y: number; size: number; scale?: number }[] }) {
      const g = next.grid, occ = next.occ, P = g.positions, V = g.vertexCount;
      const fresh = g !== grid;
      if (fresh) {
        grid = g;
        let r = 1;
        for (let i = 0; i < P.length; i++) r = Math.max(r, Math.abs(P[i]!));
        r += 2;
        x0 = z0 = -r; texel = (2 * r) / N;
        uniforms.uSkyMap.value.set(x0, z0, 1 / (2 * r));
        seenG = new Float32Array(V).fill(NaN); seenT = new Float32Array(V); trees = new Map();
        gnd.fill(empty); top.fill(empty); tree.fill(0);
      }
      box = fresh ? [0, 0, N, N] : [N, N, 0, 0];
      // What each vertex contributes now; dens (a world without walls) are low mounds, not storeys.
      const low = theme().palette.lowDens;
      for (let v = 0; v < V; v++) {
        const floors = occ.floors(v), ground = occ.hasRiver(v) ? WATER_Y : g.terrain[v] !== LAND && (occ.ground(v) === SEA || !floors) ? SEA_Y : occ.groundY(v);
        const stand = floors ? occ.groundY(v) + (low ? 0.3 : floors * FLOOR_HEIGHT + EAVE) : ground;
        if (ground === seenG[v] && stand === seenT[v]) continue;
        seenG[v] = ground; seenT[v] = stand;
        for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) { const u = g.quads[q * 4 + k]!; dirty(P[u * 2]!, P[u * 2 + 1]!, texel); }
      }
      const now = new Map<string, [number, number, number]>();
      const spread = 1.35 * (theme().palette.canopySpread ?? 1);
      for (const t of next.trees) now.set(`${t.x},${t.y},${canopyRadius(t)}`, [t.x, t.y, canopyRadius(t) * spread]);
      for (const [k, t] of now) if (!trees.has(k)) dirty(...t);
      for (const [k, t] of trees) if (!now.has(k)) dirty(...t);
      trees = now;
      const c = [Math.max(0, Math.floor(box[0]!)), Math.max(0, Math.floor(box[1]!)), Math.min(N, Math.ceil(box[2]!) + 1), Math.min(N, Math.ceil(box[3]!) + 1)];
      if (c[0]! >= c[2]! || c[1]! >= c[3]!) return;
      for (let y = c[1]!; y < c[3]!; y++) { gnd.fill(empty, y * N + c[0]!, y * N + c[2]!); top.fill(empty, y * N + c[0]!, y * N + c[2]!); tree.fill(0, y * N + c[0]!, y * N + c[2]!); }
      // The quads that reach into the rectangle: each corner paints its quarter (corner, edge middle, quad centre, edge middle).
      for (let q = 0; q < g.quadCount; q++) {
        const ids = [0, 1, 2, 3].map((k) => g.quads[q * 4 + k]!), xs = ids.map((v) => px(P[v * 2]!)), ys = ids.map((v) => pz(P[v * 2 + 1]!));
        if (Math.max(...xs) < c[0]! || Math.min(...xs) > c[2]! || Math.max(...ys) < c[1]! || Math.min(...ys) > c[3]!) continue;
        const mean = (a: number[]) => (a[0]! + a[1]! + a[2]! + a[3]!) / 4, cx = mean(xs), cy = mean(ys), cg = mean(ids.map((v) => seenG[v]!));
        for (let k = 0; k < 4; k++) {
          const v = ids[k]!, n = (k + 1) % 4, p = (k + 3) % 4, stand = seenT[v]! > seenG[v]! + 0.01 ? seenT[v]! : null;
          const G = seenG[v]!, gn = (G + seenG[ids[n]!]!) / 2, gp = (G + seenG[ids[p]!]!) / 2;
          triangle([xs[k]!, ys[k]!, (xs[k]! + xs[n]!) / 2, (ys[k]! + ys[n]!) / 2, cx, cy], [G, gn, cg], stand, c);
          triangle([xs[k]!, ys[k]!, cx, cy, (xs[k]! + xs[p]!) / 2, (ys[k]! + ys[p]!) / 2], [G, cg, gp], stand, c);
        }
      }
      for (const [x, y, r] of trees.values()) {
        const cx = px(x), cy = pz(y), rr = r / texel;
        for (let j = Math.max(c[1]!, Math.ceil(cy - rr)); j <= Math.min(c[3]! - 1, cy + rr); j++) for (let i = Math.max(c[0]!, Math.ceil(cx - rr)); i <= Math.min(c[2]! - 1, cx + rr); i++) {
          const d = ((i - cx) ** 2 + (j - cy) ** 2) / (rr * rr);
          if (d < 1) tree[j * N + i] = Math.max(tree[j * N + i]!, 1 - d * d);
        }
      }
      // Blur the standing heights (so no texel shows and nothing bands), a little and widely, over the rectangle plus the blur's reach.
      const r1 = Math.max(1, Math.round(0.1 / texel)), r2 = Math.max(2, Math.round(0.4 / texel));
      const e = [Math.max(0, c[0]! - r2), Math.max(0, c[1]! - r2), Math.min(N, c[2]! + r2), Math.min(N, c[3]! + r2)] as const;
      blur(top, near, tmp, r1, ...e);
      blur(top, far, tmp, r2, ...e);
      const enc = (h: number) => Math.round(Math.max(0, Math.min(1, (h + LOW) / SPAN)) * 255);
      for (let y = e[1]; y < e[3]; y++) for (let x = e[0]; x < e[2]; x++) {
        const i = y * N + x;
        data[i * 4] = enc(gnd[i]!); data[i * 4 + 1] = enc(near[i]!); data[i * 4 + 2] = enc(far[i]!); data[i * 4 + 3] = Math.round(tree[i]! * 255);
      }
      tex.needsUpdate = true;
    },
  };
}

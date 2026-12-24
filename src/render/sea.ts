import { withWet } from './wet';
import { withSeason } from './season';
import { withSurface } from './surface';
import { POOL_PARS, poolUniforms, withPools } from './pools';
import {
  BufferGeometry, CircleGeometry, Color, DataUtils, DoubleSide, DataTexture, Float32BufferAttribute, HalfFloatType, InstancedMesh, LinearFilter, RedFormat, Matrix4, Mesh, MeshLambertMaterial, NearestFilter, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UniformsLib, UniformsUtils, UnsignedByteType, Vector3, Vector4,
} from 'three';
import type { Grid } from '../grid/grid';
import { BUILD_DEPTH, SEA_Y } from '../config';
import { theme, themed } from '../theme';
import { WATERLINE, bedAt, depthAt } from '../grid/seabed';
import { iceHutGeometry, iceHutMaterial } from './icehuts';
import { MOUTH_OVERLAP, mouthChannel, mouthSd, type MouthChannel } from './mouth';
import { RIVER_TINT } from './town/shader';
import { MOUTH_D } from '../modules/layout';
import { standIn } from './standins';
const MOUTH_D_STR = MOUTH_D.toFixed(3);

/**
 * The sea, the beach and the seabed (docs/engine-notes.md 6 and 7): global pieces, three draw calls.
 *  - Shore plane: a flat plane at meadow height (y = 0) that is the grass, the beach and the edge of the land, drawn per pixel from the same smooth distance texture as the sea: grass up to the smooth land edge,
 *    a thin sand strip, then it is discarded at the waterline, so the visible edge of the land is one smooth curve however coarse any mesh is. It uses the plinth's material, so lighting, shadows and the night tint match.
 *  - Seabed: one vertex-coloured polar mesh around the island (fine rings through the shallows, coarse beyond), heights and colours from `grid.seabed` (meadow fading to sand at the shore,
 *    wet sand at the waterline, clean seabed under the water, a darker bed in the deep). It runs just under the land, so it needs no clipping.
 *  - Sea surface: one big disc at sea level, a shader that reads a per-pixel depth texture baked from the same seabed: turquoise over exactly the buildable shallows (depth up to BUILD_DEPTH),
 *    clear blue beyond, deep blue as the natural limit, the seabed showing through the shallows, a soft foam line at the waterline. Beyond the texture everything is deep; the scene fog turns the far sea
 *    into the horizon, so the disc edge is never seen.
 *  - Post rings (v3 #35): one instanced draw of small soft foam rings at the sea surface, one at every stilt or pier post that stands in the water (`setPosts`); causeway embankments get a continuous foam ribbon instead (`setFoam`), dimmed at night with the rest of the foam.
 * Quality: SEA_TEXTURE is the depth texture edge in pixels (512 desktop; 256 for mobile later).
 */
export const SEA_TEXTURE = 512;
/** Beach, wet sand, seabed and grass of the theme palette, as colour objects (copy before changing). */
export const beach = themed(({ palette: p, surround: u }) => ({ sand: new Color(u.shore.sand), wet: new Color(u.shore.wet), bed: new Color(u.shore.bed), grass: new Color(p.ground.grass) }));
const DEPTH_MIN = -1, DEPTH_RANGE = 7, S_MIN = -3, S_RANGE = 10, CURV_H = 1.5;

/**
 * River mouths (v3 #38): a river that reaches the coast opens a channel in the shore and the sea. Each mouth is a rounded trapezoid (a capsule whose radius grows seaward) that starts at the edge midpoint where the
 * river's own water ends and runs out past the waterline; inside it the shore plane is discarded and the sea is drawn over what the land field calls dry, so the water is continuous from the river to the open sea at one level
 * (SEA_Y = WATER_Y) with no grass, sand or gap across it. The channel is part of the coast: its distance field is combined with the land's shore distance (`shoreDist`, the smooth maximum of the two), and that one distance
 * drives the shore plane's cut-off, its sand strip, the sea's foam and depth, and the seabed's height and colour, so the beach wraps round the channel edges exactly as round the coastline. The river's colour fades into the shallow tint over the first stretch.
 */
export const MOUTH_MAX = 16;
const MOUTH_GLSL = `
  // Smooth maximum (never below max(a, b)): the water of a mouth and the sea run into each other with a fillet where the channel edge meets the coast.
  float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
  #define MOUTH_MAX ${MOUTH_MAX}
  uniform int uMouthN; uniform vec4 uMouthA[MOUTH_MAX]; uniform vec3 uMouthR[MOUTH_MAX]; uniform vec4 uMouthM[MOUTH_MAX], uMouthL[MOUTH_MAX];
  // x: signed distance to the nearest mouth channel (negative inside), y: distance along it from the edge where the river ends, z: the same distance without the cut at the river end (for the depth across the channel).
  float gRel, gR0; // across the nearest channel: the distance from its axis in units of the river's half width at its start, and that half width (set by mouth())
  vec3 mouth(vec2 p) {
    float best = 1000.0, al = 0.0, cap = 1000.0; gRel = 0.0; gR0 = 1.0;
    for (int i = 0; i < MOUTH_MAX; i++) {
      if (i >= uMouthN) break;
      vec2 a = uMouthA[i].xy, ba = uMouthA[i].zw - a, dir = normalize(ba), pa = p - a;
      float L = length(ba), h = clamp(dot(pa, dir) / L, 0.0, 1.0), r = mix(uMouthR[i].x, uMouthR[i].y, smoothstep(uMouthR[i].z, 1.0, h));
      float c = length(pa - dir * (h * L)) - r;
      vec2 q = p - uMouthM[i].xy;
      float along = dot(q, dot(q, uMouthL[i].zw) >= 0.0 ? uMouthM[i].zw : uMouthL[i].xy), d = max(c, -${MOUTH_OVERLAP.toFixed(2)} - along);
      if (d < best) { best = d; al = along; cap = c; gR0 = uMouthR[i].x; gRel = (c + r) / gR0; }
    }
    return vec3(best, al, cap);
  }`;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth maximum, as in the shaders (`smax`). */
const smaxJS = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
/** The beach profile as a table for the sea shader: depth of the water over the bed (in units of DEPTH_RANGE, from DEPTH_MIN) at shore distance s, over the same range as the distance texture. */
function bedLut(): DataTexture {
  const N = 256, data = new Uint16Array(N);
  for (let i = 0; i < N; i++) data[i] = DataUtils.toHalfFloat((depthAt(S_MIN + ((i + 0.5) / N) * S_RANGE)) / DEPTH_RANGE);
  const t = new DataTexture(data, N, 1, RedFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** Colour of the seabed at shore distance s: wet sand at the waterline, clean seabed under the water, grass under the land (wherever the plane is cut out (a river cell's mask spills a texel over the coast) the meadow shows, not wet sand). */
function bedColour(c: Color, s: number) { c.copy(beach().wet).lerp(beach().bed, sstep(0.3, 1.8, s)).lerp(beach().grass, sstep(0.1, -0.2, s)); }
/** Seabed mesh: polar rings around the origin, x = grid x, z = -grid y. */
function seabedGeometry(grid: Grid): BufferGeometry {
  let reach = 0;
  for (let v = 0; v < grid.vertexCount; v++) reach = Math.max(reach, Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!));
  const radii = [0, 8, 16];
  for (let r = 20; r < reach + 2; r += 1.2) radii.push(r);
  for (let r = reach + 5; r < reach + 35; r += 3) radii.push(r);
  radii.push(reach + 60, reach + 120, reach + 300);
  const SEG = 160, pos: number[] = [], col: number[] = [], idx: number[] = [], dists: number[] = [], c = new Color();
  for (let k = 0; k < radii.length; k++) {
    for (let i = 0; i < (k === 0 ? 1 : SEG); i++) {
      const a = (i / SEG) * Math.PI * 2, r = radii[k]!, x = Math.cos(a) * r, z = Math.sin(a) * r, s = grid.seabed.dist(x, -z), y = Math.min(grid.seabed.height(x, -z), SEA_Y - 0.02); // (always under the sea: the dry beach is the shore plane's, so no coarse facet of this mesh can show on the waterline)
      pos.push(x, y, z);
      bedColour(c, s);
      col.push(c.r, c.g, c.b);
      dists.push(s);
    }
  }
  const at = (k: number, i: number) => (k === 0 ? 0 : 1 + (k - 1) * SEG + (i % SEG));
  for (let k = 1; k < radii.length; k++) for (let i = 0; i < SEG; i++) {
    // Wound so the faces look up (+y): x runs right and z towards the viewer, so the angle runs clockwise seen from above.
    if (k === 1) idx.push(0, at(1, i + 1), at(1, i));
    else idx.push(at(k - 1, i), at(k - 1, i + 1), at(k, i), at(k - 1, i + 1), at(k, i + 1), at(k, i));
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.s0 = Float32Array.from(dists); // (the coast's own shore distance per vertex, which `shapeBed` combines with the river mouths)
  return geo;
}

/** Depth map of the near sea (depth of the water over the bed, -1..6 world units) over the grid's bounds plus a margin, from `grid.seabed`. */
function depthTexture(grid: Grid): { tex: DataTexture; x0: number; z0: number; size: number } {
  const b = grid.seabed.bounds, M = 30, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, size = Math.max(b.x1 - b.x0, b.y1 - b.y0) + 2 * M, N = SEA_TEXTURE;
  const x0 = cx - size / 2, z0 = -cy - size / 2, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + ((i + 0.5) / N) * size, z = z0 + ((j + 0.5) / N) * size, d = SEA_Y - grid.seabed.height(x, -z);
    const v = Math.round(Math.min(1, Math.max(0, (d - DEPTH_MIN) / DEPTH_RANGE)) * 255), o = (j * N + i) * 4, sd = grid.seabed.dist(x, -z);
    // B: the shallows' visual width factor from the coast's curvature (Laplacian of the shore distance: negative in bays, positive off headlands), 0.5 to 1.5 stored as 0..1
    const lap = (grid.seabed.dist(x + CURV_H, -z) + grid.seabed.dist(x - CURV_H, -z) + grid.seabed.dist(x, -z + CURV_H) + grid.seabed.dist(x, -z - CURV_H) - 4 * sd) / (CURV_H * CURV_H);
    data[o + 2] = Math.round((0.5 - 1.0 * Math.min(0.4, Math.max(-0.4, lap)) * (1 - sstep(2, 8, sd))) * 255);
    data[o] = v; data[o + 1] = Math.round(Math.min(1, Math.max(0, (sd - S_MIN) / S_RANGE)) * 255); data[o + 3] = 255; // R: depth of the water over the bed, G: signed distance to the land edge
  }
  const tex = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return { tex, x0, z0, size };
}

export function createSea(scene: Scene, initial: Grid, discRadius: number, bedMat: MeshLambertMaterial) {
  const uniforms = UniformsUtils.merge([UniformsLib.fog, {
    uDepth: { value: null as DataTexture | null }, uOrigin: { value: [0, 0] }, uSize: { value: 1 }, uTime: { value: 0 }, uBuild: { value: BUILD_DEPTH }, uWaterline: { value: WATERLINE },
    uFoam: { value: new Color(1, 1, 1) }, uShallow: { value: new Color(theme().surround.water.shallow) }, uMid: { value: new Color(theme().surround.water.mid) }, uDeep: { value: new Color(theme().surround.water.deep) },
    uWater: { value: new Color(theme().surround.water.day) }, uBedLut: { value: bedLut() },
    uIce: { value: 0 }, uMouthN: { value: 0 }, uMouthA: { value: Array.from({ length: MOUTH_MAX }, () => new Vector4()) }, uMouthR: { value: Array.from({ length: MOUTH_MAX }, () => new Vector3()) },
    uMouthM: { value: Array.from({ length: MOUTH_MAX }, () => new Vector4()) }, uMouthL: { value: Array.from({ length: MOUTH_MAX }, () => new Vector4()) },
  }]);
  const seaMat = new ShaderMaterial({
    uniforms, fog: true, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 vXZ;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vXZ = w.xz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D uDepth, uBedLut; uniform vec2 uOrigin; uniform float uSize, uTime, uBuild, uWaterline, uIce; uniform vec3 uShallow, uMid, uDeep, uFoam, uWater;
      varying vec2 vXZ;
      // Depth of the water over the bed at signed shore distance s (the beach profile of grid/seabed.ts, as a table).
      float bedDepth(float s) { return texture2D(uBedLut, vec2(clamp((s - (${S_MIN.toFixed(1)})) / ${S_RANGE.toFixed(1)}, 0.0, 1.0), 0.5)).r; }
      ${MOUTH_GLSL}
      ${RIVER_TINT}
      ${POOL_PARS}
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vXZ, uv = (p - uOrigin) / uSize;
        vec4 tx = texture2D(uDepth, clamp(uv, 0.0, 1.0));
        vec3 mo = mouth(p);
        float s0 = tx.g * ${S_RANGE.toFixed(1)} + (${S_MIN.toFixed(1)}), sN = smax(s0 - uWaterline, -mo.x, 0.8) + uWaterline; // the shore distance with the channels cut in (the shore plane's, the seabed's)
        if (sN - uWaterline < -0.03) discard; // dry land (the shore plane is there, whatever the depth order), unless a river mouth runs across it
        float d = tx.r * ${DEPTH_RANGE.toFixed(1)} + (${DEPTH_MIN.toFixed(1)}) + (bedDepth(sN) - bedDepth(s0)) * ${DEPTH_RANGE.toFixed(1)}; // (the depth follows the same beach profile along a channel as along the coast: nothing where no channel is)
        float inMouth = 1.0 - step(0.0301, mo.x); // (a pixel in the channel: the foam builds up and the river's colour runs in from its start)
        float dry = 1.0 - smoothstep(-0.05, 0.3, d);
        float rip = sin(p.x * 0.7 + uTime * 0.5) * sin(p.y * 0.6 - uTime * 0.4) + 0.5 * sin(p.x * 1.9 - p.y * 1.3 + uTime * 0.8);
        d += rip * 0.04;
        // The colour band's width follows the coast (wide in bays and off beaches, narrow off headlands, from the curvature baked in tx.b) plus a slow noise, and grades softly into the deep: it is looks only, the buildable limit is unchanged.
        float wf = clamp((0.5 + tx.b) * (1.0 + 0.11 * sin(p.x * 0.18 + 1.1) * sin(p.y * 0.15 + 0.3) + 0.07 * sin(p.x * 0.09 - p.y * 0.11)), 0.45, 1.6), dc = d / wf;
        vec3 c = mix(uShallow, uMid, smoothstep(uBuild * 0.5, uBuild * 2.0, dc));
        c = mix(c, uDeep, smoothstep(uBuild + 0.4, uBuild + 5.5, dc));
        float a = mix(0.7, 0.9, smoothstep(0.0, 0.8, d));
        a = mix(a, 1.0, smoothstep(uBuild + 0.6, uBuild + 2.4, d));
        float fw = 0.11 + 0.04 * rip;
        float foam = (1.0 - smoothstep(fw * 0.35, fw, d)) * mix(1.0, smoothstep(-0.2, 0.8, mo.y), inMouth); // (a mouth's foam builds up from nothing, as the river tile ends with none)
        float lap = 0.55 + 0.45 * sin(uTime * 0.9 + p.x * 0.35 + p.y * 0.3);
        foam *= 0.55 + 0.45 * lap;
        c = mix(c, uFoam, foam * 0.9);
        a = max(a, foam * 0.92);
        c *= 1.0 + 0.035 * rip * smoothstep(uBuild, uBuild + 2.0, d);
        // The river's own water, fading into the shallows: at the channel's start the very depth value the river tile ends on (deep in the middle, a pale rim at the banks, 1 - ramp as in theme/bay/kit/ground.ts), which eases to MOUTH_D over 66 percent of the river's half width.
        float prof = 1.0 - clamp((gRel - 0.55) / 0.45, 0.0, 1.0), fresh = inMouth * (1.0 - smoothstep(0.0, 4.5, mo.y - gR0));
        // Between its banks the river's water goes to the edge; out past the coast it thins towards the sides, so the channel never draws its outline on the sea.
        fresh *= mix(1.0, 1.0 - smoothstep(0.1, 1.0, gRel), smoothstep(uWaterline - 0.4, uWaterline + 1.8, s0));
        c = mix(c, riverFx(uWater, mix(prof, ${MOUTH_D_STR}, clamp(mo.y / (0.66 * gR0), 0.0, 1.0)), vec3(p.x, 0.0, p.y), uTime), fresh); // (the shader of the river tiles, so the colour is continuous across the cut)
        a = mix(a, 1.0, max(fresh, inMouth * dry)); // over what was land the water is opaque: nothing of the grass or the seabed under it shows through
        c += uPoolColor * poolAt(vec3(p.x, ${SEA_Y.toFixed(3)}, p.y)) * 0.2 * (0.7 + 0.3 * sin(p.x * 9.0 + uTime * 1.5 + 2.0 * sin(p.y * 4.0)) * sin(p.y * 13.0 - uTime));
        if (uIce > 0.001) {
          // Frozen shallows (Frostfjord #161): the ice grows out from the shore with the season's snow, ragged at its rim; pale blue-white, soft cracks in patches, snow drifts, a few dark fishing holes. It melts back as uIce falls.
          vec2 q = p;
          float n1 = 0.5 + 0.25 * sin(q.x * 0.31 + 1.3 * sin(q.y * 0.23)) + 0.15 * sin(q.y * 0.47 - q.x * 0.29) + 0.1 * sin((q.x + q.y) * 0.83);
          float thr = uIce * (uBuild + 0.55) + (n1 - 0.5) * 0.8;
          float ice = (1.0 - smoothstep(thr - 0.14, thr + 0.1, d)) * (1.0 - fresh);
          float nite = 1.0 - smoothstep(0.3, 0.9, uFoam.r); // night: the pale ice goes a deeper moonlit blue instead of a muddy grey
          vec3 iceCol = vec3(mix(0.7, 0.4, nite), mix(0.85, 0.66, nite), 0.96) * uFoam.r;
          vec3 ic = iceCol * (0.96 + 0.08 * n1); // (low-frequency noise: a product of sines here drew a regular checkerboard)
          float cm = smoothstep(0.42, 0.7, 0.5 + 0.3 * sin(q.x * 0.21 - q.y * 0.17 + 2.0) + 0.2 * sin(q.y * 0.39 + q.x * 0.13));
          float cr = 1.0 - smoothstep(0.0, 0.04, abs(sin(dot(q, vec2(0.83, 0.55)) * 0.9 + 1.9 * sin(dot(q, vec2(-0.5, 0.86)) * 0.55))));
          float cr2 = 1.0 - smoothstep(0.0, 0.035, abs(sin(dot(q, vec2(-0.2, 0.98)) * 1.15 + 2.3 * sin(dot(q, vec2(0.9, 0.4)) * 0.43 + 1.0))));
          ic = mix(ic, iceCol * vec3(0.52, 0.68, 0.86), clamp(cr + cr2, 0.0, 1.0) * 0.6 * cm);
          float sn = smoothstep(0.5, 0.74, 0.5 + 0.3 * sin(q.x * 0.52 + sin(q.y * 0.4) * 1.7) + 0.2 * sin(q.y * 0.77 - q.x * 0.31 + 1.0));
          ic = mix(ic, iceCol * vec3(1.32, 1.2, 1.04), sn * 0.5); // (drifts: a paler tone of the ice itself; a fixed near-white read as tan blotches against the night blue)
          vec2 hg = q / 11.0, hid = floor(hg), hf = fract(hg);
          vec2 hh = fract(sin(vec2(dot(hid, vec2(12.9898, 78.233)), dot(hid, vec2(39.346, 11.135)))) * 43758.5453);
          float hole = step(0.82, hh.x) * (1.0 - smoothstep(0.2, 0.27, length((hf - 0.2 - 0.6 * hh.y) * 11.0))) * step(0.85, uIce);
          ic = mix(ic, vec3(0.04, 0.12, 0.2) * uFoam.r, hole);
          ic += vec3(0.1) * ice * (1.0 - ice) * 4.0 * uFoam.r; // a pale rim where it ends
          c = mix(c, ic, ice);
          a = mix(a, 1.0, ice);
        }
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        #ifdef USE_FOG
        // Grazing haze: seen from near the surface the whole fogged band is a few pixels under the horizon, so the saturated sea would end in a hard line against the sky (worst at dusk and night). Towards the horizon the sea takes the fog (horizon) colour by view elevation, so it melts into the sky at any camera height and time; from a high camera it is zero.
        float elev = (cameraPosition.y - ${SEA_Y.toFixed(3)}) / length(cameraPosition - vec3(p.x, ${SEA_Y.toFixed(3)}, p.y));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, pow(1.0 - smoothstep(0.0, 0.07, elev), 2.0));
        #endif
      }`,
  });
  Object.assign(seaMat.uniforms, poolUniforms()); // night light pools on the water (render/pools.ts)
  // Foam rings at the posts: a flat disc whose fragment shader draws a soft ring that breathes slowly, at the sea surface, over the water and under the fog.
  const RING_MAX = 4096, RING_R = 0.2;
  const ringUniforms = UniformsUtils.merge([UniformsLib.fog, { uFoam: { value: new Color(1, 1, 1) }, uTime: { value: 0 } }]);
  ringUniforms.uFoam = uniforms.uFoam!; ringUniforms.uTime = uniforms.uTime!;
  const ringGeo = new CircleGeometry(RING_R, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new ShaderMaterial({
    uniforms: ringUniforms, fog: true, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 vRing; varying float vPhase;
      #include <fog_pars_vertex>
      void main() {
        vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vRing = position.xz / ${RING_R.toFixed(3)};
        vPhase = ip.x * 3.1 + ip.z * 1.7;
        vec4 mvPosition = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uFoam; uniform float uTime;
      varying vec2 vRing; varying float vPhase;
      #include <fog_pars_fragment>
      void main() {
        float d = length(vRing), breathe = 0.5 + 0.5 * sin(uTime * 1.1 + vPhase);
        float a = smoothstep(0.34, 0.5, d) * (1.0 - smoothstep(0.6 + 0.2 * breathe, 1.0, d)) * (0.55 + 0.3 * breathe);
        if (a < 0.01) discard;
        gl_FragColor = vec4(uFoam, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const rings = new InstancedMesh(ringGeo, ringMat, RING_MAX);
  rings.count = 0;
  rings.frustumCulled = false;
  rings.renderOrder = 3;
  rings.raycast = () => {};
  const mx = new Matrix4();
  scene.add(rings);
  // Foam ribbons (v3 #37): one merged mesh of soft bands along the waterline of the causeway embankments: bright at the wall, a wavy fade outward, breathing like the shore foam, dimmed at night with the rest of the foam.
  const ribbonMat = new ShaderMaterial({
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uFoam: uniforms.uFoam!, uTime: uniforms.uTime! }]), fog: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4, // (a constant pull towards the camera, never slope-scaled, so the band never z-fights the battered wall)
    vertexShader: `
      attribute vec2 aRib; varying vec2 vRib;
      #include <fog_pars_vertex>
      void main() {
        vRib = aRib;
        vec4 mvPosition = viewMatrix * modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uFoam; uniform float uTime; varying vec2 vRib;
      #include <fog_pars_fragment>
      void main() {
        float s = vRib.x, v = vRib.y;
        float breathe = 0.55 + 0.45 * sin(uTime * 0.9 + s * 1.7);
        float edge = 0.55 + 0.3 * sin(s * 7.0 + uTime * 0.6) + 0.15 * sin(s * 17.0 - uTime * 0.9); // wavy outer limit
        float a = (1.0 - smoothstep(0.0, edge, v)) * (0.5 + 0.4 * breathe);
        a *= smoothstep(0.0, 0.08, v) * 0.4 + 0.6; // (a little less right at the wall, where the stone is wet)
        if (a < 0.01) discard;
        gl_FragColor = vec4(uFoam, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  let ribbons: Mesh | null = null;

  const disc = new CircleGeometry(discRadius, 64);
  disc.rotateX(-Math.PI / 2);
  const sea = new Mesh(disc, seaMat);
  sea.position.y = SEA_Y;
  sea.renderOrder = 2;
  // The shore plane: the plinth's material (lighting, shadows, night tint) with the colour and the cut-off at the waterline done per pixel from the distance texture.
  const shoreUniforms = {
    uDepth: uniforms.uDepth!, uOrigin: uniforms.uOrigin!, uSize: uniforms.uSize!, uWaterline: { value: WATERLINE }, uRiver: { value: null as DataTexture | null },
    uMouthN: uniforms.uMouthN!, uMouthA: uniforms.uMouthA!, uMouthR: uniforms.uMouthR!, uMouthM: uniforms.uMouthM!, uMouthL: uniforms.uMouthL!,
    uGrass: { value: new Color(theme().palette.ground.grass) }, uWarm: { value: new Color(theme().palette.ground.warm) }, uCool: { value: new Color(theme().palette.ground.cool) }, uSand: { value: beach().sand.clone() }, uWet: { value: beach().wet.clone() },
  };
  const shoreMat = bedMat.clone();
  shoreMat.vertexColors = false;
  shoreMat.polygonOffset = true; shoreMat.polygonOffsetFactor = 0; shoreMat.polygonOffsetUnits = 4; // pushed back by a constant (never slope-scaled: at a grazing angle, the far side of the island, a slope-scaled offset grows large enough to sink the plane under the sea): the plinth, coplanar with it, wins
  shoreMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shoreUniforms);
    sh.vertexShader = 'varying vec2 vShoreXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShoreXZ = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = `varying vec2 vShoreXZ; uniform sampler2D uDepth, uRiver; uniform vec2 uOrigin; uniform float uSize, uWaterline; uniform vec3 uGrass, uWarm, uCool, uSand, uWet;\n` + MOUTH_GLSL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float s0 = texture2D(uDepth, clamp((vShoreXZ - uOrigin) / uSize, 0.0, 1.0)).g * ${S_RANGE.toFixed(1)} + (${S_MIN.toFixed(1)});
      vec3 mo = mouth(vShoreXZ);
      float shoreS = smax(s0 - uWaterline, -mo.x, 0.8) + uWaterline; // the shore distance with the river mouths cut in: a channel's edge is a coast, with the same sand strip, wet band and beach
      if (shoreS > uWaterline) discard;
      // Inside a river cell the town draws the ground (meadow, banks, water) itself. Beside a river mouth the cell's cut-out is texel-sized, so it would spill over the mouth cell (plain land: this plane is its ground): seaward of the cut-off line and clear of the water's width the plane stays.
      if (texture2D(uRiver, clamp((vShoreXZ - uOrigin) / uSize, 0.0, 1.0)).r > 0.5 && !(mo.y > 0.0 && gRel > 0.95 && mo.x < 6.0)) discard;
      float mn = sin(vShoreXZ.x * 0.23 + 1.3) * sin(vShoreXZ.y * 0.19 + 0.7) + 0.6 * sin(vShoreXZ.x * 0.11 - vShoreXZ.y * 0.14 + 2.1);
      vec3 shoreCol = mix(uGrass, mn > 0.0 ? uWarm : uCool, min(1.0, abs(mn) * 0.9));
      // The beach owns the sand at a mouth (#94): beside the channel it comes in gradually from the river's end (the stone kerb tapers into the grass there), so there is no edge where the river tile's grass meets sand.
      float beachIn = mix(1.0, smoothstep(0.25, 1.2, mo.y), smoothstep(1.4, 0.7, mo.x));
      shoreCol = mix(shoreCol, uSand, smoothstep(0.0, 0.1, shoreS) * beachIn);
      shoreCol = mix(shoreCol, uWet, smoothstep(uWaterline * 0.5, uWaterline, shoreS) * beachIn);
      diffuseColor.rgb *= shoreCol;`);
  };
  withSeason(withWet(withPools(withSurface(shoreMat, theme().surfaces.ground))), 'ground');
  let channels: MouthChannel[] = [], bed: Mesh | null = null, shore: Mesh | null = null, tex: DataTexture | null = null, riverTex: DataTexture | null = null, grid = initial, origin = { x0: 0, z0: 0, size: 1 }, riverCount = new Uint8Array(0);
  scene.add(sea);

  let huts: Mesh | null = null, hutMat: MeshLambertMaterial | null = null;
  function setGrid(g: Grid) {
    if (bed) { scene.remove(bed); bed.geometry.dispose(); }
    if (shore) { scene.remove(shore); shore.geometry.dispose(); }
    tex?.dispose(); riverTex?.dispose();
    mouthMask.clear(); mouthEdges.clear(); mouthList.clear(); uniforms.uMouthN!.value = 0; channels = [];
    grid = g;
    bed = new Mesh(seabedGeometry(g), bedMat);
    bed.receiveShadow = true;
    scene.add(bed);
    const d = depthTexture(g);
    tex = d.tex;
    uniforms.uDepth!.value = tex;
    uniforms.uOrigin!.value = [d.x0, d.z0];
    uniforms.uSize!.value = d.size;
    origin = d;
    riverTex = new DataTexture(new Uint8Array(SEA_TEXTURE * SEA_TEXTURE * 4), SEA_TEXTURE, SEA_TEXTURE, RGBAFormat, UnsignedByteType);
    riverTex.minFilter = riverTex.magFilter = NearestFilter;
    riverCount = new Uint8Array(SEA_TEXTURE * SEA_TEXTURE);
    riverTex.needsUpdate = true;
    shoreUniforms.uRiver.value = riverTex;
    // The plane covers the grid's bounds (beyond them everything is water, which the shader discards).
    const plane = new PlaneGeometry(d.size, d.size);
    plane.rotateX(-Math.PI / 2);
    plane.translate(d.x0 + d.size / 2, 0, d.z0 + d.size / 2);
    shore = new Mesh(plane, shoreMat);
    shore.receiveShadow = true;
    scene.add(shore);
    if (huts) { scene.remove(huts); huts.geometry.dispose(); huts = null; }
    if (theme().surround.ice) { const hg = iceHutGeometry(g); if (hg) { huts = new Mesh(hg, hutMat ??= iceHutMaterial()); huts.castShadow = true; huts.receiveShadow = true; huts.visible = false; huts.raycast = () => {}; scene.add(huts); } }
  }
  /**
   * Cut the shore plane out under water ground: `shapes` are convex quadrilaterals (x and z of four points) in the grid's frame. The plane is meadow height over all the land and would hide the water, the banks and the pocket below it.
   * A texel is cut when its centre is inside a shape (no dilation: where a river cell borders the coast the plinth is cut out too, so a spill would show the seabed there); water never reaches the outer boundary of a river cell,
   * its banks are inside it. A texel can belong to two neighbouring cells, so it counts them.
   */
  function paint(shapes: number[][], on: boolean) {
    if (!riverTex) return;
    const N = SEA_TEXTURE, texel = origin.size / N, pad = 2, data = riverTex.image.data as Uint8Array;
    const inTri = (px: number[], pz: number[], x: number, z: number, a: number, b: number, c: number) => {
      const d1 = (x - px[b]!) * (pz[a]! - pz[b]!) - (px[a]! - px[b]!) * (z - pz[b]!), d2 = (x - px[c]!) * (pz[b]! - pz[c]!) - (px[b]! - px[c]!) * (z - pz[c]!), d3 = (x - px[a]!) * (pz[c]! - pz[a]!) - (px[c]! - px[a]!) * (z - pz[a]!);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    const parts = shapes.map((sh) => ({ px: [sh[0]!, sh[2]!, sh[4]!, sh[6]!], pz: [sh[1]!, sh[3]!, sh[5]!, sh[7]!] }));
    const inside = (px: number[], pz: number[], x: number, z: number) => inTri(px, pz, x, z, 0, 1, 2) || inTri(px, pz, x, z, 0, 2, 3);
    const px = parts.flatMap((p) => p.px), pz = parts.flatMap((p) => p.pz);
    const i0 = Math.max(0, Math.floor((Math.min(...px) - origin.x0) / texel) - pad), i1 = Math.min(N - 1, Math.ceil((Math.max(...px) - origin.x0) / texel) + pad);
    const j0 = Math.max(0, Math.floor((Math.min(...pz) - origin.z0) / texel) - pad), j1 = Math.min(N - 1, Math.ceil((Math.max(...pz) - origin.z0) / texel) + pad);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = origin.x0 + (i + 0.5) * texel, z = origin.z0 + (j + 0.5) * texel;
      if (!parts.some((p) => inside(p.px, p.pz, x, z))) continue;
      const c = (riverCount[j * N + i] = riverCount[j * N + i]! + (on ? 1 : -1));
      data[(j * N + i) * 4] = c > 0 ? 255 : 0;
    }
    riverTex.needsUpdate = true;
  }
  const corner = (q: number, k: number): [number, number] => [grid.positions[grid.quads[q * 4 + k]! * 2]!, -grid.positions[grid.quads[q * 4 + k]! * 2 + 1]!];
  /** Cut the shore plane out under a river cell (quad q), or put it back. */
  function setRiverQuad(q: number, on: boolean) {
    paint([[0, 1, 2, 3].flatMap((k) => corner(q, k))], on);
  }
  /** The quadrants (bit k of `mask`: corner k's quarter of the quad) of a quad beside the sea that hold river water. */
  const quadrants = (q: number, mask: number) => [0, 1, 2, 3].filter((k) => (mask >> k) & 1).map((k) => {
    const P = corner(q, k), A = corner(q, (k + 1) % 4), B = corner(q, (k + 3) % 4), C = [0, 1, 2, 3].map((j) => corner(q, j));
    return [P[0], P[1], (P[0] + A[0]) / 2, (P[1] + A[1]) / 2, (C[0]![0] + C[1]![0] + C[2]![0] + C[3]![0]) / 4, (C[0]![1] + C[1]![1] + C[2]![1] + C[3]![1]) / 4, (P[0] + B[0]) / 2, (P[1] + B[1]) / 2];
  });
  const mouthMask = new Map<number, number>(), mouthEdges = new Map<number, string>(), mouthList = new Map<number, [number, number][]>();
  /** The mouths of the river beside the sea in quad q: the corners with river water (`mask`) are cut out of the shore plane, and every (river vertex, sea vertex) edge opens a channel. */
  function setMouth(q: number, mask: number, edges: [number, number][]) {
    const prev = mouthMask.get(q) ?? 0;
    if (prev !== mask) { if (prev) paint(quadrants(q, prev), false); if (mask) paint(quadrants(q, mask), true); if (mask) mouthMask.set(q, mask); else mouthMask.delete(q); }
    const key = edges.map((e) => e.join(':')).join(',');
    if ((mouthEdges.get(q) ?? '') === key) return;
    if (key) { mouthEdges.set(q, key); mouthList.set(q, edges); } else { mouthEdges.delete(q); mouthList.delete(q); }
    const seen = new Set<string>(), list: [number, number][] = [];
    for (const es of mouthList.values()) for (const [v, w] of es) if (!seen.has(v + ':' + w)) { seen.add(v + ':' + w); list.push([v, w]); }
    const A = uniforms.uMouthA!.value as Vector4[], R = uniforms.uMouthR!.value as Vector3[], n = Math.min(list.length, MOUTH_MAX);
    for (let i = 0; i < n; i++) {
      const c = mouthChannel(grid, list[i]![0], list[i]![1]);
      A[i]!.set(c.ax, c.az, c.bx, c.bz);
      R[i]!.set(c.r0, c.r1, c.flare);
      (uniforms.uMouthM!.value as Vector4[])[i]!.set(c.mx, c.mz, c.n1x, c.n1z);
      (uniforms.uMouthL!.value as Vector4[])[i]!.set(c.n2x, c.n2z, c.lx, c.lz);
    }
    uniforms.uMouthN!.value = n;
    channels = list.slice(0, n).map(([v, w]) => mouthChannel(grid, v, w));
    shapeBed();
  }
  /** The seabed under the shore follows the same combined shore distance as the shore plane: along a channel the bed falls away by the coast's beach profile (and takes its colours). Done per vertex of the bed mesh. */
  function shapeBed() {
    if (!bed) return;
    const g = bed.geometry, pos = g.getAttribute('position') as Float32BufferAttribute, col = g.getAttribute('color') as Float32BufferAttribute, s0 = g.userData.s0 as Float32Array, c = new Color();
    for (let i = 0; i < s0.length; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      let sd = 1000;
      for (const ch of channels) sd = Math.min(sd, mouthSd(ch, x, z).sd);
      const s = sd > 20 ? s0[i]! : smaxJS(s0[i]! - WATERLINE, -sd, 0.8) + WATERLINE;
      pos.setY(i, Math.min(bedAt(s), SEA_Y - 0.02));
      bedColour(c, s0[i]! + (s - s0[i]!) * sstep(0.0, -0.3, sd)); // (the bed shows only inside the channel: outside it the land is grass, wherever a gap between the cells lets it show)
      col.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    g.computeVertexNormals();
  }
  setGrid(initial);

  const k = new Color(), day = new Color(theme().surround.water.day);
  return {
    sea,
    get bed() { return bed!; },
    get shore() { return shore!; },
    shoreMaterial: shoreMat,
    setGrid,
    setRiverQuad,
    setMouth,
    /** True where the shore plane is cut out at world (x, z) (inside a river cell). */
    riverAt(x: number, z: number) {
      const N = SEA_TEXTURE, i = Math.floor(((x - origin.x0) / origin.size) * N), j = Math.floor(((z - origin.z0) / origin.size) * N);
      return i >= 0 && j >= 0 && i < N && j < N && riverCount[j * N + i]! > 0;
    },
    /** Foam rings at the sea surface under these (x, z) points (the stilt posts that stand in the water). */
    setPosts(points: { x: number; z: number }[]) {
      const n = Math.min(points.length, RING_MAX);
      for (let i = 0; i < n; i++) rings.setMatrixAt(i, mx.makeTranslation(points[i]!.x, SEA_Y + 0.006, points[i]!.z));
      rings.count = n;
      rings.instanceMatrix.needsUpdate = true;
    },
    /** Foam ribbons along the waterline of the causeway embankments: per wall a polyline of stations (world x, z) with the inner and outer point of the band. */
    /** The ribbon is made by the first embankment: its shader is built under the map (standins.ts). */
    standIns: () => [standIn(ribbonMat, { position: 3, aRib: 2 })],
    setFoam(lines: { x: number; z: number; ox: number; oz: number }[][]) {
      if (ribbons) { scene.remove(ribbons); ribbons.geometry.dispose(); ribbons = null; }
      const pos: number[] = [], rib: number[] = [], idx: number[] = [], y = SEA_Y + 0.012;
      for (const line of lines) {
        let d = 0, base = pos.length / 3;
        line.forEach((p, i) => {
          if (i > 0) d += Math.hypot(p.x - line[i - 1]!.x, p.z - line[i - 1]!.z);
          pos.push(p.x, y, p.z, p.ox, y, p.oz);
          rib.push(d, 0, d, 1);
          if (i > 0) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        });
      }
      if (!idx.length) return;
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      geo.setAttribute('aRib', new Float32BufferAttribute(rib, 2));
      geo.setIndex(idx);
      ribbons = new Mesh(geo, ribbonMat);
      ribbons.frustumCulled = false; ribbons.renderOrder = 3; ribbons.raycast = () => {};
      scene.add(ribbons);
    },
    /** Freeze the shallows by `k` (0 open water to 1 frozen over; the season's snow). */
    setIce(k: number) { uniforms.uIce!.value = k; },
    /** Show the ice-fishing huts (only while the shallows are frozen hard). */
    setHuts(on: boolean) { if (huts) huts.visible = on; },
    /** Tint the sea for the time of day (`water` is the game's daylight water colour) and advance the ripples. */
    update(water: Color, seconds: number) {
      k.setRGB(water.r / day.r, water.g / day.g, water.b / day.b);
      uniforms.uShallow!.value.set(theme().surround.water.shallow).multiply(k);
      uniforms.uMid!.value.set(theme().surround.water.mid).multiply(k);
      uniforms.uDeep!.value.set(theme().surround.water.deep).multiply(k);
      const f = Math.min(1, ((k.r + k.g + k.b) / 3) * 1.1);
      uniforms.uFoam!.value.setRGB(f, f, f);
      uniforms.uTime!.value = seconds;
      (uniforms.uWater!.value as Color).copy(water);
    },
    dispose() {
      scene.remove(sea); sea.geometry.dispose(); seaMat.dispose();
      if (ribbons) { scene.remove(ribbons); ribbons.geometry.dispose(); }
      ribbonMat.dispose();
      scene.remove(rings); rings.dispose(); ringGeo.dispose(); ringMat.dispose();
      if (bed) { scene.remove(bed); bed.geometry.dispose(); }
      if (shore) { scene.remove(shore); shore.geometry.dispose(); }
      shoreMat.dispose(); tex?.dispose(); riverTex?.dispose();
    },
  };
}

// The cloud-sea surround (Cloudrest, R12 #164): the island floats. There is no water, beach or seabed: where the land's shore field reaches the waterline the ground ends in a rocky cliff that
// falls into a sea of clouds; hanging rock spurs and roots grow from the cliff, a few small floating islets with their own rocky undersides hang beyond, and a distant airship drifts by.
// One polar rock mesh (a heightfield of the shore field, vertex colours, rock fading into mist below the cloud top), one cloud layer (a fog-aware noise shader, tinted by the sky key's `water` colour),
// instanced puffs rising from it, and one merged mesh of spurs, roots and islets: five draw calls, no per-frame geometry work.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Raycaster, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import { WATERLINE } from '../grid/seabed';
import { mouthChannel } from './mouth';
import { theme } from '../theme';
import { Builder, inFrame } from '../theme/geo';
import type { Surround } from './surround';

const hash2 = (x: number, y: number): number => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x: number, y: number): number => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (hash2(ix, iy) * (1 - ux) + hash2(ix + 1, iy) * ux) * (1 - uy) + (hash2(ix, iy + 1) * (1 - ux) + hash2(ix + 1, iy + 1) * ux) * uy;
};
const sst = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerpC = (a: number[], b: number[], t: number): number[] => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t];
const rgb = (hex: number): number[] => { const c = new Color(hex); return [c.r, c.g, c.b]; };

/** Height of the cloud tops under the island (world units; the island's ground is 0). */
export const CLOUD_Y = -10;
const ROCK = [rgb(0x7c7166), rgb(0x95866f), rgb(0x655c55), rgb(0xa39379)], ROCK_DARK = rgb(0x4a423d), MOSS = rgb(0x6e8b4e), MOSS_D = rgb(0x587640), MIST = rgb(0xc9d6e4), ROOT = rgb(0x6a4a30), GRASS = rgb(0x7da35a);

/** Layered rock strata down the cliff face: height fraction 0..1 at face position u (0 lip .. 1 foot) as a few rounded ledges (smooth risers, flat ledge tops, centres jittered per angle), and the layer index. */
const LAYERS = 7;
function strata(u: number, a: number, _t: number): { h: number; layer: number } {
  let h = 0, layer = 0;
  for (let k = 0; k < LAYERS; k++) {
    const c = 0.2 + 0.1 * k + 0.03 * (vnoise(a * 6 + k * 3.1, k * 1.7) - 0.5), v = sst(c - 0.02, c + 0.02, u);
    h += v / LAYERS; if (v > 0.5) layer = k + 1;
  }
  return { h, layer };
}

/** The rock under and around the island as a polar heightfield of the shore field: ground at the island, a rounded lip, a steep face down to the cloud and beyond it. */
function rockGeometry(grid: Grid, discRadius: number): BufferGeometry {
  const bnd = grid.seabed.bounds, rl = Math.hypot(bnd.x1 - bnd.x0, bnd.y1 - bnd.y0) / 2, NS = 420, W = 1.7;
  const shoreDist = (x: number, y: number): number => {
    const cx = Math.min(bnd.x1, Math.max(bnd.x0, x)), cy = Math.min(bnd.y1, Math.max(bnd.y0, y));
    return grid.seabed.dist(cx, cy) + Math.hypot(x - cx, y - cy);
  };
  const radii: number[] = [];
  for (let r = 0; r < rl * 0.5; r += 2.4) radii.push(r);
  for (let r = rl * 0.5; r < rl * 1.1; r += 0.16) radii.push(r);
  for (let r = rl * 1.1; r < rl * 1.6; r += 1.2) radii.push(r);
  for (let i = 0; i <= 14; i++) radii.push(rl * 1.6 * Math.pow(discRadius / (rl * 1.6), i / 14));
  const rings = radii.length, pos = new Float32Array(rings * NS * 3), colr = new Float32Array(rings * NS * 3), idx: number[] = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < NS; j++) {
    const a = (j / NS) * Math.PI * 2, r = radii[i]!, x = Math.cos(a) * r, z = Math.sin(a) * r, s = shoreDist(x, -z) - WATERLINE;
    // how far the cliff has dropped at this distance beyond the lip: a rounded top, a steep rough face, then it keeps falling out of sight beneath the clouds
    const rough = vnoise(a * 15 + s * 1.3, s * 2.1) * 0.5 + vnoise(a * 41, s * 5) * 0.25;
    const u = s <= 0 ? 0 : s / (W * (0.7 + 0.8 * vnoise(a * 5, 3)));
    const far = u <= 1 ? 0 : sst(1, 3, u); // beyond the cliff foot the rock is only a smooth mist floor under the clouds (its angular noise showed as radial fur, R13 #196)
    const D = 13 + 6 * vnoise(a * 4.3, 9) * (1 - 0.8 * far) + 3 * rough * (1 - far);
    let y: number;
    if (s <= 0) y = -0.02;
    else if (u < 1) y = -0.02 - D * (0.4 * (sst(0, 1, u) * 0.9 + 0.1 * Math.min(1, u * 2)) + 0.6 * strata(u, a, 0).h) * (1 + 0.05 * rough);
    else y = -0.02 - D * 1.0 - Math.min(8, (u - 1) * 2);
    y = Math.max(y, -40);
    pos.set([x, y, z], (i * NS + j) * 3);
    // colour: a moss and grass lip, strata of warm grey rock down the face, darker in the crevices, mist below the cloud top
    let c: number[];
    if (s <= 0) c = lerpC(rgb(theme().palette.ground.grass), GRASS, 0.2);
    else {
      // one warm tone per rock layer, a darker band under each ledge, moss on the ledge tops and a soft grass lip
      const st = strata(Math.min(u, 1), a, 0), k = hash2(st.layer * 7 + 1, Math.round(a * 3));
      c = lerpC(ROCK[st.layer % 4]!, ROCK[Math.floor(k * 3.99)]!, 0.4 + 0.2 * vnoise(a * 17, st.layer));
      const riser = u < 1 ? Math.sin(Math.PI * ((st.h * LAYERS) % 1)) : 0;
      c = c.map((x) => x * (st.layer % 2 ? 0.8 : 1.06)); // alternating hard and soft layers
      c = lerpC(c, ROCK_DARK, 0.3 * riser + 0.12 * rough * rough + 0.25 * sst(2, 14, -y));
      c = lerpC(c, MOSS_D, 0.45 * (1 - riser) * sst(0.3, 0.8, vnoise(a * 12 + st.layer * 5, st.layer)) * (1 - sst(3, 9, -y)));
      c = lerpC(GRASS, c, sst(0.0, 0.55, -y - 0.1 * rough)); // a soft grass lip over the rounded top
    }
    c = lerpC(c, MIST, Math.max(sst(CLOUD_Y + 2, CLOUD_Y - 10, y), far));
    colr.set(c, (i * NS + j) * 3);
  }
  for (let i = 0; i + 1 < rings; i++) for (let j = 0; j < NS; j++) {
    const a = i * NS + j, b = i * NS + ((j + 1) % NS), c = (i + 1) * NS + j, d = (i + 1) * NS + ((j + 1) % NS);
    idx.push(a, b, c, b, d, c);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** An inverted rock cone (stalactite) at (x, y, z): its top at y, tip at y - len, noisy sides. Added to a Builder as a closed lathe of 7 rings by 9 sides. */
function spur(b: Builder, x: number, y: number, z: number, r: number, len: number, seed: number, lean: [number, number]): void {
  const N = 9, M = 7, P: [number, number, number][][] = [];
  for (let m = 0; m <= M; m++) {
    const t = m / M, rad = r * Math.pow(1 - t, 0.85) * (0.82 + 0.3 * hash2(seed, m)), ring: [number, number, number][] = [];
    for (let k = 0; k <= N; k++) {
      const a = (k % N) / N * Math.PI * 2, w = 0.8 + 0.4 * hash2(seed * 3 + k, m * 1.7);
      ring.push([x + lean[0] * t * t * len + Math.cos(a) * rad * w, y - len * t, z + lean[1] * t * t * len + Math.sin(a) * rad * w]);
    }
    P.push(ring);
  }
  b.add(P, (i, _j, p) => { const k = hash2(seed, Math.round(p[0] * 7)); const c = lerpC(ROCK[Math.floor(k * 3.99)]!, ROCK_DARK, 0.15 + 0.5 * (i / M)); return lerpC(c, MIST, sst(CLOUD_Y + 3, CLOUD_Y - 8, p[1])) as [number, number, number]; }, { inside: [x, y - len * 0.4, z], wrapJ: false });
}
/** A hanging root: a thin tapering curve that droops from (x, y, z) and sways outward, 4-sided. */
function root(b: Builder, x: number, y: number, z: number, len: number, seed: number, outward: [number, number]): void {
  const M = 8, P: [number, number, number][][] = [];
  for (let m = 0; m <= M; m++) {
    const t = m / M, rad = 0.07 * (1 - 0.88 * t), cx = x + outward[0] * 0.5 * t + Math.sin(t * 5 + seed) * 0.3 * t, cy = y - len * t * (1 - 0.1 * Math.sin(t * 6 + seed)), cz = z + outward[1] * 0.5 * t + Math.cos(t * 4 + seed) * 0.3 * t;
    const ring: [number, number, number][] = [];
    for (let k = 0; k <= 4; k++) { const a = (k % 4) / 4 * Math.PI * 2; ring.push([cx + Math.cos(a) * rad, cy, cz + Math.sin(a) * rad]); }
    P.push(ring);
  }
  b.add(P, (i) => lerpC(ROOT, rgb(0x8a6a44), 0.2 + 0.5 * (i / M)) as [number, number, number], { inside: [x, y - len * 0.5, z] });
}
/** A small floating islet: a flattened grassy top, a thin rim of rock and an inverted rocky cone under it, with a few roots. */
function islet(b: Builder, x: number, y: number, z: number, r: number, seed: number): void {
  const R = 8, N = 12, P: [number, number, number][][] = [];
  // body of revolution: top centre, top rim, shoulder, then down to the tip
  const prof: [number, number, number][] = [[0, 0.16, 0], [0.75, 0.13, 0], [1, 0, 0], [0.9, -0.25, 0], [0.62, -0.7, 0], [0.4, -1.35, 0], [0.18, -2.1, 0], [0.02, -2.9, 0]];
  void R;
  for (const [pr, py] of prof) {
    const ring: [number, number, number][] = [];
    for (let k = 0; k <= N; k++) { const a = (k % N) / N * Math.PI * 2, w = 0.82 + 0.3 * hash2(seed + k * 1.3, py * 3); ring.push([x + Math.cos(a) * r * pr * w, y + py * r, z + Math.sin(a) * r * pr * w]); }
    P.push(ring);
  }
  b.add(P, (i, _j, p) => {
    if (i < 2) return lerpC(GRASS, MOSS, 0.5 * hash2(Math.round(p[0] * 5), Math.round(p[2] * 5))) as [number, number, number];
    const c = lerpC(ROCK[i % 4]!, ROCK_DARK, 0.12 * i); return lerpC(c, MIST, sst(CLOUD_Y + 4, CLOUD_Y - 8, p[1])) as [number, number, number];
  }, { inside: [x, y - r, z] });
  for (let k = 0; k < 3; k++) { const a = hash2(seed, k) * 6.28; root(b, x + Math.cos(a) * r * 0.7, y - r * 0.2, z + Math.sin(a) * r * 0.7, r * (0.5 + 0.5 * hash2(k, seed)), seed + k, [Math.cos(a), Math.sin(a)]); }
}

const CLOUD_VS = `
#include <common>
#include <fog_pars_vertex>
varying vec2 vXZ;
void main() {
  vXZ = (modelMatrix * vec4(position, 1.0)).xz;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const CLOUD_FS = `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uTint; uniform float uTime, uHole;
varying vec2 vXZ;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
// octaves fade out as their wavelength nears a pixel (w: the pixel footprint in noise units), so the far cloud sea does not alias into radial streaks (R13 #196)
float fW;
float fbm(vec2 p) { float a = 0.5, s = 0.0, f = 1.0, t = 0.0; for (int i = 0; i < 5; i++) { float k = 1.0 - smoothstep(0.15, 0.5, fW * f); s += a * k * vn(p); t += a * k; p = p * 2.03 + vec2(17.0, 9.0); f *= 2.03; a *= 0.5; } return t > 0.0 ? s / t * 0.484 : 0.484; }
void main() {
  vec2 p = vXZ * 0.045 + vec2(uTime * 0.012, uTime * 0.006);
  fW = length(fwidth(p));
  float n = fbm(p), n2 = fbm(p * 2.2 + vec2(uTime * 0.02, 0.0));
  float lit = clamp(0.62 + (n - fbm(p + vec2(0.06, 0.04))) * 7.0 + (n2 - 0.5) * 0.35, 0.0, 1.2);
  vec3 col = mix(uTint * vec3(0.66, 0.72, 0.86), uTint * vec3(1.12, 1.08, 1.04), lit);
  float r = length(vXZ);
  float a = smoothstep(0.28, 0.62, n + 0.18 * n2) * 0.3 + 0.7; // thinner patches here and there
  a = mix(a, 0.78, smoothstep(0.0, 1.0, uHole)) ;
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
}`;


const FALL_VS = `
#include <common>
#include <fog_pars_vertex>
attribute vec2 aUV;
varying vec2 vUV;
void main() {
  vUV = aUV;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FALL_FS = `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uTint, uMist; uniform float uTime;
varying vec2 vUV;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float streak = vn(vec2(vUV.x * 9.0, vUV.y * 0.9 + uTime * 2.6)) * 0.6 + vn(vec2(vUV.x * 23.0 + 4.0, vUV.y * 1.7 + uTime * 3.4)) * 0.4;
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vUV.x));
  float fade = 1.0 - smoothstep(0.35, 1.0, vUV.y); // vUV.y 0 at the lip .. 1 deep in the mist
  vec3 col = mix(uTint * 0.9, vec3(1.0), 0.25 + 0.55 * streak);
  col = mix(col, uMist, smoothstep(0.3, 1.0, vUV.y));
  float a = (0.5 + 0.4 * streak) * edge * fade * smoothstep(0.0, 0.03, vUV.y + 0.02);
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
}`;

/** Depth of the cliff face under a point `d` outward from the lip (matches rockGeometry's mean profile), and the inverse: how far out the face is at depth `y`. */
const FACE_W = 1.9, FACE_D = 16;
const faceOut = (depth: number): number => { let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; (sst(0, 1, m) * 0.9 + 0.1 * Math.min(1, m * 2)) * FACE_D < depth ? (lo = m) : (hi = m); } return depth >= FACE_D * 0.99 ? FACE_W + (depth - FACE_D) * 0.06 : lo * FACE_W; };

export function createCloudSea(scene: Scene, grid: Grid, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const group = new Group();
  const rockGeo = rockGeometry(grid, discRadius);
  const mat = bedMat.clone();
  mat.vertexColors = true;
  mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = 4;
  const shore = new Mesh(rockGeo, mat);
  shore.receiveShadow = true;
  group.add(shore);

  // spurs, roots and islets (one merged mesh)
  const bnd = grid.seabed.bounds, rl = Math.hypot(bnd.x1 - bnd.x0, bnd.y1 - bnd.y0) / 2, b = new Builder();
  const edge: { x: number; z: number; nx: number; nz: number }[] = [];
  const posA = rockGeo.getAttribute('position')!;
  // lip points: sample the angles for the first ring beyond the waterline (walking out along each ray)
  for (let k = 0; k < 360; k++) {
    const a = (k / 360) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let r = rl * 0.4, last = -1;
    for (; r < rl * 1.3; r += 0.2) if (grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, c * r)), Math.min(bnd.y1, Math.max(bnd.y0, -s * r))) - WATERLINE > 0) { last = r; break; }
    if (last > 0) edge.push({ x: c * last, z: s * last, nx: c, nz: s });
  }
  void posA;
  edge.forEach((e) => {
    void e; // (R14: no hanging spurs or roots on the cliff face: the layered strata are the rock, nothing pokes out of it)
  });
  // landmarks on rock pillars just past the rim: the mooring mast and the weather mill
  const lm = theme().surround.landmarks;
  if (lm && edge.length > 20) {
    [[0.12, lm.mast], [0.58, lm.mill]].forEach(([f, fn], n) => {
      const e = edge[Math.floor((f as number) * (edge.length - 1))]!, ex = e.x + e.nx * 0.9, ez = e.z + e.nz * 0.9;
      spur(b, ex, -0.1, ez, 0.75, 9, 500 + n, [e.nx * 0.12, e.nz * 0.12]);
      inFrame([b], [ex, -0.04, ez], Math.atan2(e.nx, e.nz) + (n ? 0 : Math.PI / 2), () => (fn as (b: Builder, l: number) => void)(b, 0));
    });
  }
  if (lm?.net && edge.length > 20) {
    for (const f of [0.22, 0.31, 0.43, 0.7, 0.85]) { // fog nets on the rim ridges, facing the weather
      const e = edge[Math.floor(f * (edge.length - 1))]!, ex = e.x - e.nx * 1.1, ez = e.z - e.nz * 1.1;
      inFrame([b], [ex, 0.02, ez], Math.atan2(e.nx, e.nz), () => lm.net!(b, 0));
    }
  }
  const ISLETS = 9;
  for (let i = 0; i < ISLETS; i++) {
    const a = (i / ISLETS) * Math.PI * 2 + hash2(i, 1) * 0.5, d = rl * (1.55 + 1.7 * hash2(i, 2)), r = 3 + 6 * hash2(i, 3);
    islet(b, Math.cos(a) * d, -1 + 7 * (hash2(i, 4) - 0.35), Math.sin(a) * d, r, i * 7 + 1);
  }
  const extraGeo = b.geometry();
  const extraMat = bedMat.clone();
  extraMat.vertexColors = true;
  const extras = new Mesh(extraGeo, extraMat);
  extras.castShadow = true;
  group.add(extras);

  // the cloud layer
  const cloudMat = new ShaderMaterial({
    vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS, fog: true, transparent: true, depthWrite: false, side: DoubleSide, // (the disc's triangles face down: seen from above it was culled and the streaky rock showed through as the sea, R13 #196)
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTint: { value: new Color(0xffffff) }, uTime: { value: 0 }, uHole: { value: 0 } }]),
  });
  const disc = new BufferGeometry();
  const SEG = 96, rr = [0, discRadius * 0.05, discRadius * 0.12, discRadius * 0.3, discRadius * 0.7, discRadius], dp: number[] = [], di: number[] = [];
  for (const r of rr) for (let k = 0; k < SEG; k++) dp.push(Math.cos((k / SEG) * 6.2832) * r, 0, Math.sin((k / SEG) * 6.2832) * r);
  for (let i = 0; i + 1 < rr.length; i++) for (let k = 0; k < SEG; k++) { const a = i * SEG + k, c = i * SEG + ((k + 1) % SEG), d = (i + 1) * SEG + k, e = (i + 1) * SEG + ((k + 1) % SEG); di.push(a, d, c, c, d, e); }
  disc.setAttribute('position', new Float32BufferAttribute(dp, 3)); disc.setIndex(di);
  const cloud = new Mesh(disc, cloudMat);
  cloud.position.y = CLOUD_Y;
  cloud.renderOrder = 2;
  cloud.frustumCulled = false;
  cloud.raycast = () => {};
  group.add(cloud);
  // a second, higher and thinner layer for depth
  const cloud2 = new Mesh(disc, cloudMat);
  cloud2.position.y = CLOUD_Y + 4.5; cloud2.renderOrder = 3; cloud2.frustumCulled = false; cloud2.raycast = () => {};
  group.add(cloud2);

  // puffs: squashed icospheres standing on the cloud top, beyond the island's cliff (instanced, tinted per frame)
  const puffMat = new MeshLambertMaterial({ color: 0xffffff, flatShading: false });
  const PUFFS = 150, puffs = new InstancedMesh(new IcosahedronGeometry(1, 2), puffMat, PUFFS), m4 = new Matrix4(), v3 = new Vector3();
  for (let i = 0; i < PUFFS; i++) {
    const a = hash2(i, 11) * 6.2832, d = rl * (1.25 + 5 * Math.pow(hash2(i, 12), 0.8)), s = 3.5 + 9 * hash2(i, 13);
    m4.makeScale(s * 1.5, s * 0.55, s * 1.5).setPosition(v3.set(Math.cos(a) * d, CLOUD_Y + 1 + 2 * hash2(i, 14), Math.sin(a) * d));
    puffs.setMatrixAt(i, m4);
  }
  puffs.frustumCulled = false; puffs.raycast = () => {};
  group.add(puffs);

  // the distant airship
  let ship: Mesh | null = null;
  const skyShip = theme().surround.skyShip;
  if (skyShip) {
    const sb = new Builder(); skyShip(sb, 1);
    ship = new Mesh(sb.geometry(), extraMat.clone());
    (ship.material as MeshLambertMaterial).side = DoubleSide;
    ship.scale.setScalar(Math.max(8, rl * 0.45));
    ship.frustumCulled = false; ship.raycast = () => {};
    group.add(ship);
  }
  group.traverse((o) => { o.raycast = () => {}; });
  scene.add(group);

  // waterfalls: a stream that reaches the island edge pours over it, down the cliff and on into the mist under the clouds (rebuilt whenever a mouth changes)
  const fallMat = new ShaderMaterial({
    vertexShader: FALL_VS, fragmentShader: FALL_FS, fog: true, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTint: { value: new Color(0xcfe8f0) }, uMist: { value: new Color(0xffffff) }, uTime: { value: 0 } }]),
  });
  const mouths = new Map<number, [number, number][]>();
  let fallMesh: Mesh | null = null;
  const rc = new Raycaster(); let rockMesh: Mesh | null = null;
  let spurMesh: Mesh | null = null; // fresh meshes over the rock and the spurs for casting (the scene ones have no raycast)
  const rockCast = () => { const m = (rockMesh ??= new Mesh(rockGeo, new MeshBasicMaterial({ side: DoubleSide }))); spurMesh ??= new Mesh(extraGeo, m.material); return [m, spurMesh]; };
  const rebuildFalls = () => {
    if (fallMesh) { group.remove(fallMesh); fallMesh.geometry.dispose(); fallMesh = null; }
    const seen = new Set<string>(), pos: number[] = [], uv: number[] = [], idx: number[] = [], P = grid.positions, N = 22;
    for (const es of mouths.values()) for (const [v, w] of es) {
      if (seen.has(v + ':' + w)) continue; seen.add(v + ':' + w);
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[w * 2]!, wz = -P[w * 2 + 1]!, l = Math.hypot(wx - vx, wz - vz), dx = (wx - vx) / l, dz = (wz - vz) / l;
      let t = 0;
      for (; t < l; t += 0.05) if (grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, vx + dx * t)), Math.min(bnd.y1, Math.max(bnd.y0, -(vz + dz * t)))) - WATERLINE > 0) break;
      const lx = vx + dx * t, lz = vz + dz * t, rocks = rockCast(), half = Math.min(0.42, Math.max(0.22, mouthChannel(grid, v, w).r0 * 0.9));
      // a shallow channel over the grass shelf from the river's end to the lip, so the stream reaches the edge (laid on the rock top)
      const cb = pos.length / 3, CN = Math.max(2, Math.ceil(t / 0.15)), cw = half * 0.8;
      for (let i = 0; i <= CN; i++) {
        const tt = (i / CN) * t, cx = vx + dx * tt, cz = vz + dz * tt;
        for (const sgn of [-1, 1]) {
          const ox = cx - dz * cw * sgn, oz = cz + dx * cw * sgn; rc.set(new Vector3(ox, 3, oz), new Vector3(0, -1, 0));
          const h = rc.intersectObjects(rocks, false)[0];
          pos.push(ox, (h ? h.point.y : 0) + 0.03, oz); uv.push(sgn, 0);
        }
        if (i > 0) { const a = cb + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const base = pos.length / 3;
      let prevOut = 0;
      for (let i = 0; i <= N; i++) {
        const k = i / N, depth = 0.02 + Math.pow(k, 1.6) * (-CLOUD_Y + 9), y = -0.1 - depth, wd = half * (1 + 0.5 * k), v1 = Math.min(1, depth / (-CLOUD_Y + 8));
        // clear of the real rock: cast inward at this height (centre and both edges) and stand 0.12 off the first hit
        let out = faceOut(depth) + 0.3;
        for (const sg of [-1, 0, 1]) { rc.set(new Vector3(lx + dx * 6 - dz * wd * sg, y, lz + dz * 6 + dx * wd * sg), new Vector3(-dx, 0, -dz)); const h = rc.intersectObjects(rocks, false)[0]; if (h) out = Math.max(out, 6 - h.distance + 0.12); }
        out = prevOut = Math.max(out, prevOut - 0.05);
        for (const sgn of [-1, 1]) { pos.push(lx + dx * out - dz * wd * sgn, y, lz + dz * out + dx * wd * sgn); uv.push(sgn, v1); }
        if (i > 0) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aUV', new Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    fallMesh = new Mesh(g, fallMat); fallMesh.renderOrder = 4; fallMesh.frustumCulled = false; fallMesh.raycast = () => {};
    group.add(fallMesh);
  };

  const tint = new Color();
  return {
    shore, shoreMaterial: mat,
    setGrid() {}, setRiverQuad() {},
    setMouth(q, _mask, edges) { if (edges.length) mouths.set(q, edges); else if (!mouths.delete(q)) return; rebuildFalls(); },
    riverAt: () => false, setPosts() {}, setFoam() {}, setIce() {}, setHuts() {},
    update(water, seconds, cloud) {
      const c = cloud ?? water; // the sky key's `water` is the streams' colour; the cloud sea takes the horizon colour
      cloudMat.uniforms.uTint!.value.copy(c);
      cloudMat.uniforms.uTime!.value = seconds;
      fallMat.uniforms.uTint!.value.copy(water); fallMat.uniforms.uMist!.value.copy(c); fallMat.uniforms.uTime!.value = seconds;
      tint.copy(c); puffMat.color.copy(tint).multiplyScalar(0.95);
      extras.position.y = Math.sin(seconds * 0.15) * 0.05;
      if (ship) { const a = seconds * 0.012 + 1.2, d = rl * 2.1; ship.position.set(Math.cos(a) * d, 5 + Math.sin(seconds * 0.1) * 0.6, Math.sin(a) * d); ship.rotation.y = -a - Math.PI / 2; }
    },
    dispose() { scene.remove(group); for (const o of [rockGeo, extraGeo, disc]) o.dispose(); for (const m of [mat, extraMat, cloudMat, puffMat, fallMat]) m.dispose(); fallMesh?.geometry.dispose(); (rockMesh?.material as MeshBasicMaterial | undefined)?.dispose(); puffs.dispose(); },
  };
}

// The cloud-sea surround (Cloudrest, R12 #164): the island floats. There is no water, beach or seabed: where the land's shore field reaches the waterline the ground ends in a rocky cliff that
// falls into a sea of clouds; hanging rock spurs and roots grow from the cliff, a few small floating islets with their own rocky undersides hang beyond, and a distant airship drifts by.
// One polar rock mesh (a heightfield of the shore field, vertex colours, rock fading into mist below the cloud top), one cloud layer (a fog-aware noise shader, tinted by the sky key's `water` colour),
// instanced puffs rising from it, and one merged mesh of spurs, roots and islets: five draw calls, no per-frame geometry work.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Scene } from 'three';
import { locateQuad, locateVertex, type Grid } from '../grid/grid';
import { meadowColor } from './meadow';
import { WATERLINE } from '../grid/seabed';
import { mouthChannel } from './mouth';
import { theme } from '../theme';
import { Builder, blob, inFrame } from '../theme/geo';
import type { Surround } from './surround';

const hash2 = (x: number, y: number): number => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x: number, y: number): number => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (hash2(ix, iy) * (1 - ux) + hash2(ix + 1, iy) * ux) * (1 - uy) + (hash2(ix, iy + 1) * (1 - ux) + hash2(ix + 1, iy + 1) * ux) * uy;
};
const sst = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerpC = (a: number[], b: number[], t: number): number[] => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t];
const rgb = (hex: number): number[] => { const c = new Color(hex); return [c.r, c.g, c.b]; };

/** Height of the cloud tops under the islands (world units; the usual ground is 0). */
export const CLOUD_Y = -10;
const ROCK = [rgb(0x978a7d), rgb(0xb3a288), rgb(0x857a70), rgb(0xc0ae92)], ROCK_DARK = rgb(0x4a423d), MOSS = rgb(0x6e8b4e), MOSS_D = rgb(0x587640), MIST = rgb(0xc9d6e4), ROOT = rgb(0x6a4a30), GRASS = rgb(0x7da35a);

/** One closed outline of an island (or of a hole in it): points on the cloud line in world (x, z), outward normals, the height the island stands at, and how far inward the rock may step there. */
export interface Outline { pts: [number, number][]; nrm: [number, number][]; y: number; room: number[]; area: number }

const CELL = 0.45;
/** Marching squares over the shore field: the outlines of every island, and (into `top`) the ground triangles of the band just inside them. */
function survey(grid: Grid, top?: number[]): Outline[] {
  const bnd = grid.seabed.bounds, x0 = bnd.x0 - 2, y0 = bnd.y0 - 2, W = Math.ceil((bnd.x1 - x0 + 2) / CELL) + 1, H = Math.ceil((bnd.y1 - y0 + 2) / CELL) + 1;
  const dist = (x: number, y: number) => grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, x)), Math.min(bnd.y1, Math.max(bnd.y0, y))) - WATERLINE;
  const F = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) F[j * W + i] = i === 0 || j === 0 || i === W - 1 || j === H - 1 ? 1 : dist(x0 + i * CELL, y0 + j * CELL) || 1e-5;
  const liftAt = (x: number, y: number) => { const v = locateVertex(grid, x, y); return v < 0 ? 0 : grid.lift?.[v] ?? 0; };
  const coastal = (x: number, y: number) => { const q = locateQuad(grid, x, y); return q < 0 || [0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== 0); };
  const pts = new Map<number, [number, number]>(), next = new Map<number, number>();
  // a crossing on a lattice edge, keyed by the edge (even: the edge to the right of (i, j), odd: the edge above it)
  const cross = (i: number, j: number, up: number): number => {
    const k = (j * W + i) * 2 + up;
    if (!pts.has(k)) { const a = F[j * W + i]!, b = F[up ? (j + 1) * W + i : j * W + i + 1]!, t = a / (a - b); pts.set(k, [x0 + (i + (up ? 0 : t)) * CELL, y0 + (j + (up ? t : 0)) * CELL]); }
    return k;
  };
  for (let j = 0; j + 1 < H; j++) for (let i = 0; i + 1 < W; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const, f = c.map(([u, v]) => F[v * W + u]!);
    if (f.every((v) => v > 0)) continue;
    const edge = [() => cross(i, j, 0), () => cross(i + 1, j, 1), () => cross(i, j + 1, 0), () => cross(i, j, 1)];
    // walk the cell's rim: inside corners and crossings, in order (counter-clockwise in grid space)
    const poly: [number, number][] = [], enter: number[] = [], leave: number[] = [];
    for (let k = 0; k < 4; k++) {
      const inA = f[k]! <= 0, inB = f[(k + 1) % 4]! <= 0;
      if (inA) poly.push([x0 + c[k]![0] * CELL, y0 + c[k]![1] * CELL]);
      if (inA !== inB) { const key = edge[k]!(); poly.push(pts.get(key)!); (inA ? leave : enter).push(key); }
    }
    for (let n = 0; n < leave.length; n++) {
      // the outline runs from where the rim leaves the land to where it comes back (land on its left)
      const from = leave[n]!, to = enter.length === 1 ? enter[0]! : enter[(f[0]! <= 0 ? n : (n + 1)) % enter.length]!;
      next.set(from, to);
    }
    // (only where the plinth is cut out, round the edges: under an all-land quad this ground would cover a stream)
    if (top && poly.length > 2 && c.some(([u, v]) => coastal(x0 + u * CELL, y0 + v * CELL))) {
      const y = liftAt(x0 + (i + 0.5) * CELL, y0 + (j + 0.5) * CELL);
      for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0]!, poly[k]!, poly[k + 1]!]) top.push(p[0], y - 0.02, -p[1]);
    }
  }
  const out: Outline[] = [], seen = new Set<number>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: [number, number][] = [];
    for (let k: number | undefined = start; k !== undefined && !seen.has(k); k = next.get(k)) { seen.add(k); loop.push(pts.get(k)!); }
    if (loop.length < 8) continue;
    // even spacing and a light smoothing, then world space
    let q = loop.map((p, i) => { const a = loop[(i + loop.length - 1) % loop.length]!, b = loop[(i + 1) % loop.length]!; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] as [number, number]; });
    const res: [number, number][] = [];
    for (let i = 0; i < q.length; i++) { const p = q[i]!; if (!res.length || Math.hypot(p[0] - res[res.length - 1]![0], p[1] - res[res.length - 1]![1]) > 0.36) res.push(p); }
    q = res;
    let area = 0, ys = 0;
    const nrm: [number, number][] = [], room: number[] = [];
    q.forEach((p, i) => {
      const a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
      area += (p[0] * b[1] - b[0] * p[1]) / 2;
      const gx = dist(p[0] + 0.4, p[1]) - dist(p[0] - 0.4, p[1]), gy = dist(p[0], p[1] + 0.4) - dist(p[0], p[1] - 0.4), l = Math.hypot(gx, gy) || 1;
      const nx = gx / l, ny = gy / l;
      let r = 0.2, deep = 0;
      for (; r < 14; r += 0.3) { const d = dist(p[0] - nx * r, p[1] - ny * r); if (d > deep - 0.05) break; deep = d; }
      room.push(r);
      nrm.push([nx, -ny]);
      ys += liftAt(p[0] - nx * 0.8, p[1] - ny * 0.8);
      void a;
    });
    const smoothRoom = room.map((_, i) => { let m = 0; for (let k = -4; k <= 4; k++) m += room[(i + k + room.length) % room.length]!; return Math.min(room[i]! + 0.3, m / 9); });
    out.push({ pts: q.map((p) => [p[0], -p[1]] as [number, number]), nrm, y: ys / q.length, room: smoothRoom, area });
  }
  return out.sort((a, b) => b.area - a.area);
}

/** The cliff profile: [depth as a share of the island's depth, step inward as a share of the room there, outward bulge]. A grass lip, then ledges of strata stepping in, down to a rough root. */
const PROFILE: [number, number, number][] = [
  [0, 0, 0], [0.012, 0, 0.14], [0.05, 0.02, 0.16], [0.085, 0.06, 0.02],
  [0.17, 0.07, 0.12], [0.2, 0.17, 0.0], [0.31, 0.19, 0.13], [0.35, 0.33, 0.0],
  [0.46, 0.36, 0.12], [0.5, 0.52, 0], [0.63, 0.57, 0.1], [0.68, 0.71, 0], [0.82, 0.77, 0.06], [0.92, 0.9, 0], [1, 0.97, 0],
];

/** The rock under every island: the outline lofted down through the profile, each ledge a warm band of stone, mossy on top and fading into mist near the clouds; closed with a rough tip. */
function rockGeometry(outlines: Outline[]): BufferGeometry {
  const pos: number[] = [], colr: number[] = [], idx: number[] = [];
  const grass = rgb(theme().palette.ground.grass);
  outlines.forEach((o, li) => {
    const n = o.pts.length, hole = o.area < 0, size = Math.sqrt(Math.abs(o.area));
    const D = hole ? 2.4 : Math.min(8.2, 2.2 + 0.36 * size), base = pos.length / 3;
    PROFILE.forEach(([u, inset, bulge], m) => {
      for (let i = 0; i < n; i++) {
        const [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, a = i / n;
        const rough = vnoise(a * n * 0.14 + li * 7, m * 0.9) - 0.5, big = vnoise(a * n * 0.045 + li, 3.7);
        const step = o.room[i]! * Math.min(0.97, inset * (0.8 + 0.45 * big)), out = bulge * (0.6 + 1.1 * vnoise(a * n * 0.3, m * 2.3)) + (m > 3 ? rough * 0.55 * Math.min(1, size / 6) : 0) - step;
        const y = o.y - 0.02 - D * u * (0.78 + 0.5 * big) - (m > 3 ? 0.25 * rough : 0);
        pos.push(x + nx * out, y, z + nz * out);
        const layer = Math.floor((m - 2) / 2), ledge = m >= 4 && m % 2 === 0;
        let c: number[];
        if (m < 2) c = lerpC(grass, GRASS, 0.25);
        else if (m === 2) c = lerpC(GRASS, MOSS_D, 0.55);
        else {
          c = lerpC(ROCK[(layer + li) % 4]!, ROCK[Math.floor(hash2(layer * 7 + li, Math.round(a * n * 0.06)) * 3.99)]!, 0.35).map((v) => v * (layer % 2 ? 0.84 : 1.07));
          c = lerpC(c, ROCK_DARK, (ledge ? 0 : 0.28) + 0.3 * sst(0.55, 1, u) + 0.1 * Math.max(0, -rough));
          if (ledge) c = lerpC(c, MOSS, 0.6 * sst(0.45, 0.75, vnoise(a * n * 0.2, layer * 5 + li)) * (1 - sst(0.4, 0.8, u)));
        }
        c = lerpC(c, MIST, sst(CLOUD_Y + 3.5, CLOUD_Y - 0.5, y));
        colr.push(c[0]!, c[1]!, c[2]!);
      }
    });
    for (let m = 0; m + 1 < PROFILE.length; m++) for (let i = 0; i < n; i++) {
      const a = base + m * n + i, b = base + m * n + ((i + 1) % n), c = a + n, d = b + n;
      idx.push(a, b, c, b, d, c);
    }
    if (!hole) { // the root: a fan to a point under the middle
      let cx = 0, cz = 0;
      for (const [x, z] of o.pts) { cx += x / n; cz += z / n; }
      const tip = pos.length / 3, y = Math.max(CLOUD_Y - 1, o.y - D * 1.45);
      pos.push(cx, y, cz);
      const c = lerpC(ROCK_DARK, MIST, sst(CLOUD_Y + 3.5, CLOUD_Y - 0.5, y));
      colr.push(c[0]!, c[1]!, c[2]!);
      const last = base + (PROFILE.length - 1) * n;
      for (let i = 0; i < n; i++) idx.push(last + i, last + ((i + 1) % n), tip);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** The ground just inside each outline (the plinth is cut out under the coast cells), in the meadow's own colours. */
function topGeometry(tris: number[]): BufferGeometry {
  const geo = new BufferGeometry(), col = new Float32Array(tris.length), nor = new Float32Array(tris.length), c = new Color();
  for (let i = 0; i < tris.length; i += 3) { meadowColor(tris[i]!, tris[i + 2]!, c).toArray(col, i); nor[i + 1] = 1; }
  // (every triangle faces up)
  for (let i = 0; i < tris.length; i += 9) {
    const ax = tris[i + 3]! - tris[i]!, az = tris[i + 5]! - tris[i + 2]!, bx = tris[i + 6]! - tris[i]!, bz = tris[i + 8]! - tris[i + 2]!;
    if (az * bx - ax * bz < 0) for (let k = 0; k < 3; k++) { const t = tris[i + 3 + k]!; tris[i + 3 + k] = tris[i + 6 + k]!; tris[i + 6 + k] = t; }
  }
  geo.setAttribute('position', new Float32BufferAttribute(tris, 3));
  geo.setAttribute('normal', new BufferAttribute(nor, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));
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

export function createCloudSea(scene: Scene, first: Grid, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const group = new Group();
  const mat = bedMat.clone();
  mat.vertexColors = true;
  mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = 4;
  const shore = new Mesh(new BufferGeometry(), mat); // the ground at the edges: taps land on it
  shore.receiveShadow = true;
  group.add(shore);
  const cliffMat = bedMat.clone();
  cliffMat.vertexColors = true;
  cliffMat.side = DoubleSide;
  const extraMat = bedMat.clone();
  extraMat.vertexColors = true;
  const cliffs = new Mesh(new BufferGeometry(), cliffMat), marks = new Mesh(new BufferGeometry(), extraMat);
  marks.castShadow = true;
  group.add(cliffs, marks);
  let outlines: Outline[] = [];

  /** The islands of the grid as it is now: ground rim, cliffs, and the landmarks on the biggest one. */
  const buildIslands = () => {
    const top: number[] = [];
    outlines = survey(grid, top);
    shore.geometry.dispose(); cliffs.geometry.dispose(); marks.geometry.dispose();
    shore.geometry = topGeometry(top);
    cliffs.geometry = rockGeometry(outlines);
    const b = new Builder(), lm = theme().surround.landmarks, main = outlines[0];
    if (lm && main && main.pts.length > 20) {
      const rim = (f: number) => { const i = Math.floor(f * (main.pts.length - 1)); return { x: main.pts[i]![0], z: main.pts[i]![1], nx: main.nrm[i]![0], nz: main.nrm[i]![1] }; };
      [[0.12, lm.mast], [0.58, lm.mill]].forEach(([f, fn], n) => {
        const e = rim(f as number), ex = e.x + e.nx * 0.9, ez = e.z + e.nz * 0.9;
        spur(b, ex, main.y - 0.1, ez, 0.75, 7, 500 + n, [e.nx * 0.05, e.nz * 0.05]);
        inFrame([b], [ex, main.y - 0.04, ez], Math.atan2(e.nx, e.nz) + (n ? 0 : Math.PI / 2), () => (fn as (b: Builder, l: number) => void)(b, 0));
      });
      if (lm.net) for (const f of [0.22, 0.31, 0.43, 0.7, 0.85]) { // fog nets on the rim ridges, facing the weather
        const e = rim(f), v = locateVertex(grid, e.x - e.nx * 1.1, -(e.z - e.nz * 1.1));
        if (v >= 0 && grid.terrain[v] === 0) inFrame([b], [e.x - e.nx * 1.1, (grid.lift?.[v] ?? 0) + 0.02, e.z - e.nz * 1.1], Math.atan2(e.nx, e.nz), () => lm.net!(b, 0));
      }
    }
    marks.geometry = b.geometry();
  };
  let grid = first;
  buildIslands();

  // distant islets (one merged mesh)
  const bnd = grid.seabed.bounds, rl = Math.hypot(bnd.x1 - bnd.x0, bnd.y1 - bnd.y0) / 2, b = new Builder();
  const ISLETS = 9;
  for (let i = 0; i < ISLETS; i++) {
    const a = (i / ISLETS) * Math.PI * 2 + hash2(i, 1) * 0.5, d = rl * (1.55 + 1.7 * hash2(i, 2)), r = 3 + 6 * hash2(i, 3);
    islet(b, Math.cos(a) * d, -1 + 7 * (hash2(i, 4) - 0.35), Math.sin(a) * d, r, i * 7 + 1);
  }
  const extraGeo = b.geometry();
  const extras = new Mesh(extraGeo, extraMat);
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
  // puffs: little cumulus (a cluster of rounded lobes, flat beneath) standing on the cloud top, beyond the islands' cliffs (instanced, tinted per frame)
  const puffMat = new MeshLambertMaterial({ color: 0xffffff, emissive: 0x404a58 });
  const cumulus = new Builder();
  ([[0, 0, 0, 1], [0.85, -0.05, 0.2, 0.68], [-0.8, -0.1, -0.15, 0.72], [0.3, 0.35, -0.3, 0.7], [-0.35, 0.3, 0.3, 0.62], [1.45, -0.2, -0.1, 0.42], [-1.4, -0.22, 0.25, 0.45], [0.2, -0.15, 0.75, 0.55], [-0.2, -0.15, -0.8, 0.55]] as const)
    .forEach(([x, y, z, r]) => blob(cumulus, [x, y, z], [r, r * 0.72, r], () => [1, 1, 1], { rows: 7, cols: 12 }));
  const PUFFS = 90, puffs = new InstancedMesh(cumulus.geometry(), puffMat, PUFFS), m4 = new Matrix4(), v3 = new Vector3();
  for (let i = 0; i < PUFFS; i++) {
    const a = hash2(i, 11) * 6.2832, d = rl * (1.3 + 5 * Math.pow(hash2(i, 12), 0.8)), s = 2.5 + 6 * hash2(i, 13);
    m4.makeRotationY(hash2(i, 15) * 6.2832).scale(v3.set(s, s * 0.6, s)).setPosition(v3.set(Math.cos(a) * d, CLOUD_Y + 0.4 + 1.6 * hash2(i, 14), Math.sin(a) * d));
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
  group.traverse((o) => { if (o !== shore) o.raycast = () => {}; });
  scene.add(group);

  // waterfalls: a stream that reaches the island edge pours over it, down the cliff and on into the mist under the clouds (rebuilt whenever a mouth changes)
  const fallMat = new ShaderMaterial({
    vertexShader: FALL_VS, fragmentShader: FALL_FS, fog: true, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTint: { value: new Color(0xcfe8f0) }, uMist: { value: new Color(0xffffff) }, uTime: { value: 0 } }]),
  });
  const mouths = new Map<number, [number, number][]>();
  let fallMesh: Mesh | null = null, stale = false;
  const rebuildFalls = () => {
    stale = false;
    if (fallMesh) { group.remove(fallMesh); fallMesh.geometry.dispose(); fallMesh = null; }
    const seen = new Set<string>(), pos: number[] = [], uv: number[] = [], idx: number[] = [], P = grid.positions, N = 18, bnd = grid.seabed.bounds;
    for (const es of mouths.values()) for (const [v, w] of es) {
      if (seen.has(v + ':' + w)) continue; seen.add(v + ':' + w);
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[w * 2]!, wz = -P[w * 2 + 1]!, l = Math.hypot(wx - vx, wz - vz), dx = (wx - vx) / l, dz = (wz - vz) / l;
      let t = 0;
      for (; t < l * 1.5; t += 0.05) if (grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, vx + dx * t)), Math.min(bnd.y1, Math.max(bnd.y0, -(vz + dz * t)))) - WATERLINE > 0) break;
      const lx = vx + dx * t, lz = vz + dz * t, half = Math.min(0.42, Math.max(0.22, mouthChannel(grid, v, w).r0 * 0.9)), top = grid.lift?.[v] ?? 0;
      // a shallow channel over the grass shelf from the river's end to the lip, so the stream reaches the edge
      const cb = pos.length / 3, CN = Math.max(2, Math.ceil(t / 0.3)), cw = half * 0.8;
      for (let i = 0; i <= CN; i++) {
        const tt = (i / CN) * t, cx = vx + dx * tt, cz = vz + dz * tt;
        for (const sgn of [-1, 1]) { pos.push(cx - dz * cw * sgn, top + 0.012, cz + dx * cw * sgn); uv.push(sgn, 0); }
        if (i > 0) { const a = cb + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      // over the lip and down, curving out a little and widening into the mist (the rock steps inward below, so the water hangs free)
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const k = i / N, depth = Math.pow(k, 1.7) * (top - CLOUD_Y + 1), y = top + 0.012 - depth, wd = half * (1 + 0.6 * k), out = 0.34 * Math.min(1, k * 6) + 0.7 * k;
        for (const sgn of [-1, 1]) { pos.push(lx + dx * out - dz * wd * sgn, y, lz + dz * out + dx * wd * sgn); uv.push(sgn, Math.min(1, depth / (top - CLOUD_Y))); }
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
    setGrid(g) { grid = g; mouths.clear(); stale = true; buildIslands(); }, setRiverQuad() {},
    setMouth(q, _mask, edges) { if (edges.length) mouths.set(q, edges); else if (!mouths.delete(q)) return; stale = true; },
    riverAt: () => false, setPosts() {}, setFoam() {}, setIce() {}, setHuts() {},
    update(water, seconds, cloud) {
      if (stale) rebuildFalls(); // (once a frame, however many mouths changed)
      const c = cloud ?? water; // the sky key's `water` is the streams' colour; the cloud sea takes the horizon colour
      cloudMat.uniforms.uTint!.value.copy(c);
      cloudMat.uniforms.uTime!.value = seconds;
      fallMat.uniforms.uTint!.value.copy(water); fallMat.uniforms.uMist!.value.copy(c); fallMat.uniforms.uTime!.value = seconds;
      tint.copy(c); puffMat.color.copy(tint).multiplyScalar(0.95);
      extras.position.y = Math.sin(seconds * 0.15) * 0.05;
      if (ship) { const a = seconds * 0.012 + 1.2, d = rl * 2.1; ship.position.set(Math.cos(a) * d, 5 + Math.sin(seconds * 0.1) * 0.6, Math.sin(a) * d); ship.rotation.y = -a - Math.PI / 2; }
    },
    dispose() { scene.remove(group); for (const o of [shore.geometry, cliffs.geometry, marks.geometry, extraGeo, disc]) o.dispose(); for (const m of [mat, cliffMat, extraMat, cloudMat, puffMat, fallMat]) m.dispose(); fallMesh?.geometry.dispose(); puffs.dispose(); },
  };
}

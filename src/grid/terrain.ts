import { LEVEL_H, MAX_LEVEL, STEP_MAX, TERRAIN_SEG } from '../config';
import { LAND, locateQuad, quadParams, vertexNeighbors, type Grid } from './grid';
import type { Occupancy } from './occupancy';
import { hash, makeRng } from './rng';

/** Smoothstep: zero slope at both ends, so the ground is C1 across quad edges. */
export function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Ground height offset inside a quad from its four corner heights (corner order as the quad's vertices: h0 at (0,0), h1 at (1,0), h2 at (1,1), h3 at (0,1)),
 * at quad coordinates x, y in [0,1]. On an edge it depends only on that edge's two corners (neighbouring quads agree), and the gradient is 0 at every corner.
 */
export function groundField(h0: number, h1: number, h2: number, h3: number, x: number, y: number): number {
  const sx = smooth(x), sy = smooth(y);
  return (h0 * (1 - sx) + h1 * sx) * (1 - sy) + (h3 * (1 - sx) + h2 * sx) * sy;
}

/**
 * The terrain mesh itself: `groundField` sampled on the TERRAIN_SEG lattice and joined by triangles that split every lattice cell along its a-c diagonal (the plinth's triangulation, render/plinth.ts),
 * evaluated at quad coordinates x, y in the quad's own corner frame. Everything that must sit exactly on the rendered land (road templates, kerbs, lane lines) takes its height from here, not from
 * the smooth field, so nothing floats above or sinks into the plinth by the chord error between lattice samples.
 */
export function latticeField(h0: number, h1: number, h2: number, h3: number, x: number, y: number): number {
  const N = TERRAIN_SEG, px = Math.min(N, Math.max(0, x * N)), py = Math.min(N, Math.max(0, y * N));
  const i = Math.min(N - 1, Math.floor(px)), j = Math.min(N - 1, Math.floor(py)), fx = px - i, fy = py - j;
  const at = (a: number, b: number) => groundField(h0, h1, h2, h3, a / N, b / N);
  const ha = at(i, j), hc = at(i + 1, j + 1);
  return fx >= fy ? ha + fx * (at(i + 1, j) - ha) + fy * (hc - at(i + 1, j)) : ha + fy * (at(i, j + 1) - ha) + fx * (hc - at(i, j + 1));
}

/** Ground height of a level (level 1 is at y = 0). */
export function levelY(level: number): number {
  return (level - 1) * LEVEL_H;
}

/** Rule R1: adjacent vertices differ by at most one level, unless both are free meadow or both are river (`exempt`). */
export function levelPairOk(a: number, b: number, exempt: boolean): boolean {
  return exempt || Math.abs(a - b) <= 1;
}

/** R0 pins (same definition as Occupancy): non-land, boundary, coastal (shares a quad with a non-land vertex) and tip (the only land corner of a quad) vertices. */
export function pinnedMask(g: Grid): Uint8Array {
  const pin = new Uint8Array(g.vertexCount);
  for (let v = 0; v < g.vertexCount; v++) if (g.boundary[v] || g.terrain[v] !== LAND) pin[v] = 1;
  for (let q = 0; q < g.quadCount; q++) {
    const land = [0, 1, 2, 3].filter((k) => g.terrain[g.quads[q * 4 + k]!] === LAND);
    if (land.length < 4) for (let k = 0; k < 4; k++) pin[g.quads[q * 4 + k]!] = 1;
  }
  return pin;
}

/** Terrain weights: share of the distance-to-coast ramp, of the noise, and the highland disc (radius as a fraction of the island, its extra levels). */
const W_RAMP = 0.7, W_NOISE = 0.3, HILL_R = 0.25, HILL_UP = 3;

/** Seeded value noise in [0, 1): `octaves` of smooth lattice noise, cell size `cell` world units. */
function valueNoise(seed: number, cell: number, octaves: number): (x: number, y: number) => number {
  const lat = (o: number, i: number, j: number) => hash(i * 7919 + o * 104729 + seed, j) / 4294967296;
  return (x, y) => {
    let sum = 0, amp = 1, tot = 0;
    for (let o = 0; o < octaves; o++) {
      const u = x / (cell / (1 << o)), w = y / (cell / (1 << o)), i = Math.floor(u), j = Math.floor(w), fu = smooth(u - i), fw = smooth(w - j);
      sum += amp * ((lat(o, i, j) * (1 - fu) + lat(o, i + 1, j) * fu) * (1 - fw) + (lat(o, i, j + 1) * (1 - fu) + lat(o, i + 1, j + 1) * fu) * fw);
      tot += amp; amp /= 2;
    }
    return sum / tot;
  };
}

/**
 * Initial terrain levels (v4 heights spec 3): 1..MAX_LEVEL per vertex, pure and deterministic per (grid, seed).
 * Raw height = distance to the coast (the seabed's signed distance) + low-frequency noise + one seeded highland; then a priority flood from the pinned level-1 vertices
 * gives every land vertex a level in [parent, parent + STEP_MAX] of a downhill parent, so each has a non-increasing chain to the coast.
 */
export function makeTerrain(g: Grid, seed: number): Uint8Array {
  const n = g.vertexCount, P = g.positions, pin = pinnedMask(g), nb = vertexNeighbors(g), rng = makeRng(seed * 104729 + 7);
  let maxIn = 1, maxR = 1;
  for (let v = 0; v < n; v++) if (!pin[v]) { maxIn = Math.max(maxIn, -g.seabed.dist(P[v * 2]!, P[v * 2 + 1]!)); maxR = Math.max(maxR, Math.hypot(P[v * 2]!, P[v * 2 + 1]!)); }
  const noise = valueNoise(seed, 14, 2), hr = HILL_R * maxR, ha = rng() * Math.PI * 2, hd = rng() * 0.5 * maxR, hx = Math.cos(ha) * hd, hy = Math.sin(ha) * hd;
  const raw = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    if (pin[v]) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!, t = Math.min(1, Math.max(0, -g.seabed.dist(x, y) / maxIn));
    const hill = 1 - Math.min(1, Math.max(0, (Math.hypot(x - hx, y - hy) - hr) / 1)); // rim blurred over about half a quad
    raw[v] = 1 + 4 * (W_RAMP * smooth(t) + W_NOISE * noise(x, y)) + HILL_UP * smooth(hill);
  }
  // Bucket priority flood (levels are small integers, so one queue per level).
  const level = new Uint8Array(n), queue: number[][] = Array.from({ length: MAX_LEVEL + 1 }, () => []);
  for (let v = 0; v < n; v++) if (pin[v]) { level[v] = 1; queue[1]!.push(v); }
  for (let l = 1; l <= MAX_LEVEL; l++) {
    const q = queue[l]!;
    for (let i = 0; i < q.length; i++) {
      const u = q[i]!;
      for (const w of nb[u]!) {
        if (level[w] || pin[w]) continue;
        level[w] = Math.min(MAX_LEVEL, Math.min(l + STEP_MAX, Math.max(l, Math.round(raw[w]!))));
        queue[level[w]!]!.push(w);
      }
    }
  }
  for (let v = 0; v < n; v++) if (!level[v]) level[v] = 1;
  return level;
}

/** Ground height sampler over per-vertex heights `groundY(v)`: `groundField` of the four corners of the quad that holds the point (grid space); 0 outside the grid. */
export function makeSampler(grid: Grid, groundY: (v: number) => number): (x: number, y: number) => number {
  return (x, y) => {
    const q = locateQuad(grid, x, y);
    if (q < 0) return 0;
    const h0 = groundY(grid.quads[q * 4]!), h1 = groundY(grid.quads[q * 4 + 1]!), h2 = groundY(grid.quads[q * 4 + 2]!), h3 = groundY(grid.quads[q * 4 + 3]!);
    if (h0 === h1 && h1 === h2 && h2 === h3) return h0;
    const [u, v] = quadParams(grid, q, x, y);
    return groundField(h0, h1, h2, h3, u, v);
  };
}

/** Height of the rendered land (the plinth's triangles, `latticeField`) at grid point (x, y): what a road, kerb or lane line sits on. Same corner heights as `makeSampler`. */
export function makeSurfaceSampler(grid: Grid, groundY: (v: number) => number): (x: number, y: number) => number {
  return (x, y) => {
    const q = locateQuad(grid, x, y);
    if (q < 0) return 0;
    const h0 = groundY(grid.quads[q * 4]!), h1 = groundY(grid.quads[q * 4 + 1]!), h2 = groundY(grid.quads[q * 4 + 2]!), h3 = groundY(grid.quads[q * 4 + 3]!);
    if (h0 === h1 && h1 === h2 && h2 === h3) return h0;
    const [u, v] = quadParams(grid, q, x, y);
    return latticeField(h0, h1, h2, h3, u, v);
  };
}

/** The world's ground height sampler `groundAt(x, y)`: skips all work on a flat town (relief false) and when the four corners of the quad are at one level. */
export function makeGroundAt(grid: Grid, occ: Occupancy): (x: number, y: number) => number {
  const at = makeSampler(grid, (v) => occ.groundY(v));
  return (x, y) => (occ.relief ? at(x, y) : 0);
}

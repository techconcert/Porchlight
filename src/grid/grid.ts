import { BUILD_DEPTH, LATTICE_EDGE, LEGACY_RIM, LEVEL_H, QUAD, SHALLOW_QUADS } from '../config';
import { makeRng } from './rng';
import { ARCH_PAD, makeSeabed, depthAt, type Seabed } from './seabed';
import { makeShore } from './shore';

/** Terrain class of a vertex (docs/engine-notes.md 2): land, buildable shallows, deep water (the natural limit). */
export const LAND = 0, SHALLOW = 1, DEEP = 2;

/**
 * Irregular quad grid (pure data, 2D, y-up in grid space).
 * All quads are counter-clockwise. Edge i of a quad runs from vertex i to vertex (i+1)%4.
 */
export interface Grid {
  vertexCount: number;
  quadCount: number;
  /** x,y per vertex. */
  positions: Float64Array;
  /** 4 vertex ids per quad, counter-clockwise. */
  quads: Uint32Array;
  /** 4 per quad: neighbouring quad across edge i, or -1 on the boundary. */
  neighbors: Int32Array;
  /** Quads touching each vertex. */
  vertexQuads: number[][];
  /** 1 if the vertex is on the outer boundary (fixed during relaxation). */
  boundary: Uint8Array;
  /** LAND, SHALLOW or DEEP per vertex. Fixed at build time. */
  terrain: Uint8Array;
  /** Seabed height (world y) at each vertex; land vertices hold the land bed. */
  bed: Float32Array;
  /** The seabed under and around the island (distance to the shore and height at any point). */
  seabed: Seabed;
  /** Floating islands (#203, Cloudrest): present only on an archipelago grid, whose land the player can raise and break. */
  islands?: { base: Uint8Array; baseStep: Int8Array };
  /** Height (world units) of each vertex above the usual ground (each island floats at its own height); absent: none. */
  lift?: Float32Array;
}

export interface GridOptions {
  radius: number;
  seed: number;
  edge: number;
  relaxIterations: number;
  /** An archipelago instead of the one island: the grid fills a disc of this radius and land is where the field is negative. */
  arch?: { disc: number; field(x: number, y: number): number; liftAt(x: number, y: number): number };
}

type Face = number[]; // 3 or 4 vertex ids, ccw

const SQRT3_2 = Math.sqrt(3) / 2;
const ekey = (a: number, b: number) => (a < b ? a * 0x100000 + b : b * 0x100000 + a);

export function buildGrid(opts: GridOptions): Grid {
  const { radius: R, seed, edge, relaxIterations } = opts;
  const rng = makeRng(seed);
  const pos: number[] = [];

  // 1. Hex region of a triangular lattice.
  const lattice = new Map<number, number>();
  const latticeId = (q: number, r: number) => {
    if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > R) return -1;
    const k = (q + R) * 1000 + (r + R);
    let id = lattice.get(k);
    if (id === undefined) {
      id = pos.length / 2;
      pos.push((q + r / 2) * edge, r * SQRT3_2 * edge);
      lattice.set(k, id);
    }
    return id;
  };
  // The island is the lattice triangles whose centroid lies within the coastline field plus the buildable shallows (and a little, because the lattice is coarse).
  const shore = opts.arch ? opts.arch.field : makeShore(seed), reach = SHALLOW_QUADS * QUAD + 0.57 * LATTICE_EDGE;
  let tris: Face[] = [];
  const keep = (t: number[]) => opts.arch ? t.every((v) => v >= 0 && Math.hypot(pos[v * 2]!, pos[v * 2 + 1]!) < opts.arch!.disc) : t.every((v) => v >= 0) && shore((pos[t[0]! * 2]! + pos[t[1]! * 2]! + pos[t[2]! * 2]!) / 3, (pos[t[0]! * 2 + 1]! + pos[t[1]! * 2 + 1]! + pos[t[2]! * 2 + 1]!) / 3) < reach;
  for (let r = -R; r <= R; r++) {
    for (let q = -R; q <= R; q++) {
      const up = [latticeId(q, r), latticeId(q + 1, r), latticeId(q, r + 1)];
      if (keep(up)) tris.push(up);
      const down = [latticeId(q + 1, r), latticeId(q + 1, r + 1), latticeId(q, r + 1)];
      if (keep(down)) tris.push(down);
    }
  }
  tris = cleanTriangles(tris);
  {
    // Compact: drop the lattice points no surviving triangle uses.
    const remap = new Map<number, number>(), old = pos.slice();
    pos.length = 0;
    for (const t of tris) for (let i = 0; i < 3; i++) {
      const v = t[i]!;
      let n = remap.get(v);
      if (n === undefined) { n = pos.length / 2; pos.push(old[v * 2]!, old[v * 2 + 1]!); remap.set(v, n); }
      t[i] = n;
    }
  }

  // 2. Randomly merge adjacent triangle pairs into quads (greedy random matching).
  const edgeTris = new Map<number, number[]>();
  tris.forEach((t, i) => {
    for (let e = 0; e < 3; e++) {
      const k = ekey(t[e]!, t[(e + 1) % 3]!);
      const list = edgeTris.get(k);
      if (list) list.push(i);
      else edgeTris.set(k, [i]);
    }
  });
  const pairs = [...edgeTris.entries()].filter(([, l]) => l.length === 2).sort((a, b) => a[0] - b[0]);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j]!, pairs[i]!];
  }
  const used = new Array<boolean>(tris.length).fill(false);
  const faces: Face[] = [];
  for (const [, [ai, bi]] of pairs as [number, [number, number]][]) {
    if (used[ai] || used[bi]) continue;
    used[ai] = used[bi] = true;
    const A = tris[ai]!;
    const B = tris[bi]!;
    // Shared edge is A[i] -> A[i+1]; quad ccw: A[i], B opposite, A[i+1], A[i+2].
    let quad: Face = [];
    for (let i = 0; i < 3; i++) {
      const u = A[i]!, v = A[(i + 1) % 3]!;
      if (B.includes(u) && B.includes(v)) {
        const bo = B.find((x) => x !== u && x !== v)!;
        quad = [u, bo, v, A[(i + 2) % 3]!];
      }
    }
    faces.push(quad);
  }
  tris.forEach((t, i) => {
    if (!used[i]) faces.push(t);
  });
  tris = [];

  // 3. Subdivide every face into quads (centre + edge midpoints).
  const mids = new Map<number, number>();
  const addVertex = (x: number, y: number) => {
    pos.push(x, y);
    return pos.length / 2 - 1;
  };
  const mid = (a: number, b: number) => {
    const k = ekey(a, b);
    let m = mids.get(k);
    if (m === undefined) {
      m = addVertex((pos[a * 2]! + pos[b * 2]!) / 2, (pos[a * 2 + 1]! + pos[b * 2 + 1]!) / 2);
      mids.set(k, m);
    }
    return m;
  };
  const quadList: number[] = [];
  for (const f of faces) {
    const n = f.length;
    let cx = 0, cy = 0;
    for (const v of f) {
      cx += pos[v * 2]!;
      cy += pos[v * 2 + 1]!;
    }
    const c = addVertex(cx / n, cy / n);
    const m = f.map((v, i) => mid(v, f[(i + 1) % n]!));
    for (let i = 0; i < n; i++) quadList.push(f[i]!, m[i]!, c, m[(i + n - 1) % n]!);
  }

  const quads = Uint32Array.from(quadList);
  const quadCount = quads.length / 4;
  const vertexCount = pos.length / 2;
  const positions = Float64Array.from(pos);

  // 4. Adjacency.
  const neighbors = new Int32Array(quadCount * 4).fill(-1);
  const vertexQuads: number[][] = Array.from({ length: vertexCount }, () => []);
  const edgeOwner = new Map<number, number>(); // edge key -> quad*4+edge
  const boundary = new Uint8Array(vertexCount);
  for (let q = 0; q < quadCount; q++) {
    for (let e = 0; e < 4; e++) {
      const a = quads[q * 4 + e]!;
      vertexQuads[a]!.push(q);
      const k = ekey(a, quads[q * 4 + (e + 1) % 4]!);
      const other = edgeOwner.get(k);
      if (other === undefined) edgeOwner.set(k, q * 4 + e);
      else {
        neighbors[q * 4 + e] = other >> 2;
        neighbors[other] = q;
      }
    }
  }
  for (let q = 0; q < quadCount; q++) {
    for (let e = 0; e < 4; e++) {
      if (neighbors[q * 4 + e] === -1) {
        boundary[quads[q * 4 + e]!] = 1;
        boundary[quads[q * 4 + (e + 1) % 4]!] = 1;
      }
    }
  }

  const grid = { vertexCount, quadCount, positions, quads, neighbors, vertexQuads, boundary } as Grid;
  smoothBoundary(grid, 3);
  relax(grid, relaxIterations);

  // Terrain: land where the coastline field is negative, then the seabed from the land outline, then shallows by depth.
  const land = new Uint8Array(vertexCount), terrain = new Uint8Array(vertexCount), bed = new Float32Array(vertexCount);
  for (let v = 0; v < vertexCount; v++) land[v] = shore(positions[v * 2]!, positions[v * 2 + 1]!) < 0 ? 1 : 0;
  if (opts.arch) {
    for (let v = 0; v < vertexCount; v++) if (boundary[v]) land[v] = 0;
    const step = new Int8Array(vertexCount);
    for (let v = 0; v < vertexCount; v++) step[v] = opts.arch.liftAt(positions[v * 2]!, positions[v * 2 + 1]!);
    grid.seabed = makeSeabed(grid, land, ARCH_PAD);
    growLand(grid, land);
    grid.islands = { base: land.slice(), baseStep: step };
    setLand(grid, land, step, grid.seabed);
    return grid;
  }
  openLand(grid, land);
  // Land follows the smooth land edge: a water vertex that the smooth edge swallows (the middle of a small bay) is land too. Land only ever grows, so this settles in a few passes.
  // Land follows the smooth land edge: a water vertex that the smooth edge swallows (the middle of a small bay, a vertex a spit's neck leaves nothing round) is land too. Land only
  // grows; the mask was closed above, so this is rare and settles in a pass or two.
  let seabed = makeSeabed(grid, land);
  for (let round = 0; round < 40; round++) {
    let grew = false;
    for (let v = 0; v < vertexCount; v++) if (!land[v] && !boundary[v] && seabed.dist(positions[v * 2]!, positions[v * 2 + 1]!) < 0) { land[v] = 1; grew = true; }
    if (!grew) break;
    seabed = makeSeabed(grid, land);
  }
  for (let v = 0; v < vertexCount; v++) {
    const s = land[v] ? -1 : seabed.dist(positions[v * 2]!, positions[v * 2 + 1]!);
    bed[v] = seabed.height(positions[v * 2]!, positions[v * 2 + 1]!);
    terrain[v] = land[v] ? LAND : depthAt(s) <= BUILD_DEPTH + 1e-6 ? SHALLOW : DEEP;
  }
  grid.terrain = terrain; grid.bed = bed; grid.seabed = seabed;
  return grid;
}

/** On an archipelago: a water vertex that the smooth land edge swallows (a narrow bay, a neck) is land too; `grid.seabed` must be that of `land`. */
export function growLand(grid: Grid, land: Uint8Array): void {
  let seabed = grid.seabed;
  for (let round = 0; round < 20; round++) {
    let grew = false;
    for (let v = 0; v < grid.vertexCount; v++) if (!land[v] && !grid.boundary[v] && seabed.dist(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!) < 0) { land[v] = 1; grew = true; }
    if (!grew) break;
    seabed = grid.seabed = makeSeabed(grid, land, ARCH_PAD);
  }
}

/** Set the land of a grid (1 per land vertex) and the height step of every vertex, and derive seabed, terrain classes and lifts from them (#203: run again after the player raises or breaks land). */
export function setLand(grid: Grid, land: Uint8Array, step: Int8Array, seabed = makeSeabed(grid, land, ARCH_PAD)): void {
  const V = grid.vertexCount, P = grid.positions, terrain = new Uint8Array(V), bed = new Float32Array(V);
  for (let v = 0; v < V; v++) {
    const s = land[v] ? -1 : seabed.dist(P[v * 2]!, P[v * 2 + 1]!);
    bed[v] = seabed.height(P[v * 2]!, P[v * 2 + 1]!);
    terrain[v] = land[v] ? LAND : depthAt(s) <= BUILD_DEPTH + 1e-6 ? SHALLOW : DEEP;
  }
  grid.terrain = terrain; grid.bed = bed; grid.seabed = seabed;
  grid.lift = Float32Array.from(step, (k) => k * LEVEL_H);
}

/**
 * Pull every quad toward its best-fit square; interior vertices move to the mean of
 * the targets proposed by their quads. Boundary vertices stay put.
 */
function relax(g: Grid, iterations: number): void {
  const { positions: p, quads, boundary } = g;
  const acc = new Float64Array(g.vertexCount * 2);
  const cnt = new Uint16Array(g.vertexCount);
  for (let it = 0; it < iterations; it++) {
    acc.fill(0);
    cnt.fill(0);
    for (let q = 0; q < g.quadCount; q++) {
      const v = [quads[q * 4]!, quads[q * 4 + 1]!, quads[q * 4 + 2]!, quads[q * 4 + 3]!];
      let cx = 0, cy = 0;
      for (const i of v) {
        cx += p[i * 2]!;
        cy += p[i * 2 + 1]!;
      }
      cx /= 4;
      cy /= 4;
      // Average each corner offset rotated back by i*90 degrees -> one square's radius vector.
      let rx = 0, ry = 0;
      for (let i = 0; i < 4; i++) {
        const dx = p[v[i]! * 2]! - cx;
        const dy = p[v[i]! * 2 + 1]! - cy;
        // rotate by -90*i
        if (i === 0) { rx += dx; ry += dy; }
        else if (i === 1) { rx += dy; ry += -dx; }
        else if (i === 2) { rx += -dx; ry += -dy; }
        else { rx += -dy; ry += dx; }
      }
      rx /= 4;
      ry /= 4;
      const tx = [rx, -ry, -rx, ry];
      const ty = [ry, rx, -ry, -rx];
      for (let i = 0; i < 4; i++) {
        const k = v[i]! * 2;
        acc[k] = acc[k]! + cx + tx[i]!;
        acc[k + 1] = acc[k + 1]! + cy + ty[i]!;
        cnt[v[i]!]!++;
      }
    }
    for (let i = 0; i < g.vertexCount; i++) {
      if (boundary[i] || !cnt[i]) continue;
      p[i * 2] = p[i * 2]! * 0.5 + (acc[i * 2]! / cnt[i]!) * 0.5;
      p[i * 2 + 1] = p[i * 2 + 1]! * 0.5 + (acc[i * 2 + 1]! / cnt[i]!) * 0.5;
    }
  }
}

/** Signed area of a quad (positive when counter-clockwise). */
export function quadArea(g: Grid, q: number): number {
  let a = 0;
  for (let i = 0; i < 4; i++) {
    const u = g.quads[q * 4 + i]!, v = g.quads[q * 4 + (i + 1) % 4]!;
    a += g.positions[u * 2]! * g.positions[v * 2 + 1]! - g.positions[v * 2]! * g.positions[u * 2 + 1]!;
  }
  return a / 2;
}

/** Uniform bucket index of the quads (cell edge about two quads): `locateQuad` only tests the quads whose bounding box overlaps the bucket of the point. Built once per grid, on first use. */
const BUCKET = 2 * QUAD;
interface QuadIndex { x0: number; y0: number; w: number; h: number; cells: number[][] }
const indexes = new WeakMap<Grid, QuadIndex>();
function quadIndex(g: Grid): QuadIndex {
  let ix = indexes.get(g);
  if (ix) return ix;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let v = 0; v < g.vertexCount; v++) { x0 = Math.min(x0, g.positions[v * 2]!); x1 = Math.max(x1, g.positions[v * 2]!); y0 = Math.min(y0, g.positions[v * 2 + 1]!); y1 = Math.max(y1, g.positions[v * 2 + 1]!); }
  const w = Math.floor((x1 - x0) / BUCKET) + 1, h = Math.floor((y1 - y0) / BUCKET) + 1, cells: number[][] = Array.from({ length: w * h }, () => []);
  for (let q = 0; q < g.quadCount; q++) { // ascending quad ids, so a cell's list is ascending and the first containing quad matches the brute-force answer
    let qx0 = Infinity, qy0 = Infinity, qx1 = -Infinity, qy1 = -Infinity;
    for (let k = 0; k < 4; k++) { const v = g.quads[q * 4 + k]!; qx0 = Math.min(qx0, g.positions[v * 2]!); qx1 = Math.max(qx1, g.positions[v * 2]!); qy0 = Math.min(qy0, g.positions[v * 2 + 1]!); qy1 = Math.max(qy1, g.positions[v * 2 + 1]!); }
    for (let j = Math.floor((qy0 - y0) / BUCKET); j <= Math.floor((qy1 - y0) / BUCKET); j++) for (let i = Math.floor((qx0 - x0) / BUCKET); i <= Math.floor((qx1 - x0) / BUCKET); i++) cells[j * w + i]!.push(q);
  }
  ix = { x0, y0, w, h, cells };
  indexes.set(g, ix);
  return ix;
}

/** Quad containing point (x, y), or -1 (lowest quad id when the point is on a shared edge). */
export function locateQuad(g: Grid, x: number, y: number): number {
  const ix = quadIndex(g), i = Math.floor((x - ix.x0) / BUCKET), j = Math.floor((y - ix.y0) / BUCKET);
  if (i < 0 || j < 0 || i >= ix.w || j >= ix.h) return -1;
  for (const q of ix.cells[j * ix.w + i]!) {
    let inside = true;
    for (let k = 0; k < 4 && inside; k++) {
      const u = g.quads[q * 4 + k]!, v = g.quads[q * 4 + (k + 1) % 4]!;
      const ux = g.positions[u * 2]!, uy = g.positions[u * 2 + 1]!;
      const cross = (g.positions[v * 2]! - ux) * (y - uy) - (g.positions[v * 2 + 1]! - uy) * (x - ux);
      if (cross < -1e-9) inside = false; // (a point exactly on a shared edge belongs to both quads)
    }
    if (inside) return q;
  }
  return -1;
}

/** World-space-free point helpers: bilinear inverse inside quad q, returns (u, v) in [0,1]. */
export function quadParams(g: Grid, q: number, x: number, y: number): [number, number] {
  const c = [0, 1, 2, 3].map((i) => g.quads[q * 4 + i]! * 2);
  const px = (i: number) => g.positions[c[i]!]!;
  const py = (i: number) => g.positions[c[i]! + 1]!;
  let u = 0.5, v = 0.5;
  for (let it = 0; it < 6; it++) {
    const w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
    const fx = w[0]! * px(0) + w[1]! * px(1) + w[2]! * px(2) + w[3]! * px(3) - x;
    const fy = w[0]! * py(0) + w[1]! * py(1) + w[2]! * py(2) + w[3]! * py(3) - y;
    const dxu = (1 - v) * (px(1) - px(0)) + v * (px(2) - px(3));
    const dxv = (1 - u) * (px(3) - px(0)) + u * (px(2) - px(1));
    const dyu = (1 - v) * (py(1) - py(0)) + v * (py(2) - py(3));
    const dyv = (1 - u) * (py(3) - py(0)) + u * (py(2) - py(1));
    const det = dxu * dyv - dxv * dyu;
    if (Math.abs(det) < 1e-12) break;
    u -= (fx * dyv - fy * dxv) / det;
    v -= (dxu * fy - dyu * fx) / det;
  }
  return [Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))];
}

/** Vertex whose dual cell contains point (x, y), or -1 outside the grid. */
export function locateVertex(g: Grid, x: number, y: number): number {
  const q = locateQuad(g, x, y);
  if (q < 0) return -1;
  const [u, v] = quadParams(g, q, x, y);
  return g.quads[q * 4 + (u < 0.5 ? (v < 0.5 ? 0 : 3) : v < 0.5 ? 1 : 2)]!;
}

/** Edge-adjacent vertices of each vertex. */
export function vertexNeighbors(g: Grid): number[][] {
  const out: number[][] = Array.from({ length: g.vertexCount }, () => []);
  for (let q = 0; q < g.quadCount; q++) {
    for (let k = 0; k < 4; k++) {
      const u = g.quads[q * 4 + k]!, w = g.quads[q * 4 + (k + 1) % 4]!;
      if (!out[u]!.includes(w)) out[u]!.push(w);
      if (!out[w]!.includes(u)) out[w]!.push(u);
    }
  }
  return out;
}

/** Quads that contain both vertices of the edge a-b (two for an interior edge). */
export function edgeQuads(g: Grid, a: number, b: number): number[] {
  return g.vertexQuads[a]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === b));
}

/**
 * Clean the land set: a morphological opening over the vertices that share a quad (erode one ring, grow it back inside the old land), so every land feature is at least three vertices (about
 * two quads) wide: no narrow necks, spikes, one-vertex slivers or lone trees' worth of land; then a closing that fills bays and inlets narrower than that. The v2 disc stays land whatever the opening says, and only the largest connected piece is kept.
 */
function openLand(g: Grid, land: Uint8Array): void {
  const near = (v: number) => g.vertexQuads[v]!.flatMap((q) => [0, 1, 2, 3].map((k) => g.quads[q * 4 + k]!));
  const kept = new Uint8Array(g.vertexCount);
  for (let v = 0; v < g.vertexCount; v++) if (land[v] && near(v).every((u) => land[u])) kept[v] = 1;
  const opened = new Uint8Array(g.vertexCount);
  for (let v = 0; v < g.vertexCount; v++) if (land[v] && (kept[v] || near(v).some((u) => kept[u]))) opened[v] = 1;
  for (let v = 0; v < g.vertexCount; v++) if (Math.hypot(g.positions[v * 2]!, g.positions[v * 2 + 1]!) < LEGACY_RIM) opened[v] = 1;
  // Closing: fill the bays and inlets narrower than two vertices (grow the land one ring, shrink it back), so the smooth edge never has to swallow the water in a notch.
  const grown = new Uint8Array(g.vertexCount);
  for (let v = 0; v < g.vertexCount; v++) if (opened[v] || near(v).some((u) => opened[u])) grown[v] = 1;
  for (let v = 0; v < g.vertexCount; v++) if (grown[v] && !g.boundary[v] && near(v).every((u) => grown[u])) opened[v] = 1;
  // Largest piece (connected through shared quads).
  const comp = new Int32Array(g.vertexCount).fill(-1);
  let best = -1, bestN = 0, nc = 0;
  for (let s = 0; s < g.vertexCount; s++) {
    if (!opened[s] || comp[s]! >= 0) continue;
    let n = 0; const stack = [s]; comp[s] = nc;
    while (stack.length) { const v = stack.pop()!; n++; for (const u of near(v)) if (opened[u] && comp[u]! < 0) { comp[u] = nc; stack.push(u); } }
    if (n > bestN) { bestN = n; best = nc; }
    nc++;
  }
  for (let v = 0; v < g.vertexCount; v++) land[v] = opened[v] && comp[v] === best ? 1 : 0;
}

/**
 * Keep one simply connected island: drop the triangles around pinch points (a boundary vertex with other than two boundary edges), one-triangle tips, and everything but the largest
 * connected piece. Repeats until stable.
 */
function cleanTriangles(input: Face[]): Face[] {
  let tris = input;
  for (let pass = 0; pass < 40; pass++) {
    const edgeCount = new Map<number, number>();
    for (const t of tris) for (let e = 0; e < 3; e++) { const k = ekey(t[e]!, t[(e + 1) % 3]!); edgeCount.set(k, (edgeCount.get(k) ?? 0) + 1); }
    const bEdges = new Map<number, number>();
    for (const [k, n] of edgeCount) if (n === 1) { const a = Math.floor(k / 0x100000), b = k % 0x100000; bEdges.set(a, (bEdges.get(a) ?? 0) + 1); bEdges.set(b, (bEdges.get(b) ?? 0) + 1); }
    const bad = new Set<number>();
    for (const [v, n] of bEdges) if (n !== 2) bad.add(v);
    const next = tris.filter((t) => {
      if (t.some((v) => bad.has(v))) return false;
      let b = 0;
      for (let e = 0; e < 3; e++) if (edgeCount.get(ekey(t[e]!, t[(e + 1) % 3]!)) === 1) b++;
      return b < 2;
    });
    if (next.length === tris.length) break;
    tris = next;
  }
  const byEdge = new Map<number, number[]>();
  tris.forEach((t, i) => { for (let e = 0; e < 3; e++) { const k = ekey(t[e]!, t[(e + 1) % 3]!); const l = byEdge.get(k); if (l) l.push(i); else byEdge.set(k, [i]); } });
  const comp = new Int32Array(tris.length).fill(-1);
  let best = -1, bestN = 0, nc = 0;
  for (let s = 0; s < tris.length; s++) {
    if (comp[s] !== -1) continue;
    let n = 0; const stack = [s]; comp[s] = nc;
    while (stack.length) {
      const i = stack.pop()!; n++;
      const t = tris[i]!;
      for (let e = 0; e < 3; e++) for (const j of byEdge.get(ekey(t[e]!, t[(e + 1) % 3]!))!) if (comp[j] === -1) { comp[j] = nc; stack.push(j); }
    }
    if (n > bestN) { bestN = n; best = nc; }
    nc++;
  }
  return tris.filter((_, i) => comp[i] === best);
}

/** Round the outer edge of the grid: Laplacian smoothing of the boundary loop only (interior vertices follow in relax). The boundary lies in deep water, well clear of the land. */
function smoothBoundary(g: Grid, iterations: number): void {
  const next = new Map<number, number>(), prev = new Map<number, number>();
  for (let q = 0; q < g.quadCount; q++) for (let e = 0; e < 4; e++) if (g.neighbors[q * 4 + e] === -1) { const a = g.quads[q * 4 + e]!, b = g.quads[q * 4 + (e + 1) % 4]!; next.set(a, b); prev.set(b, a); }
  const p = g.positions;
  for (let it = 0; it < iterations; it++) {
    const out = new Map<number, [number, number]>();
    for (const v of next.keys()) { const a = prev.get(v)!, b = next.get(v)!; out.set(v, [p[v * 2]! * 0.5 + (p[a * 2]! + p[b * 2]!) * 0.25, p[v * 2 + 1]! * 0.5 + (p[a * 2 + 1]! + p[b * 2 + 1]!) * 0.25]); }
    for (const [v, [x, y]] of out) { p[v * 2] = x; p[v * 2 + 1] = y; }
  }
}

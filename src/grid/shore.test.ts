import { describe, expect, it } from 'vitest';
import { BUILD_DEPTH, GRID_RADIUS, ISLAND_SCALE, LATTICE_EDGE, LEGACY_RIM, QUAD, RELAX_ITERATIONS, SEA_Y, SHALLOW_QUADS } from '../config';
import { buildGrid, DEEP, LAND, locateQuad, quadArea, SHALLOW, vertexNeighbors, type Grid } from './grid';
import { Occupancy } from './occupancy';
import { depthAt, SHALLOW_REACH } from './seabed';
import { LAND_RIM, makeShore } from './shore';
import { makeRng } from './rng';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const build = (seed: number) => buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const grids = new Map<number, Grid>();
const grid = (seed: number) => grids.get(seed) ?? (grids.set(seed, build(seed)), grids.get(seed)!);

/** The v2 island: the number of buildable vertices the old hex-based grid had (recorded from the v2 `buildGrid` for seed 1: 591 buildable vertices, 632 quads, outer buildable radius 25.0). */
const V2_BUILDABLE = 591;

describe('coastline field (v3 #34)', () => {
  it('is land (negative) everywhere inside the v2 disc for every seed: noise only adds land', () => {
    for (const seed of SEEDS) {
      const f = makeShore(seed);
      for (let a = 0; a < 720; a++) for (const r of [0, 8, 16, 24, LEGACY_RIM - 0.01]) expect(f(Math.cos(a / 114.6) * r, Math.sin(a / 114.6) * r), `seed ${seed}`).toBeLessThan(0);
    }
  });
  it('has 25 percent more land area than the unscaled coast (+-3 percent), for 20 seeds (v4 #48)', () => {
    const area = (f: (x: number, y: number) => number) => { let n = 0; for (let x = -75; x < 75; x += 0.5) for (let y = -75; y < 75; y += 0.5) if (f(x, y) < 0) n++; return n; };
    for (const seed of SEEDS) {
      const ratio = area(makeShore(seed, LAND_RIM, ISLAND_SCALE)) / area(makeShore(seed, LAND_RIM, 1));
      expect(ratio, `seed ${seed}`).toBeGreaterThan(1.25 * 0.97);
      expect(ratio, `seed ${seed}`).toBeLessThan(1.25 * 1.03);
    }
  });
  it('never reaches the lattice bound: every lattice point on the outer hex ring is beyond the shallows by a lattice edge, for 20 seeds (GRID_RADIUS clips nothing)', () => {
    const R = GRID_RADIUS, reach = SHALLOW_QUADS * QUAD + 0.57 * LATTICE_EDGE + LATTICE_EDGE;
    for (const seed of SEEDS) {
      const f = makeShore(seed);
      for (let i = 0; i < 6 * R; i++) {
        const side = Math.floor(i / R), k = i % R, c = [[R - k, k], [-k, R], [-R, R - k], [-(R - k), -k], [k, -R], [R, -(R - k)]][side]!; // axial (q, r) around the hex ring
        expect(f((c[0]! + c[1]! / 2) * LATTICE_EDGE, c[1]! * Math.sqrt(3) / 2 * LATTICE_EDGE), `seed ${seed}`).toBeGreaterThan(reach);
      }
    }
  });
  it('is deterministic per seed and the coast differs between seeds', () => {
    const at = (seed: number) => Array.from({ length: 60 }, (_, i) => makeShore(seed)(Math.cos(i / 9.5) * 33, Math.sin(i / 9.5) * 33));
    expect(at(3)).toEqual(at(3));
    expect(at(3)).not.toEqual(at(4));
  });
});

describe('grid from the coastline mask (v3 #34)', () => {
  it('keeps every triangle of the v2 disc: the grid covers the whole disc, for 20 seeds', { timeout: 60000 }, () => {
    for (const seed of SEEDS) {
      const g = grid(seed), rng = makeRng(seed);
      for (let i = 0; i < 400; i++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (LEGACY_RIM - 0.5);
        expect(locateQuad(g, Math.cos(a) * r, Math.sin(a) * r), `seed ${seed}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('has at least as many buildable vertices as the v2 island, and all of the v2 radius is land, for 20 seeds', { timeout: 60000 }, () => {
    for (const seed of SEEDS) {
      const g = grid(seed), o = new Occupancy(g, 3);
      let n = 0;
      for (let v = 0; v < g.vertexCount; v++) {
        if (o.buildable(v)) n++;
        if (Math.hypot(g.positions[v * 2]!, g.positions[v * 2 + 1]!) < LEGACY_RIM - 1) expect(g.terrain[v], `seed ${seed} vertex ${v}`).toBe(LAND);
      }
      expect(n, `seed ${seed}`).toBeGreaterThanOrEqual(V2_BUILDABLE);
    }
  });
  it('is one simple island: the boundary is a single cycle, quads are counter-clockwise and not degenerate', { timeout: 60000 }, () => {
    for (const seed of SEEDS) {
      const g = grid(seed), next = new Map<number, number>();
      for (let q = 0; q < g.quadCount; q++) {
        expect(quadArea(g, q), `seed ${seed} quad ${q}`).toBeGreaterThan(0.2);
        for (let e = 0; e < 4; e++) if (g.neighbors[q * 4 + e] === -1) next.set(g.quads[q * 4 + e]!, g.quads[q * 4 + (e + 1) % 4]!);
      }
      const start = next.keys().next().value as number;
      let n = 0, v = start;
      do { v = next.get(v)!; n++; } while (v !== start && n <= next.size);
      expect(n, `seed ${seed}`).toBe(next.size);
    }
  });
  it('is deterministic per seed, differs between seeds, and stays within a sane size', { timeout: 60000 }, () => {
    expect(Array.from(build(5).positions)).toEqual(Array.from(grid(5).positions));
    expect(Array.from(grid(5).quads)).not.toEqual(Array.from(grid(6).quads));
    for (const seed of SEEDS) { expect(grid(seed).quadCount).toBeGreaterThan(1100); expect(grid(seed).quadCount).toBeLessThan(2000); }
  });
});

describe('terrain classes and seabed (v3 #34)', () => {
  it('depth grows with distance from the shore and equals BUILD_DEPTH exactly at the limit of the shallows', () => {
    let last = -1;
    for (let s = 0; s <= SHALLOW_REACH + 14; s += 0.25) { const d = depthAt(s); expect(d).toBeGreaterThanOrEqual(last - 1e-9); last = d; }
    expect(depthAt(SHALLOW_REACH)).toBeCloseTo(BUILD_DEPTH, 6);
    expect(depthAt(0)).toBeLessThan(0); // dry land at the shore line
    expect(SHALLOW_REACH).toBeCloseTo(SHALLOW_QUADS * QUAD, 9);
  });
  it('classes: land is dry, shallows are within BUILD_DEPTH, deep is beyond; the outer boundary is never land or shallow-buildable', () => {
    for (const seed of [1, 2, 3]) {
      const g = grid(seed), o = new Occupancy(g, 3);
      let shallow = 0;
      for (let v = 0; v < g.vertexCount; v++) {
        const depth = SEA_Y - g.bed[v]!, t = g.terrain[v];
        if (t === LAND) expect(g.boundary[v]).toBe(0);
        else if (t === SHALLOW) { expect(depth).toBeLessThanOrEqual(BUILD_DEPTH + 1e-6); shallow++; } else expect(t).toBe(DEEP);
        if (t === DEEP || g.boundary[v]) expect(o.buildable(v)).toBe(false);
      }
      expect(shallow, `seed ${seed}`).toBeGreaterThan(200); // a real buildable band all round
    }
  });
  it('every shallow vertex lies within SHALLOW_QUADS quads (true distance) of the land outline, and every deep vertex beyond', () => {
    for (const seed of [1, 2, 3]) {
      const g = grid(seed);
      for (let v = 0; v < g.vertexCount; v++) {
        const s = g.seabed.dist(g.positions[v * 2]!, g.positions[v * 2 + 1]!);
        if (g.terrain[v] === SHALLOW) { expect(s).toBeGreaterThan(-0.15); // (a water vertex may sit a few centimetres inside the smooth edge: the settling loop stops after a few rounds)
           expect(s).toBeLessThanOrEqual(SHALLOW_REACH + 1e-6); }
        if (g.terrain[v] === DEEP) expect(s).toBeGreaterThan(SHALLOW_REACH - 1e-6);
      }
    }
  });
  it('bed height is the land bed on land and falls away seaward; a sea vertex is SEA ground, never EMPTY', () => {
    const g = grid(2), o = new Occupancy(g, 3);
    for (let v = 0; v < g.vertexCount; v++) {
      if (g.terrain[v] === LAND) { expect(g.bed[v]).toBeLessThanOrEqual(0); expect(g.bed[v]).toBeGreaterThanOrEqual(-0.031); }
      else { expect(g.bed[v]).toBeLessThanOrEqual(1e-6); expect(o.ground(v)).toBe(5); }
    }
  });
});

describe('occupancy rules on the coast (v3 #34)', () => {
  it('rivers are land only, roads reach the shallows only as causeways (#37), houses may also stand in the shallows (#35), nothing in deep water or on the boundary; canAdd agrees with the adds; no river beside the sea except as a river mouth (#38)', () => {
    for (const seed of [1, 2, 3]) {
      const g = grid(seed), nbrs = vertexNeighbors(g), o = new Occupancy(g, 3);
      for (let v = 0; v < g.vertexCount; v++) {
        for (const kind of ['house', 'road', 'river'] as const) {
          const predicted = o.canAdd(v, kind), did = kind === 'house' ? o.addHouse(v) : kind === 'road' ? o.addRoad(v) : o.addRiver(v);
          expect(predicted, `seed ${seed} v${v} ${kind}`).toBe(did);
          if (g.terrain[v] === DEEP || g.boundary[v]) expect(did).toBe(false);
          if (g.terrain[v] !== LAND && kind === 'river') expect(did).toBe(false);
          if (g.terrain[v] !== LAND && kind === 'road' && did) expect(o.isCauseway(v)).toBe(true);
          if (kind === 'river' && did) expect(nbrs[v]!.every((n) => g.terrain[n] === LAND) || o.mouthSea(v) >= 0, `river beside the sea at v${v} that is no mouth`).toBe(true);
          if (did) o.removeTop(v);
        }
      }
    }
  });
});

describe('locate index', () => {
  it('finds the same quad as a brute-force scan, on edges too', () => {
    const g = grid(4), rng = makeRng(9);
    const brute = (x: number, y: number) => {
      for (let q = 0; q < g.quadCount; q++) {
        let inside = true;
        for (let i = 0; i < 4 && inside; i++) {
          const u = g.quads[q * 4 + i]!, v = g.quads[q * 4 + (i + 1) % 4]!, ux = g.positions[u * 2]!, uy = g.positions[u * 2 + 1]!;
          if ((g.positions[v * 2]! - ux) * (y - uy) - (g.positions[v * 2 + 1]! - uy) * (x - ux) < 0) inside = false;
        }
        if (inside) return q;
      }
      return -1;
    };
    for (let i = 0; i < 1500; i++) { const x = (rng() - 0.5) * 120, y = (rng() - 0.5) * 120; expect(locateQuad(g, x, y)).toBe(brute(x, y)); }
    for (let v = 0; v < g.vertexCount; v += 7) { const x = g.positions[v * 2]!, y = g.positions[v * 2 + 1]!; expect(locateQuad(g, x, y)).toBe(brute(x, y)); }
  });
});

/** Level set of `f` over a raster (marching squares): closed loops of points, resampled at arc spacing `ds`. */
function contours(f: (x: number, y: number) => number, x0: number, y0: number, x1: number, y1: number, h: number, level: number, ds: number): [number, number][][] {
  const W = Math.ceil((x1 - x0) / h) + 1, H = Math.ceil((y1 - y0) / h) + 1, val = new Float64Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) val[j * W + i] = f(x0 + i * h, y0 + j * h) - level;
  const pts = new Map<string, [number, number]>(), adj = new Map<string, string[]>();
  const at = (i: number, j: number) => val[j * W + i]!;
  const edgePt = (i: number, j: number, di: number, dj: number): string => { // the crossing on the edge from (i, j) to (i + di, j + dj)
    const a = at(i, j), b = at(i + di, j + dj), t = a / (a - b), key = `${i},${j},${di}${dj}`;
    if (!pts.has(key)) pts.set(key, [x0 + (i + di * t) * h, y0 + (j + dj * t) * h]);
    return key;
  };
  const link = (a: string, b: string) => { (adj.get(a) ?? adj.set(a, []).get(a)!).push(b); (adj.get(b) ?? adj.set(b, []).get(b)!).push(a); };
  for (let j = 0; j + 1 < H; j++) for (let i = 0; i + 1 < W; i++) {
    const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], inside = c.map((v) => v < 0), n = inside.filter(Boolean).length;
    if (n === 0 || n === 4) continue;
    const e = [() => edgePt(i, j, 1, 0), () => edgePt(i + 1, j, 0, 1), () => edgePt(i, j + 1, 1, 0), () => edgePt(i, j, 0, 1)]; // bottom, right, top, left
    const cr = [inside[0] !== inside[1], inside[1] !== inside[2], inside[3] !== inside[2], inside[0] !== inside[3]];
    const k = cr.map((x, q) => (x ? q : -1)).filter((q) => q >= 0);
    if (k.length === 2) link(e[k[0]!]!(), e[k[1]!]!());
    else if (k.length === 4) { link(e[0]!(), e[3]!()); link(e[1]!(), e[2]!()); } // saddle: an arbitrary but consistent split (never occurs on these smooth fields at this resolution)
  }
  const seen = new Set<string>(), loops: [number, number][][] = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const chain = [start]; seen.add(start);
    let cur = start;
    for (;;) { const nx = adj.get(cur)!.find((k) => !seen.has(k)); if (!nx) break; seen.add(nx); chain.push(nx); cur = nx; }
    const poly = chain.map((k) => pts.get(k)!);
    if (poly.length < 20) continue; // specks
    // Resample at arc spacing ds.
    const out: [number, number][] = [poly[0]!];
    let acc = 0;
    for (let q = 1; q < poly.length; q++) { acc += Math.hypot(poly[q]![0] - poly[q - 1]![0], poly[q]![1] - poly[q - 1]![1]); if (acc >= ds) { out.push(poly[q]!); acc = 0; } }
    loops.push(out);
  }
  return loops;
}
const maxTurn = (loop: [number, number][]) => {
  let m = 0;
  for (let i = 1; i + 1 < loop.length; i++) {
    const a = [loop[i]![0] - loop[i - 1]![0], loop[i]![1] - loop[i - 1]![1]], b = [loop[i + 1]![0] - loop[i]![0], loop[i + 1]![1] - loop[i]![1]];
    m = Math.max(m, Math.abs(Math.atan2(a[0]! * b[1]! - a[1]! * b[0]!, a[0]! * b[0]! + a[1]! * b[1]!)));
  }
  return m;
};

describe('smooth coastlines (v3 user rule: round, never jagged or sharp)', () => {
  it('the smooth land covers every land vertex dual cell (so buildings never overhang) and rounded tips', () => {
    for (const seed of [1, 2, 3, 4]) {
      const g = grid(seed), P = g.positions, C = (q: number, i: number) => [0, 1, 2, 3].reduce((s, k) => s + P[g.quads[q * 4 + k]! * 2 + i]! / 4, 0);
      for (let q = 0; q < g.quadCount; q++) {
        const land = [0, 1, 2, 3].filter((k) => g.terrain[g.quads[q * 4 + k]!] === LAND);
        if (!land.length) continue;
        for (const k of land) {
          const a = g.quads[q * 4 + k]!, ax = P[a * 2]!, ay = P[a * 2 + 1]!, cx = C(q, 0), cy = C(q, 1);
          for (const f of [0.8]) expect(g.seabed.dist(ax + (cx - ax) * f, ay + (cy - ay) * f), `seed ${seed} quad ${q}`).toBeLessThan(0.03); // the rounded corner (3 cm: the field is a 0.5 raster, bilinear) of this vertex's dual cell
          for (const n of [(k + 1) % 4, (k + 3) % 4]) { const b = g.quads[q * 4 + n]!; expect(g.seabed.dist((ax + P[b * 2]!) / 2, (ay + P[b * 2 + 1]!) / 2), `seed ${seed} quad ${q} mid`).toBeLessThan(0); } // the edge midpoint (where the dual outline crosses an edge)
        }
        if (land.length >= 2) expect(g.seabed.dist(C(q, 0), C(q, 1)), `seed ${seed} quad ${q} centre`).toBeLessThan(0);
      }
    }
  });
  it('the land outline, the waterline, the edge of the shallows and a deep contour turn gently everywhere (bounded turning angle per 0.6 units of arc: no corner)', () => {
    const levels: [string, number][] = [['land edge', 0], ['waterline', 0.4], ['limit of the shallows', SHALLOW_REACH], ['deep', SHALLOW_REACH + 5]];
    for (const seed of [1, 2, 3]) {
      const g = grid(seed), b = g.seabed.bounds;
      for (const [name, level] of levels) {
        const loops = contours(g.seabed.dist, b.x0 - 6, b.y0 - 6, b.x1 + 6, b.y1 + 6, 0.3, level, 0.6);
        expect(loops.length, `seed ${seed} ${name}`).toBeGreaterThan(0);
        for (const loop of loops) { expect(maxTurn(loop), `seed ${seed} ${name}`).toBeLessThan(MAX_TURN); }
      }
    }
  });
});
/** Largest turn between two consecutive 0.6-unit chords of a coastline contour: 0.6 / 1.1 rad = a radius of curvature of at least about 0.55 world units (the river banks round at 0.4 of a half edge, 0.38, the coast fillets at 0.67). */
const MAX_TURN = 1.1;

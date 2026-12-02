import { describe, expect, it } from 'vitest';
import { buildGrid, locateQuad, vertexNeighbors, type Grid } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { BAY_L, CAR_W, GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS, SIDEWALK_W } from '../config';
import { deriveBuildings } from './buildings';
import { astar } from './graph';
import { buildRoadGraph } from './roads';
import { buildWalkGraph } from './walks';
import { smoothRoute } from './walkers';

/** Bays and sidewalk routes beside every central 4-way vertex on several grids: skewed quads must not push either onto the wrong surface (#61). */
const RADIUS = 7;

/** Is (x, y) on asphalt (road surface, not the sidewalk strip)? Straight from the ground template rules, in each road corner's bilinear frame. */
function onAsphalt(grid: Grid, occ: Occupancy, x: number, y: number): boolean {
  const P = grid.positions, q = locateQuad(grid, x, y);
  if (q < 0) return false;
  for (let k = 0; k < 4; k++) {
    if (!occ.hasRoad(grid.quads[q * 4 + k]!)) continue;
    const c = [0, 1, 2, 3].map((i) => grid.quads[q * 4 + (k + i) % 4]!);
    let u = 0.25, v = 0.25;
    const f = (u: number, v: number, d: number) => (1 - u) * (1 - v) * P[c[0]! * 2 + d]! + u * (1 - v) * P[c[1]! * 2 + d]! + u * v * P[c[2]! * 2 + d]! + (1 - u) * v * P[c[3]! * 2 + d]!;
    for (let it = 0; it < 12; it++) {
      const ex = x - f(u, v, 0), ey = y - f(u, v, 1), h = 1e-4;
      const ax = (f(u + h, v, 0) - f(u, v, 0)) / h, bx = (f(u, v + h, 0) - f(u, v, 0)) / h, ay = (f(u + h, v, 1) - f(u, v, 1)) / h, by = (f(u, v + h, 1) - f(u, v, 1)) / h;
      const det = ax * by - bx * ay;
      u += (ex * by - ey * bx) / det;
      v += (ey * ax - ex * ay) / det;
    }
    if (u < 0 || u > 0.5 || v < 0 || v > 0.5) continue;
    const a = !occ.hasRoad(c[1]!), b = !occ.hasRoad(c[3]!), s = 0.5 - SIDEWALK_W;
    if (a && b ? Math.hypot(u, v) < s : a ? u < s : b ? v < s : !(!occ.hasRoad(c[2]!) && u > s && v > s)) return true;
  }
  return false;
}

describe.each([GRID_SEED, GRID_SEED + 1, GRID_SEED + 2])('skewed quads, seed %i', (seed) => {
  const grid = buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
  const nbrs = vertexNeighbors(grid), P = grid.positions;
  const centres = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => nbrs[v]!.length === 4 && grid.terrain[v] === 0 && Math.hypot(P[v * 2]!, P[v * 2 + 1]!) < RADIUS);
  /** A chain of `n` vertices leading away from `c0`, starting at `first`, always stepping outward. */
  const arm = (c0: number, first: number, n: number) => {
    const out = [first], d = (v: number) => Math.hypot(P[v * 2]! - P[c0 * 2]!, P[v * 2 + 1]! - P[c0 * 2 + 1]!);
    while (out.length < n) {
      const last = out[out.length - 1]!;
      const next = nbrs[last]!.filter((v) => grid.terrain[v] === 0 && d(v) > d(last) + 0.2 && v !== c0).sort((a, b) => d(b) - d(a))[0];
      if (next === undefined) break;
      out.push(next);
    }
    return out;
  };
  const world = (roads: number[]) => {
    const occ = new Occupancy(grid, 3);
    for (const v of roads) occ.addRoad(v);
    for (const v of new Set(roads.flatMap((r) => nbrs[r]!).filter((v) => !roads.includes(v) && grid.terrain[v] === 0))) occ.addHouse(v);
    const { buildings } = deriveBuildings(grid, occ, nbrs);
    return { occ, buildings, roads: buildRoadGraph(grid, occ, nbrs), walks: buildWalkGraph(grid, occ, nbrs, buildings) };
  };

  it('has central vertices to test', () => expect(centres.length).toBeGreaterThan(5));

  it('no bay point lies in the sidewalk strip', () => {
    let bays = 0;
    for (const c of centres) {
      const w = world([c, ...nbrs[c]!.flatMap((v) => arm(c, v, 8))]);
      for (const s of w.roads.spots) {
        if (s.garage) continue;
        bays++;
        for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
          const x = s.x + s.dx * a * BAY_L / 2 + s.nx * b * CAR_W / 2, y = s.y + s.dy * a * BAY_L / 2 + s.ny * b * CAR_W / 2;
          expect(onAsphalt(grid, w.occ, x, y), `vertex ${c}, bay ${s.key}, point ${a},${b}`).toBe(true);
        }
      }
    }
    expect(bays).toBeGreaterThan(20);
  });

  it('walkers stay off the asphalt except on crossings', () => {
    let samples = 0;
    for (const c of centres) {
      const ring = [...new Set(grid.vertexQuads[c]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!)))].filter((v) => v !== c);
      const w = world([...ring, ...arm(c, nbrs[c]![0]!, 3)]);
      const doors = w.buildings.filter((b) => w.walks.doors.has(b.id));
      for (const a of doors) for (const b of doors) {
        if (a === b) continue;
        const nodes = astar(w.walks, w.walks.doors.get(a.id)!, w.walks.doors.get(b.id)!);
        if (!nodes) continue;
        const r = smoothRoute(w.walks, nodes);
        for (let s = 0.15; s < r.cum[r.cum.length - 1]! - 0.15; s += 0.02) {
          const i = r.cum.findIndex((k) => k > s), t = (s - r.cum[i - 1]!) / (r.cum[i]! - r.cum[i - 1]!);
          if (r.cross![i - 1]) continue; // zebra crossings are on the asphalt by design
          const x = r.pts[i * 2 - 2]! + (r.pts[i * 2]! - r.pts[i * 2 - 2]!) * t, y = r.pts[i * 2 - 1]! + (r.pts[i * 2 + 1]! - r.pts[i * 2 - 1]!) * t;
          samples++;
          expect(onAsphalt(grid, w.occ, x, y), `vertex ${c}, door ${a.id} to ${b.id}, at ${x.toFixed(2)},${y.toFixed(2)}`).toBe(false);
        }
      }
    }
    expect(samples).toBeGreaterThan(2000);
  }, 120_000);
});

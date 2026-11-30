import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../grid/grid';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../config';
import { angularRing, makeRoofs } from './roofs';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, ring = angularRing(P, nbrs);

/** A straight line of n vertices from v (first step to ring[v][i0], then always the straightest continuation). */
function line(v: number, i0: number, n: number): number[] {
  const out = [v];
  let prev = v, cur = ring[v]![i0]!;
  while (out.length < n && !grid.boundary[cur]) {
    out.push(cur);
    const dx = P[cur * 2]! - P[prev * 2]!, dy = P[cur * 2 + 1]! - P[prev * 2 + 1]!;
    let best = -1, bd = -2;
    for (const w of ring[cur]!) {
      if (w === prev) continue;
      const ex = P[w * 2]! - P[cur * 2]!, ey = P[w * 2 + 1]! - P[cur * 2 + 1]!, d = (dx * ex + dy * ey) / (Math.hypot(dx, dy) * Math.hypot(ex, ey));
      if (d > bd) { bd = d; best = w; }
    }
    prev = cur; cur = best;
  }
  return out;
}
const start = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => ring[v]!.length === 4 && !grid.boundary[v]).sort((a, b) => Math.hypot(P[a * 2]!, P[a * 2 + 1]!) - Math.hypot(P[b * 2]!, P[b * 2 + 1]!))[0]!;
const floorsOf = (h: Map<number, number>) => (v: number) => h.get(v) ?? 0;

describe('roof plan', () => {
  it('only the vertices against a taller wall are decks on a wing deeper than 2; small annexes are fully deck', () => {
    const L = line(start, 0, 6);
    // Tall block then a wing of 4 lower vertices: only the first (against the wall) is a deck.
    const wing = new Map(L.map((v, i) => [v, i === 0 ? 3 : i < 5 ? 1 : 0]));
    const R = makeRoofs(ring, floorsOf(wing));
    expect([1, 2, 3, 4].map((i) => R.terrace(L[i]!))).toEqual([true, false, false, false]);
    expect(R.terrace(L[0]!)).toBe(false); // the taller vertex itself
    // A wing of 2 vertices is an annex: both are deck.
    const annex = new Map(L.map((v, i) => [v, i === 0 ? 3 : i < 3 ? 1 : 0]));
    const A = makeRoofs(ring, floorsOf(annex));
    expect([1, 2].map((i) => A.terrace(L[i]!))).toEqual([true, true]);
  });
  it('a pitched wing ends in a gable wall facing the deck, never a ridge or hip into it', () => {
    const L = line(start, 0, 6);
    const wing = new Map(L.map((v, i) => [v, i === 0 ? 3 : i < 5 ? 1 : 0]));
    const R = makeRoofs(ring, floorsOf(wing));
    expect(R.roof(L[2]!).ends).toContain(L[1]!);
  });
});

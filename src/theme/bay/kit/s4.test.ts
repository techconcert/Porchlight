import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../../../grid/grid';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../../../config';
import { hash } from '../../../grid/rng';
import { buildingTemplate, SLOT } from './build';
import { roofSurface } from './roof';
import { angularRing, makeRoofs } from '../../../town/roofs';
import { setShells } from './roof2';

setShells(false); // (these check the per-cell templates the other worlds draw)

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, ring = angularRing(P, nbrs);
const inner = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => grid.terrain[v] === 0 && ring[v]!.every((n) => grid.terrain[n] === 0));
const floorsOf = (h: Map<number, number>) => (v: number) => h.get(v) ?? 0;
/** The 6 vertices of two cells that share an edge: a 2 x 3 ladder. */
const ladders: number[][] = [];
for (let q = 0; q < grid.quadCount && ladders.length < 60; q++) {
  const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!);
  if (!vs.every((v) => inner.includes(v))) continue;
  const a = vs[0]!, b = vs[1]!, q2 = grid.vertexQuads[a]!.find((x) => x !== q && grid.vertexQuads[b]!.includes(x));
  if (q2 === undefined) continue;
  const all = new Set([...vs, ...[0, 1, 2, 3].map((k) => grid.quads[q2 * 4 + k]!)]);
  if (all.size === 6 && [...all].every((v) => inner.includes(v))) ladders.push([...all]);
}
// A random patch of houses, for the plan tests.
const patch = (() => { const d = new Map([[inner[0]!, 0]]), q = [inner[0]!]; for (let i = 0; i < q.length; i++) for (const n of ring[q[i]!]!) if (!d.has(n) && d.get(q[i]!)! < 5 && grid.terrain[n] === 0) { d.set(n, d.get(q[i]!)! + 1); q.push(n); } return q; })();
const layout = (seed: number) => { const m = new Map<number, number>(); patch.forEach((v, i) => { const h = hash(seed * 1000 + 11, i) % 100; m.set(v, h < 50 ? 0 : h < 75 ? 1 : h < 92 ? 2 : 3); }); return m; };

describe('S4 roof plan', () => {
  it('a 2 x 3 ladder of same-height houses is a wide hall for most anchors: partners are mutual, the ridge stands between the rows', () => {
    let halls = 0, total = 0;
    for (const l of ladders) {
      const h = new Map(l.map((v) => [v, 1])), R = makeRoofs(ring, floorsOf(h));
      total++;
      const kinds = l.map((v) => R.roof(v).kind);
      if (kinds.every((k) => k === 'hall')) {
        halls++;
        for (const v of l) { const w = R.roof(v).wide; expect(R.roof(w).wide).toBe(v); expect(ring[v]!.includes(w)).toBe(true); expect(R.roof(v).rise).toBeLessThan(0.7); }
      } else expect(kinds.some((k) => k === 'hall')).toBe(false); // all or none
    }
    // (Ladders that contain an irregular vertex, degree 3 or 5, stay hips; neighbouring ladders share their anchor, so the 70 percent roll repeats.)
    expect(total).toBeGreaterThan(10);
    expect(halls).toBeGreaterThan(0);
    expect(halls).toBeLessThan(total);
  });
  it('the plan is deterministic: the same layout gives the same archetypes, forms and rises, in any query order', () => {
    for (let seed = 0; seed < 20; seed++) {
      const h = layout(seed), f = floorsOf(h), A = makeRoofs(ring, f), B = makeRoofs(ring, f);
      const sig = (R: ReturnType<typeof makeRoofs>, v: number) => { const r = R.roof(v); return `${R.terrace(v)}${r.kind}${r.arch}${r.prof}${r.half}${r.wide}${r.cupola}${r.porch}${r.rise.toFixed(3)}${r.ends}`; };
      const vs = patch.filter((v) => f(v) > 0);
      const fwd = vs.map((v) => sig(A, v)), back = [...vs].reverse().map((v) => sig(B, v)).reverse();
      expect(back).toEqual(fwd);
    }
  });
  it('at least 3 distinct silhouettes in every 10 consecutive buildings of a mixed street', () => {
    const sil = new Map<string, number>();
    const sigs: string[] = [];
    // A street of lone houses with 1, 2 and 3 floors along every direction of the patch: one building per vertex, spaced so none touch.
    const all = inner.filter((v) => Math.hypot(P[v * 2]!, P[v * 2 + 1]!) < 14 * LATTICE_EDGE / 2);
    const taken = new Set<number>(), pick: number[] = [];
    for (const v of all.sort((a, b) => a - b)) if (!taken.has(v)) { pick.push(v); taken.add(v); for (const n of ring[v]!) { taken.add(n); for (const m of ring[n]!) taken.add(m); } }
    const h = new Map(pick.map((v) => [v, 1 + (hash(v, 7) % 3)])), R = makeRoofs(ring, floorsOf(h));
    for (const v of pick) { const r = R.roof(v); sigs.push(`${r.kind}${r.prof ? 'p' : ''}${r.half ? 'h' : ''}${r.cupola ? 'c' : ''}${r.rise < 0.8 ? 'low' : r.rise > 1.2 ? 'steep' : ''}${h.get(v)}`); } // a silhouette: roof form, accents, pitch class and storeys
    for (let i = 0; i + 10 <= sigs.length; i += 5) sil.set(String(i), new Set(sigs.slice(i, i + 10)).size);
    expect(pick.length).toBeGreaterThan(30);
    for (const [, n] of sil) expect(n).toBeGreaterThanOrEqual(3);
  });
  it('wide hall, lean-to and gambrel borders meet exactly: both quadrants that share a border give the same height along it', () => {
    // Two roof corners sharing the border s = 1 of k and t = 1 of k + 1, both the same wide ridge (states: both vertices roof, both far neighbours roof or empty).
    const mods = (k: number, wideS: boolean) => ({ valley: 0, shoulder: 0, tower: 0, prof: 0, half: 0, wide: wideS ? 1 << k : 0 });
    for (const [rA, rB] of [[0.5, 0.5], [0.45, 0.6]]) {
      const c = [1, 1, 0, 0] as [number, number, number, number];
      const a = roofSurface(c, 0, 0, 0, [rA!, rB!, 1, 1], { ...mods(0, true) }), b = roofSurface(c, 1, 0, 0, [rA!, rB!, 1, 1], { ...mods(1, false), wide: 1 << (4 + 1) });
      for (let u = 0; u <= 1.0001; u += 0.25) expect(a.h(1, u)).toBeCloseTo(b.h(u, 1), 9);
    }
    // Gambrel: every quadrant of a corner row uses the same fall-off, so the shared border still matches.
    const c = [1, 1, 0, 0] as [number, number, number, number];
    const pm = { valley: 0, shoulder: 0, tower: 0, prof: 0b11, half: 0, wide: 0 };
    const a = roofSurface(c, 0, 0, 0, [1, 1, 1, 1], pm), b = roofSurface(c, 1, 0, 0, [1, 1, 1, 1], pm);
    for (let u = 0; u <= 1.0001; u += 0.25) expect(a.h(1, u)).toBeCloseTo(b.h(u, 1), 9);
  });
  it('a lean-to rises towards the taller wall and meets it at about half a floor', () => {
    const c = [1, 2, 0, 0] as [number, number, number, number]; // corner 0 is a roof, its neighbour k1 a taller wall
    const S = roofSurface(c, 0, 0, 0, [0.37, 1, 1, 1]);
    expect(S.lean && S.upS).toBe(true);
    expect(S.h(1, 0)).toBeGreaterThan(S.h(0, 0) * 1.9);
    expect(S.h(1, 0)).toBeGreaterThan(0.25);
    expect(S.h(1, 0)).toBeLessThan(0.65 * 0.9);
  });
  it('a gable end gets timber framing, and a glowing window when its edge rolled one (the lean-to is gone)', () => {
    const make = (gw: number) => buildingTemplate([1, 0, 0, 0], 0, { gable: 1, gw, seed: 1, rise: [1, 1, 1, 1] });
    const count = (t: ReturnType<typeof make>, slot: number) => t.slot.filter((s) => s === slot).length;
    const none = make(0);
    for (const w of [1, 2]) expect(count(make(w), SLOT.GLASS)).toBeGreaterThan(count(none, SLOT.GLASS));
    expect(count(none, SLOT.TIMBER)).toBeGreaterThan(count(buildingTemplate([1, 0, 0, 0], 0, { gable: 0, seed: 1, rise: [1, 1, 1, 1] }), SLOT.TIMBER));
  });
});

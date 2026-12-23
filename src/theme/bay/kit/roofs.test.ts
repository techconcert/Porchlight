import { describe, expect, it } from 'vitest';
import { buildGrid, vertexNeighbors } from '../../../grid/grid';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS } from '../../../config';
import { hash } from '../../../grid/rng';
import { roofSurface } from './roof';
import { angularRing, DECK_CAP, makeRoofs } from '../../../town/roofs';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, ring = angularRing(P, nbrs);

/** A straight line of n vertices from v (first step to ring[v][i0], then always the straightest continuation). */
function line(v: number, i0: number, n: number): number[] {
  const out = [v];
  let prev = v, cur = ring[v]![i0]!;
  while (out.length < n && grid.terrain[cur] === 0) {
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
const start = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => ring[v]!.length === 4 && grid.terrain[v] === 0).sort((a, b) => Math.hypot(P[a * 2]!, P[a * 2 + 1]!) - Math.hypot(P[b * 2]!, P[b * 2 + 1]!))[0]!;
const floorsOf = (h: Map<number, number>) => (v: number) => h.get(v) ?? 0;

describe('roof plan', () => {
  it('only the vertices against a taller wall are decks on a wing deeper than 2; small annexes are fully deck', () => {
    const L = line(start, 0, 6);
    // Tall block then a wing of 4 lower vertices: only the first (against the wall) is a deck.
    const wing = new Map(L.map((v, i) => [v, i === 0 ? 3 : i < 5 ? 1 : 0]));
    const R = makeRoofs(ring, floorsOf(wing), 0);
    expect([1, 2, 3, 4].map((i) => R.terrace(L[i]!))).toEqual([true, false, false, false]);
    expect(R.terrace(L[0]!)).toBe(false); // the taller vertex itself
    // A wing of 2 vertices is an annex: both are deck.
    const annex = new Map(L.map((v, i) => [v, i === 0 ? 3 : i < 3 ? 1 : 0]));
    const A = makeRoofs(ring, floorsOf(annex), 0);
    expect([1, 2].map((i) => A.terrace(L[i]!))).toEqual([true, true]);
  });
  it('a pitched wing ends in a gable wall facing the deck, never a ridge or hip into it', () => {
    const L = line(start, 0, 6);
    const wing = new Map(L.map((v, i) => [v, i === 0 ? 3 : i < 5 ? 1 : 0]));
    const R = makeRoofs(ring, floorsOf(wing), 0);
    expect(R.roof(L[2]!).ends).toContain(L[1]!);
  });

  // Random buildings on a patch of the grid, for the deck-plan invariants.
  const patch = (() => { const d = new Map([[start, 0]]), q = [start]; for (let i = 0; i < q.length; i++) for (const n of ring[q[i]!]!) if (!d.has(n) && d.get(q[i]!)! < 4 && grid.terrain[n] === 0) { d.set(n, d.get(q[i]!)! + 1); q.push(n); } return q; })();
  const layout = (seed: number) => { const m = new Map<number, number>(); patch.forEach((v, i) => { const h = hash(seed * 1000 + 7, i) % 100; m.set(v, h < 45 ? 0 : h < 70 ? 1 : h < 90 ? 2 : 3); }); return m; };
  /** The deck invariants on a patch of a grid: a deck stands against a taller wall (a courtyard hub's roof garden aside) and has an open edge for its rail unless built in on every side. */
  const deckInvariants = (rg: number[][], pt: number[], lay: (seed: number) => Map<number, number>, label: string) => {
    for (let seed = 0; seed < 20; seed++) for (const force of [0, 1, 2] as const) {
      const h = lay(seed), f = floorsOf(h), R = makeRoofs(rg, f, force), ctx = `${label} layout ${seed} force ${force}`;
      const isDeck = (v: number) => R.terrace(v);
      const secs = (v: number, inSet: (x: number) => boolean) => { const s = [v]; for (let i = 0; i < s.length; i++) for (const n of rg[s[i]!]!) if (f(n) === f(v) && inSet(n) && !s.includes(n)) s.push(n); return s; };
      for (const v of pt) {
        if (!f(v)) continue;
        if (!isDeck(v)) {
          const P = secs(v, (x) => !isDeck(x));
          if (!P.some((x) => rg[x]!.some((n) => f(n) > f(x)))) continue; // the highest level is always pitched
          const around = new Set(P.flatMap((x) => rg[x]!.filter((n) => f(n) > 0 && isDeck(n))));
          if (P.length <= 2) expect(around.size, `${ctx} vertex ${v}`).toBeLessThan(2);
          else expect(around.size, `${ctx} vertex ${v}`).toBeLessThan(3);
        } else {
          const reg = secs(v, isDeck);
          if (reg.some((x) => R.hub(x) === 3)) continue; // a courtyard hub is a roof garden by design (#26): a flat deck in the middle of its ring, pitched arms around it
          expect(reg.some((x) => rg[x]!.some((n) => f(n) > f(x))), `${ctx} vertex ${v}: a deck against no taller wall`).toBe(true);
          const open = reg.some((x) => rg[x]!.some((n) => f(n) < f(x)));
          const walled = reg.every((x) => rg[x]!.every((n) => f(n) >= f(x))); // a courtyard: built in on every side, no edge to put a rail on
          expect(open || walled, `${ctx} vertex ${v}`).toBe(true);
        }
      }
    }
  };
  const patchOf = (rg: number[][], st: number) => { const d = new Map([[st, 0]]), q = [st]; for (let i = 0; i < q.length; i++) for (const n of rg[q[i]!]!) if (!d.has(n) && d.get(q[i]!)! < 4) { d.set(n, d.get(q[i]!)! + 1); q.push(n); } return q; };
  it('decks never alternate with short pitched runs, and every deck has an open edge (rail) unless walled in by taller vertices', () => {
    deckInvariants(ring, patch, layout, 'grid 1');
  });
  it('the same deck invariants hold on the grids of 6 seeds, on patches from several starts (every local vertex topology)', () => {
    let patches = 0;
    for (let gs = 1; gs <= 6; gs++) {
      const g = buildGrid({ radius: GRID_RADIUS, seed: gs, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }), rg = angularRing(g.positions, vertexNeighbors(g));
      const land = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => g.terrain[v] === 0 && rg[v]!.length === 4);
      land.sort((a, b) => Math.hypot(g.positions[a * 2]!, g.positions[a * 2 + 1]!) - Math.hypot(g.positions[b * 2]!, g.positions[b * 2 + 1]!));
      for (const rank of [0, 40, 120]) {
        const pt = patchOf(rg, land[rank]!).filter((v) => g.terrain[v] === 0);
        patches++;
        deckInvariants(rg, pt, (seed) => { const m = new Map<number, number>(); pt.forEach((v, i) => { const h = hash(seed * 1000 + 7, i) % 100; m.set(v, h < 45 ? 0 : h < 70 ? 1 : h < 90 ? 2 : 3); }); return m; }, `grid ${gs} start ${rank}`);
      }
    }
    expect(patches).toBe(18);
  }, 300_000);
  it('the same layout gives the same deck plan (no dependence on query order)', () => {
    for (let seed = 0; seed < 20; seed++) {
      const f = floorsOf(layout(seed)), a = makeRoofs(ring, f), b = makeRoofs(ring, f);
      const fwd = patch.map((v) => a.terrace(v)), back = [...patch].reverse().map((v) => b.terrace(v)).reverse();
      expect(fwd).toEqual(back);
    }
  });

  it('8 lone houses in a row show at least 4 distinct silhouettes; spires only on lone vertices', () => {
    const starts = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => ring[v]!.length === 4 && grid.terrain[v] === 0).slice(0, 400);
    let tried = 0;
    const sizes: number[] = [];
    for (const st of starts) {
      const L = line(st, 0, 16).filter((_, i) => i % 2 === 0);
      if (L.length < 8) continue;
      tried++;
      const R = makeRoofs(ring, floorsOf(new Map(L.map((v) => [v, 2]))));
      const sig = new Set(L.map((v, i) => {
        const r = R.roof(v), a = L[Math.max(i - 1, 0)]!, b = L[Math.min(i + 1, L.length - 1)]!;
        const dx = P[b * 2]! - P[a * 2]!, dy = P[b * 2 + 1]! - P[a * 2 + 1]!, e = r.ends[0];
        // Silhouette: roof type, shoulder, steepness, and the ridge running along or across the row.
        const dir = e === undefined ? '' : Math.abs(((P[e * 2]! - P[v * 2]!) * dx + (P[e * 2 + 1]! - P[v * 2 + 1]!) * dy) / (Math.hypot(P[e * 2]! - P[v * 2]!, P[e * 2 + 1]! - P[v * 2 + 1]!) * Math.hypot(dx, dy))) > 0.7 ? 'along' : 'across';
        return `${r.kind}${r.shoulder ? 's' : ''}${r.rise > 1.4 ? 'x' : r.rise < 0.85 ? 'l' : ''}${dir}`;
      }));
      sizes.push(sig.size);
      if (tried >= 30) break;
    }
    expect(tried).toBeGreaterThanOrEqual(20);
    // The roll is per house, so a row is at least 4 in nearly every row (at least 90 percent) and 5 on average.
    expect(sizes.filter((n) => n >= 4).length / sizes.length).toBeGreaterThanOrEqual(0.9);
    expect(sizes.reduce((a, b) => a + b, 0) / sizes.length).toBeGreaterThanOrEqual(5);
  });
  it('every roof type appears across random towns, a lone building is never flat, a cone only stands alone', () => {
    const kinds = new Set<string>();
    let shoulders = 0;
    for (let seed = 0; seed < 80; seed++) {
      const h = layout(seed), f = floorsOf(h), R = makeRoofs(ring, f);
      for (const v of patch) {
        if (!f(v)) continue;
        const r = R.roof(v);
        kinds.add(r.kind);
        if (r.shoulder) shoulders++;
        const alone = ring[v]!.every((n) => f(n) === 0);
        if (r.kind === 'cone') expect(ring[v]!.every((n) => f(n) !== f(v))).toBe(true);
        if (alone) {
          expect(r.kind === 'hip' || r.kind === 'gable' || r.kind === 'cone').toBe(true);
          // Not flat: some corner of every quad of a lone vertex drops to an eave or a gable slope.
          const st: [number, number, number, number] = [1, 0, 0, 0];
          const g = [0, 1, 16].map((gable) => { const S = roofSurface(st, 0, gable); return S.h(0, 0) - Math.min(S.h(1, 1), S.h(1, 0), S.h(0, 1)); });
          expect(Math.min(...g)).toBeGreaterThan(0.2);
        }
      }
    }
    // The wide hall adds (2 x m ladders).
    expect(kinds.has('lean')).toBe(false); // the lean-to is off (terrace rule, #8)
    expect([...kinds].filter((k) => k !== 'hall').sort()).toEqual(['cone', 'gable', 'hip', 'ridge']);
    expect(shoulders).toBeGreaterThan(0);
  });

  it('a straight row of same-height houses takes row gables with party-wall chimneys', () => {
    let found = false;
    for (let st = 0; st < grid.vertexCount && !found; st++) {
      if (ring[st]!.length !== 4 || grid.terrain[st] !== 0 ) continue;
      const L = line(st, 0, 5);
      if (L.length < 5) continue;
      const R = makeRoofs(ring, floorsOf(new Map(L.map((v) => [v, 2]))));
      if (R.roof(L[1]!).kind !== 'row') continue;
      found = true;
      expect(L.every((v, i) => (i === 0 || i === 4 ? R.roof(v).kind === 'row' : R.roof(v).valleys.length === 2) )).toBe(true);
      expect(L.reduce((n, v) => n + R.roof(v).party.length, 0)).toBeGreaterThanOrEqual(2);
    }
    expect(found).toBe(true);
  });
  it('decks cover at most 60 percent of a building beyond the strip against the wall', () => {
    for (let seed = 0; seed < 60; seed++) for (const force of [1, 2] as const) {
      const f = floorsOf(layout(seed)), R = makeRoofs(ring, f, force);
      const seen = new Set<number>();
      for (const v of patch) {
        if (!f(v) || seen.has(v)) continue;
        const comp = [v];
        for (let i = 0; i < comp.length; i++) for (const n of ring[comp[i]!]!) if (f(n) > 0 && !comp.includes(n)) comp.push(n);
        comp.forEach((x) => seen.add(x));
        const extra = comp.filter((x) => R.terrace(x) && !ring[x]!.some((n) => f(n) > f(x))).length;
        expect(extra <= Math.max(0, DECK_CAP * comp.length) + 1e-9 || extra === 0).toBe(true);
      }
    }
  });

  it('terraces stack: in a staircase of heights 3, 2, 1 both lower steps are decks and the top stays pitched', () => {
    const L = line(start, 0, 6);
    const R = makeRoofs(ring, floorsOf(new Map(L.map((v, i) => [v, i === 0 ? 3 : i === 1 ? 2 : i === 2 ? 1 : 0]))), 0);
    expect([R.terrace(L[0]!), R.terrace(L[1]!), R.terrace(L[2]!)]).toEqual([false, true, true]);
    expect(R.roof(L[0]!).kind).not.toBe('row');
  });
  it('shoulder gables: about 1 in 3, and 3 in 4 where the gable end faces a street', () => {
    let n = 0, sh = 0, nS = 0, shS = 0;
    for (let v = 0; v < grid.vertexCount; v++) {
      if (grid.terrain[v] !== 0 || ring[v]!.length !== 4) continue;
      const lone = makeRoofs(ring, (x) => (x === v ? 1 : 0), undefined, () => false).roof(v);
      const street = makeRoofs(ring, (x) => (x === v ? 1 : 0), undefined, () => true).roof(v);
      if (lone.kind === 'gable') { n++; if (lone.shoulder) sh++; }
      if (street.kind === 'gable') { nS++; if (street.shoulder) shS++; }
    }
    expect(Math.abs(sh / n - 1 / 3)).toBeLessThan(0.08);
    expect(Math.abs(shS / nS - 0.75)).toBeLessThan(0.08);
  });
});

describe('hub roofs (issue #26)', () => {
  const hubs = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => grid.terrain[v] === 0 && ring[v]!.length >= 4 && ring[v]!.every((n) => grid.terrain[n] === 0));
  const flat = (v: number) => new Map([[v, 1], ...ring[v]!.map((n) => [n, 1] as [number, number])]);
  const variants = (R: ReturnType<typeof makeRoofs>) => hubs.map((v) => R.hub(v));

  it('a hub needs every arm built at its height; anything else is not a hub', () => {
    const v = hubs[0]!;
    expect(makeRoofs(ring, floorsOf(flat(v)), 0).hub(v)).toBeGreaterThanOrEqual(0);
    const h = flat(v); h.set(ring[v]![0]!, 0);
    expect(makeRoofs(ring, floorsOf(h), 0).hub(v)).toBe(-1);
    const t = flat(v); t.set(ring[v]![0]!, 2);
    expect(makeRoofs(ring, floorsOf(t), 0).hub(v)).toBe(-1);
  });

  it('is deterministic and all five variants appear across the hubs of a map', () => {
    const all = new Map(hubs.flatMap((v) => [...flat(v)]));
    const a = variants(makeRoofs(ring, floorsOf(all), 0)), b = variants(makeRoofs(ring, floorsOf(all), 0));
    expect(a).toEqual(b);
    const seen = new Set(a.filter((x) => x >= 0));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('each variant shapes its roof: bell and lantern rise above the star, the lantern has a cupola, the courtyard is a deck, crossing gables lower the side arms', () => {
    const rises: number[][] = [[], [], [], [], []]; let cross = 0;
    for (const v of hubs) {
      const R = makeRoofs(ring, floorsOf(flat(v)), 0), k = R.hub(v);
      if (k === 0) { rises[0]!.push(R.roof(v).rise); expect(R.terrace(v)).toBe(false); }
      if (k === 1) { rises[1]!.push(R.roof(v).rise); expect(R.terrace(v)).toBe(false); }
      if (k === 2) { rises[2]!.push(R.roof(v).rise); expect(R.roof(v).cupola).toBe(true); }
      if (k === 3) expect(R.terrace(v)).toBe(true);
      if (k === 4) { const rs = ring[v]!.map((n) => R.roof(n).rise).sort((x, y) => y - x); expect(rs[1]!).toBeGreaterThan(rs[2]! * 1.2); cross++; } // two full arms, the rest low wings
    }
    const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
    expect(mean(rises[1]!)).toBeGreaterThan(mean(rises[2]!) * 1.1);
    expect(mean(rises[2]!)).toBeGreaterThan(mean(rises[0]!) * 1.15);
    expect(cross).toBeGreaterThan(0);
  });
});

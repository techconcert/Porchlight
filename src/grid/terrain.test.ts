import { describe, expect, it } from 'vitest';
import { groundField, makeTerrain, pinnedMask } from './terrain';
import { buildGrid, LAND, vertexNeighbors, type Grid } from './grid';
import { Occupancy } from './occupancy';
import { makeRng } from './rng';
import { GRID_RADIUS, LATTICE_EDGE, LEVEL_H, MAX_FLOORS, MAX_LEVEL, RELAX_ITERATIONS } from '../config';

describe('groundField', () => {
  it('is continuous on a shared edge and flat at the corners', () => {
    // Two quads sharing the edge (1,0)-(1,1) of the first = (0,0)-(0,1) of the second (corner order h0 (0,0), h1 (1,0), h2 (1,1), h3 (0,1)).
    const a = [1, 4, 2, 3], b = [4, 5, 3, 2];
    for (let t = 0; t <= 1; t += 0.1) {
      expect(groundField(a[0]!, a[1]!, a[2]!, a[3]!, 1, t)).toBeCloseTo(groundField(b[0]!, b[1]!, b[2]!, b[3]!, 0, t), 12);
    }
    // Zero normal derivative across the edge (C1) and zero gradient at corners.
    const e = 1e-5, h = [1, 4, 2, 3] as const;
    const f = (x: number, y: number) => groundField(h[0], h[1], h[2], h[3], x, y);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      const dx = x === 0 ? 1 : -1, dy = y === 0 ? 1 : -1;
      expect(Math.abs(f(x + dx * e, y) - f(x, y))).toBeLessThan(1e-9);
      expect(Math.abs(f(x, y + dy * e) - f(x, y))).toBeLessThan(1e-9);
    }
    expect(Math.abs(f(1 - e, 0.5) - f(1, 0.5))).toBeLessThan(1e-9);
    expect(f(0, 0)).toBe(1);
    expect(f(1, 1)).toBe(2);
  });
});

function mkGrid(seed: number): Grid {
  return buildGrid({ radius: GRID_RADIUS, seed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
}
function pinned(g: Grid, v: number): boolean {
  if (g.boundary[v] || g.terrain[v] !== LAND) return true;
  return g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => g.terrain[g.quads[q * 4 + k]!] !== LAND));
}
/** Interior vertices nearest the centre. */
function cluster(g: Grid, n: number): number[] {
  return Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => !pinned(g, v))
    .sort((a, b) => Math.hypot(g.positions[a * 2]!, g.positions[a * 2 + 1]!) - Math.hypot(g.positions[b * 2]!, g.positions[b * 2 + 1]!)).slice(0, n);
}
function violations(g: Grid, o: Occupancy, nb: number[][]): string[] {
  const out: string[] = [];
  const free = (v: number) => o.floors(v) === 0 && !o.hasRoad(v) && !o.hasRiver(v) && !o.hasPier(v);
  for (let v = 0; v < g.vertexCount; v++) {
    const l = o.level(v);
    if (l < 1 || l > MAX_LEVEL) out.push(`range ${v}`);
    if (l !== 1 && pinned(g, v)) out.push(`R0 ${v}`);
    for (const n of nb[v]!) {
      if (n < v) continue;
      const ok = (free(v) && free(n)) || (o.hasRiver(v) && o.hasRiver(n));
      if (!ok && Math.abs(l - o.level(n)) > 1) out.push(`R1 ${v}-${n}`);
    }
    if (o.floors(v) > 0) for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) {
      const c = g.quads[q * 4 + k]!;
      if (o.floors(c) > 0 && o.level(c) !== l) out.push(`R3 ${v}-${c}`);
    }
  }
  return out;
}

describe('terrain levels in Occupancy', () => {
  it('is flat by default: relief false, groundY 0', () => {
    const g = mkGrid(1), o = new Occupancy(g, MAX_FLOORS), v = cluster(g, 1)[0]!;
    expect(o.relief).toBe(false);
    expect(o.level(v)).toBe(1);
    expect(o.groundY(v)).toBe(0);
    expect(o.canLower(v)).toBe(false);
    expect(o.canRaise(v)).toBe(true);
  });
  it('raise and lower step one level, set relief, and respect the limits and pins', () => {
    const g = mkGrid(1), o = new Occupancy(g, MAX_FLOORS), v = cluster(g, 1)[0]!;
    expect(o.raise(v)).toBe(true);
    expect(o.level(v)).toBe(2);
    expect(o.groundY(v)).toBeCloseTo(LEVEL_H);
    expect(o.relief).toBe(true);
    expect(o.raise(v)).toBe(true); // free meadow next to free meadow: no R1 limit
    for (let i = 0; i < 10; i++) o.raise(v);
    expect(o.level(v)).toBe(MAX_LEVEL);
    for (let i = 0; i < 10; i++) o.lower(v);
    expect(o.level(v)).toBe(1);
    expect(o.relief).toBe(false);
    const edge = g.boundary.findIndex((b) => b === 1);
    expect(o.raise(edge)).toBe(false);
    const wet = Array.from({ length: g.vertexCount }, (_, i) => i).find((i) => g.terrain[i] !== LAND && !g.boundary[i])!;
    expect(o.raise(wet)).toBe(false);
    const coastal = Array.from({ length: g.vertexCount }, (_, i) => i).find((i) => g.terrain[i] === LAND && !g.boundary[i] && pinned(g, i))!;
    expect(o.raise(coastal)).toBe(false);
  });
  it('initial levels apply, with pinned vertices forced to 1', () => {
    const g = mkGrid(1), v = cluster(g, 1)[0]!, edge = g.boundary.findIndex((b) => b === 1);
    const lv = new Uint8Array(g.vertexCount).fill(1);
    lv[v] = 3; lv[edge] = 4;
    const o = new Occupancy(g, MAX_FLOORS, lv);
    expect(o.level(v)).toBe(3);
    expect(o.level(edge)).toBe(1);
    expect(o.relief).toBe(true);
  });
  it('a road must stay within one level of its neighbours (R1), houses of one quad on one level (R3)', () => {
    const g = mkGrid(1), o = new Occupancy(g, MAX_FLOORS), nb = vertexNeighbors(g), v = cluster(g, 1)[0]!, n = nb[v]![0]!;
    expect(o.addRoad(v)).toBe(true);
    expect(o.raise(n)).toBe(true); // free next to road, 1 -> 2
    expect(o.raise(n)).toBe(false); // 3 vs road at 1
    expect(o.canRaise(n)).toBe(false);
    // R3: a house at v and one diagonal in a shared quad.
    const o2 = new Occupancy(g, MAX_FLOORS), q = g.vertexQuads[v]![0]!, k = g.quads.slice(q * 4, q * 4 + 4).indexOf(v), d = g.quads[q * 4 + (k + 2) % 4]!;
    expect(o2.addHouse(v)).toBe(true);
    expect(o2.raise(d)).toBe(true);
    expect(o2.canAdd(d, 'house')).toBe(false);
    expect(o2.addHouse(d)).toBe(false);
    expect(o2.addRoad(d)).toBe(true); // a road one level above its free neighbours is fine
  });
  it('raise and lower on a house lift its whole connected block atomically', () => {
    const g = mkGrid(1), o = new Occupancy(g, MAX_FLOORS), nb = vertexNeighbors(g), v = cluster(g, 1)[0]!, a = nb[v]![0]!, b = nb[a]!.find((x) => x !== v && !nb[v]!.includes(x))!;
    for (const x of [v, a, b]) expect(o.addHouse(x)).toBe(true);
    expect(o.raise(b)).toBe(true);
    expect([v, a, b].map((x) => o.level(x))).toEqual([2, 2, 2]);
    expect(o.lower(v)).toBe(true);
    expect([v, a, b].map((x) => o.level(x))).toEqual([1, 1, 1]);
    expect(o.relief).toBe(false);
  });
  it('a block refuses to move when any vertex is pinned or a neighbour would break R1', () => {
    const g = mkGrid(1), o = new Occupancy(g, MAX_FLOORS), nb = vertexNeighbors(g), v = cluster(g, 1)[0]!, a = nb[v]![0]!, r = nb[v]!.find((x) => x !== a)!;
    expect(o.addHouse(v)).toBe(true);
    expect(o.addHouse(a)).toBe(true);
    expect(o.addRoad(r)).toBe(true);
    expect(o.raise(v)).toBe(true); // road at 1, block at 2: ok
    expect(o.raise(v)).toBe(false); // 3 vs road at 1
    expect([o.level(v), o.level(a)]).toEqual([2, 2]);
    // Pinned member: a house block touching the coast.
    const o2 = new Occupancy(g, MAX_FLOORS), shore = Array.from({ length: g.vertexCount }, (_, i) => i).find((i) => g.terrain[i] === LAND && !g.boundary[i] && pinned(g, i) && o2.addHouse(i))!;
    if (shore !== undefined) expect(o2.raise(shore)).toBe(false);
  });
  it('fuzz: random operations never violate R0, R1, R3 (4 seeds)', () => {
    for (const seed of [1, 2, 3, 4]) {
      const g = mkGrid(seed), o = new Occupancy(g, MAX_FLOORS), nb = vertexNeighbors(g), rng = makeRng(seed * 7919), vs = cluster(g, 70);
      let raised = 0;
      for (let i = 0; i < 1500; i++) {
        const v = vs[Math.floor(rng() * vs.length)]!, r = rng();
        const before = o.level(v);
        if (r < 0.3) { const can = o.canRaise(v); expect(o.raise(v)).toBe(can); if (can) raised++; }
        else if (r < 0.5) { const can = o.canLower(v); expect(o.lower(v)).toBe(can); }
        else if (r < 0.62) o.addHouse(v);
        else if (r < 0.74) o.addRoad(v);
        else if (r < 0.8) o.addRiver(v);
        else if (r < 0.9) o.removeTop(v);
        else o.removeAt(v, 0);
        void before;
        if (i % 5 === 0 || i === 1499) expect(violations(g, o, nb), `seed ${seed} op ${i}`).toEqual([]);
      }
      expect(raised).toBeGreaterThan(20);
    }
  });
});

describe('makeTerrain', () => {
  const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
  const maps = SEEDS.map((seed) => { const g = mkGrid(seed), t0 = performance.now(), lv = makeTerrain(g, seed), ms = performance.now() - t0; return { seed, g, lv, ms, nb: vertexNeighbors(g) }; });
  const landPairs = (m: (typeof maps)[number]) => {
    const out: [number, number][] = [];
    for (let v = 0; v < m.g.vertexCount; v++) if (m.g.terrain[v] === LAND) for (const n of m.nb[v]!) if (n > v && m.g.terrain[n] === LAND) out.push([v, n]);
    return out;
  };
  it('every land vertex has a non-increasing neighbour chain to the coast; pins are level 1; levels in range', () => {
    for (const m of maps) {
      const pin = pinnedMask(m.g);
      for (let v = 0; v < m.g.vertexCount; v++) {
        expect(m.lv[v]).toBeGreaterThanOrEqual(1);
        expect(m.lv[v]).toBeLessThanOrEqual(MAX_LEVEL);
        if (pin[v]) expect(m.lv[v]).toBe(1);
      }
      // Exact chain property: flood from level-1 pins upward; every land vertex must be reached via a neighbour with level <= its own.
      const seen = new Uint8Array(m.g.vertexCount), stack: number[] = [];
      for (let v = 0; v < m.g.vertexCount; v++) if (pin[v]) { seen[v] = 1; stack.push(v); }
      while (stack.length) { const u = stack.pop()!; for (const w of m.nb[u]!) if (!seen[w] && m.g.terrain[w] === LAND && m.lv[w]! >= m.lv[u]!) { seen[w] = 1; stack.push(w); } }
      for (let v = 0; v < m.g.vertexCount; v++) if (m.g.terrain[v] === LAND) expect(seen[v], `seed ${m.seed} v ${v}`).toBe(1);
    }
  });
  it('matches Occupancy pins and is valid constructor input (levels unchanged)', () => {
    for (const m of maps) {
      const o = new Occupancy(m.g, MAX_FLOORS, m.lv);
      for (let v = 0; v < m.g.vertexCount; v++) expect(o.level(v)).toBe(m.lv[v]);
      expect(violations(m.g, o, m.nb)).toEqual([]);
      expect(o.relief).toBe(true);
    }
  });
  it('is buildable and varied: >= 90% of adjacent land pairs differ by 0 or 1, all levels used, drops >= 3, deterministic', () => {
    let allLevels = 0, drops = 0;
    const log: string[] = [];
    for (const m of maps) {
      const pairs = landPairs(m), gentle = pairs.filter(([a, b]) => Math.abs(m.lv[a]! - m.lv[b]!) <= 1).length / pairs.length;
      expect(gentle, `seed ${m.seed}`).toBeGreaterThanOrEqual(0.9);
      const used = new Set(m.lv); if (Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).every((l) => used.has(l))) allLevels++;
      if (pairs.some(([a, b]) => Math.abs(m.lv[a]! - m.lv[b]!) >= 3)) drops++;
      log.push(`${m.seed}:${(gentle * 100).toFixed(1)}%/${m.ms.toFixed(1)}ms`);
      expect(Array.from(makeTerrain(m.g, m.seed))).toEqual(Array.from(m.lv));
    }
    console.log(`terrain: all levels ${allLevels}/20, drop>=3 ${drops}/20, max ms ${Math.max(...maps.map((m) => m.ms)).toFixed(1)}; ${log.join(' ')}`);
    expect(allLevels).toBeGreaterThanOrEqual(14);
    expect(drops).toBeGreaterThanOrEqual(12);
  });
});

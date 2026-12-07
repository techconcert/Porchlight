import { describe, expect, it } from 'vitest';
import { LAND, buildGrid, vertexNeighbors } from '../grid/grid';
import { Occupancy } from '../grid/occupancy';
import { GRID_RADIUS, GRID_SEED, LATTICE_EDGE, RELAX_ITERATIONS, QUAD } from '../config';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { deriveBuildings } from './buildings';
import { NEIGHBOUR_R, SIGN_SIDE, STAND_SIDE, assignTrades, placeTrades, tradeFacts, tradeOf } from './trades';

const grid = buildGrid({ radius: GRID_RADIUS, seed: GRID_SEED, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS });
const nbrs = vertexNeighbors(grid), P = grid.positions, S = LATTICE_EDGE / 2;
const near = (x: number, y: number) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.terrain[v] !== LAND) continue; const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };
const path = (from: number, to: number) => { const prev = new Map<number, number>([[from, -1]]), q = [from]; while (q.length) { const v = q.shift()!; if (v === to) break; for (const n of nbrs[v]!) if (!prev.has(n) && grid.terrain[n] === LAND) { prev.set(n, v); q.push(n); } } const out: number[] = []; for (let v = to; v !== -1; v = prev.get(v)!) out.push(v); return out; };
const trades = theme().trades.trades, idx = (id: string) => trades.findIndex((t) => t.id === id);

/** The dense test town of the street decor: a street grid with a house or shop on every other vertex beside it (a third of them shops). */
function town() {
  const occ = new Occupancy(grid, 3), road = new Set<number>();
  const pts: number[] = []; for (const y of [-8, 0, 8]) for (const x of [-8, 0, 8]) pts.push(near(x * S, y * S));
  for (let i = 0; i < 9; i++) { if (i % 3 < 2) path(pts[i]!, pts[i + 1]!).forEach((v) => road.add(v)); if (i < 6) path(pts[i]!, pts[i + 3]!).forEach((v) => road.add(v)); }
  for (const v of road) occ.addRoad(v);
  let i = 0;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (road.has(v) || grid.terrain[v] !== LAND || grid.boundary[v] || !nbrs[v]!.some((n) => road.has(n))) continue;
    if (v % 9 === 4) continue;
    i++;
    for (let f = 0; f < 1 + (v % 3); f++) occ.addHouse(v, f === 0 && i % 3 === 0);
  }
  return { occ, ...deriveBuildings(grid, occ, nbrs) };
}
const t0 = town();
const shopsOf = (list = t0.buildings) => list.filter((b) => b.kind === 'workplace');

describe('shop trades (#70)', () => {
  it('every shop gets a valid trade, homes get none; tradeOf reads it', () => {
    assignTrades(grid, t0.occ, nbrs, t0.buildings, 3);
    expect(shopsOf().length).toBeGreaterThan(8);
    for (const b of t0.buildings) {
      if (b.kind === 'workplace') { expect(b.trade).toBeGreaterThanOrEqual(0); expect(b.trade).toBeLessThan(trades.length); expect(tradeOf(b)).toBe(trades[b.trade!]); } else { expect(b.trade).toBeUndefined(); expect(tradeOf(b)).toBeNull(); }
    }
  });

  it('a sign the player picked wins, and changes nothing without one (#74)', () => {
    const run = (chosen?: Map<number, number>) => { const bs = deriveBuildings(grid, t0.occ, nbrs).buildings; assignTrades(grid, t0.occ, nbrs, bs, 3, chosen); return shopsOf(bs); };
    const plain = run(), first = plain[0]!, want = (first.trade! + 1) % trades.length;
    expect(run(new Map()).map((b) => b.trade)).toEqual(plain.map((b) => b.trade));
    expect(run(new Map([[first.vertices[0]!, want]])).find((b) => b.id === first.id)!.trade).toBe(want);
    expect(run(new Map([[first.vertices[0]!, 99]])).map((b) => b.trade)).toEqual(plain.map((b) => b.trade));
  });

  it('is deterministic, and depends on the seed', () => {
    const run = (seed: number) => { const bs = deriveBuildings(grid, t0.occ, nbrs).buildings; assignTrades(grid, t0.occ, nbrs, bs, seed); return shopsOf(bs).map((b) => b.trade).join(); };
    expect(run(3)).toBe(run(3));
    expect(run(3)).not.toBe(run(4));
  });

  it('a shop near water leans to the fishmonger, an inland one never is; a busy corner leans to the cafe', () => {
    const fish = idx('fishmonger'), cafe = idx('cafe');
    // One shop on the coast (a land vertex with sea beside it) and one in the middle of the island, far apart.
    const occ = new Occupancy(grid, 3);
    let coast = -1;
    const wet2 = (v: number) => nbrs[v]!.some((n) => grid.terrain[n] !== LAND || nbrs[n]!.some((m) => grid.terrain[m] !== LAND));
    for (let v = 0; v < grid.vertexCount && coast < 0; v++) if (grid.terrain[v] === LAND && wet2(v) && new Occupancy(grid, 3).addHouse(v, true)) coast = v;
    expect(coast).toBeGreaterThanOrEqual(0);
    const inland = near(0, 0);
    // A junction: three roads meeting at a vertex of four or more neighbours, with a shop on the fourth.
    const mid = [...Array(grid.vertexCount).keys()].filter((v) => grid.terrain[v] === LAND && nbrs[v]!.length >= 4 && nbrs[v]!.every((n) => grid.terrain[n] === LAND && !wet2(n)) && Math.hypot(P[v * 2]! - 3 * S, P[v * 2 + 1]!) < 2 * S)[0]!;
    const arms = nbrs[mid]!.slice(0, 3), side = nbrs[mid]![3]!;
    occ.addHouse(coast, true); occ.addHouse(inland, true);
    for (const v of [mid, ...arms]) occ.addRoad(v);
    expect(occ.addHouse(side, true)).toBe(true);
    const bs = deriveBuildings(grid, occ, nbrs).buildings, shops = shopsOf(bs);
    const bc = shops.find((b) => b.vertices.includes(coast))!, bi = shops.find((b) => b.vertices.includes(inland))!, bj = shops.find((b) => b.vertices.includes(side))!;
    expect(tradeFacts(grid, occ, nbrs, bc).water).toBe(1);
    expect(tradeFacts(grid, occ, nbrs, bi).water).toBe(0);
    expect(tradeFacts(grid, occ, nbrs, bj).corner).toBe(1);
    let coastFish = 0, inlandFish = 0, cornerCafe = 0, inlandCafe = 0;
    const N = 300;
    for (let seed = 0; seed < N; seed++) {
      assignTrades(grid, occ, nbrs, bs, seed);
      coastFish += +(bc.trade === fish); inlandFish += +(bi.trade === fish); cornerCafe += +(bj.trade === cafe); inlandCafe += +(bi.trade === cafe);
    }
    expect(coastFish / N).toBeGreaterThan(0.45); // a light bias, not a rule
    expect(coastFish / N).toBeLessThan(0.9);
    expect(inlandFish / N).toBeLessThan(0.03);
    expect(cornerCafe / N).toBeGreaterThan(1.6 * (inlandCafe / N));
  });

  it('neighbouring shops differ where the theme has enough trades', () => {
    let pairs = 0, same = 0, total = 0;
    for (let seed = 0; seed < 10; seed++) {
      const bs = deriveBuildings(grid, t0.occ, nbrs).buildings;
      assignTrades(grid, t0.occ, nbrs, bs, seed);
      const shops = shopsOf(bs);
      shops.forEach((a, i) => { for (const b of shops.slice(i + 1)) if (a.vertices.some((u) => b.vertices.some((w) => Math.hypot(P[u * 2]! - P[w * 2]!, P[u * 2 + 1]! - P[w * 2 + 1]!) < NEIGHBOUR_R))) { pairs++; same += +(a.trade === b.trade); } });
      total += shops.length;
    }
    expect(pairs).toBeGreaterThan(20);
    expect(same / pairs).toBeLessThan(0.08); // (random picks would repeat in about 1 pair in 6)
    expect(total).toBeGreaterThan(80);
  });

  it('an edit only changes the trades of the shops near it', () => {
    const t = town(), before = new Map<number, number | undefined>();
    assignTrades(grid, t.occ, nbrs, t.buildings, 9);
    for (const b of shopsOf(t.buildings)) before.set(b.id, b.trade);
    const victim = shopsOf(t.buildings).find((b) => Math.hypot(P[b.vertices[0]! * 2]!, P[b.vertices[0]! * 2 + 1]!) < 3 * S)!, v0 = victim.vertices[0]!;
    while (t.occ.removeTop(v0));
    const bs = deriveBuildings(grid, t.occ, nbrs).buildings;
    assignTrades(grid, t.occ, nbrs, bs, 9);
    for (const b of shopsOf(bs)) {
      const far = b.vertices.every((u) => Math.hypot(P[u * 2]! - P[v0 * 2]!, P[u * 2 + 1]! - P[v0 * 2 + 1]!) > 4 * NEIGHBOUR_R);
      if (far && b.id < victim.id) expect(b.trade).toBe(before.get(b.id)); // (later ids take their neighbours' trades into account: only the ones below the edit are untouched)
    }
  });
});

describe('trade signs and stands (#70)', () => {
  const t = town(), bs = t.buildings;
  assignTrades(grid, t.occ, nbrs, bs, 3);
  const out = placeTrades(grid, t.occ, bs, 3);

  it('places a sign and a stand for most shops, next to their doors, facing the street', () => {
    const signs = out.filter((p) => p.kind === 'sign'), stands = out.filter((p) => p.kind === 'stand');
    expect(signs.length).toBe(stands.length);
    const withDoor = shopsOf(bs).filter((b) => b.id < grid.vertexCount && b.door && !b.door.level);
    expect(signs.length).toBeGreaterThanOrEqual(0.8 * withDoor.length); // (every ground shop with a street door, bar a few on a hillside or beside a stoop)
    const kinds = new Set(out.map((p) => p.trade)); expect(kinds.size).toBeGreaterThan(2);
    for (const p of out) {
      const shop = shopsOf(bs).find((b) => b.door && Math.hypot(b.door.x - p.x, b.door.y - p.y) < 0.6)!;
      expect(shop).toBeDefined();
      expect(shop.trade).toBe(p.trade);
      const d = Math.hypot(shop.door!.x - p.x, shop.door!.y - p.y);
      expect(d).toBeGreaterThan((p.kind === 'sign' ? SIGN_SIDE : STAND_SIDE) - 0.08); expect(d).toBeLessThan((p.kind === 'sign' ? SIGN_SIDE : STAND_SIDE) + 0.08);
      // Out into the street: from the shop's wall vertex towards the road vertex across the door wall, and the door's road vertex is a land road.
      const dv = shop.door!;
      expect(t.occ.solid(dv.v, 0)).toBe(true);
      expect(t.occ.isLandRoad(dv.n)).toBe(true);
      expect((P[dv.n * 2]! - P[dv.v * 2]!) * p.nx + (P[dv.n * 2 + 1]! - P[dv.v * 2 + 1]!) * p.ny).toBeGreaterThan(0);
    }
  });

  it('no trade props for homes, upper-floor shops, or a shop without a trade', () => {
    const none = bs.map((b) => ({ ...b, trade: undefined }));
    expect(placeTrades(grid, t.occ, none, 3)).toEqual([]);
    expect(placeTrades(grid, new Occupancy(grid, 3), [], 3)).toEqual([]);
  });

  it('is deterministic', () => { expect(JSON.stringify(placeTrades(grid, t.occ, bs, 3))).toBe(JSON.stringify(out)); });
});

describe('default trade kit', () => {
  const kit = theme().trades, finite = (b: Builder) => b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite) && b.colr.every(Number.isFinite);
  const zs = (b: Builder) => b.pos.filter((_, i) => i % 3 === 2), ys = (b: Builder) => b.pos.filter((_, i) => i % 3 === 1);
  it('has the six trades with distinct awning colours and ids', () => {
    expect(kit.trades.map((x) => x.id)).toEqual(['bakery', 'cafe', 'grocer', 'florist', 'bookshop', 'fishmonger']);
    expect(new Set(kit.trades.map((x) => x.awning)).size).toBe(kit.trades.length);
  });
  kit.trades.forEach((tr, ti) => {
    it(`${tr.id}: the sign and every stand are finite, within their triangle budgets, inside the wall frame and standing on the sidewalk`, () => {
      for (const lod of [0, 1]) {
        const s = new Builder(); kit.sign(s, ti, lod);
        expect(finite(s)).toBe(true); expect(s.triangles).toBeLessThanOrEqual([1500, 700][lod]!); expect(s.triangles).toBeGreaterThan(30);
        expect(Math.max(...zs(s))).toBeLessThan(0.14); expect(Math.min(...zs(s))).toBeGreaterThan(-0.01);
        expect(Math.min(...ys(s))).toBeGreaterThan(0.25); expect(Math.max(...ys(s))).toBeLessThan(0.55); // (above the heads, under the awning's top)
        for (let v = 0; v < kit.standVariants; v++) {
          const b = new Builder(); kit.stand(b, ti, v, lod);
          expect(finite(b)).toBe(true); expect(b.triangles).toBeLessThanOrEqual([1300, 520][lod]!); expect(b.triangles).toBeGreaterThan(30);
          expect(Math.max(...zs(b))).toBeLessThan(0.1); expect(Math.min(...zs(b))).toBeGreaterThan(-0.06);
          expect(Math.min(...ys(b))).toBeGreaterThan(-0.02); expect(Math.max(...ys(b))).toBeLessThan(0.3);
          expect(Math.max(...b.pos.filter((_, i) => i % 3 === 0).map(Math.abs))).toBeLessThan(0.16);
        }
      }
    });
  });
  it('QUAD is the scale the offsets assume', () => { expect(SIGN_SIDE).toBeLessThan(QUAD / 4); });
});

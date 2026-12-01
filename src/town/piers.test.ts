import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../world';
import { DEEP, LAND, SHALLOW, type Grid } from '../grid/grid';
import { PIER, SEA } from '../grid/occupancy';
import { FLOOR_HEIGHT, SEA_Y, STILT_DEPTH } from '../config';
import { DECK_Z, pierTemplate, type PierOpts } from '../modules/pier';
import { groundTemplate } from '../modules/build';
import { SLOT } from '../modules/kit';
import { components } from './graph';
import { astar } from './graph';
import { generateTown } from './generate';

const FH = FLOOR_HEIGHT;
const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const all = (g: Grid) => Array.from({ length: g.vertexCount }, (_, v) => v);

describe('piers (#36): placement rules', () => {
  it('a pier goes on the shallows and on the land edge, never in deep water, inland, or on a built vertex; demolish removes it', () => {
    const w = createWorld(new Scene(), 1, 10), { grid: g, occ } = w;
    let shallow = 0, edge = 0, inland = 0;
    for (const v of all(g)) {
      const t = g.terrain[v]!;
      if (t === DEEP) expect(occ.canAdd(v, 'pier')).toBe(false);
      else if (t === SHALLOW && occ.shallow(v)) { shallow++; expect(occ.canAdd(v, 'pier')).toBe(true); }
      else if (t === LAND && occ.buildable(v)) {
        const coastal = g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => g.terrain[g.quads[q * 4 + k]!] !== LAND));
        expect(occ.canAdd(v, 'pier'), `land ${v}`).toBe(coastal);
        coastal ? edge++ : inland++;
      }
    }
    expect(shallow).toBeGreaterThan(40); expect(edge).toBeGreaterThan(10); expect(inland).toBeGreaterThan(100);
    const s = all(g).find((v) => occ.shallow(v))!;
    expect(occ.addPier(s)).toBe(true);
    expect(occ.ground(s)).toBe(PIER);
    expect(occ.hasPier(s)).toBe(true);
    expect(occ.addPier(s)).toBe(false);
    expect(occ.addHouse(s)).toBe(false); expect(occ.canAdd(s, 'house')).toBe(false);
    expect(occ.addRoad(s)).toBe(false); expect(occ.addRiver(s)).toBe(false);
    expect(occ.removeAt(s, 0)).toBe(true);
    expect(occ.ground(s)).toBe(SEA);
    // A pier on a land edge vertex, and a road or house there is refused while it stands.
    const l = all(g).find((v) => occ.buildable(v) && g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => g.terrain[g.quads[q * 4 + k]!] !== LAND)))!;
    expect(occ.addPier(l)).toBe(true);
    expect(occ.addRoad(l)).toBe(false); expect(occ.addHouse(l)).toBe(false);
    occ.removeTop(l);
    expect(occ.addHouse(l)).toBe(true);
    expect(occ.addPier(l)).toBe(false); // not under a house
    w.dispose();
  });

  it('Generate places no piers', () => {
    const w = createWorld(new Scene(), 2, 10), { grid: g, occ } = w;
    generateTown(g, occ, g.vertexQuads.map((_, v) => nbrsOf(g, v)), 5);
    expect(all(g).filter((v) => occ.hasPier(v)).length).toBe(0);
    w.dispose();
  }, 60000);
});

/** Cell patterns of every variant: corner states and the deck edges (bit i = edge i to i + 1). */
const VARIANTS: [string, [number, number, number, number], number][] = [
  ['end', [7, 5, 5, 5], 0], ['lone corner pair', [7, 7, 5, 5], 1], ['straight', [7, 7, 5, 5], 1], ['bend', [7, 7, 7, 5], 3], ['T', [7, 7, 7, 7], 7], ['cross', [7, 7, 7, 7], 15], ['shore joint', [7, 2, 5, 5], 1], ['shore joint bend', [7, 7, 2, 5], 3], ['land pier', [7, 0, 0, 0], 0],
];
const opts = (edges: number, ends = 0, endVar = 0): PierOpts => ({ edges, ends, endVar, seed: 3 });

describe('pier deck geometry (#36)', () => {
  it('every variant is finite, its deck top is the sidewalk top, and the deck is closed (every edge shared by two faces, except along the quadrant seams)', () => {
    for (const [name, st, edges] of VARIANTS) for (const ends of [0, 1]) {
      const t = pierTemplate(st, opts(edges, ends, ends)), pos = t.pos;
      expect(t.slot.length, name).toBeGreaterThan(20);
      expect(Array.from(pos).every(Number.isFinite), name).toBe(true);
      let top = -Infinity;
      for (let i = 0; i < t.slot.length; i++) if (t.slot[i] === SLOT.PLANK) top = Math.max(top, pos[i * 9 + 2]!, pos[i * 9 + 5]!, pos[i * 9 + 8]!);
      expect(top, name).toBeCloseTo(DECK_Z, 6);
      // Closedness at the underside level (z = 0): the bottom faces and the skirt meet along every outline.
      const q = (x: number) => Math.round(x * 1e5), key = (a: number, b: number) => { const ka = `${q(pos[a]!)},${q(pos[a + 1]!)}`, kb = `${q(pos[b]!)},${q(pos[b + 1]!)}`; return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; };
      const count = new Map<string, { n: number; a: number; b: number }>();
      for (let i = 0; i < t.slot.length; i++) for (let j = 0; j < 3; j++) {
        const a = i * 9 + j * 3, b = i * 9 + ((j + 1) % 3) * 3;
        if (Math.abs(pos[a + 2]!) > 1e-6 || Math.abs(pos[b + 2]!) > 1e-6) continue;
        const k = key(a, b), e = count.get(k);
        if (e) e.n++; else count.set(k, { n: 1, a, b });
      }
      const onSeam = (x0: number, y0: number, x1: number, y1: number) => [0, 0.5, 1].some((c) => (Math.abs(x0 - c) < 1e-6 && Math.abs(x1 - c) < 1e-6) || (Math.abs(y0 - c) < 1e-6 && Math.abs(y1 - c) < 1e-6));
      for (const [k, e] of count) if (e.n !== 2) expect(onSeam(pos[e.a]!, pos[e.a + 1]!, pos[e.b]!, pos[e.b + 1]!), `${name}: open edge ${k} x${e.n}`).toBe(true);
      expect(count.size, name).toBeGreaterThanOrEqual(5);
    }
  });

  it('posts run from the seabed depth to the rail, one per rail run, and an end carries its detail', () => {
    const t = pierTemplate([7, 7, 5, 5], opts(1));
    expect(t.posts!.length).toBeGreaterThan(0);
    for (const p of t.posts!) { expect(p.z * FH).toBeCloseTo(-STILT_DEPTH, 6); expect(p.top! * FH).toBeGreaterThan(DECK_Z + 0.1); }
    const plain = pierTemplate([7, 5, 5, 5], opts(0)), lantern = pierTemplate([7, 5, 5, 5], opts(0, 1, 1)), bollard = pierTemplate([7, 5, 5, 5], opts(0, 1, 0));
    expect(lantern.slot.length).toBeGreaterThan(plain.slot.length);
    expect(bollard.slot.length).toBeGreaterThan(plain.slot.length);
    expect(Array.from(lantern.slot).includes(SLOT.LAMP)).toBe(true);
  });

  it('the sidewalk of a road beside a pier is as high as the deck (flush at the shore joint)', () => {
    const t = groundTemplate([2, 7, 5, 5], 0, 0, opts(1));
    let sw = -Infinity;
    for (let i = 0; i < t.slot.length; i++) if (t.slot[i] === SLOT.SIDEWALK) sw = Math.max(sw, t.pos[i * 9 + 2]!, t.pos[i * 9 + 5]!, t.pos[i * 9 + 8]!);
    expect(sw).toBeCloseTo(DECK_Z, 6);
  });
});

/** A land road vertex R with a shallow neighbour P (a pier), a shallow neighbour S of P (a stilt house), and a land neighbour X of R for a shop. */
function scene(seed: number) {
  const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
  for (const R of all(g)) {
    if (!occ.buildable(R)) continue;
    for (const P of nbrsOf(g, R)) {
      if (!occ.shallow(P)) continue;
      for (const S of nbrsOf(g, P)) {
        if (S === R || !occ.shallow(S) || nbrsOf(g, S).includes(R) || nbrsOf(g, S).some((n) => g.boundary[n])) continue;
        const X = nbrsOf(g, R).find((n) => n !== P && occ.buildable(n) && !nbrsOf(g, n).includes(P));
        if (X !== undefined) return { w, R, P, S, X };
      }
    }
  }
  throw new Error('no site');
}

describe('piers in the world (#36)', () => {
  it('pier nodes are in the walk graph only (never the road graph), joined to the sidewalk at the shore; a stilt house at the pier gets a door that reaches a shop', () => {
    const { w, R, P, S, X } = scene(1), { grid: g, occ, town, data } = w;
    occ.addRoad(R); occ.addPier(P); occ.addHouse(S); occ.addHouse(S); occ.addHouse(X, true);
    town.rebuildAll(); data.update();
    // Road graph: every node is a road vertex, none a pier; an A* between road nodes stays on road vertices.
    const roads = data.roads;
    expect(roads.vertex.every((v) => occ.hasRoad(v) && !occ.hasPier(v))).toBe(true);
    const walks = data.walks;
    const gp = g.positions, atPier = walks.x.findIndex((x, i) => Math.hypot(x - gp[P * 2]!, walks.y[i]! - gp[P * 2 + 1]!) < 1e-6);
    expect(atPier).toBeGreaterThanOrEqual(0);
    expect(atPier).toBeLessThan(walks.sidewalk); // pier nodes are in the sidewalk range
    // The stilt house has a door at level 1 facing the pier, and it is in the same walking component as the shop.
    const home = town.buildings.find((b) => b.vertices.includes(S))!, shop = town.buildings.find((b) => b.vertices.includes(X))!;
    expect(home.door).not.toBeNull();
    expect(home.door!.level).toBe(1);
    expect(home.door!.n).toBe(P);
    expect(shop.door).not.toBeNull();
    const comp = components(walks), a = walks.doors.get(home.id)!, b = walks.doors.get(shop.id)!;
    expect(a).toBeDefined(); expect(b).toBeDefined();
    expect(comp[a]).toBe(comp[b]);
    // Without the pier the stilt house has no door.
    occ.removeTop(P);
    town.rebuildAll(); data.update();
    expect(town.buildings.find((x) => x.vertices.includes(S))!.door).toBeNull();
    void astar; void SEA_Y;
    w.dispose();
  }, 120000);

  it('a road-graph A* never returns a pier node, even with a pier beside the road', () => {
    const { w, R, P, X } = scene(2), { occ, town, data } = w;
    occ.addRoad(R); occ.addRoad(X); occ.addPier(P);
    town.rebuildAll(); data.update();
    const roads = data.roads;
    expect(roads.x.length).toBeGreaterThan(0);
    for (let a = 0; a < roads.x.length; a++) for (let b = 0; b < roads.x.length; b++) {
      const path = astar(roads, a, b);
      if (path) for (const n of path) expect(occ.hasPier(roads.vertex[n]!)).toBe(false);
    }
    w.dispose();
  }, 60000);

  it('every pier post foot is at or below the seabed under it and below the sea, for a long pier over three seeds', () => {
    let posts = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
      // A pier out from the coast: walk seaward over shallow vertices from a coastal land vertex.
      const start = all(g).find((v) => occ.buildable(v) && nbrsOf(g, v).some((n) => occ.shallow(n)))!;
      occ.addPier(start);
      let v = start;
      for (let i = 0; i < 6; i++) {
        const next = nbrsOf(g, v).filter((n) => occ.shallow(n) && !occ.hasPier(n) && nbrsOf(g, n).every((m) => !g.boundary[m])).sort((a, b) => g.bed[a]! - g.bed[b]!)[0];
        if (next === undefined) break;
        occ.addPier(next); v = next;
      }
      town.rebuildAll(); town.update(0); town.flush();
      const feet = town.stiltFeet().filter((f) => f.pier);
      expect(feet.length, `seed ${seed}`).toBeGreaterThan(8);
      for (const f of feet) {
        expect(f.y, `seed ${seed} post (${f.x.toFixed(2)}, ${f.z.toFixed(2)})`).toBeLessThanOrEqual(g.seabed.height(f.x, -f.z) + 1e-6);
        expect(f.y).toBeLessThan(SEA_Y);
        expect(f.top).toBeGreaterThan(DECK_Z);
        posts++;
      }
      expect(town.wetPosts().length).toBeGreaterThanOrEqual(feet.length);
      w.dispose();
    }
    expect(posts).toBeGreaterThan(40);
  }, 120000);
});

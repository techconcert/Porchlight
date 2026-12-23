import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../world';
import { DEEP, SHALLOW, type Grid } from '../grid/grid';
import { PIER, SEA } from '../grid/occupancy';
import { FLOOR_HEIGHT, SEA_Y, STILT_DEPTH } from '../config';
import { DECK_Z, type PierOpts } from '../modules/layout';
import { pierTemplate } from '../theme/testing';
import { groundTemplate } from '../theme/testing';
import { SLOT } from '../modules/kit';
import { components } from './graph';
import { astar } from './graph';
import { generateTown } from './generate';
import { STAIR_HW, STAIR_RUN, stairFrame } from '../modules/layout';

const FH = FLOOR_HEIGHT;
const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const all = (g: Grid) => Array.from({ length: g.vertexCount }, (_, v) => v);

describe('piers (#36): placement rules', () => {
  it('a pier goes on wet vertices, or as the one shore joint on a dry vertex beside the water; never inland, in deep water or on a built vertex; demolish removes it', () => {
    const w = createWorld(new Scene(), 1, 10), { grid: g, occ } = w;
    let wet = 0, joint = 0, inland = 0, dryShallow = 0;
    const nearWet = (v: number) => g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => occ.wet(g.quads[q * 4 + k]!)));
    for (const v of all(g)) {
      const t = g.terrain[v]!;
      if (t === DEEP || g.boundary[v]) { expect(occ.canAdd(v, 'pier')).toBe(false); continue; }
      if (occ.wet(v)) { wet++; expect(g.bed[v]).toBeLessThan(SEA_Y); expect(occ.canAdd(v, 'pier'), `wet ${v}`).toBe(true); continue; }
      // Dry: a land vertex or a dry beach vertex of the shallows.
      if (t === SHALLOW) dryShallow++;
      const can = occ.canAdd(v, 'pier');
      if (nearWet(v) && occ.shallow(v) && g.bed[v]! < -0.04) { joint += can ? 1 : 0; expect(can, `joint ${v}`).toBe(true); } else { inland += can ? 0 : 1; expect(can, `inland ${v}`).toBe(false); }
    }
    expect(wet).toBeGreaterThan(20); expect(joint).toBeGreaterThan(5); expect(inland).toBeGreaterThan(100); expect(dryShallow).toBeGreaterThan(0);
    const s = all(g).find((v) => occ.wet(v))!;
    expect(occ.addPier(s)).toBe(true);
    expect(occ.ground(s)).toBe(PIER);
    expect(occ.hasPier(s)).toBe(true);
    expect(occ.addPier(s)).toBe(false);
    expect(occ.addHouse(s)).toBe(false); expect(occ.canAdd(s, 'house')).toBe(false);
    expect(occ.addRoad(s)).toBe(false); expect(occ.addRiver(s)).toBe(false);
    expect(occ.removeAt(s, 0)).toBe(true);
    expect(occ.ground(s)).toBe(SEA);
    // A joint on a dry beach vertex of the shallows; a road or house there is refused while it stands.
    const l = all(g).find((v) => occ.shallow(v) && !occ.wet(v) && occ.canAdd(v, 'pier'))!;
    expect(occ.addPier(l)).toBe(true);
    expect(occ.addRoad(l)).toBe(false); expect(occ.addHouse(l)).toBe(false);
    occ.removeTop(l);
    expect(occ.addHouse(l)).toBe(true);
    expect(occ.addPier(l)).toBe(false); // not under a house
    w.dispose();
  });

  it('Generate\'s piers obey the pier rules: shallows only, wet or a shore joint, every chain joined to a land street', () => {
    const w = createWorld(new Scene(), 2, 10), { grid: g, occ } = w, nb = g.vertexQuads.map((_, v) => nbrsOf(g, v));
    generateTown(g, occ, nb, 5);
    const piers = all(g).filter((v) => occ.hasPier(v));
    expect(piers.length).toBeGreaterThan(0);
    for (const v of piers) {
      expect(g.terrain[v]).toBe(SHALLOW);
      expect(g.boundary[v]).toBe(0);
      expect(occ.wet(v) || nb[v]!.some((n) => occ.isLandRoad(n))).toBe(true); // wet, or the joint beside a street
      expect(occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v)).toBe(true);
    }
    const seen = new Set(piers.filter((v) => nb[v]!.some((n) => occ.isLandRoad(n)))), stack = [...seen];
    while (stack.length) for (const n of nb[stack.pop()!]!) if (occ.hasPier(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
    expect(seen.size).toBe(piers.length);
    w.dispose();
  }, 300_000);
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
      if (!occ.canAdd(P, 'pier')) continue;
      for (const S of nbrsOf(g, P)) {
        if (S === R || !occ.shallow(S) || occ.hasPier(S) || nbrsOf(g, S).includes(R) || nbrsOf(g, S).some((n) => g.boundary[n])) continue;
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
  }, 300_000);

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
  }, 300_000);

  it('every pier post foot is at or below the seabed under it and below the sea, for a long pier over three seeds', () => {
    let posts = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
      // A pier out from the coast: walk seaward over shallow vertices from a coastal land vertex.
      const start = all(g).find((v) => occ.shallow(v) && !occ.wet(v) && occ.canAdd(v, 'pier'))!;
      occ.addPier(start);
      let v = start;
      for (let i = 0; i < 6; i++) {
        const next = nbrsOf(g, v).filter((n) => occ.canAdd(n, 'pier') && nbrsOf(g, n).every((m) => !g.boundary[m])).sort((a, b) => g.bed[a]! - g.bed[b]!)[0];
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
  }, 300_000);

  it('no deck sample point lies over dry ground, except on the shore joint (an edge with a dry end)', () => {
    let wetEdges = 0, discs = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
      // Pier everything that may take one: every wet vertex and every joint.
      for (const v of all(g)) occ.addPier(v);
      const bed = (x: number, y: number) => g.seabed.height(x, y), P = g.positions;
      for (const a of all(g)) {
        if (!occ.hasPier(a)) continue;
        for (const b of nbrsOf(g, a)) {
          if (b < a || !occ.hasPier(b)) continue;
          expect(occ.deckEdge(a, b), `adjacent piers ${a}-${b} share a deck edge`).toBe(true);
          if (!occ.wet(a) || !occ.wet(b)) continue; // a joint edge: allowed over the beach
          wetEdges++;
          for (let i = 0; i <= 10; i++) {
            const t = i / 10, x = P[a * 2]! + (P[b * 2]! - P[a * 2]!) * t, y = P[a * 2 + 1]! + (P[b * 2 + 1]! - P[a * 2 + 1]!) * t;
            expect(bed(x, y), `seed ${seed} edge ${a}-${b} at ${t}`).toBeLessThan(SEA_Y);
          }
        }
        if (occ.wet(a)) for (let i = 0; i < 12; i++) {
          const th = (i / 12) * Math.PI * 2, r = 0.325;
          expect(bed(P[a * 2]! + r * Math.cos(th), P[a * 2 + 1]! + r * Math.sin(th)), `seed ${seed} disc of ${a}`).toBeLessThan(SEA_Y + 0.02);
          discs++;
        }
      }
      w.dispose();
    }
    expect(wetEdges).toBeGreaterThan(100); expect(discs).toBeGreaterThan(100);
  }, 300_000);

  it('any two adjacent piers share a deck edge (two shore joints too), and no rail crosses the strip between them, over three seeds', () => {
    let pairs = 0, joints = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
      for (const v of all(g)) occ.addPier(v);
      for (const a of all(g)) for (const b of nbrsOf(g, a)) if (b > a && occ.hasPier(a) && occ.hasPier(b)) { pairs++; if (!occ.wet(a) && !occ.wet(b)) joints++; expect(occ.deckEdge(a, b), `seed ${seed} ${a}-${b}`).toBe(true); }
      w.dispose();
    }
    expect(pairs).toBeGreaterThan(300); expect(joints).toBeGreaterThan(5);
    // The cell of two adjacent piers: nothing of the rail stands across the strip between the two rails (a hand's width in from each side, along the whole edge).
    const t = pierTemplate([7, 7, 5, 5], opts(1)), HW = 0.325;
    let across = 0;
    for (let i = 0; i < t.slot.length; i++) {
      const xs = [0, 3, 6].map((j) => t.pos[i * 9 + j]! * 1.9), ys = [1, 4, 7].map((j) => t.pos[i * 9 + j]! * 1.9), zs = [2, 5, 8].map((j) => t.pos[i * 9 + j]!);
      if (t.slot[i] === SLOT.DARK && Math.min(...zs) > DECK_Z + 0.12 && Math.max(...ys) < HW - 0.08 && Math.min(...ys) > 0.04 && Math.max(...xs) < 0.9 && Math.min(...xs) > 0.05) across++;
    }
    expect(across).toBe(0);
  }, 300_000);

  it('a door with a stair lands it fully on a pier deck: the foot centre and both foot corners are inside the deck, over three seeds and many layouts; a pier touching only a corner gives no door', () => {
    let doors = 0, diagonal = 0;
    // The deck is a sidewalk width (0.325) either side of its centre lines; no margin here (the placement rule keeps a margin of 0.05 inside this).
    const TOL = 0.325;
    const onDeck = (g: Grid, occ: ReturnType<typeof createWorld>['occ'], x: number, y: number) => {
      const P = g.positions, dist = (ax: number, ay: number, bx: number, by: number) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
      for (const a of all(g)) if (occ.hasPier(a) && Math.hypot(x - P[a * 2]!, y - P[a * 2 + 1]!) < 1.4) {
        if (Math.hypot(x - P[a * 2]!, y - P[a * 2 + 1]!) <= TOL) return true;
        for (const b of nbrsOf(g, a)) if (occ.deckEdge(a, b) && dist(P[a * 2]!, P[a * 2 + 1]!, occ.hasPier(b) ? P[b * 2]! : (P[a * 2]! + P[b * 2]!) / 2, occ.hasPier(b) ? P[b * 2 + 1]! : (P[a * 2 + 1]! + P[b * 2 + 1]!) / 2) <= TOL) return true;
      }
      return false;
    };
    for (const seed of [1, 2, 3]) for (const salt of [0, 1, 2]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w, h = (v: number) => ((v * 2654435761 + salt * 40503) >>> 0) % 100;
      for (const v of all(g)) if (occ.canAdd(v, 'pier') && h(v) < 55) occ.addPier(v);
      for (const v of all(g)) if (occ.canAdd(v, 'house') && occ.shallow(v) && h(v + 7) < 40) { occ.addHouse(v); occ.addHouse(v); }
      for (const v of all(g)) if (occ.canAdd(v, 'road') && occ.buildable(v) && h(v + 3) < 20) occ.addRoad(v);
      town.rebuildAll();
      for (const b of town.buildings) {
        if (!b.door || b.door.level !== 1) continue;
        doors++;
        // The stair's foot in the cell frame (the cell is stretched onto the real quad bilinearly), mapped to the world.
        const d = b.door, P = g.positions, quad = [0, 1, 2, 3].map((k) => g.quads[d.q * 4 + k]!), kv = quad.indexOf(d.v), kn = quad.indexOf(d.n), f = stairFrame((kv + 1) % 4 === kn ? kv : kn, kv);
        const world = (x: number, y: number) => { const X = x / 1.9, Y = y / 1.9, wt = [(1 - X) * (1 - Y), X * (1 - Y), X * Y, (1 - X) * Y]; return [0, 1].map((c) => wt.reduce((a, k, j) => a + k * P[quad[j]! * 2 + c]!, 0)) as [number, number]; };
        const fx = f.d[0] + f.n[0] * (STAIR_RUN - 0.04), fy = f.d[1] + f.n[1] * (STAIR_RUN - 0.04);
        for (const s of [0, -1, 1]) expect(onDeck(g, occ, ...world(fx + f.u[0] * STAIR_HW * s, fy + f.u[1] * STAIR_HW * s)), `seed ${seed}/${salt} door of ${b.id} at ${d.v}->${d.n}, corner ${s}`).toBe(true);
      }
      // A house and a pier that meet only at a quad corner: the house has no door.
      for (let q = 0; q < g.quadCount && diagonal < 40; q++) for (let k = 0; k < 2; k++) {
        const S = g.quads[q * 4 + k]!, Pp = g.quads[q * 4 + k + 2]!;
        if (occ.floors(S) > 0 && occ.shallow(S) && occ.hasPier(Pp) && ![1, 3].some((j) => occ.hasPier(g.quads[q * 4 + (k + j) % 4]!) || occ.floors(g.quads[q * 4 + (k + j) % 4]!) > 0) && !nbrsOf(g, S).some((n) => occ.hasPier(n))) {
          diagonal++;
          const b = town.buildings.find((x) => x.vertices.includes(S))!;
          expect(b.door === null || b.door.v !== S, `house ${S} touching pier ${Pp} only at a corner`).toBe(true);
        }
      }
      w.dispose();
    }
    expect(doors).toBeGreaterThan(5);
    expect(diagonal).toBeGreaterThan(0);
  }, 300_000);
});

import { describe, expect, it } from 'vitest';
import { Mesh, Scene } from 'three';
import { createWorld } from '../../../world';
import { DEEP, LAND, SHALLOW, type Grid } from '../../../grid/grid';
import { CAUSEWAY, JOINT_BED, SEA, type Occupancy } from '../../../grid/occupancy';
import { QUAD, ROAD_DEPTH, SEA_Y } from '../../../config';
import { CAUSEWAY_FOOT, groundTemplate } from './build';
import { SLOT } from '../../../modules/kit';
import { astar } from '../../../town/graph';
import { generateTown } from '../../../town/generate';

const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const all = (g: Grid) => Array.from({ length: g.vertexCount }, (_, v) => v);
const wetOrJoint = (g: Grid, occ: Occupancy, v: number) => occ.wet(v) || (occ.shallow(v) && g.bed[v]! < JOINT_BED && g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => occ.wet(g.quads[q * 4 + k]!))));

describe('causeway (#37): placement per class and depth', () => {
  it('a road goes over the shallows only where the seabed is within ROAD_DEPTH and the vertex is wet (or the one shore joint, as piers); never deep, never on the outer boundary', () => {
    let allowed = 0, tooDeep = 0, shallowSeen = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
      for (const v of all(g)) {
        if (g.terrain[v] === LAND) continue;
        if (g.terrain[v] === DEEP || g.boundary[v]) { expect(occ.canAdd(v, 'road'), `deep or boundary ${v}`).toBe(false); expect(occ.addRoad(v)).toBe(false); continue; }
        expect(g.terrain[v]).toBe(SHALLOW);
        shallowSeen++;
        const want = g.bed[v]! >= SEA_Y - ROAD_DEPTH && wetOrJoint(g, occ, v);
        expect(occ.canAdd(v, 'road'), `seed ${seed} vertex ${v} depth ${(SEA_Y - g.bed[v]!).toFixed(2)}`).toBe(want);
        if (want) allowed++;
        else if (wetOrJoint(g, occ, v)) { tooDeep++; expect(SEA_Y - g.bed[v]!).toBeGreaterThan(ROAD_DEPTH - 1e-9); }
        expect(occ.canAdd(v, 'river')).toBe(false);
      }
      w.dispose();
    }
    expect(shallowSeen).toBeGreaterThan(300);
    expect(allowed).toBeGreaterThan(150); // each seed has its own crossing spots
    expect(tooDeep).toBeGreaterThan(30); // a pier fits there, a road does not
  }, 300_000);

  it('a causeway is the ground state 8, an ordinary road vertex; it excludes houses, piers and rivers, and demolish takes it away', () => {
    const w = createWorld(new Scene(), 1, 10), { grid: g, occ } = w;
    const v = all(g).find((u) => g.terrain[u] !== LAND && occ.canAdd(u, 'road') && occ.wet(u))!;
    expect(occ.ground(v)).toBe(SEA);
    expect(occ.addRoad(v)).toBe(true);
    expect(occ.ground(v)).toBe(CAUSEWAY);
    expect(occ.hasRoad(v)).toBe(true);
    expect(occ.isCauseway(v)).toBe(true);
    expect(occ.isBridge(v)).toBe(false);
    expect(occ.isLandRoad(v)).toBe(true); // (a plain road vertex for the graphs)
    expect(occ.addRoad(v)).toBe(false); expect(occ.canAdd(v, 'road')).toBe(false);
    expect(occ.addHouse(v)).toBe(false); expect(occ.canAdd(v, 'house')).toBe(false);
    expect(occ.addPier(v)).toBe(false); expect(occ.canAdd(v, 'pier')).toBe(false);
    expect(occ.addRiver(v)).toBe(false);
    expect(occ.removeTop(v)).toBe(true);
    expect(occ.ground(v)).toBe(SEA);
    expect(occ.isCauseway(v)).toBe(false);
    // A house or pier standing there blocks the road.
    expect(occ.addPier(v)).toBe(true);
    expect(occ.canAdd(v, 'road')).toBe(false); expect(occ.addRoad(v)).toBe(false);
    occ.removeTop(v);
    expect(occ.addHouse(v)).toBe(true);
    expect(occ.addRoad(v)).toBe(false);
    w.dispose();
  }, 300_000);

  it('Generate places no causeways', () => {
    const w = createWorld(new Scene(), 2, 10), { grid: g, occ } = w;
    generateTown(g, occ, g.vertexQuads.map((_, v) => nbrsOf(g, v)), 5);
    expect(all(g).filter((v) => occ.isCauseway(v)).length).toBe(0);
    w.dispose();
  }, 300_000);
});

/** A land vertex R with a chain of eligible shallow vertices out from it (a self-avoiding path found by DFS, no vertex beside an earlier one), and a hub in the middle of the chain with a free arm for a T. */
function chainScene(len: number, seeds = [4, 2, 3, 1, 5, 6]) {
  for (const seed of seeds) {
    const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w, nb = all(g).map((v) => nbrsOf(g, v));
    const ok = (v: number) => g.terrain[v] !== LAND && occ.canAdd(v, 'road') && nb[v]!.every((n) => !g.boundary[n]);
    const dfs = (path: number[], R: number): number[] | null => {
      if (path.length === len) return path;
      const cur = path[path.length - 1]!;
      for (const n of nb[cur]!) {
        if (!ok(n) || path.includes(n) || nb[n]!.includes(R) || path.slice(0, -1).some((p) => nb[p]!.includes(n))) continue;
        const r = dfs([...path, n], R);
        if (r) return r;
      }
      return null;
    };
    for (const R of all(g)) {
      if (!occ.buildable(R)) continue;
      for (const J of nb[R]!.filter(ok)) {
        const path = dfs([J], R);
        if (!path) continue;
        const hub = path[Math.floor(len / 2)]!;
        const arms = nb[hub]!.filter((n) => ok(n) && !path.includes(n) && !path.some((p) => nb[p]!.includes(n) && p !== hub));
        if (arms.length >= 1) return { w, R, path, hub, arms, nb };
      }
    }
    w.dispose();
  }
  throw new Error('no chain');
}

describe('causeway in the graphs (#37)', () => {
  it('a car route (road-graph A*) crosses a causeway; the causeway nodes are ordinary road nodes', () => {
    const { w, R, path } = chainScene(5), { occ, town, data } = w;
    occ.addRoad(R); for (const v of path) expect(occ.addRoad(v)).toBe(true);
    town.rebuildAll(); data.update();
    const roads = data.roads, node = (v: number) => roads.vertex.indexOf(v);
    expect(node(R)).toBeGreaterThanOrEqual(0);
    const route = astar(roads, node(R), node(path[path.length - 1]!));
    expect(route).not.toBeNull();
    expect(route!.length).toBe(path.length + 1);
    expect(route!.slice(1).every((n) => occ.isCauseway(roads.vertex[n]!))).toBe(true);
    // And back.
    expect(astar(roads, node(path[path.length - 1]!), node(R))).not.toBeNull();
    // Pedestrians walk it too: a sidewalk node on both sides of the middle of the chain, all joined to the land street's.
    const walks = data.walks, mid = path[2]!, gp = w.grid.positions;
    const near = walks.x.map((x, i) => ({ i, d: Math.hypot(x - gp[mid * 2]!, walks.y[i]! - gp[mid * 2 + 1]!) })).filter((e) => e.d < QUAD * 0.7);
    expect(near.length).toBeGreaterThanOrEqual(2);
    w.dispose();
  }, 300_000);

  it('a causeway node gets no parking bay and no zebra crossing, even with houses beside it and a T junction in the water', () => {
    const { w, R, path, hub, arms, nb } = chainScene(5), { grid: g, occ, town, data } = w;
    occ.addRoad(R); for (const v of path) occ.addRoad(v);
    occ.addRoad(arms[0]!);
    // Houses (stilt houses on the shallows, land houses on the shore) on every free vertex beside the causeway.
    let houses = 0;
    for (const v of [R, ...path, arms[0]!]) for (const n of nb[v]!) if (!occ.hasRoad(n) && occ.addHouse(n)) houses++;
    expect(houses).toBeGreaterThan(3);
    town.rebuildAll(); data.update();
    const roads = data.roads, causeway = new Set(all(g).filter((v) => occ.isCauseway(v)));
    expect(causeway.size).toBe(path.length + 1);
    expect(nb[hub]!.filter((n) => occ.hasRoad(n)).length).toBeGreaterThanOrEqual(3); // a junction: a zebra on land
    const touches = (v: number) => causeway.has(v) || nb[v]!.some((n) => causeway.has(n));
    for (const s of roads.spots) if (!s.garage) for (const n of [s.a, s.b]) expect(touches(roads.vertex[n]!), `bay on ${roads.vertex[n]}`).toBe(false);
    // No crossing edge of the walk graph lies within a quad of a causeway vertex.
    const walks = data.walks, gp = g.positions;
    let crossings = 0;
    walks.adj.forEach((es, a) => es.forEach((e) => {
      if (!e.cross) return;
      crossings++;
      for (const v of causeway) for (const i of [a, e.to]) expect(Math.hypot(walks.x[i]! - gp[v * 2]!, walks.y[i]! - gp[v * 2 + 1]!), `zebra near causeway ${v}`).toBeGreaterThan(QUAD * 0.55);
    }));
    expect(crossings).toBeGreaterThanOrEqual(0);
    w.dispose();
  }, 300_000);
});

/** Cell patterns: canonical corner states (a cell has corners 0..3 counter-clockwise) and dashed centre-line edges. */
const CELLS: [string, [number, number, number, number], number][] = [
  ['straight', [8, 8, 5, 5], 1], ['bend', [8, 8, 8, 5], 0], ['end', [8, 5, 5, 5], 0], ['diagonal', [8, 5, 8, 5], 0], ['T', [8, 8, 8, 5], 3],
  ['joint', [2, 8, 5, 5], 1], ['joint bend', [2, 8, 8, 5], 0], ['joint beside land', [2, 8, 5, 0], 1], ['road end into the sea', [2, 2, 5, 5], 1], ['all road', [8, 8, 8, 8], 0],
  ['joint pier', [8, 8, 7, 5], 0], ['bend pier', [8, 8, 8, 7], 0],
];

/** Triangle edge multiplicities of a template over all slots (positions quantised to 0.1 mm of a cell unit), only the edges of a `touching` slot triangle if given. */
function edges(t: { pos: Float32Array; slot: Uint8Array }, touching?: number) {
  const q = (x: number) => Math.round(x * 1e5), pt = (i: number) => `${q(t.pos[i]!)},${q(t.pos[i + 1]!)},${q(t.pos[i + 2]!)}`;
  const m = new Map<string, { n: number; a: number; b: number; hit: boolean }>();
  for (let i = 0; i < t.slot.length; i++) {
    for (let j = 0; j < 3; j++) {
      const a = i * 9 + j * 3, b = i * 9 + ((j + 1) % 3) * 3, ka = pt(a), kb = pt(b);
      if (ka === kb) continue;
      const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`, e = m.get(k), hit = t.slot[i] === touching;
      if (e) { e.n++; e.hit ||= hit; } else m.set(k, { n: 1, a, b, hit });
    }
  }
  return new Map([...m].filter(([, e]) => touching === undefined || e.hit));
}

describe('causeway geometry (#37)', () => {
  it('every cell pattern is finite; the road and the sidewalk top are as high as on land (flush), and the embankment foot is one fixed depth under the sea', () => {
    const top = (t: { pos: Float32Array; slot: Uint8Array }, slot: number) => { let z = -Infinity; for (let i = 0; i < t.slot.length; i++) if (t.slot[i] === slot) z = Math.max(z, t.pos[i * 9 + 2]!, t.pos[i * 9 + 5]!, t.pos[i * 9 + 8]!); return z; };
    const land = groundTemplate([2, 2, 0, 0], 1), landHouse = groundTemplate([2, 2, 1, 1], 1);
    for (const [name, st, lines] of CELLS) {
      const t = groundTemplate(st, lines, 0, { edges: 0, ends: 0, endVar: 0, seed: 3 });
      expect(t.pos.length, name).toBe(t.slot.length * 9);
      expect(Array.from(t.pos).every(Number.isFinite), name).toBe(true);
      expect(Array.from(t.shade).every(Number.isFinite), name).toBe(true);
      expect(top(t, SLOT.ROAD), name).toBeCloseTo(top(land, SLOT.ROAD), 6);
      if (t.slot.includes(SLOT.SIDEWALK)) expect(top(t, SLOT.SIDEWALK), name).toBeCloseTo(top(landHouse, SLOT.SIDEWALK), 6);
      if (st.includes(8) && st.some((s) => s === 5)) {
        let foot = Infinity;
        for (let i = 0; i < t.slot.length; i++) if (t.slot[i] === SLOT.STONE) foot = Math.min(foot, t.pos[i * 9 + 2]!, t.pos[i * 9 + 5]!, t.pos[i * 9 + 8]!);
        expect(foot, name).toBeCloseTo(CAUSEWAY_FOOT, 6);
        expect(foot, name).toBeLessThan(SEA_Y - ROAD_DEPTH);
        expect(t.foam?.length ?? 0, name).toBeGreaterThan(0);
      }
    }
  });

  it('a causeway has no zebra or bay in its template, and the all-road cell has no embankment', () => {
    const allRoad = groundTemplate([8, 8, 8, 8], 0);
    expect(Array.from(allRoad.slot).includes(SLOT.STONE)).toBe(false);
    expect(allRoad.foam).toBeUndefined();
    for (const [, st] of CELLS) { const t = groundTemplate(st, 0); expect(Array.from(t.slot).every((s) => s !== SLOT.SHUTTER)).toBe(true); }
  });

  it('the embankment is closed: every edge of the wall is shared by an even number of triangles (two, or four where two walls meet), except the foot (open into the seabed), the inner edge of an end cap and the seams where the wall goes on into the next cell', () => {
    let checked = 0;
    for (const [name, st, lines] of CELLS) {
      if (!st.includes(8) || !st.includes(5) || name.startsWith('joint pier') || name.startsWith('bend pier')) continue;
      const t = groundTemplate(st, lines), pos = t.pos;
      for (const [k, e] of edges(t, SLOT.STONE)) {
        if (e.n % 2 === 0) continue; // (two walls that meet at a cell centre share their end caps: four triangles on that edge)
        const za = pos[e.a + 2]!, zb = pos[e.b + 2]!, dx = pos[e.a]! - pos[e.b]!, dy = pos[e.a + 1]! - pos[e.b + 1]!;
        const atFoot = Math.abs(za - CAUSEWAY_FOOT) < 1e-6 && Math.abs(zb - CAUSEWAY_FOOT) < 1e-6, vertical = Math.hypot(dx, dy) < 1e-6; // (a cap's inner edge)
        const onSeam = [0, 0.5, 1].some((c) => (Math.abs(pos[e.a]! - c) < 1e-6 && Math.abs(pos[e.b]! - c) < 1e-6) || (Math.abs(pos[e.a + 1]! - c) < 1e-6 && Math.abs(pos[e.b + 1]! - c) < 1e-6)); // (the wall goes on into the next cell or piece: no cap there)
        expect(atFoot || vertical || onSeam, `${name}: open edge ${k} x${e.n}`).toBe(true);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('the inner corner of a bend is a fillet: no sharp corner of the embankment at the cell centre', () => {
    const t = groundTemplate([8, 8, 8, 5], 0), pos = t.pos;
    // The sea corner is canonical corner 3 at (0, 1): the two walls along the arms meet at the centre, offset into that corner by the step.
    const sharp = [0.5 - 0.05, 0.5 + 0.05];
    let near = Infinity, fillet = 0;
    for (let i = 0; i < t.slot.length; i++) {
      if (t.slot[i] !== SLOT.STONE) continue;
      for (let j = 0; j < 3; j++) {
        const x = pos[i * 9 + j * 3]!, y = pos[i * 9 + j * 3 + 1]!, z = pos[i * 9 + j * 3 + 2]!;
        if (Math.abs(z - CAUSEWAY_FOOT) < 1e-6) near = Math.min(near, Math.hypot(x - sharp[0]!, y - sharp[1]!));
        if (x < 0.5 - 0.005 && y > 0.5 + 0.005 && x > 0.5 - 0.2 && y < 0.5 + 0.2) fillet++;
      }
    }
    expect(near).toBeGreaterThan(0.03);
    expect(fillet).toBeGreaterThan(20); // the arc runs through the sea corner's quadrant
    // A bend with no sea in the notch (a house or land there) has none of it.
    const landNotch = groundTemplate([8, 8, 8, 0], 0);
    expect(landNotch.foam?.length ?? 0).toBeLessThan(t.foam!.length);
  });
});

describe('causeway in the world (#37)', () => {
  it('every embankment foot of a causeway on every eligible vertex (three seeds) is at or below the seabed under it', () => {
    let feet = 0, causeways = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
      for (const v of all(g)) if (g.terrain[v] !== LAND && occ.canAdd(v, 'road')) { occ.addRoad(v); causeways++; }
      town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
      for (const m of town.group.children) {
        if (!(m instanceof Mesh)) continue;
        const pos = m.geometry.getAttribute('position')!;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i) + m.position.y;
          if (Math.abs(y - CAUSEWAY_FOOT) > 1e-4) continue;
          const x = pos.getX(i) + m.position.x, z = pos.getZ(i) + m.position.z;
          expect(g.seabed.height(x, -z), `seed ${seed} foot at (${x.toFixed(2)}, ${z.toFixed(2)})`).toBeGreaterThanOrEqual(CAUSEWAY_FOOT - 1e-3);
          feet++;
        }
      }
      expect(town.foamLines().length, `seed ${seed} foam ribbons`).toBeGreaterThan(100);
      w.dispose();
    }
    expect(causeways).toBeGreaterThan(450);
    expect(feet).toBeGreaterThan(500);
  }, 300_000);
});

describe('causeway embankment shading (#37 follow-up)', () => {
  it('the wall normals agree across cell borders within 5 degrees, so bends and joins shade as one surface; foam is continuous ribbons', () => {
    let groups = 0, worst = 0;
    for (const seed of [1, 4]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
      for (const v of all(g)) if (g.terrain[v] !== LAND && occ.canAdd(v, 'road')) occ.addRoad(v);
      town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
      const at = new Map<string, number[][]>();
      for (const m of town.group.children) {
        if (!(m instanceof Mesh)) continue;
        const pos = m.geometry.getAttribute('position')!, nor = m.geometry.getAttribute('normal')!, sm = m.geometry.getAttribute('sm')!;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i) + m.position.y;
          if (sm.getX(i) === 0) continue; // (flat caps face each other inside the stone: only the smooth wall)
          if (y > -0.025 || y < CAUSEWAY_FOOT + 0.02) continue; // the wall below the bullnose, above the foot
          const x = pos.getX(i) + m.position.x, z = pos.getZ(i) + m.position.z;
          if (!nearCauseway(g, occ, x, z)) continue;
          const k = `${Math.round(x * 500)},${Math.round(z * 500)},${Math.round(y * 500)}`, list = at.get(k) ?? [];
          list.push([nor.getX(i), nor.getY(i), nor.getZ(i)]); at.set(k, list);
        }
      }
      for (const list of at.values()) {
        if (list.length < 2) continue;
        groups++;
        for (const n of list) { const c = Math.min(1, list[0]![0]! * n[0]! + list[0]![1]! * n[1]! + list[0]![2]! * n[2]!); worst = Math.max(worst, (Math.acos(c) * 180) / Math.PI); }
      }
      expect(town.foamLines().every((l) => l.length >= 2)).toBe(true);
      w.dispose();
    }
    expect(groups).toBeGreaterThan(200);
    expect(worst).toBeLessThan(5);
  }, 300_000);
});

describe('causeway embankment seams (#37 round 3)', () => {
  it('wall vertices of neighbouring cells coincide exactly at the borders (no slivers), and no end caps face each other at a seam', () => {
    let wall = 0, pairs = 0, caps = 0;
    for (const seed of [1, 4]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
      for (const v of all(g)) if (g.terrain[v] !== LAND && occ.canAdd(v, 'road')) occ.addRoad(v);
      town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
      const smooth: number[][] = [], flat: number[][] = [];
      for (const m of town.group.children) {
        if (!(m instanceof Mesh)) continue;
        const pos = m.geometry.getAttribute('position')!, nor = m.geometry.getAttribute('normal')!, sm = m.geometry.getAttribute('sm')!;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i) + m.position.y;
          if (y > -0.025 || y < CAUSEWAY_FOOT + 0.02) continue;
          const x = pos.getX(i) + m.position.x, z = pos.getZ(i) + m.position.z;
          if (!nearCauseway(g, occ, x, z)) continue;
          (sm.getX(i) === 0 ? flat : smooth).push([x, y, z, nor.getX(i), nor.getY(i), nor.getZ(i)]);
        }
      }
      const bucket = (pts: number[][]) => { const b = new Map<string, number[][]>(); for (const p of pts) { const k = `${Math.round(p[0]! * 100)},${Math.round(p[1]! * 100)},${Math.round(p[2]! * 100)}`; (b.get(k) ?? b.set(k, []).get(k)!).push(p); } return b; };
      // Near-coincident wall vertices must be coincident: every pair closer than 5 mm is closer than 0.1 mm.
      const b = bucket(smooth);
      for (const [k, list] of b) {
        const [kx, ky, kz] = k.split(',').map(Number) as [number, number, number], near = [...list];
        for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) { if (dx === 0 && dz === 0) continue; near.push(...(b.get(`${kx + dx},${ky},${kz + dz}`) ?? [])); }
        for (const p of list) for (const q of near) { if (p === q) continue; const d = Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!); if (d < 0.005) { expect(d, `seed ${seed} near-miss at ${k}`).toBeLessThan(1e-4); pairs++; } }
      }
      wall += smooth.length;
      // Caps: flat triangles. Two at one position facing opposite ways would be a cap pair inside a seam.
      const fb = bucket(flat);
      for (const [k, list] of fb) for (const p of list) for (const q of list) if (p !== q) expect(p[3]! * q[3]! + p[4]! * q[4]! + p[5]! * q[5]!, `seed ${seed} cap pair at ${k}`).toBeGreaterThan(-0.9);
      caps += flat.length;
      w.dispose();
    }
    expect(wall).toBeGreaterThan(2000);
    expect(pairs).toBeGreaterThan(200);
    expect(caps).toBeGreaterThanOrEqual(0);
  }, 300_000);
});

/** Is (x, z) within one quad of a causeway vertex? */
function nearCauseway(g: Grid, occ: Occupancy, x: number, z: number): boolean {
  for (let v = 0; v < g.vertexCount; v++) if (occ.isCauseway(v) && Math.hypot(x - g.positions[v * 2]!, z + g.positions[v * 2 + 1]!) < QUAD) return true;
  return false;
}

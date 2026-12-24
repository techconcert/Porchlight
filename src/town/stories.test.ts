import { describe, expect, it } from 'vitest';
import { vertexNeighbors } from '../grid/grid';
import { makeWorldGrid } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import { GRID_SEED, MAX_FLOORS, WATER_Y } from '../config';
import { LAND, SHALLOW, locateVertex } from '../grid/grid';
import { levelsFor } from '../grid/worldgrid';
import { makeGroundAt } from '../grid/terrain';
import type { Stage, StoryProp } from '../theme/stories';
import { clearGenerated, generateTown } from './generate';
import { proofStories } from '../theme/proof/stories';
import { GENERATED, hiding, MAX_SCENES, pose, spotAt, standY, StoryShow, STORY_RIM, type StoryLand } from './stories';

const camp = proofStories.props[0]!;
const world = (): StoryLand => { const grid = makeWorldGrid(GRID_SEED); return { grid, occ: new Occupancy(grid, MAX_FLOORS), nbrs: vertexNeighbors(grid), planted: new Set<number>() }; };
/** Vertices by distance from the middle. */
const central = (l: StoryLand) => { const p = l.grid.positions; return Array.from({ length: l.grid.vertexCount }, (_, v) => v).filter((v) => !l.grid.boundary[v]).sort((a, b) => Math.hypot(p[a * 2]!, p[a * 2 + 1]!) - Math.hypot(p[b * 2]!, p[b * 2 + 1]!)); };
const show = (l: StoryLand) => new StoryShow(new Map(), proofStories.props, l, () => 0.5);
const spread = (s: StoryShow, l: StoryLand, n: number) => { const out: number[] = []; for (const v of central(l)) { const p = l.grid.positions; if (out.some((u) => Math.hypot(p[u * 2]! - p[v * 2]!, p[u * 2 + 1]! - p[v * 2 + 1]!) < 5)) continue; if (s.add(v, 0)) out.push(v); if (out.length === n) break; } return out; };

describe('story placement', () => {
  it('stands on free land with a clear way in, and nowhere built on', () => {
    const l = world(), v = central(l)[0]!;
    const spot = spotAt(l, v, camp)!;
    expect(spot.entry).not.toBeNull();
    expect(spot.cells).toEqual([v]);
    expect(spotAt(l, v, camp, new Set([v]))).toBeNull();
    l.occ.addHouse(v);
    expect(spotAt(l, v, camp)).toBeNull();
  });
  it('needs one of the eight entries; a standing prop with none left stays and rests', () => {
    const l = world(), s = show(l), v = central(l)[0]!;
    expect(s.add(v, 0)).toBe(true);
    for (const u of l.nbrs[v]!) l.occ.addHouse(u);
    for (const u of l.nbrs[v]!) for (const w of l.nbrs[u]!) if (w !== v) l.occ.addHouse(w);
    s.sync();
    expect(s.standing.get(v)!.spot.entry).toBeNull();
    expect(s.play(v)).toBe(false);
    expect(spotAt(l, v, camp)).toBeNull();
  });
});

describe('water side (edge and beach props)', () => {
  it('turns the front to the nearest water, on every shore, the same each time', () => {
    for (const where of ['edge', 'beach'] as const) {
      const l = world(), P = l.grid.positions, prop = { ...camp, where };
      const sides = new Set<string>();
      let n = 0, good = 0;
      for (let v = 0; v < l.grid.vertexCount; v++) {
        if (!l.nbrs[v]!.some((u) => l.grid.terrain[u] !== LAND)) continue;
        const s = spotAt(l, v, prop);
        if (!s) continue;
        expect(spotAt(l, v, prop)).toEqual(s);
        const wetAt = (yaw: number) => [0.6, 1.2, 1.8, 2.4].filter((d) => { const u = locateVertex(l.grid, s.x + Math.sin(yaw) * d, -(s.z + Math.cos(yaw) * d)); return u < 0 || l.grid.terrain[u] !== LAND; }).length;
        n++; if (wetAt(s.yaw) > 0 && wetAt(s.yaw) >= wetAt(s.yaw + Math.PI)) good++;
        sides.add(Math.abs(s.x) > Math.abs(s.z) ? `x${Math.sign(s.x)}` : `z${Math.sign(s.z)}`);
        expect(P[v * 2]).toBeCloseTo(s.x);
      }
      expect(sides.size).toBe(4);
      expect(good / n).toBeGreaterThan(0.95);
    }
  });
});

describe('posing', () => {
  it('is a pure function of time', () => {
    for (const t of [0, 3.3, 8.9, 14, 22, 30.5]) {
      const a = pose(camp, 7, t);
      pose(camp, 7, 30); pose(camp, 7, 1);
      expect(pose(camp, 7, t)).toEqual(a);
    }
  });
  it('brings the bear in from the rim, growing, and sends it out again', () => {
    expect(pose(camp, 1, 4.9).actors.bear!.visible).toBe(false);
    const at = pose(camp, 1, 5.1).actors.bear!;
    expect(at.scale).toBeCloseTo(0.25, 1);
    expect(Math.hypot(at.x, at.z)).toBeGreaterThan(STORY_RIM - 0.2);
    expect(pose(camp, 1, 27).actors.bear!.visible).toBe(false);
  });
  it('walks without jumping, and hides the camper in the tent', () => {
    let was = pose(camp, 1, 0.6).actors;
    for (let t = 0.65; t < 26; t += 0.05) {
      const now = pose(camp, 1, t).actors;
      for (const k of ['camper', 'bear']) if (was[k]?.visible && now[k]?.visible) expect(Math.hypot(now[k]!.x - was[k]!.x, now[k]!.z - was[k]!.z)).toBeLessThan(0.15);
      was = now;
    }
    expect(pose(camp, 1, 15).actors.camper!.visible).toBe(false);
  });
});

describe('the town clock', () => {
  it('runs at most two scenes and rests after each', () => {
    const l = world(), s = show(l), [a, b, c] = spread(s, l, 3) as [number, number, number];
    expect(s.play(a) && s.play(b)).toBe(true);
    expect(s.play(c)).toBe(false);
    expect(s.play(a)).toBe(false);
    expect(s.running()).toHaveLength(MAX_SCENES);
    s.update(camp.length + 1, { hour: 12, season: 'summer', weather: 'clear', near: () => false });
    expect(s.running()).toHaveLength(0);
    expect(s.standing.get(a)!.wait).toBeGreaterThanOrEqual(camp.rest[0]);
    s.update(200, { hour: 12, season: 'summer', weather: 'clear' });
    expect(s.running()).toHaveLength(MAX_SCENES);
  });
  it('drops a prop demolished or built over mid-scene', () => {
    const l = world(), s = show(l), [a, b] = spread(s, l, 2) as [number, number];
    s.play(a); s.play(b);
    s.update(10, { hour: 12, season: 'summer', weather: 'clear' });
    expect(s.remove(a)?.v).toBe(a);
    expect(s.list.has(a)).toBe(false);
    l.occ.addHouse(b);
    s.sync();
    expect(s.standing.size).toBe(0);
    expect(s.running()).toHaveLength(0);
  });
});

/** A real grid with hills, the sea and a river. */
const wild = () => {
  const grid = makeWorldGrid(GRID_SEED), occ = new Occupancy(grid, MAX_FLOORS, levelsFor(grid, GRID_SEED));
  generateTown(grid, occ, vertexNeighbors(grid), 5); // (for its rivers)
  const rivers = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => occ.hasRiver(v));
  clearGenerated(grid, occ);
  occ.addRivers(rivers);
  return { grid, occ, nbrs: vertexNeighbors(grid), planted: new Set<number>() } as StoryLand & { occ: Occupancy };
};
const kind = (o: Partial<StoryProp>): StoryProp => ({ ...camp, ...o });
const spots = (l: StoryLand, p: StoryProp) => Array.from({ length: l.grid.vertexCount }, (_, v) => [v, spotAt(l, v, p)] as const).filter((e) => e[1]);

describe('places', () => {
  const l = wild(), terrain = (v: number) => l.grid.terrain[v];
  it.each(['water', 'beach', 'stream', 'edge', 'slope'] as const)('puts a %s prop only where it belongs', (where) => {
    const all = spots(l, kind({ where }));
    expect(all.length).toBeGreaterThan(0);
    for (const [v] of all) {
      if (where === 'water') for (const u of [v, ...l.nbrs[v]!]) expect(terrain(u)).not.toBe(LAND);
      else if (where === 'stream') expect(l.occ.hasRiver(v)).toBe(true);
      else expect(terrain(v)).toBe(LAND);
      if (where === 'beach') expect(l.nbrs[v]!.some((u) => terrain(u) !== LAND || l.nbrs[u]!.some((w) => terrain(w) !== LAND))).toBe(true);
      if (where === 'edge') expect(l.nbrs[v]!.some((u) => terrain(u) !== LAND || l.grid.boundary[u])).toBe(true);
      if (where === 'slope') expect(l.nbrs[v]!.some((u) => l.occ.groundY(u) !== l.occ.groundY(v))).toBe(true);
    }
  });
  it('lays a two-cell prop along its x axis over two free neighbours', () => {
    for (const [v, s] of spots(l, kind({ cells: 2, where: 'grass' })).slice(0, 60)) {
      const [a, b] = s!.cells as [number, number], P = l.grid.positions;
      expect(a).toBe(v);
      expect(l.nbrs[a]).toContain(b);
      const dx = P[b * 2]! - P[a * 2]!, dz = -(P[b * 2 + 1]! - P[a * 2 + 1]!);
      expect(Math.abs(dx * Math.sin(s!.yaw) + dz * Math.cos(s!.yaw))).toBeLessThan(1e-6);
    }
  });
  it('wants a rock or a stone wall nearby, and keeps a standing prop when it goes', () => {
    const flat = world(), p = kind({ near: 'rock' }), v = central(flat)[0]!, P = flat.grid.positions;
    expect(spotAt(flat, v, p)).toBeNull();
    expect(spotAt({ ...flat, rocks: [{ x: P[v * 2]! + 1.8, y: P[v * 2 + 1]! }] }, v, p)!.yaw).toBeCloseTo(Math.PI / 2);
    expect(spotAt(flat, v, p, new Set(), true)).not.toBeNull();
    expect(spots(l, p).length).toBeGreaterThan(0); // (the hills' walls)
  });
  it('stands on the water surface over sea and river, on the ground elsewhere', () => {
    const ground = makeGroundAt(l.grid, l.occ), P = l.grid.positions;
    const at = (v: number) => standY(l, P[v * 2]!, -P[v * 2 + 1]!, ground);
    const sea = spots(l, kind({ where: 'water' })).find(([v]) => l.grid.terrain[v] === SHALLOW)![0], river = spots(l, kind({ where: 'stream' }))[0]![0], hill = spots(l, kind({ where: 'slope' }))[0]![0];
    expect(at(sea)).toBe(WATER_Y);
    expect(at(river)).toBeCloseTo(ground(P[river * 2]!, P[river * 2 + 1]!) + WATER_Y);
    expect(at(hill)).toBeCloseTo(ground(P[hill * 2]!, P[hill * 2 + 1]!));
    expect(locateVertex(l.grid, P[hill * 2]!, P[hill * 2 + 1]!)).toBe(hill);
  });
});

describe('Generate', () => {
  it('places one or two props apart, the same for the same seed, and takes back only its own', () => {
    const run = (seed: number) => {
      const l = wild(), s = show(l);
      s.add(central(l).find((v) => s.canAdd(v, 0))!, 0);
      generateTown(l.grid, l.occ, l.nbrs, seed, s.reserved());
      s.sync();
      expect(s.standing.size).toBe(1); // (the town kept off the player's prop)
      s.scatter(seed);
      return { l, s };
    };
    for (const seed of [3, 11, 29]) {
      const { l, s } = run(seed), all = [...s.standing.values()], made = all.filter((o) => o.i & GENERATED);
      expect(made.length).toBeGreaterThanOrEqual(1);
      expect(made.length).toBeLessThanOrEqual(2);
      for (const a of all) for (const b of all) if (a !== b) expect(Math.hypot(a.spot.x - b.spot.x, a.spot.z - b.spot.z)).toBeGreaterThan(2 * STORY_RIM);
      expect([...run(seed).s.list]).toEqual([...s.list]);
      clearGenerated(l.grid, l.occ, s.list);
      s.sync();
      expect(s.standing.size).toBe(1);
    }
  });
});

describe('open sight', () => {
  it('puts a prop where no house stands before it and its stage clear of the others, the same each time; a player may still place behind a house', () => {
    const l = world(), s = show(l), P = l.grid.positions, order = central(l), first = order[0]!;
    // a house two cells towards the camera (+z is grid -y) from the middle
    const house = order.find((u) => Math.abs(P[u * 2]! - P[first * 2]!) < 1 && P[first * 2 + 1]! - P[u * 2 + 1]! > 2.5 && P[first * 2 + 1]! - P[u * 2 + 1]! < 4.5)!;
    l.occ.addHouse(house);
    expect(hiding(l, spotAt(l, first, camp)!)).toBeGreaterThan(0);
    const v = s.find(order, 0);
    expect(v).not.toBe(first);
    expect(hiding(l, spotAt(l, v, camp)!)).toBe(0);
    expect(s.find(order, 0)).toBe(v);
    expect(s.canAdd(first, 0)).not.toBeNull();
    s.add(v, 0);
    const a = s.standing.get(v)!.spot, b = spotAt(l, s.find(order, 0), camp)!;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2 * STORY_RIM);
  });
});

describe('verbs', () => {
  const run = (t: number, play: (s: Stage) => void) => pose(kind({ play }), 1, t);
  const stand = (s: Stage) => { s.actor('camper').at(1, 0, 0); s.actor('bear').at(0, 1, 0); };
  it('lifts and stays, spins, rides an actor and follows', () => {
    const p = run(5, (s) => { stand(s); s.actor('camper').lift(1, 2, 0.8).spin(1, 3, 1); s.actor('bear').ride('camper', 0, 10, [0, 0.5, 0]); s.part('flame').follow('bear'); });
    expect(p.actors.camper!.y).toBeCloseTo(0.8);
    expect(p.actors.camper!.yaw).toBeCloseTo(Math.PI * 2);
    expect([p.actors.bear!.x, p.actors.bear!.z]).toEqual([1, 0]);
    expect(p.actors.bear!.y).toBeCloseTo(1.3);
    expect(p.parts.flame!.follow!.on).toBe('bear');
  });
  it('rides a moving part, and says moods as bubbles', () => {
    const p = run(2, (s) => { stand(s); s.part('flap').move(0, 1, 0, 0, 0.5); s.actor('camper').ride('flap', 0, 10, [0.2, 0.3, 0]); s.actor('bear').say('question', 1).say('dust', 1); });
    expect([p.actors.camper!.x, p.actors.camper!.y, p.actors.camper!.z]).toEqual([0.2, 0.3, 0.5]);
    expect(p.says.map((x) => x.mood)).toEqual(['question']);
    expect(p.puffs.some((x) => x.kind === 'dust')).toBe(true);
  });
});

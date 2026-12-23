import { describe, expect, it } from 'vitest';
import { vertexNeighbors } from '../grid/grid';
import { makeWorldGrid } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import { GRID_SEED, MAX_FLOORS } from '../config';
import { proofStories } from '../theme/proof/stories';
import { MAX_SCENES, pose, spotAt, StoryShow, STORY_RIM, type StoryLand } from './stories';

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

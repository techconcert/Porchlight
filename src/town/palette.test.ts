import { describe, expect, it } from 'vitest';
import { theme } from '../theme';
import { hash } from '../grid/rng';
import { assignColours, districtWall, excluded, isPale, pickColours, type BuildingInfo } from './palette';

const ids = (n: number, f: (i: number) => Partial<BuildingInfo> = () => ({})) => Array.from({ length: n }, (_, i): BuildingInfo => ({ anchor: i * 3 + 1, district: hash(i, 5) % 997, tower: false, floors: 1 + (hash(i, 6) % 3), ...f(i) }));
const share = (xs: number[], i: number) => xs.filter((x) => x === i).length / xs.length;

describe('building colours', () => {
  it('are deterministic: the same layout gives identical colours across two builds', () => {
    const infos = ids(300), near = (a: number) => [a - 3, a + 3, a + 6].filter((x) => x > 0);
    expect([...assignColours(infos, near)]).toEqual([...assignColours([...infos].reverse(), near)]);
  });
  it('never give adjacent buildings the same roof and wall, and never a banned pair', () => {
    // A ring of buildings in one district (the worst case: every pick is biased to the same colours), each next to the three before and after.
    const infos = ids(400, () => ({ district: 7 })), near = (a: number) => [-9, -6, -3, 3, 6, 9].map((d) => a + d).filter((x) => x > 0);
    const out = assignColours(infos, near);
    for (const b of infos) {
      const c = out.get(b.anchor)!;
      expect(excluded(c)).toBe(false);
      for (const n of near(b.anchor)) { const o = out.get(n); if (o) expect(o.roof === c.roof && o.wall === c.wall).toBe(false); }
    }
  });
  it('follow the weights over 1000 anchors (roofs: seven families, walls: weighted families)', () => {
    const infos = ids(1000), picks = infos.map((b) => pickColours(b));
    const rw = theme().palette.roofColours.reduce((a, r) => a + r.weight, 0);
    theme().palette.roofColours.forEach((r, i) => expect(Math.abs(share(picks.map((c) => c.roof), i) - r.weight / rw)).toBeLessThan(0.08));
    const nonPale = picks.filter((_, i) => !isPale(infos[i]!));
    const w = theme().palette.wallFamilies.map((f) => f.weight * (f.cool ? 0.6 : 1)), total = w.reduce((a, b) => a + b, 0);
    theme().palette.wallFamilies.forEach((f, i) => { if (!f.pale) expect(Math.abs(share(nonPale.map((c) => c.wall), i) - w[i]! / total)).toBeLessThan(0.06); });
    for (const c of picks) expect(c.wall).toBeLessThan(theme().palette.wallFamilies.length);
  });
  it('about a quarter are pale civic (towers always), and 17 percent of multi-floor buildings are two-tone', () => {
    const infos = ids(3000, (i) => ({ tower: i % 33 === 0 })), picks = infos.map((b) => pickColours(b));
    const pale = infos.filter(isPale).length / infos.length;
    expect(Math.abs(pale - 0.25)).toBeLessThan(0.06);
    expect(infos.filter((b) => b.tower).every(isPale)).toBe(true);
    expect(theme().palette.paleChance.tower).toBe(1);
    const multi = picks.filter((_, i) => infos[i]!.floors >= 2), two = multi.filter((c) => c.upper >= 0).length / multi.length;
    expect(Math.abs(two - theme().palette.twoToneChance)).toBeLessThan(0.05);
    expect(picks.filter((_, i) => infos[i]!.floors < 2).every((c) => c.upper < 0)).toBe(true);
    expect(picks.filter((c) => c.upper >= 0).every((c) => c.upper !== c.wall)).toBe(true);
    for (const c of picks.filter((_, i) => isPale(infos[i]!))) expect(theme().palette.wallFamilies[c.wall]!.pale).toBe(true);
  });
  it('cluster by district: a district leans to its dominant wall family without being one colour', () => {
    for (const d of [3, 41, 500]) {
      const infos = ids(600, () => ({ district: d })).filter((b) => !isPale(b)), walls = infos.map((b) => pickColours(b).wall);
      expect(share(walls, districtWall(d))).toBeGreaterThanOrEqual(0.4);
    }
  });
});

describe('colours in a town', () => {
  it('neighbouring buildings of a real town never share roof and wall, and recolouring is stable', async () => {
    const { Scene } = await import('three');
    const { createWorld } = await import('../world');
    const { vertexNeighbors } = await import('../grid/grid');
    const w = createWorld(new Scene(), 1, 10);
    const { grid, occ, town } = w, nbrs = vertexNeighbors(grid);
    for (let v = 0; v < grid.vertexCount; v++) if (v % 3 !== 1) for (let f = 0; f <= v % 3; f++) occ.addHouse(v);
    town.rebuildAll();
    const snap = () => Array.from({ length: grid.vertexCount }, (_, v) => JSON.stringify(town.colourAt(v)));
    // (the rule is between merged blocks: inside a large one the Bay paints parcels of several colours, see parcelColours)
    const block = (v: number) => town['colours'].get(town['comp'][v]!);
    const before = snap();
    let pairs = 0;
    for (let v = 0; v < grid.vertexCount; v++) {
      const c = block(v);
      if (!c) continue;
      for (const n of nbrs[v]!) for (const m of [n, ...nbrs[n]!]) {
        const o = block(m);
        if (!o || o === c) continue;
        pairs++;
        expect(o.roof === c.roof && o.wall === c.wall).toBe(false);
      }
    }
    expect(pairs).toBeGreaterThan(50);
    town.rebuildAll();
    expect(snap()).toEqual(before); // flicker-free: a rebuild changes nothing
    w.dispose();
  });
});

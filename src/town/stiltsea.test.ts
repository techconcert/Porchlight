import { describe, expect, it } from 'vitest';
import { Mesh, Scene } from 'three';
import { createWorld } from '../world';
import { DEEP, LAND, SHALLOW, type Grid } from '../grid/grid';
import { SEA, STILT, type Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT, SEA_Y, STILT_DEPTH } from '../config';
import { stiltTemplate } from '../modules/stilts';
import { groundTemplate } from '../modules/build';
import { GROUND_BASE, groundStates, pickGround } from '../modules/select';

const FH = FLOOR_HEIGHT;
const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const shallowVerts = (g: Grid, occ: Occupancy) => Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => occ.shallow(v));

describe('houses in the shallows (#35): buildable rules per terrain class', () => {
  it('a house or shop can stand on land and in the shallows, never in deep water; roads and rivers stay on land', () => {
    const w = createWorld(new Scene(), 1, 10), { grid: g, occ } = w;
    let land = 0, shallow = 0, deep = 0, boundaryShallow = 0;
    for (let v = 0; v < g.vertexCount; v++) {
      const t = g.terrain[v]!;
      if (t === DEEP) { deep++; expect(occ.canAdd(v, 'house'), `deep ${v}`).toBe(false); expect(occ.addHouse(v)).toBe(false); expect(occ.addHouse(v, true)).toBe(false); }
      if (t === SHALLOW) {
        if (g.boundary[v]) { boundaryShallow++; expect(occ.canAdd(v, 'house')).toBe(false); continue; }
        shallow++;
        expect(occ.canAdd(v, 'house'), `shallow ${v}`).toBe(true);
        expect(occ.canAdd(v, 'road')).toBe(false);
        expect(occ.canAdd(v, 'river')).toBe(false);
        expect(occ.addRoad(v)).toBe(false);
        expect(occ.addRiver(v)).toBe(false);
        expect(occ.ground(v)).toBe(SEA);
      }
      if (t === LAND && occ.buildable(v)) { land++; expect(occ.canAdd(v, 'house')).toBe(true); expect(occ.canAdd(v, 'road')).toBe(true); }
    }
    expect(land).toBeGreaterThan(100);
    expect(shallow).toBeGreaterThan(40);
    expect(deep + boundaryShallow).toBeGreaterThanOrEqual(0);
    w.dispose();
  });

  it('a shallow vertex holds a stack (house and shop), is STILT ground while built, and is the sea again when the last floor goes', () => {
    const w = createWorld(new Scene(), 2, 10), { grid: g, occ } = w, v = shallowVerts(g, occ)[5]!;
    expect(occ.addHouse(v)).toBe(true);
    expect(occ.ground(v)).toBe(STILT);
    expect(occ.addHouse(v, true)).toBe(true);
    expect(occ.isShopCell(v, 1)).toBe(true);
    for (let i = occ.floors(v); i < occ.maxFloors; i++) expect(occ.addHouse(v)).toBe(true);
    expect(occ.addHouse(v)).toBe(false); // the cap
    expect(occ.removeAt(v, 2)).toBe(true); // a gap, the floors above stay up
    expect(occ.isGap(v, 2)).toBe(true);
    while (occ.removeTop(v));
    expect(occ.ground(v)).toBe(SEA);
    expect(occ.floors(v)).toBe(0);
    w.dispose();
  });

  it('the paving beside a stilt house is the paving beside a house; the alphabet is total with the new state', () => {
    const seen = new Set<number>();
    for (let c = 0; c < GROUND_BASE ** 4; c++) {
      const canon = pickGround(groundStates(c)).canon, kind = pickGround(canon).kind;
      if (seen.has(kind)) continue;
      seen.add(kind);
      const as1 = canon.map((x) => (x === STILT ? 1 : x)) as unknown as typeof canon;
      const a = groundTemplate(canon), b = groundTemplate(as1);
      expect(a.pos.length).toBe(a.slot.length * 9);
      expect(a.pos.every(Number.isFinite)).toBe(true);
      expect(Array.from(a.pos)).toEqual(Array.from(b.pos));
      expect(a.slot.length > 0).toBe(canon.some((x) => x === 2 || x === 3 || x === 4));
    }
  });
});

describe('stilt foundation geometry (#35)', () => {
  it('posts are one fixed length from the floor line to STILT_DEPTH, every other part lies at or under the floor line, and the soffit is closed at y = 0', () => {
    const t = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], { ground: false, lod: false, mid: false, posts: 1, sink: 1, hang: true });
    expect(t.posts!.length).toBe(2); // the post under the deck and the pile at the convex corner
    for (const p of t.posts!) expect(p.z * FH).toBeCloseTo(-STILT_DEPTH, 6);
    let zmax = -Infinity, zmin = Infinity, soffit = 0;
    for (let i = 0; i < t.pos.length; i += 9) {
      const zs = [t.pos[i + 2]!, t.pos[i + 5]!, t.pos[i + 8]!];
      zmax = Math.max(zmax, ...zs); zmin = Math.min(zmin, ...zs);
      if (zs.every((z) => Math.abs(z + 0.004 / FH) < 1e-4)) soffit++;
    }
    expect(zmax * FH).toBeLessThan(0.08); // only the pile heads stand above the floor line: the walls and the roof are the building layer's
    expect(zmin * FH).toBeCloseTo(-STILT_DEPTH, 3);
    expect(soffit).toBeGreaterThan(0);
    expect(Array.from(t.pos).every(Number.isFinite)).toBe(true);
    // The far copy keeps the frame in fewer triangles.
    const far = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], { ground: false, lod: true, mid: false, posts: 1, sink: 1, hang: true });
    expect(far.slot.length).toBeGreaterThan(0);
    expect(far.slot.length).toBeLessThan(t.slot.length);
  });
});

describe('stilt houses in the world (#35)', () => {
  /** Every shallow vertex that is not beside the outer boundary gets a house stack of 1 to 4 floors (a 2x2 or larger cluster and lone ones), plus gaps at level 0 here and there. */
  function island(seed: number) {
    const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
    const vs = shallowVerts(g, occ).filter((v) => nbrsOf(g, v).every((n) => !g.boundary[n]));
    vs.forEach((v, i) => { if (i % 3 !== 2) for (let f = 0; f < 1 + (v % 4); f++) occ.addHouse(v, f === 1); });
    vs.forEach((v) => { if (occ.floors(v) >= 3 && v % 7 === 0) occ.removeAt(v, 0); });
    town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
    return { w, vs };
  }

  it('every wet post foot lies at or below the seabed under it and never floats, and the same count gets a foam ring', () => {
    let wet = 0;
    for (const seed of [1, 2, 3]) {
      const { w } = island(seed), { grid, town } = w;
      const feet = town.stiltFeet().filter((f) => f.wet);
      expect(feet.length, `seed ${seed}`).toBeGreaterThan(10);
      for (const f of feet) {
        const bed = grid.seabed.height(f.x, -f.z);
        expect(f.y, `seed ${seed} foot (${f.x.toFixed(2)}, ${f.z.toFixed(2)})`).toBeLessThanOrEqual(bed + 1e-6);
        expect(f.y).toBeLessThan(SEA_Y);
        expect(f.y).toBeCloseTo(-STILT_DEPTH, 5);
        wet++;
      }
      expect(town.wetPosts().length).toBe(feet.length);
      w.dispose();
    }
    expect(wet).toBeGreaterThan(40);
  }, 120000);

  it('the plinth is cut out under stilt houses, no contact shade or skirt hangs over the water, and the geometry is finite', () => {
    const { w, vs } = island(1), { grid, town } = w;
    let built = 0, posts = 0;
    for (const v of vs) if (w.occ.floors(v) > 0 && !w.occ.isGap(v, 0)) {
      built++;
      const x = grid.positions[v * 2]!, z = -grid.positions[v * 2 + 1]!;
      let above = 0, below = 0, deck = 0;
      for (const m of town.group.children) {
        if (!(m instanceof Mesh)) continue;
        const pos = m.geometry.getAttribute('position')!;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i) + m.position.x, py = pos.getY(i) + m.position.y, pz = pos.getZ(i) + m.position.z;
          if (!Number.isFinite(px + py + pz)) throw new Error('non-finite vertex');
          if (Math.hypot(px - x, pz - z) < 0.9) { if (py > 0.01) above++; if (py < -0.2) below++; if (py > -0.02 && py < 0.0005) deck++; }
        }
      }
      expect(above, `vertex ${v} walls`).toBeGreaterThan(0);
      expect(deck, `vertex ${v} soffit`).toBeGreaterThan(0); // the closed underside of the floor, at the floor line
      posts += below;
    }
    expect(posts).toBeGreaterThan(100);
    expect(built).toBeGreaterThan(10);
    w.dispose();
  }, 120000);

  it('storeys, roofs and demolish work over water: a tall stilt stack beside a low one gets a terrace, and demolishing all of it leaves open sea', () => {
    const w = createWorld(new Scene(), 1, 10), { grid, occ, town } = w;
    const v = shallowVerts(grid, occ).find((u) => nbrsOf(grid, u).filter((n) => occ.shallow(n) && nbrsOf(grid, n).every((m) => !grid.boundary[m])).length >= 2 && nbrsOf(grid, u).every((n) => !grid.boundary[n]))!;
    const low = nbrsOf(grid, v).find((n) => occ.shallow(n))!;
    for (let i = 0; i < 5; i++) occ.addHouse(v);
    occ.addHouse(low);
    town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
    expect(town.roofPlan.terrace(low) || town.roofPlan.terrace(v)).toBeTruthy();
    expect(town.buildings.some((b) => b.vertices.includes(v) && b.floors === 5)).toBe(true);
    // A middle storey demolished: the floors above stand on stilts, as on land.
    expect(town.edit(v, 'remove', () => occ.removeAt(v, 2), 0)).toBe(true);
    town.update(1000); town.flush();
    expect(occ.floors(v)).toBe(5);
    expect(occ.isGap(v, 2)).toBe(true);
    // A ground storey demolished over water: its posts still reach the seabed.
    expect(town.edit(v, 'remove', () => occ.removeAt(v, 0), 0)).toBe(true);
    town.update(2000); town.flush();
    expect(town.stiltFeet().filter((f) => f.wet && f.level === 0).length).toBeGreaterThan(0);
    for (const u of [v, low]) while (occ.removeTop(u));
    town.rebuildAll(); town.update(3000); town.flush();
    expect(occ.ground(v)).toBe(SEA);
    expect(town.stiltFeet().length).toBe(0);
    w.dispose();
  }, 120000);

  it('a stilt house has a door only on a wall that faces a land road (a walkable surface); beside open water it has none', () => {
    const w = createWorld(new Scene(), 1, 10), { grid, occ, town } = w;
    const pairs: [number, number][] = [];
    for (let v = 0; v < grid.vertexCount; v++) if (occ.shallow(v)) for (const n of nbrsOf(grid, v)) if (occ.buildable(n) && occ.shallow(v)) pairs.push([v, n]);
    expect(pairs.length).toBeGreaterThan(0);
    const [s, land] = pairs[0]!;
    occ.addHouse(s);
    town.rebuildAll();
    expect(town.buildings.find((b) => b.vertices.includes(s))!.door).toBeNull();
    occ.addRoad(land);
    town.rebuildAll();
    const b = town.buildings.find((x) => x.vertices.includes(s))!;
    expect(b.door).not.toBeNull();
    expect(b.door!.v).toBe(s);
    expect(b.door!.n).toBe(land);
    w.dispose();
  }, 60000);
});

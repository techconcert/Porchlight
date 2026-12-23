import { describe, expect, it } from 'vitest';
import { Mesh, Scene } from 'three';
import { createWorld } from '../world';
import { DEEP, LAND, SHALLOW, type Grid } from '../grid/grid';
import { SEA, STILT, type Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT, SEA_Y, STILT_DEPTH } from '../config';
import { stiltTemplate } from '../theme/testing';
import { groundTemplate } from '../theme/testing';
import { GROUND_BASE, groundStates, pickGround } from '../modules/select';

const FH = FLOOR_HEIGHT;
const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const shallowVerts = (g: Grid, occ: Occupancy) => Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => occ.shallow(v));

describe('houses in the shallows (#35): buildable rules per terrain class', () => {
  it('a house or shop can stand on land and in the shallows, never in deep water; rivers stay on land (roads reach the shallows only as causeways, causeway.test.ts)', () => {
    const w = createWorld(new Scene(), 1, 10, undefined, undefined, true), { grid: g, occ } = w;
    let land = 0, shallow = 0, deep = 0, boundaryShallow = 0;
    for (let v = 0; v < g.vertexCount; v++) {
      const t = g.terrain[v]!;
      if (t === DEEP) { deep++; expect(occ.canAdd(v, 'house'), `deep ${v}`).toBe(false); expect(occ.addHouse(v)).toBe(false); expect(occ.addHouse(v, true)).toBe(false); }
      if (t === SHALLOW) {
        if (g.boundary[v]) { boundaryShallow++; expect(occ.canAdd(v, 'house')).toBe(false); continue; }
        shallow++;
        expect(occ.canAdd(v, 'house'), `shallow ${v}`).toBe(true);
        expect(occ.canAdd(v, 'river')).toBe(false);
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

  it('the first floor over water stands on an open stilt storey (level 0, counted in the floor cap); demolish takes floors down and the stilts with the last one', () => {
    const w = createWorld(new Scene(), 2, 10, undefined, undefined, true), { grid: g, occ } = w, v = shallowVerts(g, occ)[5]!;
    expect(occ.addHouse(v)).toBe(true);
    expect(occ.floors(v)).toBe(2);
    expect(occ.ground(v)).toBe(STILT);
    expect(occ.isGap(v, 0)).toBe(true);
    expect(occ.stilted(v, 0)).toBe(true);
    expect([0, 1, 2].map((l) => occ.corner(v, l))).toEqual([0, 2, 1]); // open storey, wall, roof
    expect(occ.fillGap(v, 0)).toBe(false); // the stilt storey is never filled in
    expect(occ.removeAt(v, 0)).toBe(false);
    expect(occ.addHouse(v, true)).toBe(true);
    expect(occ.isShopCell(v, 2)).toBe(true);
    for (let i = occ.floors(v); i < occ.maxFloors; i++) expect(occ.addHouse(v)).toBe(true);
    expect(occ.floors(v)).toBe(occ.maxFloors);
    expect(occ.addHouse(v)).toBe(false); // the cap includes the stilt storey
    expect(occ.removeAt(v, 3)).toBe(true); // a middle storey: a gap, the floors above stay up
    expect(occ.isGap(v, 3)).toBe(true);
    expect(occ.storeyAt(v, 0)).toBe(1); // a hit on the posts picks the first floor
    while (occ.floors(v) > 2) expect(occ.removeTop(v)).toBe(true);
    expect(occ.floors(v)).toBe(2);
    expect(occ.removeTop(v)).toBe(true); // the last floor takes the stilts with it
    expect(occ.floors(v)).toBe(0);
    expect(occ.ground(v)).toBe(SEA);
    expect(occ.isGap(v, 0)).toBe(false);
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
      expect(a.slot.length > 0).toBe(canon.some((x) => x === 2 || x === 3 || x === 4 || x === 8));
    }
  }, 300_000);
});

describe('stilt frame over water (#35)', () => {
  it('a sunk post is one fixed length from the seabed depth up to the soffit, with the same girders, braces and coping as a #30 gap', () => {
    const o = { ground: true, lod: false, mid: false, posts: 1 };
    const t = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], { ...o, sink: 1 }), land = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], o);
    expect(t.posts!.length).toBe(1);
    expect(t.posts![0]!.z * FH).toBeCloseTo(-STILT_DEPTH, 6);
    expect(t.posts![0]!.top! * FH).toBeGreaterThan(FH - 0.01); // up to the soffit
    let zmax = -Infinity, zmin = Infinity;
    for (let i = 0; i < t.pos.length; i += 3) { zmax = Math.max(zmax, t.pos[i + 2]!); zmin = Math.min(zmin, t.pos[i + 2]!); }
    expect(zmax).toBeLessThanOrEqual(1.001);
    expect(zmin * FH).toBeCloseTo(-STILT_DEPTH, 3);
    expect(Array.from(t.pos).every(Number.isFinite)).toBe(true);
    // The same parts as the land frame (soffit, band, girder, brace): the sunk post only differs in length and has no stone foot.
    expect(t.slot.length).toBeGreaterThan(land.slot.length * 0.7);
    const far = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], { ...o, lod: true, sink: 1 });
    expect(far.slot.length).toBeGreaterThan(0);
    expect(far.slot.length).toBeLessThan(t.slot.length);
  });
});

describe('stilt houses in the world (#35)', () => {
  /** Every shallow vertex that is not beside the outer boundary gets a house stack of 1 to 4 floors (a 2x2 or larger cluster and lone ones), plus gaps at level 0 here and there. */
  function island(seed: number) {
    const w = createWorld(new Scene(), seed, 10, undefined, undefined, true), { grid: g, occ, town } = w;
    const vs = shallowVerts(g, occ).filter((v) => nbrsOf(g, v).every((n) => !g.boundary[n]));
    vs.forEach((v, i) => { if (i % 3 !== 2) for (let f = 0; f < 1 + (v % 4); f++) occ.addHouse(v, f === 1); });
    vs.forEach((v) => { if (occ.floors(v) >= 4 && v % 7 === 0) occ.removeAt(v, 2); });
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
        expect(f.top - SEA_Y, `seed ${seed} post top`).toBeGreaterThanOrEqual(0.6); // clearly visible between the water and the soffit
        wet++;
      }
      expect(town.wetPosts().length).toBe(feet.length);
      w.dispose();
    }
    expect(wet).toBeGreaterThan(40);
  }, 300_000);

  it('stilt houses have an open stilt storey with the soffit at the first floor line, no plinth band, and finite geometry', () => {
    const { w, vs } = island(1), { grid, town } = w;
    let built = 0, posts = 0;
    for (const v of vs) if (w.occ.floors(v) > 0) {
      built++;
      const x = grid.positions[v * 2]!, z = -grid.positions[v * 2 + 1]!;
      let above = 0, below = 0, deck = 0;
      for (const m of town.group.children) {
        if (!(m instanceof Mesh)) continue;
        const pos = m.geometry.getAttribute('position')!;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i) + m.position.x, py = pos.getY(i) + m.position.y, pz = pos.getZ(i) + m.position.z;
          if (!Number.isFinite(px + py + pz)) throw new Error('non-finite vertex');
          if (Math.hypot(px - x, pz - z) < 0.9) { if (py > FH + 0.01) above++; if (py < -0.2) below++; if (Math.abs(py - (FH - 0.004)) < 0.006) deck++; }
        }
      }
      expect(above, `vertex ${v} walls`).toBeGreaterThan(0);
      expect(deck, `vertex ${v} soffit`).toBeGreaterThan(0); // the closed underside of the floor, at the floor line
      posts += below;
    }
    expect(posts).toBeGreaterThan(100);
    expect(built).toBeGreaterThan(10);
    w.dispose();
  }, 300_000);

  it('storeys, roofs and demolish work over water: a tall stilt stack beside a low one gets a terrace, a middle gap keeps the frame, and demolishing all of it leaves open sea', () => {
    const w = createWorld(new Scene(), 1, 10, undefined, undefined, true), { grid, occ, town } = w;
    const v = shallowVerts(grid, occ).find((u) => nbrsOf(grid, u).filter((n) => occ.shallow(n) && nbrsOf(grid, n).every((m) => !grid.boundary[m])).length >= 2 && nbrsOf(grid, u).every((n) => !grid.boundary[n]))!;
    const low = nbrsOf(grid, v).find((n) => occ.shallow(n))!;
    for (let i = 0; i < 5; i++) occ.addHouse(v);
    occ.addHouse(low);
    town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
    expect(occ.floors(v)).toBe(6);
    expect(town.roofPlan.terrace(low) || town.roofPlan.roof(low).kind === 'lean').toBe(true); // (a step: a deck, or in the Bay often a lean-to against the taller wall)
    expect(town.buildings.some((b) => b.vertices.includes(v) && b.floors === 6)).toBe(true);
    const wet0 = town.stiltFeet().filter((f) => f.wet && f.level === 0).length;
    expect(wet0).toBeGreaterThan(0);
    expect(town.edit(v, 'remove', () => occ.removeAt(v, 3), 0)).toBe(true);
    town.update(1000); town.flush();
    expect(occ.isGap(v, 3)).toBe(true);
    expect(town.stiltFeet().filter((f) => f.wet && f.level === 0).length).toBe(wet0);
    for (const u of [v, low]) while (occ.removeTop(u));
    town.rebuildAll(); town.update(3000); town.flush();
    expect(occ.ground(v)).toBe(SEA);
    expect(town.stiltFeet().length).toBe(0);
    w.dispose();
  }, 300_000);

  it('a stilt house has no door (nothing walkable reaches the first floor until piers, #36), beside a land road too', () => {
    const w = createWorld(new Scene(), 1, 10, undefined, undefined, true), { grid, occ, town } = w;
    const pair = Array.from({ length: grid.vertexCount }, (_, v) => v).flatMap((v) => (occ.shallow(v) ? nbrsOf(grid, v).filter((n) => occ.buildable(n)).map((n) => [v, n] as const) : []))[0]!;
    occ.addRoad(pair[1]);
    occ.addHouse(pair[0]);
    town.rebuildAll();
    expect(town.buildings.find((b) => b.vertices.includes(pair[0]))!.door).toBeNull();
    w.dispose();
  }, 300_000);
});

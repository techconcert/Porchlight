import { describe, expect, it } from 'vitest';
import { Mesh, Scene } from 'three';
import { createWorld } from '../world';
import { FLOOR_HEIGHT } from '../config';
import { stiltTemplate } from '../modules/stilts';

const FH = FLOOR_HEIGHT;
/** A road vertex with a free interior neighbour pair: houses go beside the road. */
function setup() {
  const w = createWorld(new Scene(), 1, 10), { grid } = w;
  const nb = (v: number) => { const o = new Set<number>(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]!); o.add(grid.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
  const v = Array.from({ length: grid.vertexCount }, (_, i) => i).find((i) => !grid.boundary[i] && nb(i).every((n) => !grid.boundary[n] && nb(n).every((m) => !grid.boundary[m])))!;
  return { w, v, nbrs: nb(v) };
}

describe('stilts (#30): gaps in a stack', () => {
  it('occupancy: a middle storey becomes a gap, the top stays, gaps never end a stack', () => {
    const { w, v } = setup(), o = w.occ;
    for (let i = 0; i < 6; i++) o.addHouse(v, i === 2);
    expect(o.removeAt(v, 2)).toBe(true);
    expect(o.floors(v)).toBe(6);
    expect([0, 1, 2, 3].map((l) => o.corner(v, l))).toEqual([2, 2, 0, 2]);
    expect(o.isGap(v, 2)).toBe(true);
    expect(o.isShopCell(v, 2)).toBe(false);
    expect(o.removeAt(v, 2)).toBe(false); // already open
    expect(o.storeyAt(v, 2)).toBe(3); // a gap resolves to the floor above it
    expect(o.storeyAt(v, 99)).toBe(5);
    o.removeAt(v, 3); // two open levels
    expect(o.removeTop(v)).toBe(true);
    expect(o.floors(v)).toBe(5);
    expect(o.removeTop(v)).toBe(true);
    expect(o.floors(v)).toBe(2); // the top went and the gaps under it went with it
    expect(o.isGap(v, 2)).toBe(false);
    expect(o.addHouse(v)).toBe(true);
    expect(o.solid(v, 2)).toBe(true);
    w.dispose();
  });

  it('support geometry: posts, soffit and beams exist in a gap cell and carry no floor above the top', () => {
    const t = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], { ground: false, lod: false, mid: false });
    expect(t.slot.length).toBeGreaterThan(40);
    let zmax = 0, down = 0;
    for (let i = 0; i < t.pos.length; i += 9) { zmax = Math.max(zmax, t.pos[i + 2]!, t.pos[i + 5]!, t.pos[i + 8]!); if (t.pos[i + 2] === t.pos[i + 5] && t.pos[i + 2] === t.pos[i + 8] && t.pos[i + 2]! > 0.9) down++; }
    expect(zmax).toBeLessThanOrEqual(1.001);
    expect(down).toBeGreaterThan(0); // soffit triangles at the floor line
    const none = stiltTemplate(0, 0, [0, 0, 0, 0], [0, 0, 0, 0], { ground: false, lod: false, mid: false });
    expect(none.slot.length).toBe(0);
  });

  it('a gap shows stilts in the world, keeps the roof and terrace plan, and gives no floating door', () => {
    const { w, v, nbrs } = setup(), { occ, town } = w, road = nbrs[0]!, low = nbrs[1]!;
    occ.addRoad(road);
    for (let i = 0; i < 5; i++) occ.addHouse(v);
    occ.addHouse(low);
    town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
    const roofBefore = JSON.stringify(town.roofPlan.roof(v)), terraceBefore = [town.roofPlan.terrace(v), town.roofPlan.terrace(low)];
    const doorsBefore = town.buildings.filter((b) => b.door).length;
    expect(doorsBefore).toBeGreaterThan(0);
    const near = (y0: number, y1: number) => {
      let n = 0;
      const x = w.grid.positions[v * 2]!, z = -w.grid.positions[v * 2 + 1]!;
      for (const m of town.group.children) {
        if (!(m instanceof Mesh)) continue;
        const pos = m.geometry.getAttribute('position')!;
        for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + m.position.y; if (y > y0 && y < y1 && Math.hypot(pos.getX(i) + m.position.x - x, pos.getZ(i) + m.position.z - z) < 0.13) n++; }
      }
      return n;
    };
    const solidPosts = near(2 * FH - 0.02, 3 * FH + 0.02);
    town.edit(v, 'remove', () => occ.removeAt(v, 2), 0); town.update(1000); town.flush();
    const open = near(2 * FH - 0.02, 3 * FH + 0.02);
    expect(open).toBeGreaterThan(0);
    expect(solidPosts).toBe(0); // before the gap nothing stands at the vertex (it is inside the wall)
    expect(occ.floors(v)).toBe(5);
    expect(JSON.stringify(town.roofPlan.roof(v))).toBe(roofBefore);
    expect([town.roofPlan.terrace(v), town.roofPlan.terrace(low)]).toEqual(terraceBefore);
    // Ground floor gone: the floors above hang on stilts and nothing can reach them, so no door.
    town.edit(v, 'remove', () => occ.removeAt(v, 0), 0); town.update(2000); town.flush();
    expect(occ.isGap(v, 0)).toBe(true);
    for (const b of town.buildings) if (b.door) expect(occ.solid(b.door.v, 0)).toBe(true);
    const stilted = town.buildings.filter((b) => b.vertices.includes(v) && b.id >= w.grid.vertexCount);
    expect(stilted.length).toBeGreaterThan(0);
    for (const b of stilted) expect(b.door).toBeNull();
    w.dispose();
  }, 60000);
});

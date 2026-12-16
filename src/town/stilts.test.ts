import { describe, expect, it } from 'vitest';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import { createWorld } from '../world';
import { FLOOR_HEIGHT } from '../config';
import { stiltTemplate } from '../theme/testing';

const FH = FLOOR_HEIGHT;
/** A road vertex with a free interior neighbour pair: houses go beside the road. */
function setup() {
  const w = createWorld(new Scene(), 1, 10), { grid } = w;
  const nb = (v: number) => { const o = new Set<number>(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]!); o.add(grid.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
  const v = Array.from({ length: grid.vertexCount }, (_, i) => i).find((i) => grid.terrain[i] === 0 && nb(i).every((n) => grid.terrain[n] === 0 && nb(n).every((m) => grid.terrain[m] === 0)))!;
  return { w, v, nbrs: nb(v) };
}

describe('stilts (#30): gaps in a stack', () => {
  it('occupancy: a middle storey becomes a gap, the top stays, gaps never end a stack', () => {
    const { w, v } = setup(), o = w.occ;
    for (let i = 0; i < 6; i++) o.addHouse(v, i === 2);
    expect(o.removeAt(v, 2)).toBe(true);
    expect(o.floors(v)).toBe(6);
    expect([0, 1, 2, 3].map((l) => o.corner(v, l))).toEqual([2, 2, 1, 2]);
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

  it('every occupied storey with an empty level above it is capped (roof level), never open-topped', () => {
    const { w, v, nbrs } = setup(), o = w.occ;
    for (const u of [v, ...nbrs]) for (let i = 0; i < 8; i++) o.addHouse(u);
    // Gaps of one and two levels at assorted vertices, including the one above the ground floor.
    o.removeAt(v, 1); o.removeAt(nbrs[0]!, 3); o.removeAt(nbrs[0]!, 4); o.removeAt(nbrs[1]!, 0); o.removeAt(nbrs[1]!, 1); o.removeAt(nbrs[2]!, 6);
    let checked = 0;
    for (const u of [v, ...nbrs]) for (let l = 0; l < o.floors(u); l++) if (o.solid(u, l) && !o.solid(u, l + 1)) { expect(o.corner(u, l + 1), `v${u} level ${l}`).toBe(1); checked++; }
    expect(checked).toBeGreaterThan(6);
    w.dispose();
  });

  it('the cap of a storey under a gap is a terrace deck (tiles on a mortar bed), with the stilts standing on it', () => {
    const { w, v } = setup(), { occ, town } = w;
    for (let i = 0; i < 4; i++) occ.addHouse(v);
    town.rebuildAll();
    occ.removeAt(v, 2);
    town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
    const x = w.grid.positions[v * 2]!, z = -w.grid.positions[v * 2 + 1]!, cap = 2 * FH;
    let deck = 0;
    for (const m of town.group.children) {
      if (!(m instanceof Mesh)) continue;
      const pos = m.geometry.getAttribute('position')!;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + m.position.y; if (Math.abs(y - cap) < 0.012 && Math.hypot(pos.getX(i) + m.position.x - x, pos.getZ(i) + m.position.z - z) < 0.5) deck++; }
    }
    expect(deck).toBeGreaterThan(30); // flagstones, mortar bed and coping at the deck level of the cap
    w.dispose();
  });

  it('support geometry: posts, soffit and beams exist in a gap cell and carry no floor above the top', () => {
    const t = stiltTemplate(1, 1, [2, 0, 0, 0], [0, 0, 0, 0], { ground: false, lod: false, mid: false, posts: 1 });
    expect(t.slot.length).toBeGreaterThan(40);
    let zmax = 0, down = 0;
    for (let i = 0; i < t.pos.length; i += 9) { zmax = Math.max(zmax, t.pos[i + 2]!, t.pos[i + 5]!, t.pos[i + 8]!); if (t.pos[i + 2] === t.pos[i + 5] && t.pos[i + 2] === t.pos[i + 8] && t.pos[i + 2]! > 0.9) down++; }
    expect(zmax).toBeLessThanOrEqual(1.001);
    expect(down).toBeGreaterThan(0); // soffit triangles at the floor line
    const none = stiltTemplate(0, 0, [0, 0, 0, 0], [0, 0, 0, 0], { ground: false, lod: false, mid: false, posts: 0 });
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
  }, 300_000);
});

describe('stilt feet (#30)', () => {
  /** A cluster of tall stacks with assorted gaps (ground floor, one level, two levels, next to low roofs): every post stands on the surface below it (deck, roof or ground). */
  function cluster(seedOffset: number) {
    const { w, v, nbrs } = setup(), { occ, town, grid } = w;
    const ring = new Set<number>([v, ...nbrs]);
    for (const n of nbrs) for (const m of grid.vertexQuads[n]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!))) if (grid.terrain[m] === 0) ring.add(m);
    let i = 0;
    for (const u of ring) { const h = 2 + ((u * 7 + seedOffset) % 6); for (let f = 0; f < (i++ % 5 === 4 ? 1 : h); f++) occ.addHouse(u); }
    for (const u of ring) {
      const r = (u * 13 + seedOffset * 5) % 7, h = occ.floors(u);
      if (h < 3) continue;
      if (r === 0) occ.removeAt(u, 0);
      else if (r === 1 || r === 2) occ.removeAt(u, 1);
      else if (r === 3) { occ.removeAt(u, 1); occ.removeAt(u, 2); }
    }
    town.rebuildAll(); town.pinTier(0); town.update(0); town.flush();
    return w;
  }

  it('every post base sits on the surface below it, within 0.02', () => {
    let posts = 0;
    for (const seed of [0, 1, 2, 3]) {
      const w = cluster(seed), { town } = w, rc = new Raycaster();
      town.group.traverse((m: any) => { if (m.material) m.material.side = 2; });
      const targets = town.group.children.filter((m) => m instanceof Mesh);
      const feet = town.stiltFeet();
      for (const f of feet) {
        posts++;
        // A post standing on the post of the level below is held by it; otherwise the first surface under the foot (deck, roof or the meadow at y = 0) is where the foot must be.
        if (feet.some((g) => g.level === f.level - 1 && Math.hypot(g.x - f.x, g.z - f.z) < 0.02)) continue;
        rc.set(new Vector3(f.x, f.y - 0.004, f.z), new Vector3(0, -1, 0));
        const hit = rc.intersectObjects(targets, true)[0];
        const surface = hit ? f.y - 0.004 - hit.distance : 0;
        expect(Math.abs(f.y - surface), `seed ${seed} post at level ${f.level} (${f.x.toFixed(2)}, ${f.z.toFixed(2)})`).toBeLessThan(0.024);
      }
      w.dispose();
    }
    expect(posts).toBeGreaterThan(20);
  }, 300_000);
});

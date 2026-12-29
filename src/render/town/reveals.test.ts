import { describe, expect, it } from 'vitest';
import { Ray, Scene, Vector3 } from 'three';
import { createWorld } from '../../world';
import { generateTown } from '../../town/generate';
import { setTheme } from '../../theme';
import { cloudTheme } from '../../theme/cloud';
import { lanternTheme } from '../../theme/lantern';
import { SLOT } from '../../modules/kit';
import { newGeo } from './place';

/** The alpine windows are lined and framed in TRIM. A twisted quad used to drop it, and the grass behind showed through the wall beside the pane. */
describe('window openings keep their lining on twisted quads', () => {
  it('cloudrest: every cell with a window has its trim', () => {
    setTheme(cloudTheme);
    let windows = 0;
    const bare: string[] = [];
    for (const seed of [7, 11, 1234]) {
      const w = createWorld(new Scene(), seed, 6, undefined, undefined, true), { grid, occ, town } = w;
      generateTown(grid, occ, (town as any).vertexNeighbors as number[][], seed);
      town.rebuildAll(); town.flush();
      const { slots } = town as any;
      for (let q = 0; q < grid.quadCount; q++) for (let slot = 1; slot < slots; slot++) {
        const g = newGeo(); g.tag = [];
        (town as any).appendCell(q, slot, g, 0);
        // wall windows only: their panes are over 0.2 tall; the small gable lights are laid on the wall, with no hole to line
        const tall = g.tag.some((t, i) => { const y = [g.pos[i * 9 + 1]!, g.pos[i * 9 + 4]!, g.pos[i * 9 + 7]!]; return t === SLOT.GLASS && Math.max(...y) - Math.min(...y) > 0.2; });
        if (!tall) continue;
        windows++;
        if (!g.tag.includes(SLOT.TRIM)) bare.push(`seed ${seed} q${q} s${slot}`);
      }
      w.dispose();
    }
    expect(windows).toBeGreaterThan(200);
    expect(bare).toEqual([]);
  });
});

/** Other worlds still drop TRIM on a twisted quad: that is fine only where a wall stands behind it (Lantern's plank skirt) or where it is a loose ornament of a few centimetres. */
describe('dropped trim leaves no hole', () => {
  it('lantern: near and far, every dropped piece has a surface behind it or is tiny', () => {
    setTheme(lanternTheme);
    const w = createWorld(new Scene(), 7, 6, undefined, undefined, true), { grid, occ, town } = w, t = town as any;
    generateTown(grid, occ, t.vertexNeighbors as number[][], 7);
    town.rebuildAll(); town.flush();
    let cells = 0;
    const holes: string[] = [];
    for (const tier of [0, 2]) for (let q = 0; q < grid.quadCount; q++) for (let slot = 0; slot < t.slots; slot++) {
      const drawn = newGeo(); drawn.tag = [];
      t.appendCell(q, slot, drawn, tier);
      if (!drawn.tag.length) continue;
      const all = newGeo(); all.tag = [];
      const was = [...t.cache.values()].map((tp: any) => [tp, tp.keepTrim]);
      for (const [tp] of was) tp.keepTrim = true;
      t.appendCell(q, slot, all, tier);
      for (const [tp, k] of was) tp.keepTrim = k;
      if (all.tag.length === drawn.tag.length) continue;
      cells++;
      const tri = (g: typeof all, i: number) => [0, 3, 6].map((o) => new Vector3().fromArray(g.pos, i * 9 + o)) as [Vector3, Vector3, Vector3];
      const solid = drawn.tag.map((_, i) => tri(drawn, i));
      let open = 0;
      all.tag.forEach((tag, i) => {
        if (tag !== SLOT.TRIM) return;
        const [a, b, c] = tri(all, i), n = b.clone().sub(a).cross(c.clone().sub(a)), area = n.length() / 2;
        if (area < 2e-4) return;
        const mid = a.clone().add(b).add(c).divideScalar(3), ray = new Ray(mid.clone().addScaledVector(n.normalize(), 0.02), n.clone().negate()), hit = new Vector3();
        if (!solid.some(([x, y, z]) => ray.intersectTriangle(x, y, z, false, hit) && hit.distanceTo(mid) < 0.09)) open += area;
      });
      if (open > 0.006) holes.push(`tier ${tier} q${q} s${slot}: ${open.toFixed(3)}`);
    }
    w.dispose();
    expect(cells).toBeGreaterThan(10);
    expect(holes).toEqual([]);
  }, 600_000);
});

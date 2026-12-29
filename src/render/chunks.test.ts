import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { levelsFor, makeWorldGrid } from '../grid/worldgrid';
import { Occupancy } from '../grid/occupancy';
import { MAX_FLOORS } from '../config';
import { bayTheme } from '../theme/bay';
import { setTheme } from '../theme';
import { oasisTheme } from '../theme/oasis';
import { reddustTheme } from '../theme/reddust';
import { planRegion, roofRegions } from './region';
import { SHELL_SQ, SQ, windowOf, type Win } from './chunks';
import { Sink } from './shells';

const grid = makeWorldGrid(1), occ = new Occupancy(grid, MAX_FLOORS, levelsFor(grid, 1));
// a block of houses wide enough to cross several squares
for (let v = 0; v < grid.vertexCount; v++) if (Math.hypot(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!) < 16) { occ.addHouse(v); occ.addHouse(v); }
const region = () => roofRegions(grid, occ).reduce((a, b) => (b.cells.length > a.cells.length ? b : a));

/** The triangles of a geometry as sorted strings: corners, normals and colours, however they were split up. */
function triangles(g: BufferGeometry, out: string[]): void {
  const ix = g.index!.array, at = (i: number) => ['position', 'normal', 'color', 'aPace'].map((n) => { const a = g.getAttribute(n); return a ? Array.from({ length: a.itemSize }, (_, k) => Math.round(a.array[i * a.itemSize + k]! * 1e4) / 1e4).join(',') : ''; }).join(';');
  for (let i = 0; i < ix.length; i += 3) out.push([at(ix[i]!), at(ix[i + 1]!), at(ix[i + 2]!)].sort().join('|'));
}
const tiles = (size: number): Win[] => { const n = Math.ceil(50 / size), out: Win[] = []; for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) out.push(windowOf(i, j, size)); return out; };
const all: Win = { x0: -1e3, x1: 1e3, z0: -1e3, z1: 1e3, has: () => true };

describe('buildings in pieces cover what the whole does (#255)', () => {
  for (const t of [oasisTheme, reddustTheme]) it(`shells of ${t.id}`, () => {
    setTheme(t);
    const kit = t.build.shells!, r = region(), plan = planRegion(grid, r, kit.inset, kit.blur), loops = plan.loops();
    for (const lod of [0, 1] as const) {
      const paint = (wins: Win[]) => {
        const out: string[] = [];
        for (const win of wins) {
          const sink = new Sink();
          sink.win = win;
          kit.paint({ grid, reg: r, plan, loops, id: r.cells[0]!, ground: r.base - 1, deck: r.base, height: 1, colour: [0.8, 0.8, 0.8], doors: [{ loop: 0, s: 1, garage: false, level: 0 }], open: () => true, lod, sink, glass: () => {} });
          if (sink.ix.length) triangles(sink.geometry(), out);
        }
        return out.sort();
      };
      const whole = paint([all]);
      expect(whole.length).toBeGreaterThan(1000);
      expect(paint(tiles(SHELL_SQ))).toEqual(whole);
    }
    setTheme(bayTheme);
  });
  it('habitats of the Kelp Hollow: hulls, rooms, residents and glass', async () => {
    const { kelpTheme } = await import('../theme/kelp');
    setTheme(kelpTheme);
    const { Scene } = await import('three'), { habitats, planRegionOf } = await import('./domes');
    const build = habitats(new Scene()), r = region(), steps = planRegionOf(grid, r);
    let planned;
    for (;;) { const s = steps.next(); if (s.done) { planned = s.value!; break; } }
    for (const lod of [1, 2] as const) {
      const paint = (wins: Win[]) => {
        const out: string[] = [];
        for (const win of wins) { const b = build(grid, planned, lod, win); for (const g of [...b.solid, ...b.walk, ...b.glass]) triangles(g, out); }
        return out.sort();
      };
      const whole = paint([all]);
      expect(whole.length).toBeGreaterThan(1000);
      expect(paint(tiles(SQ))).toEqual(whole);
    }
    setTheme(bayTheme);
  });
});

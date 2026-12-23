import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../../world';
import { generateTown } from '../../town/generate';
import { setTheme } from '../../theme';
import { bayTheme } from '../../theme/bay';
import { hearthmoorTheme } from '../../theme/hearthmoor';
import { frostfjordTheme } from '../../theme/frostfjord';
import { lanternTheme } from '../../theme/lantern';
import { cloudTheme } from '../../theme/cloud';
import { SLOT } from '../../modules/kit';
import { newGeo, cellWarp } from './place';
import { buildRoof } from '../../theme/bay/kit/roof2';

const NAME = Object.fromEntries(Object.entries(SLOT).map(([k, v]) => [v, k]));

/** Highest roof triangle over (x, z), or -Infinity. */
function roofAt(tris: number[][][], x: number, z: number): number {
  let top = -Infinity;
  for (const [a, b, c] of tris as [number[], number[], number[]][]) {
    const d = (b[2]! - c[2]!) * (a[0]! - c[0]!) + (c[0]! - b[0]!) * (a[2]! - c[2]!);
    if (Math.abs(d) < 1e-10) continue;
    const u = ((b[2]! - c[2]!) * (x - c[0]!) + (c[0]! - b[0]!) * (z - c[2]!)) / d, v = ((c[2]! - a[2]!) * (x - c[0]!) + (a[0]! - c[0]!) * (z - c[2]!)) / d;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) top = Math.max(top, u * a[1]! + v * b[1]! + (1 - u - v) * c[1]!);
  }
  return top;
}

describe('wall parts stay under the roof over them', () => {
  for (const t of [bayTheme, hearthmoorTheme, frostfjordTheme, lanternTheme, cloudTheme]) it(t.id, () => {
    setTheme(t);
    const w = createWorld(new Scene(), 7, 6, undefined, undefined, true), { grid, occ, town } = w;
    const nbrs = (town as any).vertexNeighbors as number[][];
    generateTown(grid, occ, nbrs, 7);
    town.rebuildAll(); town.flush();
    const { pctx, roofCells, slots } = town as any;
    let n = 0;
    const bad = new Map<string, number>(); let parts = 0, verts = 0, worst = 0;
    for (const tier of [0, 1, 2]) for (const [key, up] of roofCells as Map<number, any>) {
      const q = Math.floor(key / slots), slot = (key % slots) - 1;
      if (slot < 1) continue;
      if (++n % 5) continue; // (a fifth of the cells: every kind of roof, fast)
      const g = newGeo(); g.tag = [];
      (town as any).appendCell(q, slot, g, tier);
      const tris = buildRoof([up], [cellWarp(pctx, q, up.slot, up.vid)], tier).tris.filter((tr) => tr[0].n[1] > 0.3).map((tr) => tr.map((v) => v.p));
      for (let i = 0; i < g.tag.length; i++) {
        let over = 0;
        for (let j = 0; j < 3; j++) { const o = i * 9 + j * 3, y = g.pos[o + 1]!, top = roofAt(tris, g.pos[o]!, g.pos[o + 2]!); if (top > -Infinity) { verts++; over = Math.max(over, y - top); } }
        if (over > 0.01) { parts++; worst = Math.max(worst, over); const n = `t${tier} ${NAME[g.tag[i]!] ?? g.tag[i]}`; bad.set(n, (bad.get(n) ?? 0) + 1); }
      }
    }
    console.log(t.id, 'poking tris', parts, 'worst', worst.toFixed(3), JSON.stringify([...bad]), 'checked', verts);
    w.dispose();
    expect(verts).toBeGreaterThan(1000);
    expect(parts).toBe(0);
  }, 60000);
});

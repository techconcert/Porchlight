import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../../world';
import { generateTown } from '../../town/generate';
import { setTheme } from '../../theme';
import { cloudTheme } from '../../theme/cloud';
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

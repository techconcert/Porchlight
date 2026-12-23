import { describe, expect, it } from 'vitest';
import { buildingTemplate } from './build';
import { canonicalKinds, statesOf, type States } from '../../../modules/select';
import { DISTRICT_SIZE } from '../../../config';
import { rules } from '../rules';
import { districtOf, shingleOfDistrict } from '../../../town/district';
import { setShells } from './roof2';

setShells(false); // (these check the per-cell templates the other worlds draw)

const roofStates = canonicalKinds().map((k) => statesOf(k) as States).filter((s) => s.includes(1));

describe('shingle styles', () => {
  it('the three styles give different roofs, in the detail and the light copy', () => {
    const s: States = [1, 0, 0, 0];
    for (const lod of [false, true]) {
      const sig = [0, 1, 2].map((st) => { const t = buildingTemplate(s, 0, { lod, shingle: [st, st, st, st] }); return t.slot.length + ':' + t.shade.slice(0, 60).join(','); });
      expect(new Set(sig).size).toBe(3);
    }
  });
  it('districts: stable, fixed by coordinates, shared inside one district, and weighted', () => {
    expect(districtOf(1.2, -3.4)).toBe(districtOf(1.2, -3.4));
    expect(districtOf(0.1, 0.1)).toBe(districtOf(DISTRICT_SIZE * 0.9, DISTRICT_SIZE * 0.9)); // same coarse square
    expect(districtOf(0.1, 0.1)).not.toBe(districtOf(DISTRICT_SIZE * 1.1, 0.1));
    const count = [0, 0, 0], N = 6000;
    for (let i = 0; i < N; i++) count[shingleOfDistrict(i * 7919 + 13)]!++;
    const total = rules.shingle.weights.reduce((a, b) => a + b, 0);
    rules.shingle.weights.forEach((w, i) => expect(Math.abs(count[i]! / N - w / total)).toBeLessThan(0.05));
  });
});

describe('dormers and chimneys', () => {
  it('footprints never overlap: at most one dormer per cell, none beside a chimney, all apart', () => {
    let dormers = 0, chimneys = 0;
    for (const s of roofStates) for (let seed = 0; seed < 16; seed++) for (const gable of [0, 0x11, 0x22, 0x44, 0x88, 0xff]) for (const [chimney, chimMode, chimSide] of [[-1, 0, 0], [0, 0, 0], [1, 1, 0], [2, 2, 1], [3, 2, 0]] as const) {
      const m = buildingTemplate(s, 0, { seed, gable, chimney, chimMode, chimSide, doorArm: -1 }).marks!;
      dormers += m.dormers.length; chimneys += m.chimneys.length;
      expect(m.dormers.length).toBeLessThanOrEqual(1);
      if (m.chimneys.length) expect(m.dormers.length).toBe(0);
      const all = [...m.dormers, ...m.chimneys];
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i]!.x - all[j]!.x, all[i]!.y - all[j]!.y)).toBeGreaterThan(all[i]!.r + all[j]!.r);
    }
    expect(dormers).toBeGreaterThan(20); // the test is not vacuous
    expect(chimneys).toBeGreaterThan(20);
  }, 300_000); // thousands of templates: roofs build slowly (slab, rim, normals) and rounded corners (round.ts) add cuts; about 60 s
});

describe('shingle assignment in a town', () => {
  it('is per district and per building: connected vertices share a style, and so do buildings of one district', async () => {
    const { Scene } = await import('three');
    const { createWorld } = await import('../../../world');
    const { vertexNeighbors } = await import('../../../grid/grid');
    const w = createWorld(new Scene(), 1, 10);
    const { grid, occ, town } = w;
    for (let v = 0; v < grid.vertexCount; v++) if (v % 3 !== 1) occ.addHouse(v);
    town.rebuildAll();
    const nbrs = vertexNeighbors(grid);
    const byDistrict = new Map<number, Set<number>>();
    const styles = new Set<number>();
    for (let v = 0; v < grid.vertexCount; v++) {
      if (occ.floors(v) === 0) continue;
      styles.add(town.shingleAt(v));
      for (const n of nbrs[v]!) if (occ.floors(n) > 0) expect(town.shingleAt(n)).toBe(town.shingleAt(v));
      // The anchor's district decides: a building (and so every vertex of it) never splits across styles; a single-vertex building follows its own position.
      const d = districtOf(grid.positions[v * 2]!, grid.positions[v * 2 + 1]!);
      if (nbrs[v]!.every((n) => occ.floors(n) === 0)) (byDistrict.get(d) ?? byDistrict.set(d, new Set()).get(d)!).add(town.shingleAt(v));
    }
    for (const set of byDistrict.values()) expect(set.size).toBe(1);
    expect(styles.size).toBeGreaterThan(1);
    w.dispose();
  });
});

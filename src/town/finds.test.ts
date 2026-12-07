import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { vertexNeighbors } from '../grid/grid';
import { WATERLINE } from '../grid/seabed';
import { createWorld } from '../world';
import { generateTown } from './generate';
import { BeachFinds, HERON_FIRST, HERON_STAY, MAX_FINDS, START_FINDS, WASH_EVERY, beachSpots, collectionKey, loadCollection, sandFree, saveCollection } from './finds';

describe('beach finds (#81)', { timeout: 60_000 }, () => {
  const w = createWorld(new Scene(), 1, 10);
  generateTown(w.grid, w.occ, vertexNeighbors(w.grid), 11);

  it('finds a beach all round the island, on the dry sand', () => {
    const spots = beachSpots(w.grid);
    expect(spots.length).toBeGreaterThan(120);
    for (const p of spots) {
      const s = w.grid.seabed.dist(p.x, p.y);
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThan(WATERLINE);
    }
  });

  it('washes things up over time, never past the cap and only on free sand', () => {
    const f = new BeachFinds(w.grid, w.occ, 1);
    expect(f.items.length).toBe(START_FINDS);
    for (let i = 0; i < 20; i++) f.update(WASH_EVERY);
    expect(f.items.length).toBe(MAX_FINDS);
    for (const i of f.items) expect(sandFree(w.grid, w.occ, i.x, i.y)).toBe(true);
    const first = f.items[0]!;
    expect(f.take(first.id)).toBe(first.kind);
    expect(f.take(first.id)).toBeNull();
    expect(f.items.length).toBe(MAX_FINDS - 1);
  });

  it('brings the heron for a while, later', () => {
    const f = new BeachFinds(w.grid, w.occ, 1);
    expect(f.heron()).toBeNull();
    f.update(HERON_FIRST + 1);
    expect(f.heron()).not.toBeNull();
    f.update(HERON_STAY);
    expect(f.heron()).toBeNull();
  });

  it('saves the collection per island and survives a broken entry', () => {
    const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const c = loadCollection(7, store);
    c.shell = 2; c.whale = 1;
    saveCollection(7, c, store);
    expect(loadCollection(7, store)).toEqual(c);
    expect(loadCollection(8, store).shell).toBe(0);
    m.set(collectionKey(7), 'not json');
    expect(loadCollection(7, store).shell).toBe(0);
    expect(loadCollection(7, null).bottle).toBe(0);
  });
});

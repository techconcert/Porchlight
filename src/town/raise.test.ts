import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../world';
import { vertexNeighbors } from '../grid/grid';
import { levelOfHit, vertexOfHit } from '../grid/pick';
import { Plinth } from '../render/plinth';
import { FLOOR_HEIGHT } from '../config';
import { theme } from '../theme';
import { TOOLS } from '../ui/tools';
import { liftTerrain } from './raise';

/** R4.5 Raise and Lower tools, and R4.6 picking on slopes (docs/engine-notes.md 8, 10). */
const world = (seed = 1) => createWorld(new Scene(), seed, 10);
/** First buildable vertex (by index) with nothing on it and every neighbour free, that satisfies `ok`. */
const free = (w: ReturnType<typeof world>, nbrs: number[][], ok: (v: number) => boolean) => {
  for (let v = 0; v < w.grid.vertexCount; v++) if (w.occ.buildable(v) && w.occ.ground(v) === 0 && w.occ.floors(v) === 0 && nbrs[v]!.every((n) => w.occ.floors(n) === 0 && w.occ.ground(n) === 0) && ok(v)) return v;
  return -1;
};

describe('toolbar', () => {
  it('has the spec order, keys and dividers', () => {
    expect(TOOLS.map((t) => t.id)).toEqual(['house', 'shop', 'road', 'pier', 'river', 'tree', 'props', 'field', 'bridge', 'raise', 'lower', 'paint', 'demolish']);
    expect(TOOLS.map((t) => t.key)).toEqual(['1', '2', '3', '4', '5', '6', 'O', '0', '0', '7', '8', '9', 'X']);
    expect(TOOLS.find((t) => t.id === 'demolish')!.alt).toEqual(['Backspace', 'Delete']);
    expect(TOOLS.filter((t) => t.divider).map((t) => t.id)).toEqual(['road', 'river', 'paint']);
  });
});

describe('liftTerrain', { timeout: 30000 }, () => {
  it('raises and lowers a meadow vertex through town.edit and the plinth follows', () => {
    const w = world(), nbrs = vertexNeighbors(w.grid), occ = w.occ;
    const v = free(w, nbrs, (u) => occ.canRaise(u) && occ.canLower(u) && occ.level(u) >= 2);
    expect(v).toBeGreaterThanOrEqual(0);
    const l = occ.level(v), plinth = new Plinth(w.grid, (u) => occ.groundY(u)), version = w.town.version;
    const up = liftTerrain(w, nbrs, v, true, 0)!;
    expect(up).not.toBeNull();
    expect(occ.level(v)).toBe(l + 1);
    expect(w.town.version).toBeGreaterThan(version); // graphs and buildings refresh
    for (const q of w.grid.vertexQuads[v]!) expect(up).toContain(q);
    plinth.setTerrain(up);
    const fresh = new Plinth(w.grid, (u) => occ.groundY(u));
    expect(Array.from(plinth.plinth.getAttribute('position').array)).toEqual(Array.from(fresh.plinth.getAttribute('position').array));
    expect(liftTerrain(w, nbrs, v, false, 0)).not.toBeNull();
    expect(occ.level(v)).toBe(l);
  });

  it('lifts a whole house block as one edit and refuses what the rules refuse', () => {
    const w = world(2), nbrs = vertexNeighbors(w.grid), occ = w.occ;
    const v = free(w, nbrs, (u) => nbrs[u]!.every((n) => occ.buildable(n)) && occ.canAdd(u, 'house') && occ.level(u) === occ.level(nbrs[u]![0]!));
    occ.addHouse(v);
    const block = [v], pair = nbrs[v]!.find((n) => occ.canAdd(n, 'house'))!;
    occ.addHouse(pair);
    block.push(pair);
    const before = block.map((b) => occ.level(b));
    if (occ.canRaise(v)) {
      const qs = liftTerrain(w, nbrs, v, true, 0)!;
      expect(block.map((b) => occ.level(b))).toEqual(before.map((l) => l + 1));
      for (const b of block) for (const q of w.grid.vertexQuads[b]!) expect(qs).toContain(q);
    }
    // A coastal (pinned) vertex is refused: nothing changes.
    const pin = Array.from({ length: w.grid.vertexCount }, (_, u) => u).find((u) => !w.occ.canRaise(u) && w.grid.terrain[u] === 0 && occ.floors(u) === 0)!;
    const l = occ.level(pin);
    expect(liftTerrain(w, nbrs, pin, true, 0)).toBeNull();
    expect(occ.level(pin)).toBe(l);
  });
});

describe('picking on slopes', { timeout: 30000 }, () => {
  it('maps a wall hit on a high hill to its vertex and storey, relative to the ground', () => {
    const w = world(), { grid, occ } = w;
    let v = -1;
    for (let u = 0; u < grid.vertexCount; u++) if (occ.buildable(u) && occ.canAdd(u, 'house') && (v < 0 || occ.level(u) > occ.level(v))) v = u;
    expect(occ.level(v)).toBeGreaterThanOrEqual(4);
    occ.addHouse(v); occ.addHouse(v);
    const g = occ.groundY(v), x = grid.positions[v * 2]!, y = grid.positions[v * 2 + 1]!;
    expect(g + 1.9 * FLOOR_HEIGHT).toBeGreaterThan(2 * FLOOR_HEIGHT + theme().build.roofRise + 0.05); // the old absolute height test would reject the upper storey
    for (const floor of [0, 1]) {
      const h = g + (floor + 0.9) * FLOOR_HEIGHT;
      expect(vertexOfHit(grid, occ, x, y, h, true)).toBe(v);
      expect(levelOfHit(h - g, 0)).toBe(floor);
    }
  });

  it('Demolish on a hill removes the storey under the cursor (heights count from the ground the house stands on)', () => {
    const w = world(), { grid, occ } = w;
    let v = -1;
    for (let u = 0; u < grid.vertexCount; u++) if (occ.buildable(u) && occ.canAdd(u, 'house') && (v < 0 || occ.level(u) > occ.level(v))) v = u;
    expect(occ.level(v)).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < 3; i++) occ.addHouse(v);
    const g = occ.groundY(v), x = grid.positions[v * 2]!, y = grid.positions[v * 2 + 1]!;
    expect(g).toBeGreaterThan(0.5);
    const storeyOf = (hAbs: number) => occ.storeyAt(v, Math.floor(levelOfHit(hAbs - g, 0)));
    for (const k of [0, 1, 2]) {
      const h = g + (k + 0.5) * FLOOR_HEIGHT;
      expect(vertexOfHit(grid, occ, x, y, h, true)).toBe(v);
      expect(storeyOf(h)).toBe(k); // absolute heights would resolve to the top storey (or the roof) here
    }
    expect(occ.removeAt(v, storeyOf(g + 0.5 * FLOOR_HEIGHT))).toBe(true); // the ground storey: leaves a gap, the floors above stay
    expect(occ.floors(v)).toBe(3);
    expect(occ.solid(v, 0)).toBe(false);
    expect(occ.removeAt(v, storeyOf(g + 2.5 * FLOOR_HEIGHT))).toBe(true); // the top storey goes
    expect(occ.floors(v)).toBe(2);
  });

  it('shows no glow where Raise or Lower is refused', () => {
    const w = world(), { grid, occ } = w;
    const pinned = Array.from({ length: grid.vertexCount }, (_, u) => u).find((u) => grid.boundary[u])!;
    expect(occ.canRaise(pinned)).toBe(false);
    expect(occ.canLower(pinned)).toBe(false);
  });
});

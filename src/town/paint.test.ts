import { describe, expect, it } from 'vitest';
import { Color, Scene } from 'three';
import { createWorld } from '../world';
import { theme } from '../theme';
import { vertexNeighbors } from '../grid/grid';
import { swatches } from '../ui/colours';

const fam = (name: string) => theme().palette.wallFamilies.findIndex((f) => f.name === name);
const tonesOf = (name: string) => theme().palette.wallFamilies[fam(name)]!.tones;
const near = (a: readonly number[], hex: number) => { const c = new Color(hex).toArray(); return a.every((x, i) => Math.abs(x - c[i]!) < 0.01); };
const isTone = (rgb: number[], name: string) => tonesOf(name).some((t) => near(rgb, t));

function town() {
  const w = createWorld(new Scene(), 1, 10);
  const vs = Array.from({ length: w.grid.vertexCount }, (_, v) => v).filter((v) => w.occ.buildable(v) && w.grid.vertexQuads[v]!.length === 4).sort((p, q) => Math.hypot(w.grid.positions[p * 2]!, w.grid.positions[p * 2 + 1]!) - Math.hypot(w.grid.positions[q * 2]!, w.grid.positions[q * 2 + 1]!)).slice(0, 250);
  // A two-vertex building of 2 floors, and a lone one far away.
  const a = vs[0]!, b = vertexNeighbors(w.grid)[a]!.find((n) => w.grid.terrain[n] === 0)!;
  const far = vs.find((v) => v !== a && v !== b && Math.hypot(w.grid.positions[v * 2]! - w.grid.positions[a * 2]!, w.grid.positions[v * 2 + 1]! - w.grid.positions[a * 2 + 1]!) > 12)!;
  for (const v of [a, b, far]) for (let i = 0; i < 2; i++) w.occ.addHouse(v);
  w.town.rebuildAll();
  return { w, a, b, far };
}

describe('colour picker and Paint tool (#22)', () => {
  it('offers the on-palette wall families and Auto is the default', () => {
    expect(swatches().length).toBeGreaterThanOrEqual(8);
    for (const s of swatches()) { expect(theme().palette.wallFamilies[s.family]!.weight).toBeGreaterThan(0); expect(s.rgb).toBe(theme().palette.wallFamilies[s.family]!.tones[0]); }
  });

  it('Paint colours every floor of the building clicked, and only that building', () => {
    const { w, a, b, far } = town();
    const before = w.town.wallColour(far, 0);
    expect(w.town.paintBuilding(a, fam('Sky wash'))).toBe(true);
    for (const v of [a, b]) for (const l of [0, 1]) expect(isTone(w.town.wallColour(v, l), 'Sky wash')).toBe(true);
    expect(w.town.wallColour(far, 0)).toEqual(before);
    expect(w.town.paintBuilding(a, fam('Sky wash'))).toBe(false); // nothing to change
    w.dispose();
  });

  it('Auto returns a building to the district palette', () => {
    const { w, a } = town();
    const auto = w.town.wallColour(a, 0);
    w.town.paintBuilding(a, fam('Blush'));
    expect(w.town.wallColour(a, 0)).not.toEqual(auto);
    w.town.paintBuilding(a, -1);
    expect(w.town.wallColour(a, 0)).toEqual(auto);
    w.dispose();
  });

  it('a new floor takes the selected colour, the choice persists through edits, and removing a floor forgets it', () => {
    const { w, far } = town();
    const edit = (v: number) => w.occ.addHouse(v) && (w.occ.setPaint(v, w.occ.floors(v) - 1, fam('Seafoam')), true);
    expect(edit(far)).toBe(true); // third floor, painted
    expect(w.occ.paint(far, 2)).toBe(fam('Seafoam'));
    expect(w.occ.paint(far, 0)).toBe(-1); // the floors under it stay auto
    w.town.rebuildAll();
    expect(isTone(w.town.wallColour(far, 2), 'Seafoam')).toBe(true);
    w.occ.addHouse(far - 1 >= 0 && w.grid.terrain[far - 1] === 0 ? far - 1 : far); // an edit elsewhere (or on top) changes nothing already painted
    w.town.rebuildAll();
    expect(w.occ.paint(far, 2)).toBe(fam('Seafoam'));
    w.occ.removeTop(far);
    expect(w.occ.floors(far)).toBeLessThanOrEqual(3);
    w.occ.removeTop(far); // removed floor, then the painted one if it was on top
    expect(w.occ.paint(far, w.occ.floors(far))).toBe(-1);
    w.dispose();
  });

  it('a new world (Reset map) has no painted floors', () => {
    const { w, a } = town();
    w.town.paintBuilding(a, fam('Peach'));
    w.dispose();
    const fresh = createWorld(new Scene(), 2, 10);
    for (let v = 0; v < fresh.grid.vertexCount; v++) for (let l = 0; l < 10; l++) expect(fresh.occ.paint(v, l)).toBe(-1);
    fresh.dispose();
  });
});

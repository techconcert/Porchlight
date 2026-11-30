import { describe, expect, it } from 'vitest';
import { buildingTemplate, groundTemplate, SLOT } from './build';
import { roofSurface } from './roof';
import { canonicalKinds, pickModule, selectBuilding, statesOf, type States } from './select';

const all81 = Array.from({ length: 81 }, (_, c) => statesOf(c));

describe('module selection', () => {
  it('covers every one of the 81 corner combinations with a valid transform', () => {
    for (const s of all81) {
      const p = pickModule(s);
      expect(p.canon.every((v, k) => v === s[p.perm[k]!])).toBe(true); // perm maps canonical back to the instance
      expect([...p.perm].sort()).toEqual([0, 1, 2, 3]);
    }
  });
  it('covers all 256 bottom/top corner bit combinations', () => {
    for (let b = 0; b < 16; b++) for (let t = 0; t < 16; t++) expect(selectBuilding(b, t)).toBeDefined();
  });
  it('keeps the module set small (21 canonical patterns) and every one has authored geometry', () => {
    const kinds = canonicalKinds();
    expect(kinds).toHaveLength(21);
    for (const k of kinds) {
      const s = statesOf(k) as States;
      for (let variant = 0; variant < 3; variant++) {
        for (const o of [{}, { doorArm: 0, chimney: 0, ground: true }]) {
          const t = buildingTemplate(s, variant, o);
          expect(t.pos.length).toBe(t.slot.length * 9);
          expect(t.pos.every(Number.isFinite)).toBe(true);
          // A building cell has geometry iff it holds a wall or a roof.
          const hasWall = s.some((a, i) => (a === 2) !== (s[(i + 1) % 4] === 2) && Math.max(a, s[(i + 1) % 4]!) === 2);
          expect(t.slot.length > 0).toBe(hasWall || s.includes(1));
        }
      }
      expect(groundTemplate(s).slot.length > 0).toBe(s.includes(2));
    }
  });
  it('gives each building situation at least 3 distinct variants', () => {
    for (const s of [[2, 0, 0, 0], [2, 2, 0, 0], [2, 2, 2, 0]] as States[]) {
      const sizes = new Set([0, 1, 2].map((v) => buildingTemplate(s, v).slot.length + ':' + buildingTemplate(s, v).pos.slice(0, 40).join()));
      expect(sizes.size).toBe(3);
    }
  });
  it('puts a door only where there is a ground wall to hold it', () => {
    const doorTris = (s: States, doorArm: number) => buildingTemplate(s, 0, { doorArm }).slot.filter((x) => x === SLOT.DOOR).length;
    expect(doorTris([2, 0, 0, 0], 0)).toBeGreaterThan(0);
    expect(doorTris([2, 0, 0, 0], -1)).toBe(0);
    expect(doorTris([2, 2, 2, 2], 0)).toBe(0);
  });
  it('roof corners meet exactly across every shared border (no gaps between merged cells)', () => {
    for (const s of all81) {
      for (let k = 0; k < 4; k++) {
        const k1 = (k + 1) % 4;
        if (s[k] !== 1 || s[k1] !== 1) continue;
        const a = roofSurface(s, k, 0), b = roofSurface(s, k1, 0);
        // The shared arm: s = 1 of corner k, t = 1 of corner k+1, both parametrised from the edge midpoint to the centre.
        for (let u = 0; u <= 1.0001; u += 0.25) expect(a.h(1, u)).toBeCloseTo(b.h(u, 1), 9);
      }
    }
  });
  it('the simplified roof copy is far lighter than the detailed one', () => {
    const s: States = [1, 0, 0, 0];
    const full = buildingTemplate(s, 0, { seed: 3 }), lod = buildingTemplate(s, 0, { seed: 3, lod: true });
    expect(lod.slot.length).toBeLessThan(full.slot.length / 3);
    expect(full.shade.length).toBe(full.pos.length / 3);
  });
});

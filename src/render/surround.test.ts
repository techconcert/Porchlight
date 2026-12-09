import { afterEach, describe, expect, it } from 'vitest';
import { MeshLambertMaterial, PerspectiveCamera, Scene } from 'three';
import { theme, setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { hasOpenSea, hasWater } from '../theme/surround';
import { createWorld } from '../world';
import { createSurround } from './surround';
import { createOpenSea } from './opensea';
import { createSeaLife } from './sealife';
import { createFerry } from './ferry';
import { createWildlife } from './wildlife';

const bay = bayTheme;
const plain = { ...bay, surround: { ...bay.surround, kind: 'plain' as const, plain: 0xd8c8a0 }, openSea: { ...bay.openSea, islets: false, lighthouse: false, boats: false, seaLife: false, wildlife: false, ferry: false, cottages: false } };
afterEach(() => setTheme(bay));

describe('surround kinds and absent open sea (R9-TS-04, R9-TS-06)', () => {
  it('the Bay is a sea with everything', () => {
    expect(hasWater()).toBe(true);
    expect(hasOpenSea('islets') && hasOpenSea('boats') && hasOpenSea('lighthouse') && hasOpenSea('seaLife') && hasOpenSea('ferry')).toBe(true);
  });

  it('a plain surround builds a flat disc and every water call is a no-op', () => {
    setTheme(plain);
    expect(hasWater()).toBe(false);
    expect(hasOpenSea('boats')).toBe(false);
    const scene = new Scene(), s = createSurround(scene, createWorld(scene, 1, 10).grid, 500, new MeshLambertMaterial());
    expect(scene.children).toContain(s.shore);
    s.setRiverQuad(0, true); s.setMouth(0, 1, [[0, 1]]); s.setPosts([{ x: 0, z: 0 }]); s.setFoam([]); s.update(s.shoreMaterial.color, 1);
    expect(s.riverAt(0, 0)).toBe(false);
    s.dispose();
    expect(scene.children).not.toContain(s.shore);
  });

  it('the scene still builds with no islets, boats, sea life, wildlife or ferry', () => {
    setTheme(plain);
    const scene = new Scene(), w = createWorld(scene, 1, 10);
    const open = createOpenSea(scene), plan = open.set(1, w.grid, 133);
    expect(plan.islets.length + plan.boats.length).toBe(0);
    expect(plan.lamp).toBeNull();
    const life = createSeaLife(scene);
    expect(life.set(1, w.grid, plan)).toBeNull();
    life.update(1, 1); life.dispose();
    const ferry = createFerry(scene, open);
    w.town.update(0); w.town.flush();
    expect(ferry.refresh(w.grid, w.occ)).toBe(false);
    ferry.update(1, 1);
    const wild = createWildlife(scene, new PerspectiveCamera());
    wild.draw(w.wildlife); expect(wild.drawCalls()).toBe(0);
    open.update(1); open.setLight({ sunI: 0 }); expect(open.stats().triangles).toBeGreaterThanOrEqual(0);
    open.dispose();
  });

  it('a sea theme can leave out only the lighthouse and the cottages', () => {
    setTheme({ ...bay, openSea: { ...bay.openSea, lighthouse: false, cottages: false, boats: false } });
    const scene = new Scene(), w = createWorld(scene, 1, 10), open = createOpenSea(scene), plan = open.set(1, w.grid, 133);
    expect(plan.islets.length).toBeGreaterThan(0);
    expect(plan.lamp).toBeNull();
    expect(plan.boats.length).toBe(0);
    expect(plan.islets.every((i) => i.cottages === 0)).toBe(true);
    open.dispose();
  });

  it('stub kinds fail loudly', () => {
    setTheme({ ...bay, surround: { ...bay.surround, kind: 'cloudSea' } });
    expect(() => createSurround(new Scene(), createWorld(new Scene(), 1, 10).grid, 500, new MeshLambertMaterial())).toThrow(/not built/);
    expect(theme().surround.kind).toBe('cloudSea');
  });
});

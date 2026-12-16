import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld, type World } from '../world';
import { LATTICE_EDGE } from '../config';
import { vertexNeighbors } from '../grid/grid';
import { placeProps } from './props';
import { buildHabitat, Wildlife } from './wildlife';

/** Issue #29: a perched bird sits on the rendered surface at every tier, on every roof type, and follows its perch when an edit changes the roof under it. */
function build(): { w: World; nbrs: number[][]; habitat: () => ReturnType<typeof buildHabitat> } {
  const w = createWorld(new Scene(), 3, 10), { grid, occ } = w, P = grid.positions, nbrs = vertexNeighbors(grid);
  const inner = (v: number) => grid.terrain[v] === 0 && nbrs[v]!.every((n) => grid.terrain[n] === 0);
  const near = (x: number, y: number) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (!inner(v)) continue; const e = Math.hypot(P[v * 2]! - x, P[v * 2 + 1]! - y); if (e < d) { d = e; best = v; } } return best; };
  const E = LATTICE_EDGE / 2;
  // Lone houses of 1 to 3 floors, a row, a hub with its arms (every hub variant over the hash), and a tall block with lower wings (terraces).
  const lone = [[-4, -4], [4, -4], [-4, 4], [4, 4], [0, 8], [8, 0], [-8, 0], [0, -8], [-12, 6], [12, -6], [-6, 12], [6, -12]].map(([x, y]) => near(x! * E, y! * E));
  lone.forEach((v, i) => { for (let f = 0; f < 1 + (i % 3); f++) occ.addHouse(v, false); });
  const hubs = new Set<number>();
  for (let v = 0; v < grid.vertexCount && hubs.size < 24; v++) {
    if (!inner(v) || nbrs[v]!.length < 4 || Math.hypot(P[v * 2]!, P[v * 2 + 1]!) < 6 * E || hubs.size && [...hubs].some((u) => Math.hypot(P[u * 2]! - P[v * 2]!, P[u * 2 + 1]! - P[v * 2 + 1]!) < 5 * E)) continue;
    hubs.add(v); for (const u of [v, ...nbrs[v]!]) for (let f = 0; f < 2; f++) occ.addHouse(u, false);
  }
  const c = near(10 * E, 10 * E);
  for (const u of [c, ...nbrs[c]!]) for (let f = 0; f < (u === c ? 4 : 2); f++) occ.addHouse(u, false);
  w.town.rebuildAll();
  const habitat = () => { const { buildings } = w.data; return buildHabitat(grid, occ, nbrs, placeProps(grid, occ, nbrs, buildings), (v) => (w.town.roofPlan.terrace(v) ? null : w.town.roofPlan.roof(v))); };
  return { w, nbrs, habitat };
}

/** Highest surface of a mesh at (x, z), by vertical ray against its triangles. */
function top(mesh: { geometry: { getAttribute(n: string): { array: ArrayLike<number> }; drawRange: { count: number } } }, x: number, z: number): number | null {
  const p = mesh.geometry.getAttribute('position').array, n = Math.min(p.length / 3, mesh.geometry.drawRange.count);
  let best: number | null = null;
  for (let i = 0; i + 2 < n; i += 3) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!, p[i * 3 + 3]!, p[i * 3 + 4]!, p[i * 3 + 5]!, p[i * 3 + 6]!, p[i * 3 + 7]!, p[i * 3 + 8]!];
    if (Math.max(ax, bx, cx) < x || Math.min(ax, bx, cx) > x || Math.max(az, bz, cz) < z || Math.min(az, bz, cz) > z) continue;
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-12) continue;
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * ay + l2 * by + l3 * cy;
    if (best === null || y > best) best = y;
  }
  return best;
}

describe('bird perches', () => {
  const { w, habitat, nbrs } = build();
  const h = habitat(), roofPerches = h.perches.filter((s) => s.key[0] === 'r');
  type Priv = { near: { mesh: never }[]; chunks: { lod: never | null }[] };
  const priv = w.town as unknown as Priv;

  it('the world is hilly and some roof perches stand on raised ground', () => {
    expect(w.occ.relief).toBe(true);
    expect(roofPerches.filter((s) => w.occ.groundY(Number(s.key.slice(1))) > 0).length).toBeGreaterThan(0);
  });

  it('the town has perches on several roof kinds', () => {
    const kinds = new Set(roofPerches.map((s) => w.town.roofPlan.roof(Number(s.key.slice(1))).kind));
    expect(roofPerches.length).toBeGreaterThan(8);
    expect(kinds.size).toBeGreaterThanOrEqual(3);
  });

  for (const tier of [0, 1, 2]) {
    it(`every roof perch lies on the rendered roof at tier ${tier} (within 7 cm)`, () => {
      w.town.pinTier(tier); w.town.flush();
      const meshes = tier === 2 ? priv.chunks.map((c) => c.lod).filter(Boolean) as never[] : [priv.near[tier]!.mesh];
      for (const s of roofPerches) {
        const hit = Math.max(...meshes.flatMap((m) => [[0, 0], [0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]].map(([dx, dz]) => top(m, s.x + dx!, -s.y + dz!) ?? -1))); // tiles leave joints: the highest of five samples, 1 cm apart (on a steep hub roof a wider spread would read the slope as error)
        expect(hit, s.key).toBeGreaterThan(0);
        expect.soft(Math.abs(s.z - hit), `${s.key} perch ${s.z.toFixed(3)} surface ${hit.toFixed(3)}`).toBeLessThan(0.07);
      }
    }, 300_000);
  }

  it('no perch stands on a terrace deck', () => {
    for (const s of roofPerches) expect(w.town.roofPlan.terrace(Number(s.key.slice(1)))).toBe(false);
  });

  it('a bird follows its perch when an edit raises or lowers the roof under it', () => {
    const wl = new Wildlife(5), roofsOnly = { ...h, perches: roofPerches };
    wl.setHabitat(roofsOnly);
    const b = wl.birds.find((x) => x.spot?.key[0] === 'r')!, v = Number(b.spot!.key.slice(1)), z0 = b.z;
    // A lone vertex far from others: add a floor, rebuild the habitat, the bird sits at the new height.
    const isolated = !nbrs[v]!.some((n) => w.occ.floors(n) > 0);
    if (isolated) {
      w.occ.addHouse(v, false); w.town.rebuildAll();
      wl.setHabitat(habitat());
      const s = wl.birds.find((x) => x === b)!;
      if (s.spot) { expect(s.z).toBeCloseTo(s.spot.z, 6); expect(s.z).not.toBeCloseTo(z0, 2); }
    } else {
      // Not isolated: change the perch height by hand and check the bird snaps to it.
      const moved = { ...roofsOnly, perches: roofPerches.map((p) => (p.key === b.spot!.key ? { ...p, z: p.z + 0.5 } : p)) };
      wl.setHabitat(moved);
      expect(b.z).toBeCloseTo(z0 + 0.5, 6);
    }
  });
});

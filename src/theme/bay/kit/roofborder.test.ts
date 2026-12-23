import { describe, expect, it } from 'vitest';
import { setShells } from './roof2';

setShells(false); // (these check the per-cell templates the other worlds draw)

/**
 * Roofs are seam-free: where two cells share a roof border, the vertices on it (slab nodes, rim top) sit at the same world point and carry the same
 * smooth normal. The test builds a real town, takes the detail meshes of all chunks, and compares the normals of up-facing vertices that
 * coincide in space. Every such pair must agree within 5 degrees (rollout stage S2 exit criterion).
 */
/** Builds a town with `fill`, then compares the normals of coincident up-facing roof vertices of neighbouring cells. */
async function borderCheck(fill: (grid: { vertexCount: number; boundary: Uint8Array | boolean[] }, occ: { addHouse(v: number): boolean }, nbrs: (v: number) => number[]) => void) {
  {
    const { Scene, Mesh } = await import('three');
    const { createWorld } = await import('../../../world');
    const w = createWorld(new Scene(), 1, 10);
    const { grid, occ, town } = w;
    fill(grid, occ, (v) => { const out = new Set<number>(); for (const q of grid.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { out.add(grid.quads[q * 4 + (k + 1) % 4]!); out.add(grid.quads[q * 4 + (k + 3) % 4]!); } return [...out]; });
    town.rebuildAll();
    town.pinTier(0);
    town.update(0);
    town.flush();
    const seen = new Map<string, { n: number[]; cell: number }[]>();
    let compared = 0, worst = 0, vi_ = 0, bad = 0; const samples: string[] = [], hist = new Array<number>(10).fill(0);
    for (const m of town.group.children) {
      if (!(m instanceof Mesh) || m.raycast === Mesh.prototype.raycast) continue; // the detail copy only (its raycast is disabled)
      vi_++;
      const pos = m.geometry.getAttribute('position')!, nor = m.geometry.getAttribute('normal')!, sm = m.geometry.getAttribute('sm');
      if (!nor || !sm) continue;
      for (let i = 0; i < pos.count; i++) {
        const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
        if (sm.getX(i) !== 1 || ny < 0.3) continue; // slab and rim vertices (tiles carry sm = 2)
        const key = [pos.getX(i) + m.position.x, pos.getY(i) + m.position.y, pos.getZ(i) + m.position.z].map((x) => Math.round(x * 2000)).join(',');
        (seen.get(key) ?? seen.set(key, []).get(key)!).push({ n: [nx, ny, nz], cell: vi_ });
      }
    }
    for (const [key, list] of seen) {
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
        const A = list[a]!.n, B = list[b]!.n;
        const ang = (Math.acos(Math.min(1, Math.max(-1, A[0]! * B[0]! + A[1]! * B[1]! + A[2]! * B[2]!))) * 180) / Math.PI;
        compared++; if (ang > worst) worst = ang; if (ang > 5) { bad++; hist[Math.min(9, Math.floor(ang / 5))]!++; if (ang > worst - 0.01) samples.splice(0, samples.length, `${key} ${A.map((x) => x.toFixed(2))} | ${B.map((x) => x.toFixed(2))} ${ang.toFixed(0)}`); }
      }
    }
    // eslint-disable-next-line no-console
    console.log(`roof border normals: ${compared} coincident pairs, worst angle ${worst.toFixed(2)} degrees`);
    if (bad) console.log(`bad pairs ${bad} hist ${hist}\n` + samples.join('\n'));
    expect(compared).toBeGreaterThan(200); // not vacuous
    expect(worst).toBeLessThan(5);
    w.dispose();
  }
}

describe('roofs: normals at cell borders', () => {
  it('coincident roof vertices of neighbouring cells agree within 5 degrees', async () => {
    await borderCheck((grid, occ) => {
      for (let v = 0; v < grid.vertexCount; v++) if (v % 3 !== 1) occ.addHouse(v);
      for (let v = 0; v < grid.vertexCount; v += 7) occ.addHouse(v);
    });
  }, 300_000);
  it('stay seam-free around hubs of every variant (star, bell, lantern, courtyard, crossing gables)', async () => {
    await borderCheck((grid, occ, nbrs) => {
      for (let v = 0, n = 0; v < grid.vertexCount && n < 30; v++) {
        const arms = nbrs(v);
        if (grid.boundary[v] || arms.length < 4 || arms.some((a) => grid.boundary[a])) continue;
        for (const u of [v, ...arms]) occ.addHouse(u);
        n++; v += 12; // keep the hubs apart
      }
    });
  }, 300_000);
});

/**
 * Eave closure: the wall top is level with the eave (height 0), so a roof that dips below it along a wall line lets the plaster, timber or a stone band
 * show above the roof (the periwinkle and cream cracks seen at tower cones). Along every free border the roof surface must stay within the slab drop of 0.
 */
describe('roofs: eaves close over the wall top', () => {
  it('no roof type dips below the wall top along an eave border', async () => {
    const { roofSurface } = await import('./roof');
    const states: number[][] = [];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) for (let d = 0; d < 3; d++) states.push([a, b, c, d]);
    let checked = 0, worst = 0;
    for (const s of states) for (let k = 0; k < 4; k++) {
      if (s[k] !== 1) continue;
      for (const mods of [{ valley: 0, shoulder: 0, tower: 0 }, { valley: 0, shoulder: 0, tower: 1 << k }, { valley: 0, shoulder: 0, tower: 0, prof: 1 << k }]) {
        const S = roofSurface(s as never, k, 0, 0, [1, 1, 1, 1], mods);
        if (S.terrace) continue;
        for (let u = 0; u <= 1.0001; u += 0.05) {
          if (S.eaveS) { const z = S.h(1, u); worst = Math.min(worst, z); checked++; }
          if (S.eaveT) { const z = S.h(u, 1); worst = Math.min(worst, z); checked++; }
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
    expect(worst).toBeGreaterThan(-0.015);
  });
});

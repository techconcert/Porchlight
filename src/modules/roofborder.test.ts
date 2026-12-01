import { describe, expect, it, vi } from 'vitest';

/**
 * STYLE_V2 roofs are seam-free: where two cells share a roof border, the vertices on it (slab nodes, rim top) sit at the same world point and carry the same
 * smooth normal. The test builds a real town with the flag on, takes the detail meshes of all chunks, and compares the normals of up-facing vertices that
 * coincide in space. Every such pair must agree within 5 degrees (rollout stage S2 exit criterion).
 */
describe('STYLE_V2 roofs: normals at cell borders', () => {
  it('coincident roof vertices of neighbouring cells agree within 5 degrees', async () => {
    vi.stubEnv('VITE_STYLE_V2', '1');
    vi.resetModules();
    const { Scene, Mesh } = await import('three');
    const { createWorld } = await import('../world');
    const w = createWorld(new Scene(), 1, 10);
    const { grid, occ, town } = w;
    for (let v = 0; v < grid.vertexCount; v++) if (v % 3 !== 1) occ.addHouse(v);
    for (let v = 0; v < grid.vertexCount; v += 7) occ.addHouse(v);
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
    vi.unstubAllEnvs();
  }, 60000);
});

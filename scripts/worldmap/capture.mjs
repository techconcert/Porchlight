// R15 #219: builds a small cluster of real buildings in each world with the running game and lifts the meshes out (world-space triangles with vertex colours).
// Output: /tmp/wm/<id>.bin (float32: building count, floats per building, then x,y,z,r,g,b per vertex, triangle soup). Env: PORT (5192). Args: world ids (default all).
import fs from 'node:fs';
import { launch } from '../../e2e/fixtures.mjs';

// [x, y, floors] in lattice edges; a later spot next to an earlier one joins it into one longer building. Deterministic.
const RING = [[-2.6, 1.4, 2], [-1, 2.6, 2], [1.4, 2.3, 2], [2.8, 0.6, 2], [-2.8, -0.8, 2], [-1.2, -1.8, 2], [1.2, -1.6, 2], [2.9, -1.6, 2]];
export const CLUSTERS = {
  bay: RING,
  hearthmoor: [[0, 0.3, 4], [0.55, 0.3, 4], [0.3, 0.8, 3], [-3, 1.4, 1], [-1.6, 2.8, 1], [1.2, 2.8, 1], [3.2, 1.2, 1], [-3, -1, 1], [-1.2, -2.2, 1], [1.2, -2.2, 1], [3.2, -1.4, 1]],
  lantern: [[0, 0.8, 5], ...RING],
  frostfjord: [[-0.6, 0.6, 2], [0.4, 0.6, 2], [1.4, 0.6, 2], ...RING.filter((_, i) => i !== 1 && i !== 2)],
  oasis: [[0, 0.6, 3], [1, 0.6, 2], ...RING],
  kelp: [[0, 0.3, 2], [-2.4, 1.4, 1], [2.4, 1.4, 1], [-1.6, -1.8, 1], [1.6, -1.8, 1], [0, 2.8, 1]],
  reddust: [[0, 0.3, 2], [-2.4, 1.2, 1], [2.4, 1.2, 1], [-1.4, -1.8, 1], [1.6, -1.6, 1]],
  cloudrest: [[0, 0, 2], [-1.8, 0.6, 1], [1.8, 0.4, 1], [-0.4, 2, 1], [0.6, -1.8, 1]],
  wildwood: [[-2, 1, 1], [1.6, 1.8, 1], [2.2, -1.2, 1], [-1.4, -1.8, 1]],
};

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CLUSTERS);
fs.mkdirSync('/tmp/wm', { recursive: true });
for (const id of ids) {
  const f = await launch({ port: Number(process.env.PORT ?? 5192), dsf: 1, frozen: true, query: `?world=${id}&worlds=all` });
  const { page, wait } = f;
  try {
    await f.view([0, 8, 6], [0, 1, 0]);
    const n = await page.evaluate((spots) => {
      const p = window.porchlight;
      Object.assign(p.config.TIERS, { r0: 100, r1: 200, cap0: 4000, cap1: 4000, budgetMs: 100 }); // every building in full detail
      p.view.camera.fov = 90; p.view.camera.updateProjectionMatrix(); // nothing culled
      p.resetMap(5);
      const { grid, occ, town, clock } = p, E = p.config.LATTICE_EDGE;
      clock.speed = 0; clock.hour = 13;
      grid.terrain.fill(0);
      for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
      const built = [];
      for (const [x, y, floors] of spots) {
        let best = -1, d = 1e9;
        for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x * E, grid.positions[v * 2 + 1] - y * E); if (e < d) { d = e; best = v; } }
        let k = 0; while (k < floors && occ.addHouse(best, false)) k++;
        if (k) built.push(best);
      }
      town.rebuildAll();
      window.__built = built;
      return built.length;
    }, CLUSTERS[id]);
    await wait(3000);
    await f.view([0, 14, 16], [0, 0, 0]); // (the near tier fills in only after the camera moves: without this every building comes out a bare shell)
    await wait(4000);
    const b64 = await page.evaluate(() => {
      const p = window.porchlight, { grid, config } = p, E = config.LATTICE_EDGE;
      const spots = window.__built.map((v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]]);
      const roots = [p.town.group, ...p.view.scene.children.filter((o) => ['shells', 'domes', 'tubes'].includes(o.name))];
      // spots next to each other are one building; the first spot's group is the hero
      const group = spots.map((_, i) => i);
      for (let n = 0; n < spots.length; n++) spots.forEach(([ax, az], i) => spots.forEach(([bx, bz], j) => { if (Math.hypot(ax - bx, az - bz) < E * 1.3) group[i] = group[j] = Math.min(group[i], group[j]); }));
      const names = [...new Set(group)], outs = names.map(() => []);
      p.view.scene.updateMatrixWorld(true);
      const walk = (o) => {
        if (!o.visible) return;
        if (o.isMesh && o.geometry.attributes.position) {
          const g = o.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index, m = o.material, e = o.matrixWorld.elements;
          if (!(m.visible === false || m.colorWrite === false || (m.isShaderMaterial && m.transparent) || (m.transparent && m.opacity < 0.05))) {
            const total = I ? I.count : P.count, from = g.drawRange.start, to = Math.min(total, from + g.drawRange.count);
            const count = o.isInstancedMesh ? o.count : 1, M = o.matrixWorld.clone(), tint = m.color;
            for (let inst = 0; inst < count; inst++) {
              const T = M.clone();
              if (o.isInstancedMesh) { const a = M.clone(); o.getMatrixAt(inst, a); T.multiply(a); }
              const t = T.elements;
              for (let i = from; i + 2 < to; i += 3) {
                const tri = [];
                for (let k = 0; k < 3; k++) {
                  const j = I ? I.getX(i + k) : i + k, x0 = P.getX(j), y0 = P.getY(j), z0 = P.getZ(j);
                  const c = C ? [C.getX(j), C.getY(j), C.getZ(j)] : [1, 1, 1];
                  const A = g.attributes.aAnchor, ax = A ? A.getX(j) * 64 : 0, ay = A ? A.getY(j) * 64 : 0, az = A ? A.getZ(j) * 64 : 0;
                  if (o.isInstancedMesh && o.instanceColor) { c[0] *= o.instanceColor.getX(inst); c[1] *= o.instanceColor.getY(inst); c[2] *= o.instanceColor.getZ(inst); }
                  const x = x0 + ax, y = y0 + ay, z = z0 + az;
                  tri.push([t[0] * x + t[4] * y + t[8] * z + t[12], t[1] * x + t[5] * y + t[9] * z + t[13], t[2] * x + t[6] * y + t[10] * z + t[14], c[0] * (tint?.r ?? 1), c[1] * (tint?.g ?? 1), c[2] * (tint?.b ?? 1)]);
                }
                // keep what stands above the ground, near a building
                if (Math.max(tri[0][1], tri[1][1], tri[2][1]) < 0.05) continue;
                const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
                let best = -1, d = E * 0.85;
                spots.forEach(([sx, sz], k) => { const e = Math.hypot(cx - sx, cz - sz); if (e < d) { d = e; best = k; } });
                if (best < 0) continue;
                for (const q of tri) outs[names.indexOf(group[best])].push(...q);
              }
            }
          }
        }
        for (const c of o.children) walk(c);
      };
      roots.forEach(walk);
      // header: group count, then each group's float count
      const bytes = new Uint8Array(new Float32Array([outs.length, ...outs.map((o) => o.length), ...outs.flat()]).buffer);
      let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(s);
    });
    fs.writeFileSync(`/tmp/wm/${id}.bin`, Buffer.from(b64, 'base64'));
    console.log(id, 'spots', n, 'tris', Math.round(Buffer.from(b64, 'base64').length / 72), 'errors', f.errors.slice(0, 3));
  } catch (e) { console.log(id, 'FAILED', String(e).slice(0, 300)); }
  await f.close();
}

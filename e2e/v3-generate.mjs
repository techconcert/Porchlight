// #44 gate: Generate world on three seeds. Shots (far, mid at a pier) -> docs/qa/v3-generate-<seed>-<view>.png (DSF 1, day), generation time, and calls/triangles at far and street on seed 1.
// Run: node e2e/v3-generate.mjs. About 1 to 2 minutes in software GL.
import { launch, frameTime } from './fixtures.mjs';
const f = await launch({ port: 5206, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const out = [];
for (const seed of [1, 2, 3]) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1200);
  const ms = await page.evaluate((s) => { const t = performance.now(); window.porchlight.generate(s); return Math.round(performance.now() - t); }, seed + 10);
  await wait(1500); await at(12);
  const info = await page.evaluate(() => {
    const { grid, occ } = window.porchlight; let R = 0, pier = -1, built = 0, stilts = 0, piers = 0;
    for (let v = 0; v < grid.vertexCount; v++) { if (grid.terrain[v] === 0) { R = Math.max(R, Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1])); if (occ.floors(v) > 0) built++; } else { if (occ.hasPier(v)) { piers++; if (pier < 0 || occ.floors(v) > 0) pier = v; } if (occ.floors(v) > 0) stilts++; } }
    return { R, built, stilts, piers, pier: pier < 0 ? null : [grid.positions[pier * 2], -grid.positions[pier * 2 + 1]] };
  });
  const R = info.R, [px, pz] = info.pier ?? [0, 0], B = Math.hypot(px, pz) || 1, d = [px / B, pz / B];
  const cams = { far: [[R * 0.9, R * 1.05, R * 1.55], [0, 0, 0]], mid: [[px + d[0] * 6 - d[1] * 4, 4.5, pz + d[1] * 6 + d[0] * 4], [px - d[0] * 1.5, 0, pz - d[1] * 1.5]] };
  for (const [name, [pos, tgt]] of Object.entries(cams)) { await view(pos, tgt); await wait(1200); await page.screenshot({ path: `docs/qa/v3-generate-${seed}-${name}.png` }); }
  out.push({ seed, generateMs: ms, built: info.built, stilts: info.stilts, piers: info.piers });
  if (seed === 1) for (const [name, pos, tgt] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) { await view(pos, tgt); await wait(1500); out.push({ name, ...(await frameTime(page, 20)) }); }
}
console.log(JSON.stringify({ errors: f.errors, out }));
await f.close();

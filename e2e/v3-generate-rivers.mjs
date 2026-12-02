// Generate world with rivers: far view on two seeds -> docs/qa/v3-generate-rivers-<seed>.png (DSF 1, day), plus river share and bridge count.
// Run: node e2e/v3-generate-rivers.mjs. About 1 minute in software GL.
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5231, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const out = [];
for (const seed of [1, 3]) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1200);
  await page.evaluate((s) => window.porchlight.generate(s), seed + 10);
  await wait(1500); await at(12);
  const info = await page.evaluate(() => {
    const { grid, occ } = window.porchlight; let R = 0, land = 0, rivers = 0, bridges = 0;
    for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0 && !grid.boundary[v]) { land++; R = Math.max(R, Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1])); if (occ.hasRiver(v)) { rivers++; if (occ.isBridge(v)) bridges++; } }
    return { R, share: +(rivers / land).toFixed(3), bridges };
  });
  await view([info.R * 0.9, info.R * 1.05, info.R * 1.55], [0, 0, 0]); await wait(1500);
  await page.screenshot({ path: `docs/qa/v3-generate-rivers-${seed}.png` });
  out.push({ seed, share: info.share, bridges: info.bridges });
}
console.log(JSON.stringify({ errors: f.errors, out }));
await f.close();

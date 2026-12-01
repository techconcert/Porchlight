// S7 hover shots: the glow on a house (build, demolish) at a mid camera, driven by real mouse moves. Run: node e2e/rollout-s7.mjs [prefix]  ->  docs/screenshots/<prefix>-hover-{build,demolish}.png
import { launch, villageTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'ro-s7';
const f = await launch({ v2: true });
const { page, wait, view, at } = f;
await villageTown(page); await wait(1200); await at(15);
const t = await page.evaluate(() => {
  const { grid, occ, config } = window.porchlight, P = grid.positions; let best = -1, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) === 2 && !occ.hasRoad(v)) { const d = Math.hypot(P[v * 2] - 3, P[v * 2 + 1] - 2); if (d < bd) { bd = d; best = v; } }
  return { v: best, x: P[best * 2], z: -P[best * 2 + 1], h: config.FLOOR_HEIGHT };
});
await view([t.x + 2.6, 2.6, t.z + 4.2], [t.x, 0.6, t.z]); await wait(900);
await page.evaluate(() => window.porchlight.town.flush());
for (const [tool, name] of [['house', 'build'], ['demolish', 'demolish']]) {
  await page.evaluate((tool) => window.porchlight.toolbar.select(tool), tool);
  const [x, y] = await page.evaluate(([v, h]) => window.porchlight.project(v, h), [t.v, t.h * 1.3]);
  await page.mouse.move(x - 5, y - 5); await page.mouse.move(x, y); await wait(500);
  await page.screenshot({ path: `docs/screenshots/${prefix}-hover-${name}.png` });
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

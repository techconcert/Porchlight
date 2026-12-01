// S7 shot set (village): default, street, mid, night, roof-colours, hover-build, hover-demolish (hover driven by real mouse moves).
// Run: node e2e/rollout-s7.mjs [prefix]  ->  docs/screenshots/<prefix>-<name>.png (default prefix ro-s7)
import { launch, villageTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'ro-s7';
const f = await launch();
const { page, wait, S, view, at, stats } = f;
const OUT = 'docs/screenshots/';
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const shot = async (name, pos, target, hour = 11) => {
  await at(hour); await view(pos, target); await wait(900);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `${OUT}${prefix}-${name}.png` });
  console.log(name, await stats());
};
await villageTown(page); await wait(1500);
const def = await page.evaluate(() => { const { view } = window.porchlight; return { p: view.camera.position.toArray(), t: view.controls.target.toArray() }; });
await shot('default', def.p, def.t, 10);
await shot('default-night', def.p, def.t, 22.5);
const st = await page.evaluate((S) => {
  const { grid } = window.porchlight, P = grid.positions, road = window.__road;
  const pick = (x, y) => road.reduce((best, v) => (Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y) < Math.hypot(P[best * 2] - x, P[best * 2 + 1] - y) ? v : best), road[0]);
  const a = pick(6 * S, 0), b = pick(P[a * 2] - 3 * S, P[a * 2 + 1]);
  const dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1], l = Math.hypot(dx, dy);
  return { x: P[a * 2], z: -P[a * 2 + 1], dx: dx / l, dz: -dy / l };
}, S);
const sp = [st.x - st.dx * 0.5, 0.42, st.z - st.dz * 0.5], stT = [st.x + st.dx * 3.5, 0.2, st.z + st.dz * 3.5];
await shot('street', sp, stT, 11);
await shot('night', sp, stT, 22.5);
await shot('mid', [5 * S, 2.6, 6 * S], [0, 0.3, 0], 16.5);
await shot('roof-colours', [2 * S, 7.5, 5 * S], [0, 0, -0.5 * S], 12);
// Hover glow on a two-floor house.
const t = await page.evaluate(() => {
  const { grid, occ, config } = window.porchlight, P = grid.positions; let best = -1, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) === 2 && !occ.hasRoad(v)) { const d = Math.hypot(P[v * 2] - 3, P[v * 2 + 1] - 2); if (d < bd) { bd = d; best = v; } }
  return { v: best, x: P[best * 2], z: -P[best * 2 + 1], h: config.FLOOR_HEIGHT };
});
await at(15); await view([t.x + 2.6, 2.6, t.z + 4.2], [t.x, 0.6, t.z]); await wait(900);
await page.evaluate(() => window.porchlight.town.flush());
for (const [tool, name] of [['house', 'hover-build'], ['demolish', 'hover-demolish']]) {
  await page.evaluate((tool) => window.porchlight.toolbar.select(tool), tool);
  const [x, y] = await page.evaluate(([v, h]) => window.porchlight.project(v, h), [t.v, t.h * 1.3]);
  await page.mouse.move(x - 5, y - 5); await page.mouse.move(x, y); await wait(500);
  await page.screenshot({ path: `${OUT}${prefix}-${name}.png` });
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

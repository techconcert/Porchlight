// Draw calls and triangles against the budget (<=160, <=1.0M), on the town and cameras of views.mjs: far (whole island), play (34), mid (20) and street (12), at noon and 22:00. About a minute.
// Run: WORLD=wildwood PORT=5182 CHROME_PATH=/opt/pw-browsers/chromium node e2e/budget.mjs
import { launch } from './fixtures.mjs';
const world = process.env.WORLD ?? 'bay';
const f = await launch({ port: +(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
const { page, wait, at } = f;
await page.evaluate((sd) => { const { view, generate } = window.porchlight; view.controls.maxDistance = 1000; generate(sd); }, +(process.env.SEED ?? 7));
await wait(2500);
const c = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = { x: 0, y: 0, z: 0 }, d = 1e9, r = 0; for (let v = 0; v < grid.vertexCount; v++) { const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1]; if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(x, y)); if (occ.floors(v) < 1 || grid.boundary[v]) continue; const e = Math.hypot(x, y); if (e < d) { d = e; best = { x, y, z: occ.groundY ? occ.groundY(v) : 0 }; } } return { ...best, r }; });
for (const hour of [12, 22]) for (const [name, dist] of [['far', 0], ['play', 34], ['mid', 20], ['street', 12]]) {
  await at(hour);
  await page.evaluate(([c, dist]) => { const { view } = window.porchlight, d = dist || c.r * 2.6, mid = dist ? c : { x: 0, y: 0, z: 0 }, elev = d < 20 ? 0.6 : 0.75, r = Math.cos(elev) * d, y = mid.z + 0.4; view.follow.on = false; view.camera.position.set(mid.x + Math.sin(0.7) * r, y + Math.sin(elev) * d, -mid.y + Math.cos(0.7) * r); view.controls.target.set(mid.x, y, -mid.y); view.controls.update(); }, [c, dist]);
  await wait(900); await page.evaluate(() => window.porchlight.town.flush()); await wait(700);
  console.log(world, name, `${hour}h`, JSON.stringify(await f.stats()));
}
await f.close();
process.exit(0);

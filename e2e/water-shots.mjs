// #20: water surface shots. Run: node e2e/water-shots.mjs -> docs/screenshots/water-{day,night,close}.png (+ a check that the surface moves between two times).
import { launch, riverTown } from './fixtures.mjs';
const f = await launch({ port: 5192 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await riverTown(page); await wait(1500);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
// Interior water vertex with the most water around it, and a bank vertex (water beside meadow) near it.
const t = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions, adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const water = (v) => occ.hasRiver(v) && !occ.isBridge(v) && !grid.boundary[v];
  const ws = []; for (let v = 0; v < grid.vertexCount; v++) if (water(v)) ws.push({ v, n: [...adj[v]].filter(water).length, x: P[v * 2], y: P[v * 2 + 1] });
  const mid = ws.filter((w) => w.n === adj[w.v].size).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0] ?? ws[0];
  const bank = ws.filter((w) => [...adj[w.v]].some((u) => !water(u) && !grid.boundary[u])).sort((a, b) => Math.hypot(a.x - mid.x, a.y - mid.y) - Math.hypot(b.x - mid.x, b.y - mid.y))[0];
  return { mid, bank };
});
console.log(JSON.stringify(t));
const shot = async (name, hour, pos, tgt) => {
  await at(hour); await view(pos, tgt); await wait(1200);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `docs/screenshots/water-${name}.png` });
};
const { mid, bank } = t;
await shot('day', 11.5, [mid.x + 5, 3.6, -mid.y + 6], [mid.x, 0, -mid.y]);
await shot('night', 22.8, [mid.x + 5, 3.6, -mid.y + 6], [mid.x, 0, -mid.y]);
await shot('close', 11.5, [bank.x + 1.8, 0.9, -bank.y + 1.8], [bank.x, -0.1, -bank.y]);
// Motion check: the same view 2 s apart must differ in the water pixels.
await page.evaluate(() => window.porchlight.clock.speed = 0);
const a = await page.screenshot(), t0 = await page.evaluate(() => performance.now());
await wait(2000);
const b = await page.screenshot();
console.log('frames differ (water moves):', !a.equals(b));
console.log('errors', f.errors);
await f.close(); process.exit(0);

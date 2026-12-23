// Draw calls and triangles against the budget (<= 160 calls, <= 1.0M triangles): the town and cameras of r7-perf-review `frames`, far and mid, at noon and 22h, in about a minute.
// TUBES=30 lays that many tube cells first (worlds with tubes); VENTS=30 as many river cells (vent lines).
// Run: WORLD=bay PORT=5183 CHROME_PATH=/opt/pw-browsers/chromium node e2e/budget.mjs   (WORLD takes a comma-separated list; exit code 1 when one is over)
import { launch } from './fixtures.mjs';

const CAMS = { far: [[38, 34, 44], [0, 0, 0]], mid: [[18, 13, 22], [0, 0.5, 0]] };
let over = false;
for (const world of (process.env.WORLD ?? 'bay').split(',')) {
  const f = await launch({ port: +(process.env.PORT ?? 5183), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait, view, at } = f;
  await page.evaluate(() => { const p = window.porchlight; p.resetMap(5); p.generate(77); p.peds.reset(8); p.clock.hour = 8; p.clock.speed = 4; });
  const tubes = await page.evaluate((n) => { const p = window.porchlight, { grid, occ } = p; let laid = 0; for (let v = 0; v < grid.vertexCount && laid < n; v++) if (!grid.boundary[v] && Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) < 14 && occ.canAddTube(v, 1, 3) && p.edit(v, 'add', () => occ.addTube(v, 1, 3))) laid++; return laid; }, +(process.env.TUBES ?? 0));
  if (tubes) console.log(world, 'tube cells', tubes);
  const vents = await page.evaluate((n) => { const p = window.porchlight, { grid, occ } = p; let laid = 0; for (let v = 0; v < grid.vertexCount && laid < n; v++) if (!grid.boundary[v] && Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) < 16 && !occ.hasRiver(v) && p.edit(v, 'add', () => occ.addRiver(v))) laid++; return laid; }, +(process.env.VENTS ?? 0));
  if (vents) console.log(world, 'river cells', vents);
  await wait(8000); // walkers and cars come out
  for (const hour of [12, 22]) for (const [name, [pos, target]] of Object.entries(CAMS)) {
    await view(pos, target); await at(hour); await wait(700);
    await page.evaluate(() => window.porchlight.town.flush()); await wait(1500);
    const { calls, triangles } = await f.stats(), bad = calls > 160 || triangles > 1_000_000;
    over ||= bad;
    console.log(world, hour, name, 'calls', calls, 'triangles', triangles, bad ? 'OVER' : '');
  }
  if (errors.length) { over = true; console.log(world, 'console errors', errors.slice(0, 5)); }
  await f.close();
}
process.exit(over ? 1 : 0);

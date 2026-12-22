// Draw calls and triangles against the budget (<= 160 calls, <= 1.0M triangles): the town and cameras of r7-perf-review `frames`, far and mid, at noon and 22h, in about a minute.
// Run: WORLD=bay PORT=5183 CHROME_PATH=/opt/pw-browsers/chromium node e2e/budget.mjs   (WORLD takes a comma-separated list; exit code 1 when one is over)
import { launch } from './fixtures.mjs';

const CAMS = { far: [[38, 34, 44], [0, 0, 0]], mid: [[18, 13, 22], [0, 0.5, 0]] };
let over = false;
for (const world of (process.env.WORLD ?? 'bay').split(',')) {
  const f = await launch({ port: +(process.env.PORT ?? 5183), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait, view, at } = f;
  await page.evaluate(() => { const p = window.porchlight; p.resetMap(5); p.generate(77); p.peds.reset(8); p.clock.hour = 8; p.clock.speed = 4; });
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

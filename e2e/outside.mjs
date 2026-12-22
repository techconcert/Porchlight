// How many residents are outside to be seen at a time of day: a generated town (seed 7) simulated from 05:00, counted at 10h, 13h, 17h, 21h and 01h.
// Run: WORLD=bay,wildwood PORT=5182 CHROME_PATH=/opt/pw-browsers/chromium node e2e/outside.mjs
import { launch } from './fixtures.mjs';

for (const world of (process.env.WORLD ?? 'bay').split(',')) {
  const f = await launch({ port: +(process.env.PORT ?? 5182), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait } = f;
  await page.evaluate(() => { const p = window.porchlight; p.generate(7); p.clock.speed = 0; p.clock.hour = 5; });
  await wait(2500);
  const rows = await page.evaluate(() => {
    const p = window.porchlight, { peds, traffic } = p, DT = 0.2, out = [];
    peds.reset(5);
    let hour = 5;
    for (const stop of [10, 13, 17, 21, 25]) {
      while (hour < stop) { peds.update(hour % 24, DT); traffic.update(DT); hour += DT / 10; }
      const c = peds.counts(), o = peds.outdoors.outings.length, s = peds.strolls.walkers.length, w = peds.crew.workers.length, l = peds.around.list.length;
      out.push({ h: stop % 24, total: peds.walkers.size, seen: c.walking + o + s + w + l, walking: c.walking, outings: o, strolls: s, crew: w, around: l });
    }
    return out;
  });
  for (const r of rows) console.log(world, JSON.stringify(r));
  if (errors.length) console.log(world, 'ERRORS', errors.slice(0, 3));
  await f.close();
}
process.exit(0);

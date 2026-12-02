// R4.7 QA: a hillside street with cars, people, trees and lamps on a generated hilly island. Run: node e2e/r4-7-shots.mjs (about 1 to 2 minutes).
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5298, dsf: 1, frozen: true });
const { page, wait, view } = f;
await page.evaluate(() => window.porchlight.generate(2));
await wait(1500);
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(8.0); clock.hour = 8.0; clock.speed = 4; });
await page.waitForFunction(() => { const { peds, traffic } = window.porchlight; return peds.counts().walking >= 20 && traffic.cars.size >= 5; }, null, { timeout: 300000 });
await page.waitForFunction(() => [...window.porchlight.traffic.cars.values()].some((c) => c.state === 'drive' && c.z > 0.15), null, { timeout: 300000, polling: 200 });
// The driving car on the highest ground (so it stands on a hillside street), with people and props around it.
const spot = await page.evaluate(() => {
  const { traffic } = window.porchlight; let best = null;
  for (const c of traffic.cars.values()) if (c.state === 'drive' && (!best || c.z > best.z)) best = { x: c.x, y: c.y, z: c.z };
  return best;
});
console.log('car', JSON.stringify(spot));
await page.evaluate(() => { window.porchlight.clock.speed = 0; window.porchlight.clock.hour = 17.3; });
await view([spot.x + 3, spot.z + 5.5, -spot.y + 6], [spot.x, spot.z + 0.2, -spot.y]);
await wait(2000);
await page.screenshot({ path: 'docs/qa/r4-7-hillside.png' });
await view([spot.x + 2.5, spot.z + 1.6, -spot.y + 3.5], [spot.x, spot.z + 0.2, -spot.y]);
await wait(1500);
await page.screenshot({ path: 'docs/qa/r4-7-hillside-close.png' });
console.log('errors', JSON.stringify(f.errors));
await f.close();

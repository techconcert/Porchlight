// R7 #92: night light pools. A village and a riverside town at night: street, mid and over water. Port 5320. Run: node e2e/r7-92-pools.mjs [tag]
import { launch, villageTown, riverTown } from './fixtures.mjs';

const tag = process.argv[2] ?? 'after';
const f = await launch({ port: 5320, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => window.porchlight.resetMap(5));
await wait(1500);
await page.evaluate(() => { window.porchlight.view.controls._listeners = {}; });
const shot = async (name, pos, target) => {
  await view(pos, target);
  await page.evaluate((z) => { const v = window.porchlight.view; v.follow.surface = () => z; v.follow.on = true; }, target[1]);
  await wait(2000);
  await page.screenshot({ path: `docs/qa/r7-92-${tag}-${name}.png` });
};
const night = async (hour) => { await page.evaluate((h) => window.porchlight.peds.reset(h), hour); await at(hour); await wait(800); };
/** Ground height and position of the lamp nearest the island middle. */
const lampSpot = () => page.evaluate(() => { const l = [...window.porchlight.props.items.lamps].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]; return [l.x, l.z, -l.y]; });
await villageTown(page);
await wait(2500);
await night(22);
const [x, y, z] = await lampSpot();
await shot('village-mid', [x + 7, y + 7, z + 9], [x, y, z]);
await shot('village-street', [x + 3.2, y + 1.6, z + 3.6], [x, y + 0.3, z]);
await page.evaluate(() => window.porchlight.resetMap(5));
await wait(1500);
await riverTown(page);
await wait(2500);
await night(22);
const [a, b, c] = await lampSpot();
await shot('river-mid', [a + 9, b + 9, c + 11], [a, b, c]);
console.log('errors', JSON.stringify(f.errors));
await f.close();

// R7 #84: the four seasons over one village, a winter street with dressed residents, and winter at night. Port 5320. Run: node e2e/r7-84-seasons.mjs
import { launch, villageTown } from './fixtures.mjs';

const f = await launch({ port: 5320, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => { localStorage.clear(); window.porchlight.resetMap(5); });
await wait(1500);
await page.evaluate(() => { window.porchlight.view.controls._listeners = {}; });
await villageTown(page);
await wait(2500);
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.4); clock.hour = 7.4; clock.speed = 4; });
await wait(9000);
await at(11);
const shot = async (name, pos, target, ms = 8000) => {
  await view(pos, target);
  await page.evaluate((z) => { const v = window.porchlight.view; v.follow.surface = () => z; v.follow.on = true; }, target[1]);
  await wait(ms);
  await page.screenshot({ path: `docs/qa/r7-84-${name}.png` });
};
const season = (id) => page.evaluate((id) => { window.porchlight.sky.picks.season = id; }, id);
/** A walker with a clear line of sight from one side. */
const who = () => page.evaluate(() => {
  const { peds, town, ray, V3 } = window.porchlight;
  const all = [...peds.walkers.values()].filter((w) => w.state === 'walk');
  const near = (a) => all.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 3).length;
  for (const a of [...all].sort((a, b) => near(b) - near(a))) {
    const p = new V3(a.x, a.z + 0.25, -a.y);
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2, cam = new V3(a.x + Math.cos(t) * 2.2, a.z + 1.5, -a.y + Math.sin(t) * 2.2);
      ray.set(cam, p.clone().sub(cam).normalize()); ray.far = cam.distanceTo(p) - 0.2;
      const hit = ray.intersectObject(town.group, true).length; ray.far = Infinity;
      if (!hit) return { cam: cam.toArray(), at: p.toArray() };
    }
  }
  return null;
});
const wide = [[13, 12, 17], [0, 0.5, 0]];
for (const id of ['spring', 'autumn', 'winter']) { await season(id); await shot(id, ...wide); }
const close = await who();
await shot('winter-street', close.cam, close.at, 3000);
await at(21.5);
await page.evaluate(() => window.porchlight.peds.reset(21.5));
await shot('winter-night', ...wide, 3000);
await at(11);
await season('summer');
await page.click('#morebtn'); await page.click('#menu-sky');
await shot('summer-panel', ...wide);
console.log('errors', JSON.stringify(f.errors).slice(0, 900));
await f.close();

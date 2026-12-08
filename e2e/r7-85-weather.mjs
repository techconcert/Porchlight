// R7 #85: rain with umbrellas and puddles, morning sea fog, the weather pill. Port 5320. Run: node e2e/r7-85-weather.mjs
import { launch, villageTown } from './fixtures.mjs';

const f = await launch({ port: 5320, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => { localStorage.clear(); window.porchlight.resetMap(5); });
await wait(1500);
await page.evaluate(() => { window.porchlight.view.controls._listeners = {}; });
await villageTown(page);
await wait(2500);
// Morning rush: people on the pavements, then freeze the clock.
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.4); clock.hour = 7.4; clock.speed = 4; });
await wait(9000);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
const shot = async (name, pos, target, ms = 7000) => {
  await view(pos, target);
  await page.evaluate((z) => { const v = window.porchlight.view; v.follow.surface = () => z; v.follow.on = true; }, target[1]);
  await wait(ms);
  await page.screenshot({ path: `docs/qa/r7-85-${name}.png` });
};
/** The walker with the most walkers near them, and a camera direction from which the town does not hide them. */
const who = (dist, height) => page.evaluate(([dist, height]) => {
  const { peds, town, ray, V3 } = window.porchlight;
  const all = [...peds.walkers.values()].filter((w) => w.state === 'walk');
  const near = (a) => all.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 3).length;
  const sorted = [...all].sort((a, b) => near(b) - near(a));
  for (const a of sorted) {
    const p = new V3(a.x, a.z + 0.25, -a.y);
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2, cam = new V3(a.x + Math.cos(t) * dist, a.z + height, -a.y + Math.sin(t) * dist);
      ray.set(cam, p.clone().sub(cam).normalize()); ray.far = cam.distanceTo(p) - 0.2;
      const hit = ray.intersectObject(town.group, true).length; ray.far = Infinity;
      if (!hit) return { cam: cam.toArray(), at: p.toArray(), walkers: all.length, near: near(a) };
    }
  }
  return null;
}, [dist, height]);
await page.click('#morebtn'); await page.click('#menu-sky');
await page.click('#skypanel button[data-pick="rain"]');
await at(11);
const close = await who(2.2, 1.5);
console.log('street', JSON.stringify(close));
await shot('panel', [close.at[0] + 7, 7, close.at[2] + 9], close.at);
await page.keyboard.press('Escape');
await shot('rain-street', close.cam, close.at, 3000);
await shot('rain-mid', [close.at[0] + 6, close.at[1] + 6, close.at[2] + 7], close.at, 3000);
await page.click('#morebtn'); await page.click('#menu-sky');
await page.click('#skypanel button[data-pick="fog"]');
await page.keyboard.press('Escape');
await at(7.2);
await shot('fog-wide', [34, 17, 40], [0, 0, 0]);
console.log('errors', JSON.stringify(f.errors));
await f.close();

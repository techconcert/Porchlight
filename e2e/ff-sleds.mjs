// Frostfjord sled close-ups: a camera that follows a moving sled every frame (winter, day). Usage: CHROME_PATH=... OUT=dir node e2e/ff-sleds.mjs [port]
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const port = Number(process.argv[2] ?? 5182), OUT = process.env.OUT ?? '/tmp/ff-sleds/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=frostfjord&worlds=all' });
const { page, errors, wait, at } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); window.porchlight.sky.picks.season = 'winter'; });
await wait(2500);
await at(11);
await page.evaluate(() => { window.porchlight.clock.speed = 1; });
for (const [kind, name] of [[0, 'dogs'], [1, 'reindeer']]) {
  await page.evaluate((h) => { window.porchlight.clock.hour = h; window.porchlight.clock.speed = 20; }, 11);
  let id = null;
  for (let i = 0; i < 80 && id === null; i++) { await wait(400); id = await page.evaluate((k) => { const e = [...window.porchlight.traffic.cars.entries()].find(([, c]) => c.state === 'drive' && c.sc > 0.5 && c.kind === k); return e ? e[0] : null; }, kind); }
  await page.evaluate(() => { window.porchlight.clock.speed = 1; });
  if (id === null) { console.log('no', name); continue; }
  for (const [tag, d, h, side] of [['close', 0.75, 0.38, 1], ['close2', 0.7, 0.3, -1], ['mid', 1.8, 1.0, 1]]) {
    await page.evaluate(([id, d, h, side]) => {
      const { view, traffic } = window.porchlight;
      window.__ffStop = false; view.follow.on = false; view.controls.minDistance = 0.2; view.controls.enableDamping = false;
      const step = () => { if (window.__ffStop) return; const c = traffic.cars.get(id); if (c) { const l = Math.hypot(c.dx, c.dy) || 1, px = (side * c.dy) / l, pz = (side * c.dx) / l; view.camera.position.set(c.x + px * d, h, -c.y + pz * d); view.controls.target.set(c.x, 0.1, -c.y); view.controls.update(); } requestAnimationFrame(step); };
      step();
    }, [id, d, h, side]);
    await wait(1500);
    await page.evaluate(() => window.porchlight.town.flush());
    await wait(500);
    await page.screenshot({ path: `${OUT}sled-${name}-${tag}.png` });
    await page.evaluate(() => { window.__ffStop = true; });
    console.log('shot', name, tag);
  }
}
console.log('errors', errors);
await f.close();

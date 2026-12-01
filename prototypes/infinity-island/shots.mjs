// Screenshots for the infinity-island prototype. Run: node prototypes/infinity-island/shots.mjs [before|day|night|low|all] [outDir]
// Starts its own Vite dev server (no config needed: Vite serves the nested index.html), Chrome via playwright-core.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { villageTown } from '../../e2e/fixtures.mjs';

const which = process.argv[2] ?? 'all';
const OUT = process.argv[3] ?? '/mnt/project-files/infinity-island/';
const port = 5201;
const server = await createServer({ server: { port }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const open = async (path, ready) => {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${port}${path}`);
  await page.waitForFunction(ready, null, { timeout: 120000 });
  return page;
};
const sph = (r, elev, az) => [r * Math.cos(elev) * Math.sin(az), r * Math.sin(elev), r * Math.cos(elev) * Math.cos(az)];
const log = (...a) => console.log(...a);

// The game's default three-quarter view: 55 units out, 0.4 rad above the horizon, azimuth 0.62.
const GAME = { pos: sph(55, 0.4, 0.62), target: [0, 0, 0] };
// Prototype views.
const VIEWS = {
  three: { pos: sph(58, 0.3, 0.62), target: [0, 3, 0] },
  low: { pos: [-8.6, 4.3, -8.0], target: [-70, 0.2, -73], fov: 54 },
};

if (which === 'before' || which === 'all') {
  const page = await open('/', () => window.porchlight);
  await villageTown(page);
  await page.waitForTimeout(1200);
  await page.evaluate(([g]) => { const { view, clock } = window.porchlight; clock.speed = 0; clock.hour = 10; view.controls.minDistance = 0.3; view.camera.position.set(...g.pos); view.controls.target.set(...g.target); view.controls.update(); }, [GAME]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + 'ii-hex-before.png' });
  log('before done');
  await page.close();
}

if (which !== 'before') {
  const page = await open('/prototypes/infinity-island/', () => window.ii);
  const shot = async (name, view, hour, extra = async () => {}) => {
    await page.evaluate(([v, h]) => { const { clock } = window.ii; window.ii.freeze(); clock.hour = h; window.ii.setView(v.pos, v.target, v.fov ?? 46); }, [view, hour]);
    await extra();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: OUT + name });
    log(name, JSON.stringify(await page.evaluate(() => window.ii.stats())));
  };
  await page.evaluate(() => window.ii.simulate(60 * 60, 10));
  if (which === 'day' || which === 'all') await shot('ii-three-quarter-day.png', VIEWS.three, 10);
  if (which === 'night' || which === 'all') {
    await shot('ii-dusk.png', VIEWS.three, 19.2, () => page.evaluate(() => window.ii.setSec(0)));
    await shot('ii-night.png', { pos: sph(58, 0.3, 0.62), target: [0, 3, 0] }, 22.5, () => page.evaluate(() => window.ii.setSec(0)));
  }
  if (which === 'low' || which === 'all') {
    await shot('ii-low-horizon.png', VIEWS.low, 16.5);
    await shot('ii-low-night.png', VIEWS.low, 22.5, () => page.evaluate(() => window.ii.setSec(3.2)));
  }
  await page.close();
}
log('errors:', errors.length ? errors.slice(0, 5) : 'none');
await browser.close();
await server.close();

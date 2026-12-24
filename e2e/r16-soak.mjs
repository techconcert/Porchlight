// R16 session soak (#233): a phone-sized touch page opens a world, plays it (generate, orbit, build, remove, night and day), goes back to the map and opens the next one.
// Prints JS heap after GC and three.js resource counts per cycle. Fails on a page error, a lost context, an unexpected reload or growth that goes on from cycle to cycle.
// `node e2e/r16-soak.mjs`; WORLDS=bay,kelp,lantern, CYCLES=3 per world, or MINUTES=20 for the whole session (shared between the worlds); PORT, CHROME_PATH.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const port = Number(process.env.PORT ?? 5196), worlds = (process.env.WORLDS ?? 'bay,kelp,lantern').split(',');
const cycles = Number(process.env.CYCLES ?? 3), perWorld = process.env.MINUTES ? (Number(process.env.MINUTES) * 60_000) / worlds.length : 0;
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await context.newPage();
page.setDefaultTimeout(180_000);
const errors = [];
let loads = 0, expected = 0, failed = 0;
page.on('load', () => loads++);
page.on('pageerror', (e) => errors.push(String(e)));
page.on('crash', () => errors.push('page crashed'));
page.on('console', (m) => (m.type() === 'error' || /context lost/i.test(m.text())) && errors.push(m.text()));
const cdp = await context.newCDPSession(page);
const wait = (ms) => page.waitForTimeout(ms);
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };
const touch = (type, points = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await touch('touchEnd'); await wait(300); };
const drag = async (x, y, dx) => { await touch('touchStart', [[x, y]]); for (let i = 1; i <= 5; i++) await touch('touchMove', [[x + (dx * i) / 5, y]]); await touch('touchEnd'); await wait(300); };
const floors = () => page.evaluate(() => { const { grid, occ } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += occ.floors(v); return n; });
const tool = (t) => page.evaluate((t) => document.querySelector(`#tools [data-tool="${t}"]`).click(), t);

/** A free land spot near the middle of the screen, in CSS px. */
const freeSpot = () => page.evaluate(() => {
  const { grid, occ, project } = window.porchlight;
  let best = null, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.buildable(v) || occ.floors(v) || occ.ground(v)) continue;
    const [x, y] = project(v, occ.groundY(v)), d = Math.hypot(x - 195, y - 420);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
});

async function measure() {
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  const r = await page.evaluate(() => { const i = window.porchlight.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length }; });
  return { heap: usedSize / 1e6, ...r };
}

/** One round of play. The same town, camera moves and hours every time, so the counts of two rounds are comparable. */
async function play() {
  await page.evaluate(() => { const p = window.porchlight; p.clock.hour = 12; p.generate(4242); });
  await draw();
  await drag(195, 420, 140); await drag(195, 420, -140); // (orbit and back)
  const n = await floors(), spot = await freeSpot();
  if (spot) {
    await tool('house'); await tap(...spot); await wait(500);
    const built = (await floors()) - n;
    await tool('demolish'); await tap(...spot); await wait(500); await tool('house');
    if (built !== 1 || (await floors()) !== n) console.log(`     (build and remove: +${built}, then ${(await floors()) - n})`);
  }
  await page.evaluate(() => { window.porchlight.clock.hour = 22; });
  await draw();
  await page.evaluate(() => { window.porchlight.clock.hour = 12; });
  await draw();
}

/** Software GL takes most of a second a frame: draw only now and then (geometries, textures and programs are counted when something is drawn). */
const draw = async () => { await page.evaluate(() => { window.drawing = true; }); await wait(1500); await page.evaluate(() => { window.drawing = false; }); };

/** From the map: choose a world (a click without a pointer plays it at once) and wait for its town. */
async function open(id) {
  await page.waitForSelector(`#worlds .lbl[data-world="${id}"]`);
  await page.evaluate((id) => document.querySelector(`#worlds .lbl[data-world="${id}"]`).click(), id);
  await page.waitForFunction(() => window.porchlight && !document.querySelector('#worlds'));
  await page.evaluate(() => {
    const { view } = window.porchlight, r = view.renderer, render = r.render.bind(r);
    view.controls.enableDamping = false;
    window.drawing = false;
    r.render = (s, c) => (window.drawing ? render(s, c) : void (s.updateMatrixWorld(), c.updateMatrixWorld()));
  });
}

const started = Date.now();
await page.goto(`http://localhost:${port}/?picker=1`);
expected++;
try {
  for (const [k, id] of worlds.entries()) {
    if (k) { // the menu's Worlds entry: saves and loads the map again
      await page.evaluate(() => { document.querySelector('#morebtn').click(); document.querySelector('#menu-worlds').click(); });
      await page.waitForSelector('#worlds');
      expected++;
    }
    await open(id);
    const rows = [], end = Date.now() + perWorld;
    for (let c = 0; perWorld ? c < 3 || Date.now() < end : c < cycles; c++) {
      await play();
      const m = await measure();
      rows.push(m);
      console.log(`     ${id} cycle ${c + 1}: heap ${m.heap.toFixed(1)} MB, geometries ${m.geometries}, textures ${m.textures}, programs ${m.programs} (${Math.round((Date.now() - started) / 1000)} s)`);
    }
    // The first cycle warms up (shaders, pools, the town itself). Growth is steady when no later cycle comes back down and the sum is more than noise.
    const later = rows.slice(1);
    for (const [key, slack] of [['heap', 8], ['geometries', 8], ['textures', 2], ['programs', 2]]) {
      const v = later.map((r) => r[key]), grew = v.length > 1 && v.every((x, i) => !i || x >= v[i - 1]) && v.at(-1) - v[0] > slack;
      check(`${id}: ${key} does not keep growing`, !grew, v.map((x) => Math.round(x)).join(' '));
    }
  }
} catch (e) {
  check('session ran to the end', false, String(e).split('\n')[0]);
}
check('no unexpected reload', loads === expected, `${loads} loads, ${expected} asked for`);
check('no page errors or lost context', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
await server.close();
console.log(`${failed ? `${failed} FAILED` : 'all passed'} in ${Math.round((Date.now() - started) / 1000)} s`);
process.exit(failed ? 1 : 0);

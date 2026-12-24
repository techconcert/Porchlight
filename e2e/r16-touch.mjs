// R16 touch (#230): real touch input through the DevTools protocol on a phone. Aimed taps with a finger's offset and wobble, held upright and on its side, at the start zoom and near;
// then a long run of camera gestures (early lifts, a third finger, a cancelled touch) that must change nothing. Gestures themselves (hold, pinch, twist): r15-touch.mjs.
// `node e2e/r16-touch.mjs`; PORT, WORLD, CHROME_PATH, SEED, GESTURES.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const port = Number(process.env.PORT ?? 5197), gestures = Number(process.env.GESTURES ?? 130);
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await context.newPage();
page.setDefaultTimeout(120_000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/?world=${process.env.WORLD ?? 'bay'}`);
await page.waitForFunction(() => window.porchlight);
const cdp = await context.newCDPSession(page);
const wait = (ms) => page.waitForTimeout(ms);
const started = Date.now();
let failed = 0;
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };
let seed = Number(process.env.SEED ?? 7);
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };
const send = (type, fingers = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: fingers.map(([x, y, id = 0]) => ({ x, y, id })) });

// Software GL takes far longer than a finger to draw a frame: no drawing (the camera matrices are still kept), no coasting.
await wait(3000);
await page.evaluate(() => {
  const { view } = window.porchlight;
  view.controls.enableDamping = false;
  view.renderer.render = (s, c) => { s.updateMatrixWorld(); c.updateMatrixWorld(); };
});
await wait(500);
const town = () => page.evaluate(() => { const { grid, occ, planted } = window.porchlight; let s = ''; for (let v = 0; v < grid.vertexCount; v++) s += `${occ.floors(v)}${occ.hasRoad(v) ? 'r' : ''},`; return `${s}|${planted.size}`; });
const floorsOf = () => page.evaluate(() => { const { grid, occ } = window.porchlight; return Array.from({ length: grid.vertexCount }, (_, v) => occ.floors(v)); });

/** Free land tiles in clear view, apart from each other, in an order that mixes the screen. */
const targets = () => page.evaluate(() => {
  const { grid, occ, project } = window.porchlight, found = [];
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.buildable(v) || occ.floors(v) || occ.ground(v)) continue;
    const [x, y] = project(v, occ.groundY(v));
    if (x < 24 || y < 24 || x > innerWidth - 24 || y > innerHeight - 24) continue;
    if ([[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].every(([dx, dy]) => document.elementFromPoint(x + dx, y + dy)?.tagName === 'CANVAS')) found.push({ v, x, y });
  }
  return found.sort((a, b) => ((a.v * 7919) % 101) - ((b.v * 7919) % 101));
});

/** 20 taps: each lands up to 8 px from the tile's middle and rolls up to 10 px from where it landed before it lifts. The tile is cleared again after each. */
async function aim(name) {
  const list = await targets();
  if (!list.length) return check(`${name}: tiles to tap`, false, 'none in view');
  let hit = 0, stray = 0;
  for (let i = 0; i < 20; i++) {
    const t = list[i % list.length], a = rnd(0, 7), r = rnd(0, 8), x = t.x + r * Math.cos(a), y = t.y + r * Math.sin(a), before = await floorsOf();
    await send('touchStart', [[x, y]]);
    const w = rnd(0, 7);
    for (const k of [0.4, 0.8, 1]) await send('touchMove', [[x + 10 * k * Math.cos(w), y + 10 * k * Math.sin(w)]]);
    await send('touchEnd');
    await wait(120);
    const built = (await floorsOf()).flatMap((f, v) => (f !== before[v] ? [v] : []));
    if (built.length === 1 && built[0] === t.v) hit++; else if (built.length) stray++;
    if (built.length) await page.evaluate((vs) => { const p = window.porchlight; for (const v of vs) p.edit(v, 'remove', () => p.occ.removeTop(v)); }, built);
  }
  check(`${name}: 20 aimed taps`, hit >= 19, `${hit} right, ${stray} on another tile, ${20 - hit - stray} nothing (${list.length} tiles in view)`);
}
const zoom = (k) => page.evaluate((k) => { const { view } = window.porchlight, c = view.camera.position, t = view.controls.target; c.sub(t).multiplyScalar(k).add(t); view.controls.update(); view.camera.updateMatrixWorld(); }, k);

const home = await page.evaluate(() => { const { view } = window.porchlight; return [view.camera.position.toArray(), view.controls.target.toArray()]; });
const goHome = () => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.camera.position.fromArray(p); view.controls.target.fromArray(t); view.controls.update(); view.camera.updateMatrixWorld(); }, home);
await aim('upright, start zoom');
await zoom(0.55); await wait(200);
await aim('upright, near');
await goHome();
await page.setViewportSize({ width: 844, height: 390 }); await wait(1000);
await aim('on its side, start zoom');
await zoom(0.55); await wait(200);
await aim('on its side, near');
await page.setViewportSize({ width: 390, height: 844 }); await wait(1000);
await goHome();

// Camera moves only, in a town with something to remove.
await page.evaluate(() => window.porchlight.generate(4242));
await wait(1000);
const before = await town();
const at = () => [rnd(90, 300), rnd(250, 600)];
const pair = (c, r, a, ids = [0, 1]) => [[c[0] - r * Math.cos(a), c[1] - r * Math.sin(a), ids[0]], [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), ids[1]]];
/** Two fingers from one spread and angle to another; returns where they end. */
async function two(steps = 6) {
  const c = at(), r = rnd(25, 80), a = rnd(0, 3), r2 = rnd(25, 85), a2 = a + rnd(-0.9, 0.9), c2 = [c[0] + rnd(-50, 50), c[1] + rnd(-50, 50)];
  await send('touchStart', [pair(c, r, a)[0]]);
  await send('touchStart', pair(c, r, a));
  for (let i = 1; i <= steps; i++) { const k = i / steps; await send('touchMove', pair([c[0] + (c2[0] - c[0]) * k, c[1] + (c2[1] - c[1]) * k], r + (r2 - r) * k, a + (a2 - a) * k)); }
  return pair(c2, r2, a2);
}
const slide = async (f) => { for (let i = 1; i <= 5; i++) await send('touchMove', [[f[0] + i * 9, f[1] + i * 7, f[2]]]); };
const kinds = {
  async drag() { const [x, y] = at(), a = rnd(0, 7), d = rnd(20, 90); await send('touchStart', [[x, y]]); for (let i = 1; i <= 5; i++) await send('touchMove', [[x + (d * i * Math.cos(a)) / 5, y + (d * i * Math.sin(a)) / 5]]); if (rnd() < 0.2) await wait(650); await send('touchEnd'); },
  async pinch() { await two(); await send('touchEnd'); },
  async firstLiftsEarly() { const [a, b] = await two(); await send('touchEnd', [a]); if (rnd() < 0.5) await slide(b); await wait(rnd() < 0.3 ? 650 : 30); await send('touchEnd'); },
  async secondLiftsEarly() { const [a, b] = await two(); await send('touchEnd', [b]); if (rnd() < 0.5) await slide(a); await wait(rnd() < 0.3 ? 650 : 30); await send('touchEnd'); },
  async twoFingerTap() { const p = pair(at(), 40, rnd(0, 3)); await send('touchStart', [p[0]]); await send('touchStart', p); await send('touchEnd', [p[rnd() < 0.5 ? 0 : 1]]); await send('touchEnd'); },
  async thirdFinger() { const p = await two(3), third = [...at(), 2]; await send('touchStart', [...p, third]); await send('touchMove', [p[0], p[1], [third[0] + 30, third[1], 2]]); await send('touchEnd', [p[0]]); await slide(p[1]); await send('touchEnd'); },
  async cancelledPinch() { await two(3); await send('touchCancel'); },
  async cancelledPress() { await send('touchStart', [at()]); await wait(rnd(20, 200)); await send('touchCancel'); await wait(rnd() < 0.3 ? 600 : 0); },
};
const names = Object.keys(kinds), done = {};
let broke = '';
const fuzzFrom = Date.now();
for (let i = 0; i < gestures && !broke; i++) {
  const k = names[i % names.length];
  await kinds[k]();
  done[k] = (done[k] ?? 0) + 1;
  await wait(60);
  if (i % 10 === 9 || i === gestures - 1) {
    await wait(700); // (longer than a press and hold)
    if ((await town()) !== before) broke = `after gesture ${i + 1} (last: ${k})`;
    await goHome();
  }
}
check(`${gestures} camera gestures build and remove nothing`, !broke && (await town()) === before, `${broke || JSON.stringify(done)} in ${Math.round((Date.now() - fuzzFrom) / 1000)} s`);
// No finger is left counted as down: a plain tap still builds.
await page.evaluate(() => window.porchlight.resetMap(5));
await wait(1500);
const [t] = await targets(), n = (await floorsOf()).reduce((a, b) => a + b, 0);
await send('touchStart', [[t.x, t.y]]); await send('touchEnd'); await wait(200);
check('a tap still builds after all of it', (await floorsOf()).reduce((a, b) => a + b, 0) === n + 1);
check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
await server.close();
console.log(`${failed ? `${failed} FAILED` : 'all passed'} in ${Math.round((Date.now() - started) / 1000)} s`);
process.exit(failed ? 1 : 0);

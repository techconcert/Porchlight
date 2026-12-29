// Touch gestures: a 390x844 phone with real touch input through the DevTools protocol, no mouse and no keyboard. `node e2e/touch-gestures.mjs [outDir]`; PORT, WORLD, CHROME_PATH.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const port = Number(process.env.PORT ?? 5193), out = process.argv[2] ?? '/tmp/touch-gestures';
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
await context.addInitScript(() => { navigator.share = async (d) => { window.shared = d; }; }); // (headless Chromium has no share sheet)
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/?world=${process.env.WORLD ?? 'bay'}`);
await page.waitForFunction(() => window.porchlight, null, { timeout: 120000 });
const cdp = await context.newCDPSession(page);
const wait = (ms) => page.waitForTimeout(ms);
let failed = 0;
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };

const touch = (type, points = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await touch('touchEnd'); await wait(150); };
/** Tap the middle of an element; fails when something else covers it. */
const press = async (selector) => {
  const at = await page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    e.scrollIntoView({ block: 'nearest' });
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    return r.width && e.contains(document.elementFromPoint(x, y)) ? [x, y] : null;
  }, selector);
  if (!at) return check(`reach ${selector}`, false, await page.evaluate((s) => { const e = document.querySelector(s), r = e?.getBoundingClientRect(), c = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return `${location.href} ${r?.width} covered by ${c?.tagName}#${c?.id}.${c?.className}`; }, selector));
  await tap(...at);
  await wait(250);
};
const shown = (s) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && !e.hidden; }, s);
const floors = () => page.evaluate(() => { const { grid, occ } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += occ.floors(v); return n; });
const cam = () => page.evaluate(() => { const { view } = window.porchlight, c = view.camera.position, t = view.controls.target, p = c.clone().sub(t); return { d: p.length(), az: Math.atan2(p.x, p.z), x: t.x, z: t.z }; });
const settle = () => wait(400);
// Software GL takes half a second a frame here, far slower than a finger: draw only for the screenshots (the camera matrices are still kept), and no coasting.
await wait(3000);
await page.evaluate(() => {
  const { view } = window.porchlight, r = view.renderer, draw = r.render.bind(r);
  view.controls.enableDamping = false;
  window.drawing = false;
  r.render = (s, c) => (window.drawing ? draw(s, c) : void (s.updateMatrixWorld(), c.updateMatrixWorld()));
});
const shot = async (name) => { await page.evaluate(() => { window.drawing = true; }); await wait(1200); await page.screenshot({ path: `${out}-${name}.png` }); await page.evaluate(() => { window.drawing = false; }); };

await settle();
// A free land spot near the middle of the screen: build there once to prove the tap, then use it again.
const spot = await page.evaluate(() => {
  const { grid, occ, view } = window.porchlight;
  let best = null, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.buildable(v) || occ.floors(v) || occ.ground(v)) continue;
    const p = view.camera.position.clone().set(grid.positions[v * 2], occ.groundY(v), -grid.positions[v * 2 + 1]).project(view.camera);
    const x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight, d = Math.hypot(x - 195, y - 420);
    if (d < bd) { bd = d; best = [Math.round(x), Math.round(y)]; }
  }
  return best;
});

let n = await floors(), before = await cam();
await touch('touchStart', [spot]);
await wait(200);
await touch('touchEnd');
await wait(300);
check('tap builds one cell', (await floors()) === n + 1, `${n} -> ${await floors()}`);

n = await floors(); before = await cam();
await touch('touchStart', [spot]);
for (const dx of [4, 7, 9]) await touch('touchMove', [[spot[0] + dx, spot[1] + 3]]);
await touch('touchEnd');
await settle();
check('a wobbly tap still builds, and the camera holds still', (await floors()) === n + 1 && Math.abs((await cam()).az - before.az) < 0.002, `${n} -> ${await floors()}`);

n = await floors();
await touch('touchStart', [spot]);
// (held still with a long-press that cannot fire yet: draw the frame the finger sees)
await page.evaluate(() => { window.drawing = true; });
await wait(150);
await page.screenshot({ path: `${out}-hold.png` });
await page.evaluate(() => { window.drawing = false; });
await wait(900);
await touch('touchEnd');
await wait(300);
check('press and hold removes one', (await floors()) === n - 1, `${n} -> ${await floors()}`);
check('the ring is gone after lifting', await page.evaluate(() => !document.querySelector('#holdring').classList.contains('on')));

n = await floors(); before = await cam();
await touch('touchStart', [spot]);
for (let i = 1; i <= 6; i++) await touch('touchMove', [[spot[0] + i * 15, spot[1]]]);
await wait(700);
await touch('touchEnd');
await settle();
check('one finger orbits and changes nothing', (await floors()) === n && Math.abs((await cam()).az - before.az) > 0.2, `az ${before.az.toFixed(2)} -> ${(await cam()).az.toFixed(2)}`);

const pair = (cx, cy, r, a) => [[cx - r * Math.cos(a), cy - r * Math.sin(a)], [cx + r * Math.cos(a), cy + r * Math.sin(a)]];
const gesture = async (from, to, steps = 10, lift = async () => touch('touchEnd')) => {
  await touch('touchStart', [pair(...from)[0]]);
  await touch('touchStart', pair(...from));
  for (let i = 1; i <= steps; i++) await touch('touchMove', pair(...from.map((v, k) => v + ((to[k] - v) * i) / steps)));
  await lift();
  await settle();
};

n = await floors(); before = await cam();
await gesture([120, 300, 40, 0], [120, 300, 120, 0]);
let after = await cam();
check('pinch zooms in and builds nothing', after.d < before.d * 0.75 && (await floors()) === n, `distance ${before.d.toFixed(1)} -> ${after.d.toFixed(1)}`);
check('pinch towards the fingers moves the target up and left', Math.hypot(after.x - before.x, after.z - before.z) > 0.5, `target moved ${Math.hypot(after.x - before.x, after.z - before.z).toFixed(2)}`);
check('a plain pinch does not turn', Math.abs(after.az - before.az) < 0.03, `az ${(after.az - before.az).toFixed(3)}`);
await gesture([195, 420, 120, 0], [195, 420, 50, 0]);

n = await floors(); before = await cam();
await gesture([195, 420, 90, 0], [195, 420, 90, 1.2]);
after = await cam();
check('a clockwise twist turns the town clockwise and builds nothing', after.az - before.az > 0.6 && (await floors()) === n, `az ${(after.az - before.az).toFixed(2)} rad`);

n = await floors();
await gesture(spot.concat(30, 0), spot.concat(60, 0), 6, async () => {
  const [, b] = pair(...spot, 60, 0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: b[0], y: b[1], id: 1 }] }); // (Chrome: the listed finger lifts)
  await wait(700);
  await touch('touchEnd');
});
check('pinch then lifting one finger builds and removes nothing', (await floors()) === n, `${n} -> ${await floors()}`);
await shot(`town`);

// The walk: every tool, menu entry, sheet, photo mode, and out again.
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.dataset.tool));
for (const t of tools) {
  await press(`#tools [data-tool="${t}"]`);
  check(`tool ${t}`, await page.evaluate((t) => document.querySelector(`#tools [data-tool="${t}"]`).getAttribute('aria-pressed') === 'true', t));
}
await press('#tools [data-tool="paint"]');
await press('#colours [data-family="0"]');
await press('#tagbtn');
await press('#tools [data-tool="house"]');
for (const i of [0, 1, 2]) await press(`#clock button:nth-of-type(${i + 1})`);

const openMenu = async (item) => { await press('#morebtn'); await press(`#menu-${item}`); };
const items = await page.evaluate(() => [...document.querySelectorAll('#menu button')].map((b) => b.dataset.item));
console.log('menu:', items.join(' '));
await press('#morebtn');
check('menu opens', await shown('#menu.open'));
await press('#morebtn');
check('menu closes by its button', !(await shown('#menu.open')));
await press('#morebtn');
await page.goBack(); await wait(300);
check('menu closes on back', !(await shown('#menu.open')));

await openMenu('sky');
check('weather panel opens', await shown('#skypanel'));
await press('#skypanel button.x');
check('weather panel closes by its button', !(await shown('#skypanel')));
await openMenu('sky');
await page.goBack(); await wait(300);
check('weather panel closes on back', !(await shown('#skypanel')));

for (const item of ['finds', 'book', 'share', 'load'].filter((i) => items.includes(i))) {
  await openMenu(item);
  check(`${item} sheet opens`, await shown('#sheet'));
  await shot(`${item}`);
  await press('#sheet header button');
  check(`${item} sheet closes by its button`, !(await shown('#sheet')));
  await openMenu(item);
  await page.goBack(); await wait(300);
  check(`${item} sheet closes on back`, !(await shown('#sheet')) && page.url().includes('world='));
}
await openMenu('photo');
check('photo mode opens', await shown('#photobar'));
await shot(`photo`);
await press('#photobar button.go');
check('photo mode closes by Done', !(await shown('#photobar')));
await openMenu('photo');
await page.goBack(); await wait(300);
check('photo mode closes on back', !(await shown('#photobar')));
for (const item of ['sound', 'music'].filter((i) => items.includes(i))) { await openMenu(item); await press('#morebtn'); }
await openMenu('ideas');
for (const item of ['generate', 'reset']) { await openMenu(item); await press('#morebtn'); } // (two-step rows: arm, then leave)
// Both sharing actions: the phone's share sheet, then copy and paste back.
await openMenu('share');
await press('#sheet .row button.go');
check('Share hands the island link to the share sheet', await page.evaluate(() => /#i=./.test(window.shared?.url ?? '')));
await press('#sheet .row button:nth-of-type(3)'); // (Copy code)
await press('#sheet header button');
await openMenu('load');
await press('#sheet .row button:nth-of-type(1)'); // (Paste)
check('Paste fills the island code', await page.evaluate(() => (document.querySelector('#sheet textarea')?.value.length ?? 0) > 5));
await press('#sheet header button');
check('no history entries pile up', (await page.evaluate(() => history.length)) <= 3, String(await page.evaluate(() => history.length)));
await openMenu('worlds');
await page.waitForSelector('#worlds', { timeout: 60000 });
check('Worlds opens the picker', true);
await shot(`worlds`);


// The mouse as before, in a desktop page: a click builds, an 8 px drag does not, a right click removes.
{
  const desk = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  desk.on('pageerror', (e) => errors.push(String(e)));
  await desk.goto(`http://localhost:${port}/?world=bay`);
  await desk.waitForFunction(() => window.porchlight, null, { timeout: 120000 });
  await desk.waitForTimeout(3000);
  await desk.evaluate(() => { const { view } = window.porchlight; view.controls.enableDamping = false; view.renderer.render = (s, c) => { s.updateMatrixWorld(); c.updateMatrixWorld(); }; });
  const count = () => desk.evaluate(() => { const { grid, occ } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += occ.floors(v); return n; });
  const n0 = await count();
  await desk.mouse.click(500, 350);
  await desk.waitForTimeout(800);
  const n1 = await count();
  await desk.mouse.move(500, 350); await desk.mouse.down(); await desk.mouse.move(508, 350); await desk.mouse.up();
  await desk.waitForTimeout(800);
  const n2 = await count();
  await desk.mouse.click(500, 350, { button: 'right' });
  await desk.waitForTimeout(800);
  check('desktop mouse: click builds, 8 px drag does not, right click removes', n1 === n0 + 1 && n2 === n1 && (await count()) < n2, `${n0} ${n1} ${n2} ${await count()}`);
}
check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
await server.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);

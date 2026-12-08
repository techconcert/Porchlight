// R6 #83: soundscape browser check (no listening: the AudioContext graph and gains are read back). Port 5311, ~1 min.
import { launch, riverTown } from './fixtures.mjs';
const f = await launch({ port: 5311, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const dbg = () => page.evaluate(() => window.porchlight.sound.debug());
const near = (n, a, b) => n >= a && n <= b;
const fails = [];
const check = (name, ok, info) => { console.log(ok ? 'ok  ' : 'FAIL', name, info === undefined ? '' : JSON.stringify(info)); if (!ok) fails.push(name); };
const r = (o) => o && { ...o, master: +o.master.toFixed(3), layers: Object.fromEntries(Object.entries(o.layers).map(([k, v]) => [k, +v.toFixed(3)])) };

// (R8 #98) the speaker is a row of the island menu now
const soundOn = () => page.evaluate(() => window.porchlight.sound.on);
const btn = { click: async () => { if (!(await page.locator('#menu.open').count())) await page.click('#morebtn'); await page.click('#menu-sound'); await page.keyboard.press('Escape'); } };
check('sound on by default, row exists', (await soundOn()) === true && (await page.locator('#menu-sound').count()) === 1);
check('no audio before first interaction', (await dbg()) === null);

await page.mouse.click(700, 400); // first gesture
await wait(2500);
let d = await dbg();
check('audio running after first click, master ramped to volume', d.state === 'running' && near(d.master, 0.25, 0.31), r(d));
const nodes = await page.evaluate(() => { const e = window.porchlight.sound.engine; return { t: e.ctx.currentTime, sr: e.ctx.sampleRate, lat: e.ctx.baseLatency }; });
check('audio clock advances', nodes.t > 1, nodes);

// Far view by day: sea and wind lead
await at(12);
await page.evaluate(() => { const { view } = window.porchlight; view.follow.on = false; view.controls.maxDistance = 400; view.camera.position.set(0, 130, 40); view.controls.target.set(0, 0, 0); view.controls.update(); });
await wait(6000);
d = await dbg();
check('far: sea and wind up, no murmur, no crickets', d.layers.sea > 0.2 && d.layers.wind > 0.2 && d.layers.murmur < 0.01 && d.layers.crickets < 0.01, r(d));

// River town, street zoom at the river: burble up, sea down
await riverTown(page);
await page.evaluate(() => { const { view, grid } = window.porchlight; view.follow.on = false; view.controls.minDistance = 0.3; view.camera.position.set(0.5, 3, 4); view.controls.target.set(0, 0, 0); view.controls.update(); });
await wait(7000);
d = await dbg();
check('river near: burble up, sea down', d.layers.burble > 0.1 && d.layers.sea < 0.2, r(d));

// Coast: the outermost land vertex
await page.evaluate(() => { const { grid, view } = window.porchlight, P = grid.positions; let b = 0, e = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0) { const h = Math.hypot(P[v * 2], P[v * 2 + 1]); if (h > e) { e = h; b = v; } } const x = P[b * 2], z = -P[b * 2 + 1], k = 1 / Math.hypot(x, z); view.follow.on = false; view.camera.position.set(x - x * k * 3, 3, z - z * k * 3); view.controls.target.set(x, 0, z); view.controls.update(); });
await wait(7000);
d = await dbg();
check('coast near: surf up', d.layers.surf > 0.1, r(d));

// Night: crickets in, birds out (rates are events; check the cricket layer)
await at(23);
await wait(7000);
d = await dbg();
check('night: crickets up', d.layers.crickets > 0.05, r(d));

// Events and chimes run without errors for every tool
await page.evaluate(() => { const s = window.porchlight.sound; for (const t of ['house', 'shop', 'road', 'pier', 'river', 'tree', 'raise', 'lower', 'paint', 'demolish']) s.chime(t); for (const e of ['bird', 'gull', 'door', 'bell']) s.engine.fire(e); });
await wait(1500);

// Tick cost: 2000 forced ticks
const cost = await page.evaluate(() => { const s = window.porchlight.sound; let t = 1e6; const t0 = performance.now(); for (let i = 0; i < 2000; i++) s.update(t += 300); return (performance.now() - t0) / 2000; });
check('tick under 0.1 ms', cost < 0.1, +cost.toFixed(4));

// Toggle off (sound and music): master to 0, context suspended, remembered
await btn.click();
await page.evaluate(() => window.porchlight.sound.toggleMusic()); // (R8 #101) music is its own switch: the context only suspends with both off
await wait(1500);
d = await dbg();
check('off: master 0, suspended, remembered', d.master < 0.001 && d.state === 'suspended' && (await soundOn()) === false && (await page.evaluate(() => localStorage.getItem('porchlight.sound'))) === 'off', r(d));
await page.reload(); await page.waitForFunction(() => window.porchlight);
await page.mouse.click(700, 400); await wait(800);
check('after reload: still off, no audio on click', (await soundOn()) === false && (await dbg()) === null);
await btn.click(); await wait(2000);
d = await dbg();
check('toggle on again: running', d.state === 'running' && d.master > 0.2 && (await soundOn()) === true, r(d));

await page.screenshot({ path: 'docs/qa/r6-83-toggle.png', clip: { x: 900, y: 0, width: 500, height: 70 } });
check('no console errors', f.errors.length === 0, f.errors);
await f.close();
console.log(fails.length ? 'FAILED: ' + fails.join(', ') : 'ALL OK');
process.exit(fails.length ? 1 : 0);

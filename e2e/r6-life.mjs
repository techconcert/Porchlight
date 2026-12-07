// R6 residents' life QA (#68 bubbles, #69 greetings, #75 strollers, #67 follow card): village town with the clock running, camera tracking a resident.
// Run: node e2e/r6-life.mjs <68|69|75|67> <tag>  -> docs/qa/r6-<issue>-<tag>-*.png (software GL, about 1 to 3 minutes).
import { launch, villageTown } from './fixtures.mjs';
const issue = process.argv[2] ?? '68', tag = process.argv[3] ?? 'after';
const f = await launch({ port: 5310, dsf: 1, frozen: true });
const { page, wait } = f;
const hideUi = process.argv.includes('--ui') || issue === '67' ? '' : 'body > *:not(canvas){display:none !important}';
if (hideUi) await page.addStyleTag({ content: hideUi });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; });
await villageTown(page);
await wait(2500);
/** Run the clock at `hour` and `speed` with everyone placed by the schedule. */
const run = (hour, speed = 4) => page.evaluate(([h, s]) => { const { clock, peds } = window.porchlight; peds.reset(h); clock.hour = h; clock.speed = s; }, [hour, speed]);
/** Keep the camera on resident `pick()` (a function body returning an actor {x, y, z} or null) at distance d, height h, every animation frame. */
const track = (pick, d = 4, h = 2.2, side = -1) => page.evaluate(([src, d, h, side]) => {
  const { view } = window.porchlight, fn = new Function('pl', src);
  view.follow.on = false; view.controls.minDistance = 0.3;
  window.__track = () => { const a = fn(window.porchlight); if (!a) return; view.controls.target.set(a.x, 0.2 + a.z, -a.y); if (a.dx !== undefined) { const hx = a.dx, hz = -a.dy; view.camera.position.set(a.x + d * (0.45 * hx + side * 0.9 * hz), 0.2 + a.z + h, -a.y + d * (0.45 * hz - side * 0.9 * hx)); } else view.camera.position.set(a.x + d * 0.55, 0.2 + a.z + h, -a.y + d * 0.8); view.controls.update(); };
  window.__tid && cancelAnimationFrame(window.__tid);
  const loop = () => { window.__track(); window.__tid = requestAnimationFrame(loop); }; loop();
}, [pick, d, h, side]);
const until = (fn, timeout = 120000) => page.waitForFunction(fn, null, { timeout });
const shot = (name) => page.screenshot({ path: `docs/qa/r6-${issue}-${tag}-${name}.png` });

if (issue === '68') {
  await run(7.3);
  await until(() => window.porchlight.peds.counts().walking >= 4);
  // before: bubbles off
  await track('return pl.peds.actors()[0] ?? null', 1.6, 3.2);
  if (tag === 'before') await page.evaluate(() => { window.porchlight.bubbles.update = () => {}; window.porchlight.bubbles.clear(); });
  else await until(() => window.porchlight.bubbles.list.length >= 2);
  await wait(800);
  await shot('near');
  await until(() => window.porchlight.bubbles.list.some((b) => window.porchlight.peds.actor(b.key)?.act.endsWith('walk')));
  await track('const b = pl.bubbles.list.find((b) => pl.peds.actor(b.key)?.act.endsWith("walk")); return b ? pl.peds.actor(b.key) : pl.peds.actors().find((a) => a.act.endsWith("walk")) ?? null', 3.5, 7);
  await wait(800);
  await shot('mid');
  const icons = new Set();
  for (let i = 0; i < 40; i++) { await wait(500); (await page.evaluate(() => window.porchlight.bubbles.list.map((b) => b.icon))).forEach((x) => icons.add(x)); }
  console.log('icons seen', [...icons]);
}
if (issue === 'icons') {
  // Contact sheet of every bubble icon, two rows of five, close up.
  const set = async (names, name) => {
    await page.evaluate((names) => { const { bubbles, view } = window.porchlight; bubbles.update = () => {}; bubbles.list.length = 0; names.forEach((icon, i) => bubbles.list.push({ key: i, icon, x: i * 0.45, y: 0, z: 0, t: 1, dur: 99 })); window.porchlight.config; view.follow.on = false; view.controls.minDistance = 0.1; view.controls.target.set(0.9, 0.4, 0); view.camera.position.set(0.9, 0.5, 2.2); view.controls.update(); }, names);
    await wait(1500); await shot(name);
  };
  await set(['cup', 'bread', 'zzz', 'drop', 'book'], 'a');
  await set(['flower', 'note', 'heart', 'chat', 'wave'], 'b');
}
if (issue === '75') {
  await run(19.4, 4);
  const want = (c) => page.waitForFunction((c) => window.porchlight.peds.strolls.walkers.some((s) => s.companion === c && s.sc >= 1), c, { timeout: 150000 }).then(() => true, () => false);
  for (const c of ['lantern', 'dog']) {
    if (!(await want(c))) { console.log('no', c); continue; }
    await track(`const s = pl.peds.strolls.walkers.find((s) => s.companion === '${c}'); return s ?? null`, 1.3, 2.1);
    await wait(700); await shot(`${c}-near`);
    await track(`const s = pl.peds.strolls.walkers.find((s) => s.companion === '${c}'); return s ?? null`, 1.3, 2.1, 1);
    await wait(700); await shot(`${c}-near-b`);
    await track(`const s = pl.peds.strolls.walkers.find((s) => s.companion === '${c}'); return s ?? null`, 5, 4);
    await wait(700); await shot(`${c}-mid`);
    console.log(c, await page.evaluate(() => ({ hour: window.porchlight.clock.hour.toFixed(2), n: window.porchlight.peds.strolls.walkers.length })));
  }
}
if (issue === '67') {
  await run(7.4, 2);
  await until(() => window.porchlight.peds.counts().walking >= 4);
  // frame a walking resident from the default-ish angle, then stop forcing the camera and click them for real
  await page.evaluate(() => { const { view, peds } = window.porchlight, a = peds.actors().find((a) => a.act.endsWith('walk')); window.porchlight.clock.speed = 0; view.follow.on = false; view.controls.minDistance = 0.3; view.controls.target.set(a.x + 3, 0, -a.y - 3); view.camera.position.set(a.x + 12, 9, -a.y + 5); view.controls.update(); window.__k = a.key; });
  await wait(600);
  const pos = await page.evaluate(() => { const { follow, peds, project } = window.porchlight, a = peds.actor(window.__k); return project ? { k: window.__k, p: (() => { const v = new window.porchlight.V3(a.x, 0.2 + a.z, -a.y).project(window.porchlight.view.camera); const r = window.porchlight.renderer.domElement.getBoundingClientRect(); return [((v.x + 1) / 2) * r.width + r.left, ((1 - v.y) / 2) * r.height + r.top]; })() } : null; });
  await shot('before-click');
  await page.evaluate(() => { window.porchlight.clock.speed = 1; });
  await page.mouse.click(pos.p[0], pos.p[1]);
  await wait(300);
  console.log('following', await page.evaluate(() => window.porchlight.follow.key), 'expected', pos.k);
  await wait(6000);
  await shot('following');
  console.log('card', await page.evaluate(() => document.getElementById('follow').innerText));
  const dist = await page.evaluate(() => { const { view, peds, follow } = window.porchlight, a = peds.where(follow.key); return Math.hypot(view.controls.target.x - a.x, view.controls.target.z + a.y); });
  console.log('target distance to resident', dist.toFixed(2));
  await page.keyboard.press('Escape');
  await wait(300);
  console.log('after esc', await page.evaluate(() => [window.porchlight.follow.key, document.getElementById('follow').hidden]));
  await shot('stopped');
  // empty-ground click stops too (and builds nothing)
  await page.evaluate((k) => window.porchlight.follow.start(k), pos.k);
  const before = await page.evaluate(() => window.porchlight.occ.floors.length ?? 0);
  await page.mouse.click(60, 700);
  await wait(300);
  console.log('after ground click', await page.evaluate(() => [window.porchlight.follow.key, document.getElementById('follow').hidden]));
}
if (issue === '69') {
  await run(7.3);
  await until(() => window.porchlight.peds.counts().walking >= 6);
  // Put pairs of residents on one route a few cm apart (as if they were passing), so greetings happen within the shot.
  await page.evaluate(() => { const ws = [...window.porchlight.peds.walkers.values()].filter((w) => w.state === 'walk'); for (let i = 0; i + 1 < ws.length; i += 2) { const a = ws[i], b = ws[i + 1]; b.route = a.route; b.seg = a.seg; b.s = a.s + 0.12; b.fromDoor = false; b.then = false; b.sc = 1; b.place = a.place; } });
  for (const kind of ['chat', 'wave']) {
    if (!(await page.waitForFunction((kind) => window.porchlight.bubbles.list.some((b) => b.icon === kind), kind, { timeout: 40000 }).then(() => true, () => false))) { console.log('no', kind); continue; }
    await track(`const b = pl.bubbles.list.find((b) => b.icon === '${kind}'); return b ? pl.peds.actor(b.key) : null`, 1.8, 2.4);
    await wait(500);
    await shot(kind);
    console.log(kind, await page.evaluate(() => [...window.porchlight.peds.walkers.values()].filter((w) => w.pause > 0).length), 'paused');
  }
}
console.log('errors', JSON.stringify(f.errors.slice(0, 5)));
await f.close();

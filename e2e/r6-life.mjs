// R6 residents' life QA (#68 bubbles, #69 greetings, #75 strollers, #67 follow card): village town with the clock running, camera aimed at the actual resident.
// Run: node e2e/r6-life.mjs <68|69|75|75n|67|icons> <tag>  -> docs/qa/r6-<issue>-<tag>-*.png (software GL, about 2 to 4 minutes each).
// The camera is placed from the resident's world position, looking down about 45 degrees, on the first side (of eight) where a ray to the camera hits no building or tree.
import { launch, villageTown } from './fixtures.mjs';
const issue = process.argv[2] ?? '68', tag = process.argv[3] ?? 'after';
const f = await launch({ port: 5310, dsf: 1, frozen: true });
const { page, wait } = f;
if (issue !== '67') await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; });
await villageTown(page);
await wait(2500);
/** Run the clock at `hour` and `speed` with everyone placed by the schedule. */
const run = (hour, speed = 4) => page.evaluate(([h, s]) => { const { clock, peds } = window.porchlight; peds.reset(h); clock.hour = h; clock.speed = s; }, [hour, speed]);
/** Aim the camera, every animation frame (or once), at the point returned by `pick` (a function body returning {x, y, z} in grid space, or null): horizontal distance d, height h, first unobstructed side. */
const frame = (pick, d, h, once = false) => page.evaluate(([src, d, h, once]) => {
  const pl = window.porchlight, { view, ray, V3 } = pl, fn = new Function('pl', src), subject = new V3(), cam = new V3(), dir = new V3();
  view.follow.on = false; view.controls.minDistance = 0.3;
  let pts = [];
  const D = Math.hypot(d, h), ELS = [Math.atan2(h, d), 1.0, 1.2], place = (az, el) => cam.set(subject.x + Math.cos(az) * D * Math.cos(el), subject.y + Math.sin(el) * D, subject.z + Math.sin(az) * D * Math.cos(el));
  const spread = [[0, 0, 0], [0.5, 0, 0], [-0.5, 0, 0], [0, 0, 0.5], [0, 0, -0.5], [0, 0.8, 0]]; // (the person and a clear window around them)
  const down = new V3(0, -1, 0), top = new V3();
  /** The camera itself is inside or under a roof, tree or wall: a ray from well above it, straight down, hits something at or above it. */
  const buried = () => { top.set(cam.x, cam.y + 8, cam.z); ray.set(top, down); ray.far = 8.2; const hit = ray.intersectObjects([pl.town.group, pl.props.group], true)[0]; ray.far = Infinity; return !!hit && hit.point.y > cam.y - 0.05; };
  const blocked = (az, el) => (place(az, el), buried()) || pts.flatMap((p) => spread.map((o) => [p, o])).some(([p, o]) => {
    place(az, el);
    dir.set(p.x + o[0], 0.5 + p.z + o[1], -p.y + o[2]).sub(cam); const len = dir.length(); dir.normalize(); // (cast from the camera: eaves and walls only hit from the outside)
    ray.set(cam, dir); ray.far = len - 0.1; ray.near = 0;
    const hit = ray.intersectObjects([pl.town.group, pl.props.group], true)[0];
    ray.far = Infinity;
    return !!hit;
  });
  window.__az = window.__az ?? 0.9; window.__el = 0;
  window.__tick = () => {
    const a = fn(pl); if (!a) return;
    subject.set(a.x, 0.5 + a.z, -a.y); // (head and bubble height)
    pts = [a, ...(a.also ?? [])]; // (every one of these must be clear of buildings and trees from the camera)
    window.__el = window.__el ?? 0;
    window.__clear = true;
    if (blocked(window.__az, ELS[window.__el])) {
      window.__clear = false; // (first a clear side at the wanted angle, then steeper angles)
      search: for (let e = 0; e < ELS.length; e++) for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const az = window.__az + k * Math.PI / 4; if (!blocked(az, ELS[e])) { window.__az = az; window.__el = e; window.__clear = true; break search; } }
    }
    view.controls.target.copy(subject); place(window.__az, ELS[window.__el]); view.camera.position.copy(cam); view.controls.update();
  };
  window.__tid && cancelAnimationFrame(window.__tid);
  if (once) { window.__tick(); const a = fn(pl); return { a, cam: view.camera.position.toArray(), tgt: view.controls.target.toArray(), az: window.__az }; }
  const loop = () => { window.__tick(); window.__tid = requestAnimationFrame(loop); }; loop();
}, [pick, d, h, once]);
const freeze = () => page.evaluate(() => { window.porchlight.clock.speed = 0; }); // (bubbles and strolls hold still while the shot is framed)
/** Frame the subject on a view with a clear line; when it is walled in (porch, narrow lane) let the clock run a moment and try again. False after 12 tries. */
const framed = async (pick, d, h, speed = 4) => {
  for (let i = 0; i < 12; i++) {
    await frame(pick, d, h); await wait(500);
    if (await page.evaluate(() => window.__clear)) return true;
    await page.evaluate((s) => { window.porchlight.clock.speed = s; }, speed); await wait(1500); await freeze();
  }
  return false;
};
const until = (fn, arg, timeout = 150000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
const shot = (name) => page.screenshot({ path: `docs/qa/r6-${issue}-${tag}-${name}.png` });
/** Put the first walkers on the first walker's route a step apart (as if they met), so groups form within the shot. */
const cluster = (n, gap = 0.3) => page.evaluate(([n, gap]) => { const ws = [...window.porchlight.peds.walkers.values()].filter((w) => w.state === 'walk' && w.sc >= 1).sort((p, q) => (q.route.cum.at(-1) - q.s) - (p.route.cum.at(-1) - p.s)), a = ws[0]; if (!a) return; window.__cluster = [a.key]; for (let i = 1; i < Math.min(n, ws.length); i++) { const b = ws[i]; b.route = a.route; b.seg = a.seg; b.s = a.s + i * gap; b.fromDoor = false; b.then = false; b.sc = 1; b.place = a.place; window.__cluster.push(b.key); } }, [n, gap]);

if (issue === '68') {
  await run(7.3);
  await until(() => window.porchlight.peds.counts().walking >= 6);
  // Two or three residents walking within 3.5 units of each other, found naturally. The bubble rate is low, so the shot gives each of them the bubble the mood rules would
  // (Bubbles.add with moodOf, held for the shot): it shows how several bubbles read in one street view, not how often they occur (the unit tests cover that).
  const found = await until(() => { const as = window.porchlight.peds.actors().filter((a) => a.act.endsWith('walk')); for (const a of as) for (const c of as) if (a.key < c.key && Math.hypot(a.x - c.x, a.y - c.y) < 2.6 && Math.hypot(a.x - c.x, a.y - c.y) > 1) { window.__pair = { a: a.key, c: c.key, d: Math.hypot(a.x - c.x, a.y - c.y) }; return true; } return false; }, null, 200000);
  console.log('pair found', found);
  await page.evaluate(() => { const { bubbles, peds } = window.porchlight; bubbles.clear(); for (const k of [window.__pair.a, window.__pair.c]) bubbles.add(peds.actor(k), 'cup', 99); window.porchlight.bubbles.list.forEach((b) => { b.t = 1; }); });
  await page.evaluate(() => { window.porchlight.bubbles.update = () => {}; }); // (hold them)
  await freeze();
  console.log('pair', await page.evaluate(() => window.__pair));
  const mid = 'const p = window.__pair, a = pl.peds.actor(p.a), c = pl.peds.actor(p.c); return a && c ? { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, z: (a.z + c.z) / 2, } : a';
  await frame(mid, 4.5, 4.5);
  await wait(900); await shot('mid');
  await frame('return pl.peds.actor(window.__pair.a)', 1.6, 1.6);
  await wait(900); await shot('near');
}
if (issue === 'icons') {
  const set = async (names, name) => {
    await page.evaluate((names) => { const { bubbles, view } = window.porchlight; bubbles.update = () => {}; bubbles.list.length = 0; names.forEach((icon, i) => bubbles.list.push({ key: i, icon, x: i * 0.45, y: 0, z: 0, t: 1, dur: 99 })); view.follow.on = false; view.controls.minDistance = 0.1; view.controls.target.set(0.9, 0.4, 0); view.camera.position.set(0.9, 0.5, 2.2); view.controls.update(); }, names);
    await wait(1500); await shot(name);
  };
  await set(['cup', 'bread', 'zzz', 'drop', 'book'], 'a');
  await set(['flower', 'note', 'heart', 'chat', 'wave'], 'b');
}
if (issue === '69') {
  await run(7.3, 1); // (normal speed: the pair walks together for several seconds, many greeting checks)
  await until(() => window.porchlight.peds.counts().walking >= 6);
  await cluster(2, 0.12);
  for (const kind of ['chat', 'wave']) {
    let got = false;
    for (let attempt = 0; attempt < 6 && !got; attempt++) { got = await until((kind) => window.porchlight.bubbles.list.some((b) => b.icon === kind && b.t > 0.4 && b.dur - b.t > 0.9), kind, 25000); if (!got) { await cluster(2, 0.12); await page.evaluate(() => { window.porchlight.peds.walkers.forEach((w) => { if (w.state === 'rest') w.cool = 0; }); }); } }
    if (!got) { console.log('no', kind); continue; }
    await freeze();
    await frame(`const b = pl.bubbles.list.find((b) => b.icon === '${kind}' && b.t > 0.4); const a = b && pl.peds.actor(b.key); const m = a && pl.peds.actors().filter((o) => o.key !== a.key).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; return a && m ? { x: (a.x + m.x) / 2, y: (a.y + m.y) / 2, z: a.z } : a`, 2.4, 2.4);
    await freeze();
    await wait(500); await shot(kind);
    await page.evaluate(() => { window.porchlight.clock.speed = 1; });
    console.log(kind, await page.evaluate(() => [...window.porchlight.peds.walkers.values()].filter((w) => w.pause > 0).length), 'paused');
    await cluster(2, 0.12); // (fresh pair, for the other kind)
  }
}
if (issue === '75' || issue === '75n') {
  const night = issue === '75n';
  const night_ = () => night ? page.evaluate(() => { const pl = window.porchlight; pl.peds.strolls.update = () => {}; pl.clock.hour = 21.6; }) : 0; // (the walker is posed at dusk; only the light moves on to night)
  await run(19.4, 4);
  for (const c of night ? ['lantern'] : ['dog']) {
    if (!(await until(([c, night]) => window.porchlight.peds.strolls.walkers.some((s) => s.companion === c && s.sc >= 1) && true, [c, night]))) { console.log('no', c); continue; }
    const pick = `return pl.peds.strolls.walkers.find((s) => s.companion === '${c}') ?? null`;
    await freeze();
    console.log(c, 'clear near', await framed(pick, ...(c === 'dog' ? [2.3, 2.3] : [1.8, 1.8]), 1)); await night_(); await wait(900); console.log("hour at shot", await page.evaluate(() => window.porchlight.clock.hour)); await shot(`${c}-near`);
    console.log(c, 'clear mid', await framed(pick, ...(c === 'dog' ? [4.5, 4.5] : [3.5, 3.5]), 1)); await night_(); await wait(500); await shot(`${c}-mid`);
    await page.evaluate(() => { window.porchlight.clock.speed = 4; });
    console.log(c, await page.evaluate(() => window.porchlight.clock.hour.toFixed(2)));
  }
}
if (issue === '67') {
  await run(7.4, 2);
  await until(() => window.porchlight.peds.counts().walking >= 4);
  await page.evaluate(() => { const { peds, clock } = window.porchlight, ws = [...peds.walkers.values()].filter((w) => w.state === 'walk' && w.sc >= 1); ws.sort((a, b) => (b.route.cum.at(-1) - b.s) - (a.route.cum.at(-1) - a.s)); window.__k = ws[0].key; clock.speed = 0; });
  await frame('return pl.peds.actor(window.__k)', 3.5, 8, true); // one framing; then the player's camera is free
  await wait(700);
  const p = await page.evaluate(() => { const pl = window.porchlight, a = pl.peds.actor(window.__k), v = new pl.V3(a.x, 0.2 + a.z, -a.y).project(pl.view.camera), r = pl.renderer.domElement.getBoundingClientRect(); return [((v.x + 1) / 2) * r.width + r.left, ((1 - v.y) / 2) * r.height + r.top]; });
  await shot('before-click');
  await page.evaluate(() => { window.porchlight.clock.speed = 1; });
  await page.mouse.click(p[0], p[1]);
  await wait(300);
  console.log('following', await page.evaluate(() => [window.porchlight.follow.key, window.__k]));
  await wait(1500);
  console.log('card', JSON.stringify(await page.evaluate(() => document.getElementById('follow').innerText)));
  await shot('following');
  await wait(4000);
  console.log('card later', JSON.stringify(await page.evaluate(() => document.getElementById('follow').innerText)));
  await shot('following-later');
  await page.keyboard.press('Escape');
  await wait(300);
  console.log('after esc', await page.evaluate(() => [window.porchlight.follow.key, document.getElementById('follow').hidden]));
}
console.log('errors', JSON.stringify(f.errors.slice(0, 5)));
await f.close();

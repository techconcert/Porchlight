// A player's session in every world, driven by real input events: a mouse on a 1400x880 window and touch on a 390x844 phone. Every tool on the bar is picked and used (place, extend, join, paint, raise,
// lower, demolish), the camera is dragged and zoomed, every menu entry is opened, and the world picker takes the player to the next world. After each step the game state must have changed as asked,
// the panels must be on screen and not on each other, and the console must stay quiet. There is no undo button in the game (every action has an opposite), and the script checks that none appears.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r14-session.mjs [world...]   (PORT=5183, OUT=/mnt/project-files/r14/restart/qa/, VIEW=land|phone for one of the two). A few minutes per world in software GL (VERBOSE=1 logs each step).
// The page is read through window.porchlight only to choose a free spot to tap and to check the result. Exit code 1 when a check fails.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';

const ALL = ['bay', 'hearthmoor', 'frostfjord', 'lantern', 'oasis', 'cloudrest', 'reddust', 'kelp', 'wildwood'];
const PORT = +(process.env.PORT ?? 5183), OUT = (process.env.OUT ?? '/mnt/project-files/r14/restart/qa/').replace(/\/?$/, '/');
const VIEWS = [{ name: 'land', touch: false, width: 1400, height: 880 }, { name: 'phone', touch: true, width: 390, height: 844 }].filter((v) => !process.env.VIEW || v.name === process.env.VIEW);
const worlds = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
mkdirSync(OUT, { recursive: true });

const server = await createServer({ server: { port: PORT, strictPort: true, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;

/** In the page: the screen point where the current tool picks vertex v (the ground, or the top of what stands there), and nothing else would take the tap. */
const AIM = ([v, level]) => {
  const P = window.porchlight, { grid, occ, config, view } = P, dom = view.renderer.domElement;
  view.camera.updateMatrixWorld();
  const g = occ.groundY(v), f = occ.floors(v), H = config.FLOOR_HEIGHT;
  const heights = level === 'ground' || !f ? [g + 0.02, g + 0.1] : [g + f * H, g + f * H + 0.1, g + (f - 0.5) * H, g + f * H + 0.25, g + 0.3];
  const x0 = grid.positions[v * 2], y0 = grid.positions[v * 2 + 1], S = config.LATTICE_EDGE / 2;
  for (const h of heights) for (const [dx, dy] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.3, 0.3], [-0.3, -0.3]]) {
    const p = new P.V3(x0 + dx * S, h, -(y0 + dy * S)).project(view.camera);
    if (p.z > 1) continue;
    const r = dom.getBoundingClientRect(), x = Math.round(((p.x + 1) / 2) * r.width + r.left), y = Math.round(((1 - p.y) / 2) * r.height + r.top);
    if (document.elementFromPoint(x, y) !== dom || P.follow.residentAt(x, y) >= 0) continue;
    if (P.pick(x, y) === v) return [x, y];
  }
  return null;
};

/** In the page: what is wrong with the panels as they stand. */
const LAYOUT = () => {
  const vw = window.innerWidth, vh = window.innerHeight, out = [], shown = (e) => { const s = getComputedStyle(e); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.1 && e.getBoundingClientRect().width > 0; };
  const panels = ['#tools', '#colours', '#levels', '#clock', '#morebtn', '#follow', '#idea'].map((s) => [s, document.querySelector(s)]).filter(([, e]) => e && shown(e));
  const off = (r) => r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1;
  for (const [s, e] of [...panels, ...['#menu', '#sheet', '#skypanel', '#photobar'].map((s) => [s, document.querySelector(s)]).filter(([, e]) => e && shown(e))]) {
    const r = e.getBoundingClientRect();
    if (off(r)) out.push(`${s} off screen [${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}]`);
  }
  for (let i = 0; i < panels.length; i++) for (let j = i + 1; j < panels.length; j++) {
    const a = panels[i][1].getBoundingClientRect(), b = panels[j][1].getBoundingClientRect();
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`${panels[i][0]} overlaps ${panels[j][0]}`);
  }
  const over = ['#menu.open', '#sheet', '#skypanel:not([hidden])'].some((s) => document.querySelector(s));
  if (!over) for (const [s, e] of panels) for (const b of e.matches('button') ? [e] : e.querySelectorAll('button')) {
    if (!shown(b)) continue;
    const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (off(r)) out.push(`${s} button "${b.textContent || b.title}" off screen`);
    else if (!hit || !(b === hit || b.contains(hit))) out.push(`${s} button "${b.textContent || b.title}" covered by ${hit?.id || hit?.tagName}`);
  }
  if (document.documentElement.scrollWidth > vw + 1) out.push('page scrolls sideways');
  if ([...document.querySelectorAll('button')].some((b) => /undo/i.test(b.textContent + b.title))) out.push('an undo button appeared: add it to this script');
  return out;
};

async function session(world, vp) {
  const t0 = Date.now();
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch, isMobile: vp.touch, deviceScaleFactor: 1 });
  const page = await context.newPage(), errors = [], fails = [], notes = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.setDefaultTimeout(45000);
  const cdp = vp.touch ? await context.newCDPSession(page) : null;
  let checks = 0;
  const step = (what) => { if (process.env.VERBOSE) console.log(`  ${((Date.now() - t0) / 1000).toFixed(0)}s ${what}`); };
  const check = (ok, what) => { checks++; if (!ok) { fails.push(what); step(`FAIL ${what}`); } return ok; };
  // (software GL draws a full frame in seconds, so the canvas is drawn at a fraction of its pixels: the page, its layout and the pointer positions stay as they are; full again for the picture)
  const ratio = (r) => page.evaluate((r) => { const R = window.porchlight.view.renderer; R.setPixelRatio(r); R.shadowMap.autoUpdate = r === 1; R.shadowMap.needsUpdate = true; }, r);
  const booted = async () => { await page.waitForFunction(() => window.porchlight, null, { timeout: 180000 }); await ratio(0.2); };
  const frames = (n = 2) => page.evaluate((n) => new Promise((r) => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : r()); step(); }), n);
  const settle = async () => { await frames(2); await page.waitForTimeout(250); await frames(1); };
  const layout = async (where) => { await page.waitForTimeout(250); const l = await page.evaluate(LAYOUT); check(!l.length, `layout (${where}): ${l.slice(0, 3).join('; ')}`); };

  // ---- input
  const tap = (x, y) => (vp.touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const touches = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const remove = async (x, y) => { // right-click, or a long press
    if (!vp.touch) return page.mouse.click(x, y, { button: 'right' });
    await touches('touchStart', [[x, y]]); await page.waitForTimeout(800); await frames(1); await touches('touchEnd', []);
  };
  /** A tap on the island beside an open panel: a phone's menu and weather panel are sheets from below that cover the middle of the screen. */
  const tapOutside = async (sel) => { await page.waitForTimeout(250); const b = await page.locator(sel).boundingBox(); await (vp.touch ? tap(vp.width / 2, Math.min(vp.height / 2, b.y - 20)) : tap(20, vp.height / 2)); };
  const press = async (sel) => { const l = page.locator(sel).first(); await (vp.touch ? l.tap() : l.click()); };

  /** A menu entry that asks "sure?": two clicks. One double click on the desktop, where a software frame is so long that two aimed clicks can miss the few seconds it waits. */
  const twice = async (sel) => { if (vp.touch) { await press(sel); await press(sel); } else await page.locator(sel).first().dblclick(); };

  await page.goto(`http://localhost:${PORT}/?world=${world}`);
  await booted();
  await press('#clock button[title="Pause"]');
  check(await page.evaluate(() => window.porchlight.clock.speed === 0), 'pause button did not pause');
  await layout('start');

  /** Put the camera over vertex v (a player would pan there; the drag and zoom gestures are tried below). */
  const lookAt = async (v, far = 1) => {
    await page.evaluate(([v, far, phone]) => {
      const P = window.porchlight, { grid, occ, view } = P, x = grid.positions[v * 2], z = -grid.positions[v * 2 + 1], g = occ.groundY(v), d = (phone ? 11 : 8) * far;
      view.follow.on = false; view.camera.position.set(x, g + d, z + d * 0.62); view.controls.target.set(x, g, z); view.controls.update();
    }, [v, far, vp.touch]);
    await settle();
  };
  const aim = (v, level) => page.evaluate(AIM, [v, level ?? 'top']);
  /** Vertices that pass `test` (a function body over P, v, occ, grid), nearest to `near` first. */
  const find = (test, near = -1, max = 40) => page.evaluate(([test, near, max]) => {
    const P = window.porchlight, { grid, occ } = P, f = new Function('P', 'v', 'occ', 'grid', 'nbrs', test);
    const nbrs = Array.from({ length: grid.vertexCount }, () => []);
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!nbrs[a].includes(b)) nbrs[a].push(b); if (!nbrs[b].includes(a)) nbrs[b].push(a); }
    const c = near < 0 ? [0, 0] : [grid.positions[near * 2], grid.positions[near * 2 + 1]], out = [];
    for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && f(P, v, occ, grid, nbrs)) out.push([Math.hypot(grid.positions[v * 2] - c[0], grid.positions[v * 2 + 1] - c[1]), v]);
    return out.sort((a, b) => a[0] - b[0]).slice(0, max).map((x) => x[1]);
  }, [test, near, max]);
  const state = (v) => page.evaluate((v) => { const { occ, planted, fields, grid } = window.porchlight; let storeys = 0; for (let l = 0; l < occ.floors(v); l++) storeys += +occ.solid(v, l); // (a storey taken from the middle leaves a gap under the others)
    return { floors: storeys, road: occ.hasRoad(v), river: occ.hasRiver(v), pier: occ.hasPier(v), shop: occ.isShopCell(v, 0), tree: planted.has(v), field: fields.has(v), y: occ.groundY(v), land: grid.terrain[v] === 0, tube: occ.tubeMask(v), paint: occ.floors(v) ? occ.paint(v, 0) : -1 }; }, v);
  const select = async (tool) => {
    step(tool);
    await press(`#tools button[data-tool="${tool}"]`);
    check(await page.evaluate((t) => window.porchlight.toolbar.tool === t && document.querySelector(`#tools button[data-tool="${t}"]`).getAttribute('aria-pressed') === 'true', tool), `${tool}: the button did not select the tool`);
    await frames(1);
    await layout(`${tool} selected`);
  };
  /** Tap (or remove at) the first of `list` that can be aimed at and for which `want` holds afterwards. Returns the vertex, or -1. */
  const act = async (what, list, want, o = {}) => {
    let aimed = 0;
    for (const v of list) {
      const p = await aim(v, o.level);
      if (!p) continue;
      const before = await state(v);
      await (o.remove ? remove : tap)(...p);
      await frames(1);
      const after = await state(v);
      if (want(after, before)) { checks++; await settle(); return v; }
      if (++aimed >= (o.tries ?? 1)) { check(false, `${what}: a ${o.remove ? 'remove' : 'tap'} on vertex ${v} left ${JSON.stringify(after)} (was ${JSON.stringify(before)})`); return -1; }
    }
    if (!o.optional) check(false, `${what}: no spot on screen to aim at (${list.length} candidates)`);
    return -1;
  };

  const tools = await page.$$eval('#tools button', (b) => b.map((x) => x.dataset.tool));
  const has = (t) => tools.includes(t);
  const canRoad = "return occ.canAdd(v, 'road') && occ.floors(v) === 0 && !occ.shallow(v) && !occ.hasRoad(v) && !occ.hasRiver(v);";
  const canHouse = "return occ.buildable(v) && occ.canAdd(v, 'house') && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !P.planted.has(v) && !occ.tubeMask(v);"; // (a tube through a house is taken first by a remove, not a storey)
  const start = (await find(`${canRoad.replace('return ', 'return occ.level(v) === 1 && nbrs[v].every((n) => occ.level(n) === 1) && ')}`, -1, 1))[0] ?? (await find(canRoad, -1, 1))[0];
  await lookAt(start);

  // ---- the camera: drag turns it, the wheel or a pinch zooms, and neither builds anything
  const cam = () => page.evaluate(() => { const c = window.porchlight.view.camera.position; return [c.x, c.y, c.z]; });
  const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0.2;
  const builtCount = () => page.evaluate(() => { const { occ, grid } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += occ.floors(v) + +occ.hasRoad(v) + +occ.hasRiver(v); return n; });
  {
    const n0 = await builtCount(), cx = vp.width / 2, cy = vp.height / 2;
    let a = await cam();
    if (vp.touch) { await touches('touchStart', [[cx - 80, cy]]); for (let i = 1; i <= 6; i++) await touches('touchMove', [[cx - 80 + i * 25, cy + i * 4]]); await touches('touchEnd', []); }
    else { await page.mouse.move(cx - 200, cy); await page.mouse.down(); await page.mouse.move(cx + 100, cy + 30, { steps: 6 }); await page.mouse.up(); }
    await settle();
    check(moved(a, await cam()), 'drag did not turn the camera');
    a = await cam();
    if (vp.touch) { await touches('touchStart', [[cx - 40, cy], [cx + 40, cy]]); for (let i = 1; i <= 6; i++) await touches('touchMove', [[cx - 40 - i * 15, cy], [cx + 40 + i * 15, cy]]); await touches('touchEnd', []); }
    else { await page.mouse.move(cx, cy); await page.mouse.wheel(0, -300); }
    await settle();
    check(moved(a, await cam()), `${vp.touch ? 'pinch' : 'wheel'} did not zoom`);
    check((await builtCount()) === n0, 'a camera gesture built or removed something');
    await lookAt(start);
  }

  // ---- road (tube, trail): place and extend
  let road = start;
  const lane = [];
  if (has('road')) {
    const tubes = await page.evaluate(() => !!window.porchlight.config && !!document.querySelector('#levels'));
    await select('road');
    let at = start;
    for (let i = 0; i < 4; i++) {
      const list = i === 0 ? [start, ...(await find(canRoad, start))] : await find(`return nbrs[v].includes(${at}) && ${canRoad.slice(7)}`, at);
      const v = await act(i ? 'road extend' : 'road place', list, (s) => (tubes ? s.tube > 0 || s.road : s.road), { tries: 2 });
      if (v < 0) break;
      lane.push(v); at = v;
    }
    road = lane[0] ?? start;
    if (tubes) { // deck levels, by button and by key
      await press('#levels button[data-level="2"]');
      const v = await act('tube at level 2', await find(canRoad, road), (s) => (s.tube & 2) !== 0, { tries: 2 });
      if (v >= 0) await (await select('demolish'), act('demolish the tube', [v], (s) => s.tube === 0));
      await select('road');
      if (!vp.touch) { await page.keyboard.press(']'); check(await page.evaluate(() => document.querySelector('#levels button[aria-pressed="true"]')?.dataset.level === '3'), '] did not step the tube level up'); await page.keyboard.press('['); }
      await press('#levels button[data-level="1"]');
    }
  }
  const beside = (d = 1) => `return ${canHouse.slice(7, -1)} && ${d === 1 ? `nbrs[v].some((n) => [${lane.join(',')}].includes(n))` : 'true'};`;

  // ---- house: place, extend upwards, join a neighbour
  let house = -1, second = -1;
  await select('house');
  house = await act('house place', [...(await find(beside(), road)), ...(await find(beside(0), road))], (s) => s.floors === 1, { tries: 2 });
  if (house >= 0) {
    await act('house second floor', [house], (s, b) => s.floors === b.floors + 1);
    second = await act('house join', await find(`return nbrs[v].includes(${house}) && ${canHouse.slice(7)}`, house), (s) => s.floors === 1, { tries: 3 });
  }
  if (has('shop')) {
    await select('shop');
    const v = await act('shop place', await find(canHouse, house < 0 ? road : house), (s) => s.floors === 1 && s.shop, { tries: 2 });
    if (v >= 0) await act('shop second floor', [v], (s) => s.floors === 2, { optional: true });
  }
  // ---- paint and name
  if (has('paint') && house >= 0) {
    await select('paint');
    const fam = await page.$$eval('#colours button[data-family]', (b) => +b[b.length - 1].dataset.family);
    await press(`#colours button[data-family="${fam}"]`);
    await frames(1);
    await act('paint', [house], (s) => s.paint === fam);
    const tag = page.locator('#tagbtn');
    if (check(await tag.isVisible(), 'the name button does not show with Paint')) {
      await press('#tagbtn');
      const p = await aim(house);
      if (p) { await tap(...p); await frames(2); const kinds = await page.evaluate((v) => window.porchlight.data.buildings.filter((b) => b.vertices.includes(v)).map((b) => b.kind), house); check(await page.locator('#sheet').count() === 1, `name: tapping a house (${kinds}) opened no card`); await layout('name card'); if (await page.locator('#sheet').count()) await press('#sheet header button'); }
      await press('#tagbtn');
    }
    await press('#colours button[data-family="-1"]');
  }
  // ---- right-click / long press takes a storey away
  if (house >= 0) {
    await select('house');
    await act(vp.touch ? 'long press remove' : 'right-click remove', [house], (s, b) => s.floors === b.floors - 1, { remove: true });
  }
  // ---- raise and lower (islands: raise new ground out of the cloud, break it again)
  const islands = await page.evaluate(() => !!window.porchlight.grid.islands);
  if (has('raise') && !islands) {
    const free = `return ${canRoad.slice(7, -1)} && !P.planted.has(v) && occ.canRaise(v);`;
    await select('raise');
    const v = await act('raise', await find(free, house < 0 ? road : house), (s, b) => s.y > b.y, { tries: 3, level: 'ground' });
    if (v >= 0) {
      await act('right-click with Raise lowers', [v], (s, b) => s.y < b.y, { remove: true, level: 'ground' });
      await act('raise again', [v], (s, b) => s.y > b.y, { level: 'ground' });
      await select('lower');
      await act('lower', [v], (s, b) => s.y < b.y, { level: 'ground' });
    }
  }
  if (has('raise') && islands) {
    const rim = 'return grid.terrain[v] !== 0 && nbrs[v].some((n) => grid.terrain[n] === 0);';
    const edge = (await find(rim, road, 1))[0];
    await lookAt(edge);
    await select('raise');
    const v = await act('raise an island edge', await find(rim, edge), (s, b) => s.land && !b.land, { tries: 3, level: 'ground' });
    if (v >= 0) { await select('lower'); await act('break it again', [v], (s) => !s.land, { level: 'ground' }); }
  }
  if (has('bridge')) { // two islands: take the two that are already there, else break a strip to make two
    const pair = () => page.evaluate(async () => {
      const P = window.porchlight, { grid, occ } = P, B = await import('/src/town/bridges.ts'), isle = B.islandsOf(grid);
      let best = null, bd = 1e9;
      const land = [];
      for (let v = 0; v < grid.vertexCount; v++) if (isle[v] >= 0) { const a = B.snapLanding(grid, occ, isle, v); if (a === v) land.push(v); }
      for (const a of land) for (const b of land) if (a < b && isle[a] !== isle[b]) { const d = Math.hypot(grid.positions[a * 2] - grid.positions[b * 2], grid.positions[a * 2 + 1] - grid.positions[b * 2 + 1]); if (d < bd && B.canBridge(grid, occ, isle, a, b)) { bd = d; best = [a, b]; } }
      return best && { a: best[0], b: best[1], d: bd };
    });
    let ab = await pair();
    if (!ab) { // no second island in reach: Generate one, as a player would, then look again
      await press('#morebtn'); await twice('#menu-generate'); await settle();
      ab = await pair();
    }
    if (check(!!ab, 'bridge: no two islands close enough to tie')) {
      await select('bridge');
      const mid = (await find('return true;', ab.a, 1))[0];
      await lookAt(mid, 1.8);
      const n0 = await page.evaluate(() => window.porchlight.occ.bridges.length);
      let ok = false;
      for (const far of [1.8, 2.6]) {
        await lookAt(ab.a, far);
        const p = await aim(ab.a, 'ground'), q = await aim(ab.b, 'ground');
        if (!p || !q) continue;
        await tap(...p); await frames(2); await tap(...q); await frames(2);
        ok = (await page.evaluate(() => window.porchlight.occ.bridges.length)) === n0 + 1;
        break;
      }
      if (check(ok, 'bridge: two taps did not tie a bridge')) {
        await select('demolish');
        const p = await aim(ab.a, 'ground');
        if (p) { await tap(...p); await frames(2); check((await page.evaluate(() => window.porchlight.occ.bridges.length)) === n0, 'demolish did not take the bridge down'); }
      }
    }
    await lookAt(road);
  }
  // ---- pier (quay, jetty, moon pool, landing pad, dam), river, tree, field
  if (has('pier')) {
    const water = await find("return occ.canAdd(v, 'pier') && !occ.hasPier(v) && occ.floors(v) === 0;", road, 60);
    if (!water.length) notes.push('pier: nowhere to place one on this map');
    else {
      await select('pier');
      let v = -1;
      for (let i = 0; v < 0 && i < water.length; i += 15) { await lookAt(water[i]); v = await act('pier place', water.slice(i, i + 15), (s) => s.pier, { tries: 2, level: 'ground', optional: i + 15 < water.length }); }
      if (v >= 0) {
        const w = await act('pier extend', await find(`return nbrs[v].includes(${v}) && occ.canAdd(v, 'pier') && !occ.hasPier(v);`, v), (s) => s.pier, { tries: 3, level: 'ground', optional: true });
        await select('demolish');
        await act('demolish the pier', [w >= 0 ? w : v], (s) => !s.pier, { level: 'ground' });
      }
    }
    await lookAt(road);
  }
  if (has('river')) {
    await select('river');
    const free = "return occ.canAdd(v, 'river') && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !occ.shallow(v) && !P.planted.has(v)";
    const a = await act('river place', await find(`${free};`, house < 0 ? road : house), (s) => s.river, { tries: 3, level: 'ground' });
    if (a >= 0) {
      const b = await act('river extend', await find(`${free} && nbrs[v].includes(${a});`, a), (s) => s.river, { tries: 3, level: 'ground', optional: true });
      await select('demolish');
      await act('demolish the river', [b >= 0 ? b : a], (s) => !s.river, { level: 'ground' });
    }
  }
  for (const [tool, key] of [['tree', 'tree'], ['field', 'field']]) {
    if (!has(tool)) continue;
    await select(tool);
    const v = await act(`${tool} place`, await find("return occ.buildable(v) && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !P.planted.has(v) && !P.fields.has(v) && !occ.shallow(v);", road, 80), (s) => s[key], { tries: 80, level: 'ground' }); // (a world may refuse many spots: palms only by the water)
    if (v >= 0) { await lookAt(v); await select('demolish'); await act(`demolish the ${tool}`, [v], (s) => !s[key], { level: 'ground' }); await lookAt(road); }
  }
  // ---- demolish: a storey, then the road
  await select('demolish');
  if (house >= 0) {
    const floors = (await state(house)).floors;
    if (floors) await act('demolish a storey', [house], (s, b) => s.floors === b.floors - 1);
  }
  if (second >= 0) await act('demolish the joined house', [second], (s, b) => s.floors === b.floors - 1, { optional: true });
  if (lane.length > 1) await act('demolish a road', [lane[lane.length - 1], lane[1]], (s, b) => (b.road && !s.road) || s.tube < b.tube, { level: 'ground', optional: islands });

  // ---- clock
  await press('#clock button[title="Fast"]');
  check(await page.evaluate(() => window.porchlight.clock.speed === 4), '4x button');
  await press('#clock button[title="Normal speed"]');
  check(await page.evaluate(() => window.porchlight.clock.speed === 1), '1x button');
  await press('#clock button[title="Pause"]');

  // ---- the menu: every entry
  const menuOpen = () => page.evaluate(() => document.querySelector('#menu').classList.contains('open'));
  const openMenu = async () => { step('menu'); await press('#morebtn'); await page.waitForTimeout(250); check(await menuOpen(), 'menu did not open'); };
  await openMenu();
  await layout('menu open');
  await press('#morebtn');
  check(!(await menuOpen()), 'the menu button did not close the menu');
  await openMenu();
  await tapOutside('#menu');
  check(!(await menuOpen()), 'a tap outside did not close the menu');
  if (!vp.touch) { await openMenu(); await page.keyboard.press('Escape'); check(!(await menuOpen()), 'Escape did not close the menu'); }
  const items = await page.$$eval('#menu button', (b) => b.map((x) => x.dataset.item));
  for (const id of items) {
    if (id === 'worlds' || id === 'generate' || id === 'reset') continue;
    await openMenu();
    await press(`#menu-${id}`);
    await frames(2);
    if (id === 'sky') {
      if (check(await page.locator('#skypanel').isVisible(), 'weather panel did not open')) {
        await press('#skypanel [data-pick="rain"]'); await press('#skypanel [data-pick="winter"]'); await frames(2);
        check(await page.evaluate(() => window.porchlight.sky.picks.weather === 'rain' && window.porchlight.sky.picks.season === 'winter'), 'weather and season picks did not stick');
        await layout('weather panel');
        await press('#skypanel [data-pick="auto"]');
        await tapOutside('#skypanel');
        check(!(await page.locator('#skypanel').isVisible()), 'a tap outside did not close the weather panel');
        await page.evaluate(() => { window.porchlight.sky.picks.season = 'auto'; });
      }
    } else if (id === 'sound' || id === 'music' || id === 'speed') { // (a switch that leaves the menu open: back off again)
      check(await menuOpen(), `${id} closed the menu`);
      await press(`#menu-${id}`);
      await press('#morebtn');
    } else if (id === 'graphics') { // a setting that steps through its choices and leaves the menu open: round to where it was
      const label = () => page.locator('#menu-graphics').textContent(), was = await label();
      check(await menuOpen(), `${id} closed the menu`);
      for (let i = 0; i < 4 && (i === 0 || (await label()) !== was); i++) await press('#menu-graphics');
      check((await label()) === was, 'graphics did not come back round to where it was');
      await press('#morebtn');
    } else if (id === 'ideas') {
      await openMenu(); await press('#menu-ideas'); // and back on
    } else if (id === 'photo') {
      if (check(await page.locator('#photobar').isVisible(), 'photo mode did not start')) {
        await layout('photo mode');
        if (vp.touch) await page.locator('#photobar button', { hasText: /done|exit|close|×/i }).first().tap(); else await page.keyboard.press('Escape');
        await frames(2);
        check(!(await page.locator('#photobar').isVisible()), 'photo mode did not end');
      }
    } else {
      if (check(await page.locator('#sheet').count() === 1, `${id}: no card opened`)) {
        await layout(`${id} card`);
        await press('#sheet header button');
        check(await page.locator('#sheet').count() === 0, `${id}: the card did not close`);
      }
    }
  }
  const houses = () => page.evaluate(() => { const { occ, grid } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += +(occ.floors(v) > 0); return n; });
  const before = await houses();
  await openMenu(); await twice('#menu-generate'); await settle();
  check((await houses()) > before + 5, `Generate built nothing (${before} -> ${await houses()})`);
  await layout('generated town');
  await ratio(1); await frames(2);
  await page.screenshot({ path: `${OUT}session-${world}-${vp.name}.jpg`, type: 'jpeg', quality: 80 });
  await ratio(0.2);
  await openMenu(); await twice('#menu-reset'); await settle();
  check((await houses()) === 0, 'Reset map left houses standing');

  // ---- the world picker: Worlds, then the next world's name
  const next = ALL[(ALL.indexOf(world) + 1) % ALL.length];
  await openMenu();
  await press('#menu-worlds');
  await page.waitForSelector('#worlds .lbl', { timeout: 120000 });
  await page.waitForTimeout(600);
  const cards = await page.$$eval('#worlds .lbl', (n) => n.map((x) => x.textContent));
  check(cards.length === 9, `the picker shows ${cards.length} worlds`);
  check(await page.evaluate(() => [...document.querySelectorAll('#worlds img')].every((i) => i.complete && i.naturalWidth > 0)), 'the map picture is missing');
  const goBox = await page.locator('#worlds .go').boundingBox();
  check(goBox && goBox.y + goBox.height <= vp.height + 1 && goBox.x >= -1 && goBox.x + goBox.width <= vp.width + 1, 'the picker button is off screen');
  check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'the picker scrolls sideways');
  const name = await page.evaluate(async (id) => (await import('/src/theme/registry.ts')).WORLDS.find((w) => w.id === id).name, next);
  // (a first tap selects and Play takes us there; a tap on the world already selected, such as the default Bay, opens it at once)
  const chosen = await page.locator(`#worlds .lbl[data-world="${next}"]`).getAttribute('aria-pressed');
  await press(`#worlds .lbl[data-world="${next}"]`);
  if (chosen !== 'true') await press('#worlds .go');
  await booted();
  await page.waitForFunction((n) => document.title === n, name, { timeout: 120000 }).then(() => checks++, () => check(false, `the picker did not take us to ${name}`));

  check(!errors.length, `console: ${errors.slice(0, 3).join(' | ')}`);
  failed += fails.length;
  console.log(`${world} ${vp.name}: ${checks} checks, ${fails.length} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s${notes.length ? ` (${notes.join('; ')})` : ''}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  await context.close();
}

for (const world of worlds) for (const vp of VIEWS) await session(world, vp).catch((e) => { failed++; console.log(`${world} ${vp.name}: FAIL the session stopped: ${String(e).split('\n').slice(0, 4).join(' ')}`); return Promise.all(browser.contexts().map((c) => c.close())); });
await browser.close();
await server.close();
console.log(failed ? `${failed} checks failed` : 'all checks passed');
process.exit(failed ? 1 : 0);

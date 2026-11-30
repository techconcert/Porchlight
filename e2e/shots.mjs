// Browser verification: builds a small village, saves screenshots, prints renderer stats.
// Uses the system Chrome via playwright-core (no browser download). Run: npm run shots
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ server: { port: 5199 }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 880 }, deviceScaleFactor: 2 });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:5199/');
await page.waitForFunction(() => window.porchlight);
const wait = (ms) => page.waitForTimeout(ms);

// Build: a road with a bend and a T-junction, houses of varied heights beside it.
await page.evaluate(() => {
  const { grid, occ, edit } = window.porchlight;
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) {
    const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4];
    adj[a].add(b); adj[b].add(a);
  }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { const prev = new Map([[from, -1]]); const queue = [from]; while (queue.length) { const v = queue.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  // A crossroads at the centre, a loop (west rectangle), a T-junction where the loop meets the north street, and dead ends.
  const road = new Set([...path(near(-8, 0), near(0, 0)), ...path(near(0, 0), near(8, 0)), ...path(near(0, -7), near(0, 0)), ...path(near(0, 0), near(0, 7)), ...path(near(-8, 0), near(-8, 6)), ...path(near(-8, 6), near(0, 6))]);
  const add = (v, mode) => edit(v, 'add', () => mode === 'road' ? occ.addRoad(v) : occ.addHouse(v, mode === 'shop'));
  for (const v of road) add(v, 'road');
  const side = new Set();
  for (const r of road) for (const n of adj[r]) if (!road.has(n) && !grid.boundary[n]) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) {
    if (i++ % 7 === 6) continue;
    const floors = 1 + ((v * 7) % 2);
    // Every fifth building vertex is a shop (the whole connected building becomes a workplace).
    for (let f = 0; f < floors; f++) add(v, i % 5 === 0 ? 'shop' : 'house');
  }
  // A 2x2-ish block further out.
  const c = near(-4, 6);
  for (const v of [c, ...adj[c]].slice(0, 5)) if (!grid.boundary[v]) for (let f = 0; f < 2; f++) add(v, 'house');
  window.__road = [...road];
});
await wait(700);

const stats = () => page.evaluate(() => { const i = window.porchlight.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles }; });
const view = (pos, target) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.setHover(-1, 0); view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, target]);

const at = (hour) => page.evaluate((h) => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = h; }, hour);
await view([17, 11, 22], [0, 0, 0]);
await at(12);
await wait(600);
await page.screenshot({ path: 'docs/screenshots/m2-day.png' });
console.log('village day', await stats(), await page.evaluate(() => window.porchlight.data.stats()));
await at(19.2);
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m3-dusk.png' });
// Close on a shop at dusk and at night.
const shop = await page.evaluate(() => { const { grid, occ, data } = window.porchlight; const b = data.buildings.find((x) => x.kind === 'workplace' && x.door.onRoad); return { x: b.door.x, z: -b.door.y }; });
await view([shop.x + 3.5, 2.6, shop.z + 4.5], [shop.x, 0.6, shop.z]);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m2-shop-dusk.png' });
await at(23);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m2-shop-night.png' });
await view([17, 11, 22], [0, 0, 0]);
await page.screenshot({ path: 'docs/screenshots/m2-night.png' });
// Morning commute: everyone starts at work/home by schedule at 06:30, then time runs at 4x until cars and walkers are out together.
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(6.5); clock.hour = 6.5; clock.speed = 4; });
await page.waitForFunction(() => { const { traffic, peds, clock } = window.porchlight; return clock.hour > 7.2 && clock.hour < 10 && traffic.counts().driving >= 1 && peds.counts().walking >= 3; }, null, { timeout: 90000 });
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await view([3, 8, 7], [0, 0, 0]);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m4-morning.png' });
console.log('commute counts', await page.evaluate(() => ({ ...window.porchlight.peds.counts(), ...window.porchlight.traffic.counts() })));
// Street-level close-up behind a few walkers: the walker with the most company within 2.5 units.
const spot = await page.evaluate(() => {
  const ws = [...window.porchlight.peds.walkers.values()].filter((w) => w.state === 'walk' && w.sc > 0.9);
  let best = null, n = -1;
  for (const w of ws) { const c = ws.filter((o) => Math.hypot(o.x - w.x, o.y - w.y) < 2.5).length; if (c > n) { n = c; best = w; } }
  return best && { x: best.x, z: -best.y, dx: best.dx, dz: -best.dy };
});
await view([spot.x - spot.dx * 1.6 + 0.5, 0.55, spot.z - spot.dz * 1.6 + 0.5], [spot.x, 0.18, spot.z]);
await wait(300);
await page.screenshot({ path: 'docs/screenshots/m3-close.png' });
// Showcase trips (the commute routes are short): two cars cross the crossroads from different legs, then one passes a parked car.
const force = (key, mode, at) => page.evaluate(([key, mode, at]) => {
  const { traffic, data } = window.porchlight, r = data.roads;
  for (const s of r.spots) for (const b of data.buildings) {
    if (!traffic.spawn(key, s.x, s.y)) continue;
    const c = traffic.cars.get(key);
    c.sc = 1;
    let ok = false;
    if (traffic.plan(key, b.id) && traffic.depart(key)) {
      if (mode === 'junction') {
        const x = at ? c.stops.find((t) => t.box === at.box) : c.stops[0], i = x ? c.vf.indexOf(x.box) : -1;
        ok = !!x && i > 0 && (!at || c.vf[i - 1] !== at.from) && c.route.cum[c.route.cum.length - 1] > 1.5;
        if (ok) at = { box: x.box, from: c.vf[i - 1] };
      } else for (const p of traffic.cars.values()) if (p !== c && p.state === 'parked' && p.sc === 1) for (let i = 0; i < c.route.pts.length; i += 2) if (Math.hypot(c.route.pts[i] - p.x, c.route.pts[i + 1] - p.y) < 0.3 && Math.hypot(c.route.pts[i] - c.x, c.route.pts[i + 1] - c.y) > 0.8) ok = true;
    } else traffic.cancel(key);
    if (ok) { const n = at ? r.vertex.indexOf(at.box) : -1; return { id: c.id, ...at, cx: n >= 0 ? r.x[r.vertex.indexOf(at.box)] : 0, cy: n >= 0 ? r.y[r.vertex.indexOf(at.box)] : 0 }; }
    if (c.pending) traffic.taken.delete(c.pending.dest);
    traffic.taken.delete(c.spot);
    traffic.cars.delete(key);
  }
  return null;
}, [key, mode, at]);
const a = await force(9001, 'junction', null);
const b2 = a && (await force(9002, 'junction', a));
console.log('showcase cars', a, b2);
if (a) {
  await page.evaluate(() => { window.porchlight.clock.speed = 1; });
  await page.waitForFunction(({ box }) => { const { traffic } = window.porchlight, bx = traffic.boxes.get(box); return !!bx && bx.queue.length >= 1; }, a, { timeout: 90000, polling: 30 }).catch(() => console.log('no queue caught'));
  await page.evaluate(() => { window.porchlight.clock.speed = 0; });
  await view([a.cx + 0.45, 2.6, -a.cy + 1.0], [a.cx, 0.05, -a.cy]);
  await wait(300);
  await page.screenshot({ path: 'docs/screenshots/m4-junction.png' });
  console.log('junction', await page.evaluate(() => [...window.porchlight.traffic.boxes].filter(([, b]) => b.occ || b.queue.length).map(([v, b]) => [v, b.occ?.id ?? null, b.queue.map((q) => q.id)])));
}
// A car passing a parked car.
await page.evaluate(() => { window.porchlight.clock.speed = 1; });
await wait(4000);
const pass = await force(9003, 'pass', null);
console.log('pass car', pass);
if (pass) {
  await page.waitForFunction((id) => { const { traffic } = window.porchlight, c = traffic.cars.get(id); if (!c || c.state !== 'drive') return true; for (const p of traffic.cars.values()) if (p !== c && p.state === 'parked' && Math.hypot(p.x - c.x, p.y - c.y) < 0.3) { window.__pp = [c.id, p.id]; return true; } return false; }, pass.id, { timeout: 60000, polling: 20 });
  const pc = await page.evaluate(() => { const { traffic } = window.porchlight; window.porchlight.clock.speed = 0; if (!window.__pp) return null; const c = traffic.cars.get(window.__pp[0]), p = traffic.cars.get(window.__pp[1]); return { x: (c.x + p.x) / 2, z: -(c.y + p.y) / 2, dx: c.dx, dz: -c.dy }; });
  if (pc) {
    await view([pc.x + 0.35, 1.9, pc.z + 0.85], [pc.x, 0.05, pc.z]);
    await wait(300);
    await page.screenshot({ path: 'docs/screenshots/m4-pass.png' });
  }
}
await view([7, 7, 11], [1, 0, 1]);
await page.keyboard.press('g');
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m2-debug.png' });
console.log('debug panel', await page.evaluate(() => document.getElementById('debug').textContent));
await page.keyboard.press('g');
await at(21.5);
await view([5, 12, 9], [-0.5, 0, 0.5]);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m4-night-wide.png' });
const pk = await page.evaluate(() => { const { traffic } = window.porchlight; const c = [...traffic.cars.values()].find((x) => x.state === 'parked' && x.sc === 1); return c && { x: c.x, z: -c.y }; });
if (pk) { await view([pk.x + 0.5, 1.5, pk.z + 1.0], [pk.x, 0.08, pk.z]); await wait(300); }
await page.screenshot({ path: 'docs/screenshots/m4-night.png' });
await at(12);

// Real input: add a floor with a click, remove it with a right click, switch tool with a key.
await view([17, 11, 22], [0, 0, 0]);
await wait(300);
const target = await page.evaluate(() => { const { grid, occ, project } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && !occ.ground(v) && Math.hypot(grid.positions[v * 2] - 2, grid.positions[v * 2 + 1] + 6) < 1) return { v, xy: project(v) }; });
console.log('pick', await page.evaluate(([x, y]) => window.porchlight.pick(x, y), target.xy));
await page.mouse.move(...target.xy);
await wait(200);
await page.mouse.click(...target.xy);
await wait(400);
console.log('floors total', await page.evaluate(() => { const { grid, occ } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += occ.floors(v); return n; }), 'target', target.v, target.xy);
console.log('click add ->', await page.evaluate((v) => window.porchlight.occ.floors(v), target.v));
await page.keyboard.press('2');
console.log('tool after key 2 ->', await page.evaluate(() => window.porchlight.toolbar.tool));
await page.keyboard.press('1');
await page.mouse.click(...target.xy, { button: 'right' });
await wait(400);
console.log('right click remove ->', await page.evaluate((v) => window.porchlight.occ.floors(v), target.v));

// Dense town (street grid, 3-floor buildings on every other vertex, ~280 residents) with 120 walkers: screenshots, renderer info and frame times.
await page.evaluate(() => {
  const { grid, occ, town, peds } = window.porchlight;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { const prev = new Map([[from, -1]]); const queue = [from]; while (queue.length) { const v = queue.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  const pts = []; for (const y of [-8, 0, 8]) for (const x of [-8, 0, 8]) pts.push(near(x, y));
  const road = new Set();
  for (let i = 0; i < 9; i++) { if (i % 3 < 2) path(pts[i], pts[i + 1]).forEach((v) => road.add(v)); if (i < 6) path(pts[i], pts[i + 3]).forEach((v) => road.add(v)); }
  for (const v of road) occ.addRoad(v);
  for (let v = 0; v < grid.vertexCount; v++) if (!road.has(v) && v % 2 !== 0) { const shop = v % 7 === 0; while (occ.addHouse(v, shop)); }
  town.rebuildAll();
});
await wait(1200);
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.0); clock.hour = 7.0; clock.speed = 4; });
await page.waitForFunction(() => { const { peds, traffic } = window.porchlight; return peds.counts().walking >= 120 && traffic.cars.size >= 30; }, null, { timeout: 180000 });
// The dense town owns about 31 cars; park extra ones in free bays to measure the 40-car cap.
await page.evaluate(() => { const { traffic, data } = window.porchlight; let k = 90000; for (const s of data.roads.spots) { if (traffic.cars.size >= 40) break; if (traffic.spawn(k, s.x, s.y)) traffic.cars.get(k++).sc = 1; } });
console.log('dense', await page.evaluate(() => ({ spots: window.porchlight.data.roads.spots.length, drivers: window.porchlight.peds.drivers.size, ...window.porchlight.traffic.counts(), cars: window.porchlight.traffic.cars.size })));
// Freeze the clock with 120+ walkers on the street so the measurements below see the capped, full load.
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await view([17, 11, 22], [0, 0, 0]);
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m4-full-day.png' });
console.log('fully built', await page.evaluate(() => ({ ...window.porchlight.peds.counts(), ...window.porchlight.traffic.counts(), cars: window.porchlight.traffic.cars.size, visibleWalkers: window.porchlight.figures.mesh.count })), await stats());
const perf = await page.evaluate(() => {
  const { renderer, view, peds, figures, clock, traffic, carMeshes } = window.porchlight;
  const N = 120, t0 = performance.now();
  let cpu = 0;
  for (let i = 0; i < N; i++) { const c = performance.now(); peds.update(clock.hour, 0.0001); traffic.update(0.0001); figures.draw(peds.walkers.values()); carMeshes.draw(traffic.cars.values()); cpu += performance.now() - c; }
  const t1 = performance.now();
  const gl = renderer.getContext(), px = new Uint8Array(4);
  for (let i = 0; i < N; i++) { peds.update(clock.hour, 0); figures.draw(peds.walkers.values()); carMeshes.draw(traffic.cars.values()); renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const ms = (performance.now() - t1) / N;
  const info = renderer.info.render;
  return { cpuSimDrawMs: cpu / N, frameMs: ms, calls: info.calls, triangles: info.triangles, figureTriangles: figures.triangles, carTriangles: carMeshes.triangles, visible: figures.mesh.count, renderer: gl.getParameter(gl.RENDERER) };
});
console.log('perf', perf);
await page.evaluate(() => { const { grid, occ, town } = window.porchlight; });
await at(23);
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m2-full-night.png' });
console.log('fully built at night', await stats());
console.log('errors', errors);
await browser.close();
await server.close();

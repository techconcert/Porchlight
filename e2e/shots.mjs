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
const S = await page.evaluate(() => window.porchlight.config.LATTICE_EDGE / 2);
const OUT = 'docs/screenshots/';

// Build: a road with a bend and a T-junction, houses of varied heights beside it.
await page.evaluate(() => {
  const { grid, occ, edit, config } = window.porchlight;
  const S = config.LATTICE_EDGE / 2; // the scene is built in units of the old 1.0 quad
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) {
    const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4];
    adj[a].add(b); adj[b].add(a);
  }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { const prev = new Map([[from, -1]]); const queue = [from]; while (queue.length) { const v = queue.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  // A crossroads at the centre, a loop (west rectangle), a T-junction where the loop meets the north street, and dead ends.
  const road = new Set([...path(near(-8 * S, 0), near(0, 0)), ...path(near(0, 0), near(8 * S, 0)), ...path(near(0, -7 * S), near(0, 0)), ...path(near(0, 0), near(0, 7 * S)), ...path(near(-8 * S, 0), near(-8 * S, 6 * S)), ...path(near(-8 * S, 6 * S), near(0, 6 * S))]);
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
  const c = near(-4 * S, 6 * S);
  for (const v of [c, ...adj[c]].slice(0, 5)) if (!grid.boundary[v]) for (let f = 0; f < 2; f++) add(v, 'house');
  window.__road = [...road];
});
await wait(700);

const stats = () => page.evaluate(() => { const i = window.porchlight.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles }; });
const view = (pos, target) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, target]);

const at = (hour) => page.evaluate((h) => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = h; }, hour);
await view([17 * S, 11 * S, 22 * S], [0, 0, 0]);
await at(12);
await wait(600);
await page.screenshot({ path: 'docs/screenshots/m2-day.png' });
console.log('village day', await stats(), await page.evaluate(() => window.porchlight.data.stats()));
await at(19.2);
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m3-dusk.png' });
// Close on a shop at dusk and at night.
const shop = await page.evaluate(() => { const { grid, occ, data } = window.porchlight; const b = data.buildings.find((x) => x.kind === 'workplace' && x.door); return { x: b.door.x, z: -b.door.y }; });
await view([shop.x + 2.2, 1.4, shop.z + 3], [shop.x, 0.35, shop.z]);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m2-shop-dusk.png' });
await at(23);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m2-shop-night.png' });
await view([17 * S, 11 * S, 22 * S], [0, 0, 0]);
await page.screenshot({ path: 'docs/screenshots/m2-night.png' });
// Morning commute: everyone starts at work/home by schedule at 06:30, then time runs at 4x until cars and walkers are out together.
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(6.5); clock.hour = 6.5; clock.speed = 4; });
await page.waitForFunction(() => { const { traffic, peds, clock } = window.porchlight; return clock.hour > 7.2 && clock.hour < 10 && traffic.counts().driving >= 1 && peds.counts().walking >= 3; }, null, { timeout: 90000 });
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await view([3 * S, 8 * S, 7 * S], [0, 0, 0]);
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
await view([spot.x - spot.dx * 1.4 - spot.dz * 0.4, 0.5, spot.z - spot.dz * 1.4 + spot.dx * 0.4], [spot.x, 0.14, spot.z]);
await wait(300);
await page.screenshot({ path: 'docs/screenshots/m3-close.png' });
// Showcase trips (the commute routes are short): two cars cross the crossroads from different legs, then one passes a parked car.
const force = (key, mode, at) => page.evaluate(([key, mode, at]) => {
  const { traffic, data } = window.porchlight, r = data.roads;
  for (const s of r.spots) for (const b of data.buildings) {
    if (s.garage || !traffic.spawn(key, -9, s.x, s.y)) continue;
    const c = traffic.cars.get(key);
    c.sc = 1;
    let ok = false;
    if (traffic.plan(key, b.id) && traffic.depart(key)) {
      if (mode === 'junction') {
        const x = at ? c.stops.find((t) => t.box === at.box) : c.stops[0], i = x ? c.vf.indexOf(x.box) : -1;
        ok = !!x && i > 0 && (!at || c.vf[i - 1] !== at.from) && c.route.cum[c.route.cum.length - 1] > 2.5;
        if (ok) at = { box: x.box, from: c.vf[i - 1] };
      } else for (const p of traffic.cars.values()) if (p !== c && p.state === 'parked' && p.sc === 1) for (let i = 0; i < c.route.pts.length; i += 2) if (Math.hypot(c.route.pts[i] - p.x, c.route.pts[i + 1] - p.y) < 0.5 && Math.hypot(c.route.pts[i] - c.x, c.route.pts[i + 1] - c.y) > 1.2) ok = true;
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
  await view([a.cx + 0.8, 2.2, -a.cy + 1.7], [a.cx, 0.05, -a.cy]);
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
  await page.waitForFunction((id) => { const { traffic } = window.porchlight, c = traffic.cars.get(id); if (!c || c.state !== 'drive') return true; for (const p of traffic.cars.values()) if (p !== c && p.state === 'parked' && Math.hypot(p.x - c.x, p.y - c.y) < 0.55) { window.__pp = [c.id, p.id]; return true; } return false; }, pass.id, { timeout: 60000, polling: 20 });
  const pc = await page.evaluate(() => { const { traffic } = window.porchlight; window.porchlight.clock.speed = 0; if (!window.__pp) return null; const c = traffic.cars.get(window.__pp[0]), p = traffic.cars.get(window.__pp[1]); return { x: (c.x + p.x) / 2, z: -(c.y + p.y) / 2, dx: c.dx, dz: -c.dy }; });
  if (pc) {
    await view([pc.x + 0.5, 3.0, pc.z + 1.6], [pc.x, 0.05, pc.z]);
    await wait(300);
    await page.screenshot({ path: 'docs/screenshots/m4-pass.png' });
  }
}
// Street-level scale shot: a person on the sidewalk beside a parked car, with a garage door and its dropped curb next door.
const st = await page.evaluate(() => {
  const { data, traffic, peds } = window.porchlight;
  for (const b of data.buildings) {
    if (!b.garage || !peds.garageHomes.has(b.id)) continue;
    const g = b.garage;
    for (const s of data.roads.spots) {
      if (s.garage || -(s.nx * g.ox + s.ny * g.oy) < 0.8) continue;
      const d = Math.hypot(s.x - g.x, s.y - g.y);
      if (d < 1.2 || d > 3.5 || !traffic.spawn(7777, -9, s.x, s.y)) continue;
      traffic.cars.get(7777).sc = 1;
      const w = { ...[...peds.walkers.values()][0], key: 7777, home: -1, state: 'walk', fromDoor: false, speed: 0, s: 0, seg: 0, sc: 1, phase: 0, then: false };
      const px = s.x + s.nx * 0.27 + s.dx * 0.55, py = s.y + s.ny * 0.27 + s.dy * 0.55;
      Object.assign(w, { route: { pts: [px, py, px + s.dx * 4, py + s.dy * 4], cum: [0, 4] }, x: px, y: py, dx: s.dx, dy: s.dy });
      peds.walkers.set(-7777, w);
      const mx = (g.x + s.x) / 2, my = (g.y + s.y) / 2;
      return { mx, mz: -my, cx: mx + g.ox * 1.3 + s.dx * 2.6, cz: -(my + g.oy * 1.3 + s.dy * 2.6) };
    }
  }
  return null;
});
if (st) {
  await at(12);
  await view([st.cx, 0.7, st.cz], [st.mx, 0.2, st.mz]);
  await wait(500);
  await page.screenshot({ path: OUT + 'm45-street.png' });
} else console.log('no street shot: no garage with a bay beside it');
// Garage door close-up (day), straight on from the street.
const gd = await page.evaluate(() => { const { data, peds } = window.porchlight; const b = data.buildings.find((x) => x.garage && peds.garageHomes.has(x.id)); return b && b.garage; });
if (gd) {
  await at(12);
  await view([gd.x + gd.ox * 3.2 + 0.9, 1.0, -(gd.y + gd.oy * 3.2)], [gd.x, 0.3, -gd.y]);
  await wait(400);
  await page.screenshot({ path: OUT + 'm5-garage.png' });
}
await view([7 * S, 7 * S, 11 * S], [S, 0, S]);
await page.keyboard.press('g');
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m2-debug.png' });
console.log('debug panel', await page.evaluate(() => document.getElementById('debug').textContent));
await page.keyboard.press('g');
await at(21.5);
await view([5 * S, 12 * S, 9 * S], [-0.5 * S, 0, 0.5 * S]);
await wait(400);
await page.screenshot({ path: 'docs/screenshots/m4-night-wide.png' });
const pk = await page.evaluate(() => { const { traffic } = window.porchlight; const c = [...traffic.cars.values()].find((x) => x.state === 'parked' && x.sc === 1); return c && { x: c.x, z: -c.y }; });
if (pk) { await view([pk.x + 0.7, 0.8, pk.z + 1.4], [pk.x, 0.1, pk.z]); await wait(300); }
await page.screenshot({ path: 'docs/screenshots/m4-night.png' });
await at(12);

// Real input: add a floor with a click, remove it with a right click, switch tool with a key.
await view([17 * S, 11 * S, 22 * S], [0, 0, 0]);
await wait(300);
const target = await page.evaluate((S) => { const { grid, occ, project } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && !occ.ground(v) && Math.hypot(grid.positions[v * 2] - 2 * S, grid.positions[v * 2 + 1] + 6 * S) < S) return { v, xy: project(v) }; }, S);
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
  const { grid, occ, town, peds, config } = window.porchlight;
  const S = config.LATTICE_EDGE / 2;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { const prev = new Map([[from, -1]]); const queue = [from]; while (queue.length) { const v = queue.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  const pts = []; for (const y of [-8, 0, 8]) for (const x of [-8, 0, 8]) pts.push(near(x * S, y * S));
  const road = new Set();
  for (let i = 0; i < 9; i++) { if (i % 3 < 2) path(pts[i], pts[i + 1]).forEach((v) => road.add(v)); if (i < 6) path(pts[i], pts[i + 3]).forEach((v) => road.add(v)); }
  for (const v of road) occ.addRoad(v);
  for (let v = 0; v < grid.vertexCount; v++) if (!road.has(v) && v % 2 !== 0) { const shop = v % 7 === 0; for (let n = 0; n < 3 && occ.addHouse(v, shop); n++); }
  town.rebuildAll();
});
await wait(1200);
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.0); clock.hour = 7.0; clock.speed = 4; });
await page.waitForFunction(() => { const { peds, traffic } = window.porchlight; return peds.counts().walking >= 120 && traffic.cars.size >= 30; }, null, { timeout: 180000 });
// The dense town owns about 31 cars; park extra ones in free bays to measure the 40-car cap.
await page.evaluate(() => { const { traffic, data } = window.porchlight; let k = 90000; for (const s of data.roads.spots) { if (traffic.cars.size >= 40) break; if (!s.garage && traffic.spawn(k, -9, s.x, s.y)) traffic.cars.get(k++).sc = 1; } });
console.log('dense', await page.evaluate(() => ({ spots: window.porchlight.data.roads.spots.length, drivers: window.porchlight.peds.drivers.size, ...window.porchlight.traffic.counts(), cars: window.porchlight.traffic.cars.size })));
// Freeze the clock with 120+ walkers on the street so the measurements below see the capped, full load.
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await view([17 * S, 11 * S, 22 * S], [0, 0, 0]);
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

// River town: a wide river with a lake, two bridges, houses on both banks. Screenshots of the overview, the lake and a street-level bridge shot.
await page.evaluate(() => {
  const { grid, occ, town, config, edit } = window.porchlight;
  const S = config.LATTICE_EDGE / 2;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { // Dijkstra preferring the straight line
    const ax = grid.positions[from * 2], ay = grid.positions[from * 2 + 1], bx = grid.positions[to * 2], by = grid.positions[to * 2 + 1];
    const L = Math.hypot(bx - ax, by - ay), dev = (v) => Math.abs((grid.positions[v * 2] - ax) * (by - ay) - (grid.positions[v * 2 + 1] - ay) * (bx - ax)) / L;
    const dist = new Map([[from, 0]]), prev = new Map([[from, -1]]), open = [from], done = new Set();
    while (open.length) { open.sort((a, b) => dist.get(a) - dist.get(b)); const v = open.shift(); if (done.has(v)) continue; done.add(v); if (v === to) break;
      for (const n of adj[v]) { if (grid.boundary[n]) continue; const len = Math.hypot(grid.positions[n * 2] - grid.positions[v * 2], grid.positions[n * 2 + 1] - grid.positions[v * 2 + 1]); const c = dist.get(v) + len * (1 + 10 * dev(n) / S); if (c < (dist.get(n) ?? 1e9)) { dist.set(n, c); prev.set(n, v); open.push(n); } } }
    const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  const add = (v, mode) => edit(v, 'add', () => mode === 'road' ? occ.addRoad(v) : mode === 'river' ? occ.addRiver(v) : occ.addHouse(v, mode === 'shop'));
  const spine = [...path(near(-12 * S, 3 * S), near(0, 0)), ...path(near(0, 0), near(12 * S, -3 * S))];
  const water = new Set(spine);
  for (const v of spine) for (const n of adj[v]) if (!grid.boundary[n] && n % 3 !== 0) water.add(n);
  const lake = near(-6 * S, -6 * S); water.add(lake); for (const n of adj[lake]) { water.add(n); for (const m of adj[n]) water.add(m); }
  for (const v of water) if (!grid.boundary[v]) add(v, 'river');
  const road = new Set([...path(near(-1.5 * S, -9 * S), near(-1.5 * S, 9 * S)), ...path(near(6 * S, -9 * S), near(6 * S, 9 * S)), ...path(near(-9 * S, -3 * S), near(11 * S, -3.5 * S)), ...path(near(-9 * S, 6 * S), near(11 * S, 6 * S))]);
  for (const v of road) if (!water.has(v) || true) add(v, 'road');
  const side = new Set();
  for (const r of road) for (const n of adj[r]) if (!road.has(n) && !water.has(n) && !grid.boundary[n]) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) { if (i++ % 3 === 2) continue; const shop = i % 9 === 0, floors = 1 + (i % 2); for (let f = 0; f < floors; f++) add(v, shop ? 'shop' : 'house'); }
  town.rebuildAll();
});
await at(12);
await wait(1500);
await page.evaluate(() => window.porchlight.peds.reset(12)); // the old town's frozen leaving walkers
await wait(300);
await view([20 * S, 14 * S, 18 * S], [0, 0, 0]);
await wait(600);
await page.screenshot({ path: OUT + 'river-overview.png' });
console.log('river overview', await stats(), await page.evaluate(() => { const { grid, occ } = window.porchlight; let r = 0, b = 0; for (let v = 0; v < grid.vertexCount; v++) { if (occ.hasRiver(v)) r++; if (occ.isBridge(v)) b++; } return { river: r, bridges: b, ...window.porchlight.data.stats() }; }));
// Lake close-up: the lake vertex cluster from the shore.
const lk = await page.evaluate(() => { const { grid, occ } = window.porchlight; let sx = 0, sy = 0, n = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && !occ.isBridge(v) && Math.hypot(grid.positions[v * 2] + 11.2, grid.positions[v * 2 + 1] + 11.2) < 4) { sx += grid.positions[v * 2]; sy += grid.positions[v * 2 + 1]; n++; } return n ? { x: sx / n, z: -sy / n } : null; });
if (lk) { await view([lk.x + 3.2, 3.2, lk.z + 4.2], [lk.x, 0, lk.z]); await wait(500); await page.screenshot({ path: OUT + 'river-lake.png' }); }
// Bridge, street level: a car driving over a deck with a walker on its sidewalk. Cars and walkers are placed on routes that cross a bridge.
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(12); clock.speed = 0; });
const bridgeShot = await page.evaluate((S) => {
  const { traffic, data, peds, grid, occ } = window.porchlight, r = data.roads;
  // The main street's bridge: the bridge vertex nearest (-1.5 S, 0). Routes must cross it.
  let tb = -1, td = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (occ.isBridge(v)) { const d = Math.hypot(grid.positions[v * 2] + 1.5 * S, grid.positions[v * 2 + 1]); if (d < td) { td = d; tb = v; } }
  window.__tb = [grid.positions[tb * 2], grid.positions[tb * 2 + 1]];
  const crosses = (route) => route && route.hs && Math.max(...route.hs) > 0.14 && route.pts.some((p, i) => i % 2 === 0 && Math.hypot(p - window.__tb[0], route.pts[i + 1] - window.__tb[1]) < 0.5);
  for (const s of r.spots) for (const b of data.buildings) {
    if (s.garage || !traffic.spawn(9100, -9, s.x, s.y)) continue;
    const c = traffic.cars.get(9100); c.sc = 1;
    if (traffic.plan(9100, b.id) && traffic.depart(9100) && crosses(c.route)) return true;
    traffic.cancel(9100);
    if (c.pending) traffic.taken.delete(c.pending.dest);
    traffic.taken.delete(c.spot); traffic.cars.delete(9100);
  }
  return false;
}, S);
console.log('bridge car planned', bridgeShot);
if (bridgeShot) {
  await page.evaluate(() => { window.porchlight.clock.speed = 1; });
  await page.waitForFunction(() => { const c = window.porchlight.traffic.cars.get(9100); return !c || c.state !== 'drive' || (c.z > 0.15 && Math.hypot(c.x - window.__tb[0], c.y - window.__tb[1]) < 0.5); }, null, { timeout: 120000, polling: 20 });
  const pose = await page.evaluate(() => {
    const { traffic, peds, data, clock } = window.porchlight; clock.speed = 0;
    const c = traffic.cars.get(9100); if (!c || c.z < 0.1) return null;
    // Camera side with more room: farther from any building.
    const { grid, occ } = window.porchlight, lx = -c.dy, ly = c.dx, room = (sg) => { const px = c.x + lx * sg * 3.2, py = c.y + ly * sg * 3.2; let m = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) m = Math.min(m, Math.hypot(grid.positions[v * 2] - px, grid.positions[v * 2 + 1] - py)); return m; };
    const side = room(1) >= room(-1) ? 1 : -1;
    // A walker on that side's bridge sidewalk, a little ahead of the car, walking the same way.
    const g = data.walks, pts = [], hs = [], cum = [];
    for (let i = 0; i < 6; i++) { const d = -0.6 + i * 0.4, x = c.x + c.dx * d + lx * side * 0.72, y = c.y + c.dy * d + ly * side * 0.72; pts.push(x, y); hs.push(g.h(x, y)); cum.push(i * 0.4); }
    const w0 = [...peds.walkers.values()][0] ?? null;
    if (w0) peds.walkers.set(-8888, { ...w0, key: 8888, home: -1, state: 'walk', fromDoor: false, speed: 0, s: 1.2, seg: 0, sc: 1, phase: 0.8, then: false, route: { pts, cum, hs } });
    return { x: c.x, y: c.y, dx: c.dx, dy: c.dy, z: c.z, walker: !!w0, side };
  });
  console.log('bridge pose', pose);
  if (pose) {
    await wait(300);
    const lx = -pose.dy * pose.side, ly = pose.dx * pose.side; // the roomier side of the road (grid space)
    await view([pose.x - pose.dx * 1.4 + lx * 3.2, 0.8 + pose.z, -(pose.y - pose.dy * 1.4 + ly * 3.2)], [pose.x + pose.dx * 0.1, 0.1 + pose.z, -(pose.y + pose.dy * 0.1)]);
    await wait(400);
    await page.screenshot({ path: OUT + 'river-bridge.png' });
  }
}
// Frame time and renderer stats for the river town with agents.
const perfRiver = await page.evaluate(() => {
  const { renderer, view, peds, figures, clock, traffic, carMeshes } = window.porchlight;
  const N = 120, gl = renderer.getContext(), px = new Uint8Array(4), t1 = performance.now();
  for (let i = 0; i < N; i++) { peds.update(clock.hour, 0); figures.draw(peds.walkers.values()); carMeshes.draw(traffic.cars.values()); renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const info = renderer.info.render;
  return { frameMs: (performance.now() - t1) / N, calls: info.calls, triangles: info.triangles, renderer: gl.getParameter(gl.RENDERER) };
});
console.log('perf river', perfRiver);
console.log('errors', errors);
await browser.close();
await server.close();

// Shared browser fixtures for the e2e scripts: launch, camera helpers, dense town, river town. `CHROME_PATH=/path/to/chromium` replaces the installed Chrome.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/** `query`: the URL query (e.g. `?world=proof&worlds=all`). `frozen`: no file watching or hot reload (another agent editing the checkout would reload the page under a running script). */
export async function launch({ port = 5197, dsf = 2, frozen = false, query = '' } = {}) {
  const server = await createServer({ server: frozen ? { port, watch: null, hmr: false } : { port }, logLevel: 'silent' });
  await server.listen();
  const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 880 }, deviceScaleFactor: dsf });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${port}/${query}`);
  await page.waitForFunction(() => window.porchlight, null, { timeout: 120000 });
  const wait = (ms) => page.waitForTimeout(ms);
  const S = await page.evaluate(() => window.porchlight.config.LATTICE_EDGE / 2);
  const view = (pos, target) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, target]);
  const at = (hour) => page.evaluate((h) => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = h; }, hour);
  const stats = () => page.evaluate(() => { const i = window.porchlight.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles }; });
  const close = async () => { await browser.close(); await server.close(); };
  return { page, errors, wait, S, view, at, stats, close };
}

/** Dense town: street grid, every other non-road vertex a shop, full 3-floor houses (same as style-shots dense). */
/** `mode`: 'three' (the baseline, 3 floors everywhere), 'tall' (tall in the middle, lower outward, hashed), 'max' (every building at MAX_FLOORS). */
export const denseTown = (page, mode = 'three') => page.evaluate((mode) => {
  const { grid, occ, town, config } = window.porchlight;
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
  const floorsAt = (v) => {
    if (mode === 'three') return 3;
    if (mode === 'max') return config.MAX_FLOORS;
    const r = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) / S, h = (v * 2654435761 >>> 0) % 5;
    return Math.max(1, Math.min(config.MAX_FLOORS, Math.round(config.MAX_FLOORS - r * 0.4 - h * 0.7)));
  };
  for (let v = 0; v < grid.vertexCount; v++) if (!road.has(v)) { const shop = v % 2 === 0; for (let n = floorsAt(v); n > 0; n--) if (!occ.addHouse(v, shop)) break; }
  town.rebuildAll();
}, mode);

/** Dense town plus the 120 walkers and 40 cars (waits for the simulation, minutes in software GL). */
export async function denseWithLife(f, mode = 'three') {
  await denseTown(f.page, mode);
  await f.wait(1200);
  await f.page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.0); clock.hour = 7.0; clock.speed = 4; });
  await f.page.waitForFunction(() => { const { peds, traffic } = window.porchlight; return peds.counts().walking >= 120 && traffic.cars.size >= 30; }, null, { timeout: 300000 });
  await f.page.evaluate(() => { const { traffic, data } = window.porchlight; let k = 90000; for (const s of data.roads.spots) { if (traffic.cars.size >= 40) break; if (!s.garage && traffic.spawn(k, -9, s.x, s.y)) traffic.cars.get(k++).sc = 1; } window.porchlight.clock.speed = 0; });
}

/** Mean frame time (ms) of n renders with a GPU sync, plus the renderer stats of the last one. */
export const frameTime = (page, n = 60) => page.evaluate((n) => {
  const { renderer, view, peds, figures, clock, traffic, carMeshes, wild, wildlife } = window.porchlight;
  const gl = renderer.getContext(), px = new Uint8Array(4);
  for (let i = 0; i < 5; i++) renderer.render(view.scene, view.camera);
  const t1 = performance.now();
  for (let i = 0; i < n; i++) { peds.update(clock.hour, 0); figures.draw(peds.walkers.values()); carMeshes.draw(traffic.cars.values()); if (wild) { wildlife.update(0.016, clock.hour); wild.draw(wildlife); } renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const i = renderer.info.render;
  return { frameMs: +((performance.now() - t1) / n).toFixed(2), calls: i.calls, triangles: i.triangles, walkers: figures.mesh.count, cars: traffic.cars.size, gl: gl.getParameter(gl.RENDERER) };
}, n);

/** River town: a river with a lake, two bridges, houses on both banks (as in shots.mjs). */
export const riverTown = (page) => page.evaluate(() => {
  const { grid, occ, town, config, edit } = window.porchlight;
  const S = config.LATTICE_EDGE / 2;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => {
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
  for (const v of road) add(v, 'road');
  const side = new Set();
  for (const r of road) for (const n of adj[r]) if (!road.has(n) && !water.has(n) && !grid.boundary[n]) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) { if (i++ % 3 === 2) continue; const shop = i % 9 === 0, floors = 1 + (i % 2); for (let f = 0; f < floors; f++) add(v, shop ? 'shop' : 'house'); }
  town.rebuildAll();
});

/** Village: crossroads, a loop, a T-junction, houses of varied heights beside the roads, a shop now and then (as in shots.mjs). */
export const villageTown = (page) => page.evaluate(() => {
  const { grid, occ, edit, config } = window.porchlight;
  const S = config.LATTICE_EDGE / 2;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { const prev = new Map([[from, -1]]); const queue = [from]; while (queue.length) { const v = queue.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  const road = new Set([...path(near(-8 * S, 0), near(0, 0)), ...path(near(0, 0), near(8 * S, 0)), ...path(near(0, -7 * S), near(0, 0)), ...path(near(0, 0), near(0, 7 * S)), ...path(near(-8 * S, 0), near(-8 * S, 6 * S)), ...path(near(-8 * S, 6 * S), near(0, 6 * S))]);
  const add = (v, mode) => edit(v, 'add', () => mode === 'road' ? occ.addRoad(v) : occ.addHouse(v, mode === 'shop'));
  for (const v of road) add(v, 'road');
  const side = new Set();
  for (const r of road) for (const n of adj[r]) if (!road.has(n) && !grid.boundary[n]) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) {
    if (i++ % 7 === 6) continue;
    const floors = 1 + ((v * 7) % 2);
    for (let f = 0; f < floors; f++) add(v, i % 5 === 0 ? 'shop' : 'house');
  }
  const c = near(-4 * S, 6 * S);
  for (const v of [c, ...adj[c]].slice(0, 5)) if (!grid.boundary[v]) for (let f = 0; f < 2; f++) add(v, 'house');
  window.__road = [...road];
});

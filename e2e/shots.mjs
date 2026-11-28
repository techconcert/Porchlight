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
  const road = new Set([...path(near(-8, 0), near(0, 0)), ...path(near(0, 0), near(0, 7)), ...path(near(0, 0), near(8, -2))]);
  const add = (v, mode) => edit(v, 'add', () => mode === 'road' ? occ.addRoad(v) : occ.addHouse(v, mode === 'shop'));
  for (const v of road) add(v, 'road');
  const side = new Set();
  for (const r of road) for (const n of adj[r]) if (!road.has(n) && !grid.boundary[n]) side.add(n);
  let i = 0;
  for (const v of [...side].sort((a, b) => a - b)) {
    if (i++ % 2) continue;
    const floors = 1 + ((v * 7) % 3);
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
const view = (pos, target) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, target]);

const at = (hour) => page.evaluate((h) => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = h; }, hour);
await view([17, 11, 22], [0, 0, 0]);
await at(12);
await wait(600);
await page.screenshot({ path: 'docs/screenshots/m2-day.png' });
console.log('village day', await stats(), await page.evaluate(() => window.porchlight.data.stats()));
await at(19.2);
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m2-dusk.png' });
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
await at(12);
await view([7, 7, 11], [1, 0, 1]);
await page.keyboard.press('g');
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m2-debug.png' });
console.log('debug panel', await page.evaluate(() => document.getElementById('debug').textContent));
await page.keyboard.press('g');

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

// Fully built: every buildable vertex at max floors.
await page.evaluate(() => { const { grid, occ, town } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) while (occ.addHouse(v)); town.rebuildAll(); });
await wait(800);
await view([17, 11, 22], [0, 0, 0]);
await wait(500);
await at(23);
await wait(500);
await page.screenshot({ path: 'docs/screenshots/m2-full-night.png' });
console.log('fully built at night', await stats());
console.log('errors', errors);
await browser.close();
await server.close();

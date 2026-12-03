// Style shots: builds the village, saves docs/screenshots/style-s<N>-{overview,close}.png (N from argv) and prints renderer stats.
// Run: node e2e/style-shots.mjs 1   (style pass 1 shots)
//      node e2e/style-shots.mjs 1 scenes   (visual round: scenes A to G -> docs/screenshots/vis-s<N>-<scene>.png)
//      node e2e/style-shots.mjs 1 dense    (perf: dense town with 40 cars and 120 walkers)
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const N = process.argv[2] ?? '1';
const mode = process.argv[3] ?? '';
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
const stats = () => page.evaluate(() => { const i = window.porchlight.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles }; });
const view = (pos, target) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, target]);
const at = (hour) => page.evaluate((h) => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = h; }, hour);
if (mode === 'hero') {
  // Art direction prototype (docs/specs/art-direction.md): one old-style cottage of the same footprint for comparison, then three hero houses
  // mounted by e2e/hero/index.ts into the game's own scene (dynamic import: the game itself never loads it). Shots -> docs/screenshots/art-hero-*.png.
  // Run: node e2e/style-shots.mjs 1 hero [only]   ('only' filters shot names by substring)
  const only = process.argv[4] ?? '';
  const oldC = await page.evaluate(() => {
    const { grid, occ, town, config } = window.porchlight;
    const S = config.LATTICE_EDGE / 2, P = grid.positions;
    for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
    let v0 = -1, d = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(P[v * 2] - 0, P[v * 2 + 1] - 0); if (e < d) { d = e; v0 = v; } }
    let w0 = -1, best = -1e9;
    for (const q of grid.vertexQuads[v0]) for (let k = 0; k < 4; k++) { const n = grid.quads[q * 4 + k]; if (n === v0 || grid.boundary[n]) continue; const dx = P[n * 2] - P[v0 * 2], dy = P[n * 2 + 1] - P[v0 * 2 + 1], sc = dx / Math.hypot(dx, dy) - Math.abs(dy) * 0.0; if (Math.hypot(dx, dy) < 1.2 * S * 1.2 && sc > best) { best = sc; w0 = n; } }
    for (const v of [v0, w0]) { occ.addHouse(v, false); occ.addHouse(v, false); }
    town.rebuildAll();
    return { x: (P[v0 * 2] + P[w0 * 2]) / 2, z: -(P[v0 * 2 + 1] + P[w0 * 2 + 1]) / 2 };
  });
  await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
  await at(12);
  await wait(1500);
  const shot = async (name, pos, target, hour = 12) => {
    if (only && !name.includes(only)) return;
    await at(hour); await view(pos, target); await wait(900);
    await page.screenshot({ path: OUT + `art-hero-${name}.png` });
    console.log(name, await stats());
  };
  await shot('old-three-quarter', [oldC.x + 3.6, 2.4, oldC.z + 5.6], [oldC.x, 0.8, oldC.z]);
  await page.evaluate(async () => {
    const m = await import('/e2e/hero/index.ts');
    const { view, town, renderer } = window.porchlight;
    window.__hero = m.mountHero({ scene: view.scene, renderer, view, hide: [town.group, view.ground] });
  });
  console.log('hero stats', JSON.stringify(await page.evaluate(() => { const o = {}; for (const [n, v] of Object.entries(window.__hero.stats)) { o[n] = {}; for (const [l, x] of Object.entries(v)) o[n][l] = x.triangles; } return { ...o, parts: Object.fromEntries(Object.entries(window.__hero.stats).map(([n, v]) => [n, [v[0].parts, n === 'cottage' ? v[1].parts : 0]])), set: window.__hero.setTriangles }; })));
  await wait(1500);
  await page.evaluate(() => window.__hero.show(['cottage']));
  const A = [-4.4, 0.2];
  await shot('new-front', [A[0], 1.25, A[1] + 7.4], [A[0], 1.25, A[1]]);
  await shot('new-three-quarter', [A[0] + 4.3, 2.5, A[1] + 6.0], [A[0], 1.2, A[1]]);
  await shot('new-close', [A[0] + 1.7, 0.95, A[1] + 3.2], [A[0] + 0.1, 0.62, A[1] + 0.9]);
  await shot('new-roof', [A[0] + 1.6, 2.7, A[1] + 3.0], [A[0] + 0.5, 1.9, A[1]]);
  await shot('new-night', [A[0] + 2.6, 1.3, A[1] + 4.2], [A[0], 0.85, A[1]], 22);
  await page.evaluate(() => window.__hero.show(['cottage', 'townhouse', 'hall']));
  await shot('new-set-three-quarter', [3.6, 3.0, 11.4], [0, 1.6, 0.5]);
  await shot('new-set-far', [12, 6.2, 20], [0, 1.4, 0]);
  await shot('new-set-night', [3.2, 2.6, 10.5], [0, 1.0, 0.4], 22);
  await page.evaluate(() => window.__hero.show(['cottage', 'townhouse', 'hall'], [0, 1, 2]));
  await shot('new-set-lod', [10.5, 6.2, 13.2], [0, 0.9, -4.8]);
  await page.evaluate(() => window.__hero.show(['cottage', 'townhouse', 'hall'], [1]));
  await shot('new-set-mid', [3.2, 4.2, 7.3], [0, 1.2, -4.6]);
  console.log('errors', errors);
  await browser.close();
  await server.close();
  process.exit(0);
}
if (mode === 'art2') {
  // Art direction round 2 (docs/specs/art-direction.md section 9): houses, trees, people and cars from e2e/hero mounted into the game's scene.
  // Shots -> docs/screenshots/art2-*.png. Run: node e2e/style-shots.mjs 1 art2 [only]
  const only = process.argv[4] ?? '';
  await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
  await page.evaluate(async () => {
    const m = await import('/e2e/hero/index.ts');
    const { view, town, renderer } = window.porchlight;
    window.__hero = m.mountHero({ scene: view.scene, renderer, view, hide: [town.group, view.ground] });
  });
  console.log('hero stats', JSON.stringify(await page.evaluate(() => { const o = {}; for (const [n, v] of Object.entries(window.__hero.stats)) { o[n] = {}; for (const [l, x] of Object.entries(v)) o[n][l] = x.triangles; } o.parts = Object.fromEntries(Object.entries(window.__hero.stats).map(([n, v]) => [n, v[0].parts])); o.line = window.__hero.lineStats; return o; })));
  await wait(1500);
  const shot = async (name, pos, target, hour = 16.8, focus = [0, 0]) => {
    if (only && !name.includes(only)) return;
    await page.evaluate((f) => window.__hero.focus(f[0], f[1]), focus);
    await at(hour); await view(pos, target); await wait(1000);
    await page.screenshot({ path: OUT + `art2-${name}.png` });
    console.log(name, await stats());
  };
  const all = ['cottage', 'townhouse', 'hall'];
  await page.evaluate((a) => window.__hero.show(a), all);
  await shot('set-three-quarter', [3.8, 3.0, 11.6], [0, 1.5, 0.8]);
  await shot('set-close', [-3.2, 1.55, 5.6], [-3.4, 1.15, 0.6]);
  await shot('set-close-porch', [1.9, 1.2, 5.0], [0.3, 0.55, 0.8]);
  await shot('set-roof', [-2.2, 3.4, 4.2], [-3.2, 1.9, 0.0]);
  await shot('set-night', [3.8, 2.6, 10.4], [0, 1.0, 1.0], 22);
  await shot('people-cars', [-1.4, 0.62, 6.6], [0.2, 0.42, 3.0]);
  await shot('trees', [30, 4.4, 9.4], [30, 0.8, -1.8], 16.8, [30, 0]);
  await shot('trees-close', [28.2, 1.5, 5.2], [28.4, 0.8, 2.2], 16.8, [30, 0]);
  await shot('props-lineup', [60, 1.5, 8.8], [60, 0.2, 3.0], 16.8, [60, 0]);
  await shot('people-close', [57.6, 0.55, 6.4], [57.6, 0.18, 4.6], 16.8, [60, 0]);
  await page.evaluate((a) => window.__hero.show(a, [0, 1, 2]), all);
  await shot('lod', [9.5, 6.4, 13.0], [0, 0.9, -4.8]);
  console.log('errors', errors);
  await browser.close();
  await server.close();
  process.exit(0);
}
if (mode === 'scenes') {
  // Standard scenes (spec section 9): A lone houses, B 2x1 row, C L-shape, D tall block with low annexes and wings (issue #8), E street of mixed buildings, F street level, G night.
  // Stage 2 extras: R rows of same-height houses (row gables), T lone towers (cones). Each scene is built alone on the empty meadow, shot, then cleared.
  await page.evaluate(() => {
    const { grid, occ, town, config } = window.porchlight;
    const S = config.LATTICE_EDGE / 2;
    const P = grid.positions, nbr = Array.from({ length: grid.vertexCount }, () => new Set());
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; nbr[a].add(b); nbr[b].add(a); }
    const ring = nbr.map((ns, v) => [...ns].sort((a, b) => Math.atan2(P[a * 2 + 1] - P[v * 2 + 1], P[a * 2] - P[v * 2]) - Math.atan2(P[b * 2 + 1] - P[v * 2 + 1], P[b * 2] - P[v * 2])));
    const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v] || ring[v].length !== 4) continue; const e = Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
    // Straight line of vertices from v, first step towards ring[v][i0], then always the straightest continuation; n vertices including v.
    const walk = (v, i0, n) => { const out = [v]; let prev = v, cur = ring[v][i0]; while (out.length < n && cur !== undefined && !grid.boundary[cur]) { out.push(cur); const dx = P[cur * 2] - P[prev * 2], dy = P[cur * 2 + 1] - P[prev * 2 + 1]; let best = -1, bd = -2; for (const w of ring[cur]) { if (w === prev) continue; const ex = P[w * 2] - P[cur * 2], ey = P[w * 2 + 1] - P[cur * 2 + 1], d = (dx * ex + dy * ey) / (Math.hypot(dx, dy) * Math.hypot(ex, ey)); if (d > bd) { bd = d; best = w; } } prev = cur; cur = best; } return out; };
    const build = (v, f, shop = false) => { for (let i = 0; i < f; i++) occ.addHouse(v, shop); };
    const clear = () => { for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v)); };
    const c = (vs) => ({ x: vs.reduce((a, v) => a + P[v * 2], 0) / vs.length, z: -vs.reduce((a, v) => a + P[v * 2 + 1], 0) / vs.length });
    const rp = () => town.roofPlan;
    const scenes = {
      // A: eight lone houses with a gap vertex between them.
      A: () => { const A = walk(near(7 * S, 0), 0, 16).filter((_, i) => i % 2 === 0); A.forEach((v, i) => build(v, [1, 2, 1, 1, 2, 1, 2, 1][i])); return c(A); },
      B: () => { const B = walk(near(0, 0), 0, 2); B.forEach((v) => build(v, 1)); return c(B); },
      C: () => { const L0 = near(0, 0), Lv = [L0, ring[L0][0], ring[L0][1]]; Lv.forEach((v) => build(v, 1)); return c(Lv); },
      // D: a 3-floor block, a wing of 4 one-floor vertices (deck against the wall, pitched beyond), a 2-floor then 1-floor annex, a side annex.
      D: () => { const d0 = near(0, 0), wingR = walk(d0, 0, 5).slice(1), wingL = walk(d0, 2, 3).slice(1), Ds = ring[d0][1]; build(d0, 3); wingR.forEach((v) => build(v, 1)); build(wingL[0], 2); build(wingL[1], 1); build(Ds, 1); return c([d0, ...wingR, ...wingL, Ds]); },
      // P: the pocket case: two decks with a level raised between them (floors 3,1,2,1,3 in a line), plus a lone raised vertex in a wing.
      P: () => { const L = walk(near(0, 0), 0, 5); [3, 1, 2, 1, 3].forEach((f, i) => build(L[i], f)); return c(L); },
      // R: a row of 5 same-height houses that takes row gables (the roof plan decides, so search for a start).
      R: () => { for (let d = 0; d < 60; d++) { const vs = walk(near((8 - (d % 6)) * S, (d / 6 | 0) * 0.8 * S - 2 * S), 0, 5); if (vs.length < 5) continue; vs.forEach((v) => build(v, 2)); if (rp().roof(vs[1]).kind === 'row') return c(vs); vs.forEach((v) => { while (occ.removeTop(v)); }); } return c([near(0, 0)]); },
      // T: two lone towers of 3 floors that take cones.
      T: () => { const T = []; for (let d = 0; d < 1500 && T.length < 2; d++) { const v = near(6 * S - (d % 25) * 0.5 * S, -4 * S + (d / 25 | 0) * 0.3 * S); const dt = T.length ? Math.hypot(P[T[0] * 2] - P[v * 2], P[T[0] * 2 + 1] - P[v * 2 + 1]) : 4; if (dt < 3.4 || dt > 5.2 || ring[v].some((n) => occ.floors(n) > 0)) continue; build(v, 3); if (rp().roof(v).kind === 'cone') T.push(v); else while (occ.removeTop(v)); } return c(T.length ? T : [near(0, 0)]); },
      // S0..S2: a lone 2-vertex cottage in a district of shingle style 0 (scallop), 1 (square slate) or 2 (wood shake): searches the map for one.
      ...Object.fromEntries([0, 1, 2].map((i) => [`S${i}`, () => { for (let d = 0; d < 80; d++) { const v = near(((d % 9) - 4) * 3.1 * S, ((d / 9 | 0) - 4) * 2.2 * S), w = ring[v][d % 4]; if (v < 0 || grid.boundary[w]) continue; build(v, 1); build(w, 1); town.rebuildAll(); if (town.shingleAt(v) === i) return c([v, w]); while (occ.removeTop(v)); while (occ.removeTop(w)); } return c([near(0, 0)]); }])),
      // H: the colour table: 12 lone houses (1 or 2 floors) on a 4 x 3 spread across the map, so several districts show.
      H: () => { const H = []; for (let i = 0; i < 12; i++) { const v = near(((i % 4) - 1.5) * 4.2 * S, (Math.floor(i / 4) - 1) * 4.2 * S); if (v >= 0 && !H.includes(v)) { build(v, 1 + (i % 3 === 0 ? 1 : 0)); H.push(v); } } return c(H); },
      // E: a street of 11 road vertices with mixed buildings on both sides (shared by F and G).
      E: () => {
        const R = walk(near(5 * S, 0), 0, 11); R.forEach((v) => occ.addRoad(v));
        const side = (sg) => R.map((r, i) => { const dx = P[R[Math.min(i + 1, R.length - 1)] * 2] - P[R[Math.max(i - 1, 0)] * 2], dy = P[R[Math.min(i + 1, R.length - 1)] * 2 + 1] - P[R[Math.max(i - 1, 0)] * 2 + 1]; let best = -1, bd = -1e9; for (const w of ring[r]) { if (R.includes(w) || grid.boundary[w]) continue; const cr = sg * (dx * (P[w * 2 + 1] - P[r * 2 + 1]) - dy * (P[w * 2] - P[r * 2])); if (cr > bd) { bd = cr; best = w; } } return best; });
        const left = side(1), right = side(-1);
        [1, 1, 2, 1, 0, 1, 3, 1, 0, 2, 1].forEach((f, i) => left[i] >= 0 && build(left[i], f, i === 5));
        [2, 0, 1, 1, 1, 0, 1, 2, 2, 1, 0].forEach((f, i) => right[i] >= 0 && build(right[i], f, i === 3));
        return c(R);
      },
    };
    window.__scene = (name) => { clear(); const r = scenes[name](); town.rebuildAll(); return r; };
  });
  const cam = (p, dx, dy, dz) => [p.x + dx, dy, p.z + dz];
  const shot = async (name, pos, target, hour = 12) => { await at(hour); await view(pos, target); await wait(600); await page.screenshot({ path: OUT + `vis-s${N}-${name}.png` }); console.log(name, await stats()); };
  const build = async (name) => { const c = await page.evaluate((n) => window.__scene(n), name); await wait(1200); return c; };
  let sc = await build('A');
  await shot('A', cam(sc, 2, 3.2, 11), [sc.x, 0.6, sc.z]);
  sc = await build('B');
  await shot('B', cam(sc, 1.5, 2.0, 4.5), [sc.x, 0.6, sc.z]);
  sc = await build('C');
  await shot('C', cam(sc, 1.5, 2.2, 5), [sc.x, 0.6, sc.z]);
  sc = await build('D');
  await shot('D', cam(sc, 2.5, 4.2, 9), [sc.x, 0.8, sc.z]);
  await shot('D3', cam(sc, 0.5, 1.7, 3.8), [sc.x - 0.3, 0.6, sc.z]);
  await shot('D2', cam(sc, -3.5, 2.4, -5.5), [sc.x, 0.8, sc.z]);
  sc = await build('P');
  await shot('pocket', cam(sc, 1.5, 4.5, 8), [sc.x, 0.8, sc.z]);
  sc = await build('R');
  await shot('R', cam(sc, 0, 3.4, 7.5), [sc.x, 0.7, sc.z]);
  await shot('Rfar', cam(sc, 0, 9, 22), [sc.x, 0.7, sc.z]);
  await shot('R2', cam(sc, 4, 1.4, 3.2), [sc.x, 0.7, sc.z]);
  sc = await build('T');
  await shot('T', cam(sc, 0, 3.4, 11.5), [sc.x, 1.6, sc.z]);
  await shot('Tfar', cam(sc, 0, 7, 21), [sc.x, 1.6, sc.z]);
  for (const i of [0, 1, 2]) {
    sc = await build(`S${i}`);
    await shot(`S${i}`, cam(sc, 0.8, 1.3, 2.6), [sc.x, 0.75, sc.z]);
    await shot(`S${i}b`, cam(sc, 0.4, 0.9, 1.3), [sc.x, 0.8, sc.z]);
    await shot(`S${i}c`, cam(sc, 2.5, 2.4, 6), [sc.x, 0.7, sc.z]);
  }
  sc = await build('H');
  await shot('H', cam(sc, 0, 17, 15), [sc.x, 0.3, sc.z]);
  sc = await build('E');
  await shot('E', cam(sc, 3, 9, 13), [sc.x, 0.4, sc.z]);
  await shot('F', cam(sc, -4, 0.5, 3.2), [sc.x + 1.5, 0.5, sc.z - 0.8]);
  await shot('G', cam(sc, 3, 6, 9), [sc.x, 0.4, sc.z], 22);
  console.log('errors', errors);
  await browser.close();
  await server.close();
  process.exit(0);
}
if (mode === 'dense') {
  // Perf: the dense town (street grid, 3-floor buildings on every other vertex) with 120 walkers and 40 cars, default far camera.
  await page.evaluate(() => {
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
    for (let v = 0; v < grid.vertexCount; v++) if (!road.has(v)) { const shop = v % 2 === 0; for (let n = 0; n < 3 && occ.addHouse(v, shop); n++); } // shops are per cell now: more of them keeps jobs plentiful
    town.rebuildAll();
  });
  await wait(1200);
  await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.0); clock.hour = 7.0; clock.speed = 4; });
  await page.waitForFunction(() => { const { peds, traffic } = window.porchlight; return peds.counts().walking >= 120 && traffic.cars.size >= 30; }, null, { timeout: 180000 });
  await page.evaluate(() => { const { traffic, data } = window.porchlight; let k = 90000; for (const s of data.roads.spots) { if (traffic.cars.size >= 40) break; if (!s.garage && traffic.spawn(k, -9, s.x, s.y)) traffic.cars.get(k++).sc = 1; } window.porchlight.clock.speed = 0; });
  for (const [name, pos, target] of [['far', [17 * S, 11 * S, 22 * S], [0, 0, 0]], ['street', [4 * S, 1.2, 8 * S], [0, 0.3, 0]]]) {
    await view(pos, target);
    await wait(600);
    await page.screenshot({ path: OUT + `vis-s${N}-dense-${name}.png` });
    console.log('dense', name, await page.evaluate(() => {
      const { renderer, view, peds, figures, clock, traffic, carMeshes } = window.porchlight;
      const n = 120, gl = renderer.getContext(), px = new Uint8Array(4), t1 = performance.now();
      for (let i = 0; i < n; i++) { peds.update(clock.hour, 0); figures.draw(peds.walkers.values()); carMeshes.draw(traffic.cars.values()); renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      const i = renderer.info.render;
      return { frameMs: +((performance.now() - t1) / n).toFixed(2), calls: i.calls, triangles: i.triangles, walkers: figures.mesh.count, cars: traffic.cars.size, gl: gl.getParameter(gl.RENDERER) };
    }));
  }
  console.log('errors', errors);
  await browser.close();
  await server.close();
  process.exit(0);
}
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
await wait(900);
// Guard: no triangle in the town may be longer than a few metres (a stretched triangle is a modelling bug).
console.log('long triangles', await page.evaluate(() => {
  const out = [];
  window.porchlight.town.group.children.forEach((m, mi) => {
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) {
      let mx = 0;
      for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; mx = Math.max(mx, Math.hypot(p.getX(i + j) - p.getX(i + k), p.getY(i + j) - p.getY(i + k), p.getZ(i + j) - p.getZ(i + k))); }
      if (mx > 3) out.push([mi, i / 3, +mx.toFixed(2), +(p.getX(i) + m.position.x).toFixed(2), +(p.getY(i) + m.position.y).toFixed(2), +(p.getZ(i) + m.position.z).toFixed(2)]);
    }
  });
  return out.slice(0, 12);
}));
await at(12);
await view([17 * S, 11 * S, 22 * S], [0, 0, 0]);
await wait(700);
await page.screenshot({ path: OUT + `style-s${N}-overview.png` });
console.log('overview', await stats());
// A mid-distance view (detail chunks) and the street-level close-up behind a walker.
await view([6 * S, 3.2 * S, 8 * S], [0, 0, 0]);
await wait(500);
await page.screenshot({ path: OUT + `style-s${N}-mid.png` });
console.log('mid', await stats());
// Close on a dormer: the roof under the right-hand dormers of the mid view.
const dv = await page.evaluate(([x, y]) => { const { pick, grid, occ } = window.porchlight; const v = pick(x, y); return v < 0 ? null : { x: grid.positions[v * 2], z: -grid.positions[v * 2 + 1], y: occ.floors(v) * 0.65 }; }, [1105, 500]);
if (dv) {
  await view([dv.x + 1.6, dv.y + 1.3, dv.z + 2.2], [dv.x, dv.y + 0.2, dv.z]);
  await wait(500);
  await page.screenshot({ path: OUT + `style-s${N}-dormer.png` });
}
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(6.5); clock.hour = 6.5; clock.speed = 4; });
await page.waitForFunction(() => { const { peds, clock } = window.porchlight; return clock.hour > 7.2 && clock.hour < 10 && peds.counts().walking >= 3; }, null, { timeout: 90000 });
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
const spot = await page.evaluate(() => {
  const ws = [...window.porchlight.peds.walkers.values()].filter((w) => w.state === 'walk' && w.sc > 0.9);
  let best = null, n = -1;
  for (const w of ws) { const c = ws.filter((o) => Math.hypot(o.x - w.x, o.y - w.y) < 2.5).length; if (c > n) { n = c; best = w; } }
  return best && { x: best.x, z: -best.y, dx: best.dx, dz: -best.dy };
});
await view([spot.x - spot.dx * 2.2 - spot.dz * 0.6, 0.8, spot.z - spot.dz * 2.2 + spot.dx * 0.6], [spot.x + spot.dx * 0.5, 0.22, spot.z + spot.dz * 0.5]);
await wait(400);
await page.screenshot({ path: OUT + `style-s${N}-close.png` });
console.log('close', await stats());
// Door, garage and shopfront close-ups, straight on from the street.
const feats = await page.evaluate(() => {
  const { data, peds, grid } = window.porchlight;
  const door = data.buildings.find((b) => b.kind === 'home' && b.door), garage = data.buildings.find((b) => b.garage && peds.garageHomes.has(b.id)), shop = data.buildings.find((b) => b.kind === 'workplace' && b.door);
  const f = (b, k) => {
    const d = b && b[k];
    if (!d) return null;
    let ox = d.ox, oy = d.oy;
    if (ox === undefined) { const P = grid.positions; ox = P[d.n * 2] - P[d.v * 2]; oy = P[d.n * 2 + 1] - P[d.v * 2 + 1]; const l = Math.hypot(ox, oy); ox /= l; oy /= l; }
    return { x: d.x, y: d.y, ox, oy };
  };
  return { door: f(door, 'door'), garage: f(garage, 'garage'), shop: f(shop, 'door') };
});
await at(12);
for (const [name, g] of Object.entries(feats)) {
  if (!g) { console.log('no', name); continue; }
  await view([g.x + g.ox * 1.7 + g.oy * 0.5, 0.42, -(g.y + g.oy * 1.7) + g.ox * 0.5], [g.x, 0.2, -g.y]);
  await wait(400);
  await page.screenshot({ path: OUT + `style-s${N}-${name}.png` });
}
// A row of lone cottages in the open meadow, to judge the parts (roofs, gables, dormers, walls) up close.
await page.evaluate((S) => {
  const { grid, occ, edit } = window.porchlight;
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  [-4, -2, 0, 2, 4].forEach((i, n) => { const v = near(i * S, -10.5 * S); for (let f = 0; f < 1 + (n % 2); f++) edit(v, 'add', () => occ.addHouse(v, false)); });
}, S);
await at(12);
await wait(900);
await view([0.5 * S, 3.0, 10.5 * S + 7], [0, 0.7, 10.5 * S]);
await wait(500);
await page.screenshot({ path: OUT + `style-s${N}-cottages.png` });
await view([2.6, 1.7, 10.5 * S + 3.3], [0, 0.95, 10.5 * S]);
await wait(500);
await page.screenshot({ path: OUT + `style-s${N}-cottage-close.png` });
await view([17 * S, 11 * S, 22 * S], [0, 0, 0]);
await wait(300);
console.log('errors', errors);
await browser.close();
await server.close();

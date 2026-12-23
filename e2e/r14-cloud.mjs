// R14 Cloudrest floating islands (#203): a player's session driven by real pointer events: make an island, grow it, split one, tie a bridge (with its preview), watch residents cross, demolish, save and
// reload, island code round trip, portrait by touch. Run: PORT=5182 CHROME_PATH=/opt/pw-browsers/chromium node e2e/r14-cloud.mjs -> OUT (default /tmp/cloud/session/)
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/tmp/cloud/session/';
mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const f = await launch({ port: Number(process.env.PORT ?? 5182), dsf: 1, frozen: true, query: '?world=cloudrest&worlds=all' });
const { page, errors, wait, view, at } = f;
page.setDefaultTimeout(400000);
const fails = [];
const check = (ok, msg) => { log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails.push(msg); };
const shot = async (name) => { await page.evaluate(() => window.porchlight.town.flush?.()); await wait(700); await page.screenshot({ path: `${OUT}${name}.png` }); log('shot', name); };
const state = () => page.evaluate(async () => {
  const { islandsOf } = await import('/src/town/bridges.ts'); const { grid, occ, peds } = window.porchlight;
  let houses = 0, land = 0, roads = 0; for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v)) houses++; if (occ.hasRoad(v)) roads++; if (grid.terrain[v] === 0) land++; }
  return { islands: new Set([...islandsOf(grid)].filter((i) => i >= 0)).size, land, houses, roads, bridges: occ.bridges.length, walkers: peds.walkers.size, sound: occ.sound() };
});
const screen = (p) => page.evaluate(([x, y, z]) => { const { view } = window.porchlight; view.camera.updateMatrixWorld(); const v = view.camera.position.clone().set(x, y, z).project(view.camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, p);
const move = async (p) => { const [x, y] = await screen(p); await page.mouse.move(x, y); await wait(250); };
const click = async (p, button = 'left') => { await move(p); const t = Date.now(); await page.mouse.down({ button }); await page.mouse.up({ button }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); await wait(350); return Date.now() - t; };
const tool = async (id) => { await page.click(`#tools button[data-tool="${id}"]`); await wait(200); };
const above = async (p, d = 24) => { await view([p[0] + 0.5, p[1] + d, p[2] + d * 0.6], p); await wait(800); };

await at(11);
let s = await state();
check(s.islands >= 5 && s.islands <= 9, `a new Cloudrest has ${s.islands} islands`);
await view([6, 58, 58], [0, -2, 3]); await shot('s0-new');

// --- make an island in open cloud, then grow it (the open-sea spot farthest from land, near the middle)
const spot = await page.evaluate(() => {
  const { grid, occ } = window.porchlight; let best = null, score = -1e9;
  for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], d = grid.seabed.dist(x, y), k = Math.min(d, 6) - Math.hypot(x, y) * 0.1; if (d > 4 && k > score) { score = k; best = [x, occ.groundY(v), -y]; } }
  return best;
});
log('spot', spot.map((v) => v.toFixed(1)).join());
await above(spot, 26); await shot('s1-open-cloud');
await tool('raise');
let ms = await click(spot);
let s1 = await state();
check(s1.islands === s.islands + 1, `Island tool started a new island (${s1.islands}, ${ms} ms)`);
const newY = await page.evaluate(([x, , z]) => { const { grid, occ } = window.porchlight; let b = 0, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] + z); if (e < d) { d = e; b = v; } } return occ.groundY(b); }, spot);
spot[1] = newY;
for (const [dx, dz] of [[2.2, 0], [-2.2, 0.4], [0.3, 2.2], [0, -2.2], [2, 1.8]]) ms = await click([spot[0] + dx, spot[1], spot[2] + dz]);
s1 = await state();
check(s1.islands <= s.islands + 2 && s1.land > s.land + 15, `grown: ${s1.land - s.land} new land cells, ${s1.islands} islands, ${ms} ms a tap`);
await shot('s2-island-made');
// undo by the opposite tool
const gap = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) { const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1]; if (!grid.boundary[v] && grid.seabed.dist(x, y) > 3.5) return [x, occ.groundY(v), -y]; } return null; });
await above(gap, 24);
const before = (await state()).land;
await tool('raise'); await click(gap); const grown = (await state()).land;
await tool('lower'); await click(gap); const after = (await state()).land;
check(grown > before && after === before, `Break takes away what Island raised (${before} -> ${grown} -> ${after})`);

// --- houses on the new island, a shop on the nearest old one, then tie them
const ends = await page.evaluate(async ([sx, , sz]) => {
  const { islandsOf, canBridge, landingOk } = await import('/src/town/bridges.ts'); const { grid, occ } = window.porchlight, isle = islandsOf(grid), P = (v) => [grid.positions[v * 2], occ.groundY(v), -grid.positions[v * 2 + 1]];
  let mine = -1, md = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (isle[v] >= 0) { const d = Math.hypot(P(v)[0] - sx, P(v)[2] - sz); if (d < md) { md = d; mine = isle[v]; } }
  let best = null;
  for (let a = 0; a < grid.vertexCount; a++) if (isle[a] === mine && landingOk(grid, occ, a)) for (let b = 0; b < grid.vertexCount; b++) if (isle[b] >= 0 && isle[b] !== mine) {
    const d = Math.hypot(P(a)[0] - P(b)[0], P(a)[2] - P(b)[2]);
    if (d > 4 && (!best || d < best.d) && d < 19 && canBridge(grid, occ, isle, a, b)) best = { a: P(a), b: P(b), va: a, vb: b, d };
  }
  return best;
}, spot);
check(!!ends, `a bridge can be tied from the new island (${ends?.d.toFixed(1)} units)`);
const mid = [(ends.a[0] + ends.b[0]) / 2, (ends.a[1] + ends.b[1]) / 2, (ends.a[2] + ends.b[2]) / 2];
await above(mid, 24);
await tool('bridge');
await click(ends.a);
await move(ends.b); await shot('s3-bridge-preview');
await click(ends.b);
s = await state();
check(s.bridges === 1, `bridge tied (${s.bridges})`);
await shot('s4-bridged');
// houses round one landing, shops round the other, so people cross to work
const spots = (v, n) => page.evaluate(([v, n]) => {
  const { grid, occ } = window.porchlight; const nb = (u) => [...new Set(grid.vertexQuads[u].flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k])))];
  const out = [], seen = new Set([v]), q = [v];
  for (let i = 0; i < q.length && out.length < n; i++) for (const u of nb(q[i])) { if (seen.has(u) || grid.terrain[u] !== 0) continue; seen.add(u); q.push(u); if (occ.buildable(u) && !occ.hasRoad(u) && !occ.floors(u) && nb(u).some((r) => occ.hasRoad(r))) out.push([grid.positions[u * 2], occ.groundY(u), -grid.positions[u * 2 + 1]]); }
  return out;
}, [v, n]);
await tool('house'); await above(ends.a, 16); for (const p of await spots(ends.va, 4)) await click(p);
await tool('shop'); await above(ends.b, 16); for (const p of await spots(ends.vb, 4)) await click(p);
s = await state();
check(s.houses >= 4, `built on both sides (${s.houses} houses and shops, ${s.walkers} residents)`);
await above(mid, 20); await shot('s5-village');
// (the simulation is stepped from here, so the check does not depend on how fast this machine draws)
const cross = await page.evaluate(async () => {
  const { WATERLINE } = await import('/src/grid/seabed.ts'); const { grid, peds, clock, traffic } = window.porchlight;
  clock.speed = 0; peds.reset(6.5);
  for (let i = 0, h = 6.5; i < 9000; i++, h += 0.002) {
    peds.update(h % 24, 0.1); traffic.update(0.1);
    const w = [...peds.walkers.values()].find((w) => w.state === 'walk' && grid.seabed.dist(w.x, w.y) - WATERLINE > 0.25);
    if (w) { clock.hour = h % 24; return { p: [w.x, w.z, -w.y], hour: h.toFixed(1) }; }
  }
  return { miss: [...peds.walkers.values()].map((w) => [w.state, w.place, w.home, w.work, w.route.pts.length]) };
});
if (cross.miss) log('walkers', JSON.stringify(cross.miss));
check(!cross.miss, `a resident walks over the bridge (${JSON.stringify(cross)})`);
if (!cross.miss) {
  const lo = Math.min(ends.a[1], ends.b[1]) - 1.3;
  check(cross.p[1] > lo, `at the deck's height (${cross.p[1].toFixed(2)}, ends ${ends.a[1].toFixed(2)} ${ends.b[1].toFixed(2)})`);
  const dx = ends.b[0] - ends.a[0], dz = ends.b[2] - ends.a[2], l = Math.hypot(dx, dz);
  await view([cross.p[0] - (dz / l) * 2.6 - (dx / l) * 1.2, cross.p[1] + 1.2, cross.p[2] + (dx / l) * 2.6 - (dz / l) * 1.2], cross.p); await shot('s6-crossing');
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await at(11);

// --- demolish: a tap on the deck takes the bridge down, the tool ties it again; breaking the ground under an end removes it
// (everyone home and staying there: a tap on a resident follows them instead)
await page.evaluate(() => { const { peds } = window.porchlight; peds.reset(3); peds.update = () => {}; });
const deck = await page.evaluate(async () => { const { bridgeShape } = await import('/src/town/bridges.ts'); const { grid, occ } = window.porchlight, b = occ.bridges[0], pts = bridgeShape(grid, occ, b.a, b.b).pts, p = pts[Math.floor(pts.length / 2)]; return [p.x, p.h, -p.y]; });
await above(mid, 22);
await tool('demolish'); await click(deck);
check((await state()).bridges === 0, 'Demolish on the deck removes the bridge');
await tool('bridge'); await click(ends.a); await click(ends.b);
check((await state()).bridges === 1, 'tied again');
await tool('lower'); await click(ends.a);
s = await state();
check(s.bridges === 0 && s.sound, `breaking the land under an end removes the bridge (${s.bridges}), town stays sound`);
await shot('s7-end-broken');
await page.evaluate(() => { delete window.porchlight.peds.update; });
await tool('raise'); await click(ends.a); await tool('bridge'); await click(ends.a); await click(ends.b);

// --- generate, then split an island in two
await page.evaluate(() => { window.porchlight.generate(7); });
await wait(1000);
s = await state();
check(s.bridges >= s.islands - 2 && s.sound, `Generate filled ${s.islands} islands with ${s.houses} buildings and ${s.bridges} bridges`);
const cut = await page.evaluate(async () => {
  // the smallest generated island with a house: a line of taps straight across it
  const { islandsOf } = await import('/src/town/bridges.ts'); const { grid, occ } = window.porchlight, isle = islandsOf(grid), by = new Map();
  for (let v = 0; v < grid.vertexCount; v++) if (isle[v] >= 0) (by.get(isle[v]) ?? by.set(isle[v], []).get(isle[v])).push(v);
  const list = [...by.values()].filter((l) => l.length > 40).sort((a, b) => a.length - b.length), l = list[0];
  const c = [0, 1].map((k) => l.reduce((s, v) => s + grid.positions[v * 2 + k] / l.length, 0)), y = occ.groundY(l[0]);
  const r = Math.max(...l.map((v) => Math.hypot(grid.positions[v * 2] - c[0], grid.positions[v * 2 + 1] - c[1])));
  return { c: [c[0], y, -c[1]], r };
});
await above(cut.c, 26); await shot('s8-before-split');
const n0 = (await state()).islands;
await tool('lower');
for (let d = -cut.r - 1; d <= cut.r + 1; d += 1.3) await click([cut.c[0], cut.c[1], cut.c[2] + d]);
s = await state();
check(s.islands > n0 && s.sound, `Break split an island (${n0} -> ${s.islands}), ${s.houses} buildings left, sound`);
await above(cut.c, 26); await shot('s9-after-split');

// --- save and reload
const snap = () => page.evaluate(() => { const { grid, occ } = window.porchlight; return JSON.stringify({ t: [...grid.terrain], h: Array.from({ length: grid.vertexCount }, (_, v) => +occ.groundY(v).toFixed(3)), c: Array.from({ length: grid.vertexCount }, (_, v) => occ.raw(v)), b: occ.bridges }); });
await wait(2500);
const saved = await snap();
await page.reload();
await page.waitForFunction(() => window.porchlight);
await wait(3000); await at(11);
check((await snap()) === saved, 'reload restores land, heights, town and bridges');
// --- island code round trip through a link
const code = await page.evaluate(async () => { const p = window.porchlight; const { encodeIsland } = await import('/src/town/islandcode.ts'); return encodeIsland({ seed: p.seed, gen: p.genSeed, treeSeed: p.treeSeed, grid: p.grid, occ: p.occ, planted: p.planted, names: p.names, signs: p.town.signs }); });
log('code', code.length, 'chars');
const url = page.url().split('#')[0];
await page.goto('about:blank');
await page.goto(`${url}#i=${code}`);
await page.waitForFunction(() => window.porchlight);
await wait(5000);
check((await snap()) === saved, `island code restores the same islands (${code.length} chars)`);
await view([6, 58, 58], [0, -2, 3]); await shot('s10-from-code');

// --- phone portrait by touch: tap the Island tool and open cloud
await page.setViewportSize({ width: 390, height: 844 });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await wait(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(600); };
await wait(800);
const box = await page.locator('#tools button[data-tool="raise"]').boundingBox();
check(box.x >= 0 && box.x + box.width <= 390, 'the Island tool is on screen in portrait');
await tap(box.x + box.width / 2, box.y + box.height / 2);
const open = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = null, score = -1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], d = grid.seabed.dist(x, y), k = Math.min(d, 5) - Math.hypot(x, y) * 0.2; if (d > 3.5 && k > score) { score = k; best = [x, occ.groundY(v), -y]; } } return best; });
await above(open, 40);
const l0 = (await state()).land;
const [tx, ty] = await screen(open); log('tap at', tx.toFixed(0), ty.toFixed(0)); await tap(tx, ty);
check((await state()).land > l0, 'a touch tap raises land in portrait');
await shot('s11-portrait');

log('errors', errors.join(' | ') || 'none');
log('FAILS', fails.length, fails.join('; '));
await f.close();
process.exit(0);

// R14 Cloudrest archipelago (#203): generate, islands overview, a bridge close-up, residents crossing, build/break/connect (before/after), night, save code round trip.
// Run: PORT=5182 CHROME_PATH=/opt/pw-browsers/chromium node e2e/r14-cloud.mjs  -> /mnt/project-files/r14/cloudrest/*.png
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r14/cloudrest/';
const f = await launch({ port: Number(process.env.PORT ?? 5182), dsf: 1, frozen: true, query: '?world=cloudrest&worlds=all' });
const { page, errors, wait, view, at } = f;
const only = process.env.ONLY?.split(',');
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const shot = async (name) => { if (only && !only.some((o) => name.includes(o))) return; await page.screenshot({ path: `${OUT}${name}.png` }); log('shot', name); };
page.setDefaultTimeout(400000);
log('booted');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(2500);
log('generated');
const info = () => page.evaluate(() => {
  const { grid, occ, data, peds } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++;
  return { houses: h, bridges: occ.bridges.length, walkers: peds.walkers.size, jobs: [...peds.walkers.values()].filter((w) => w.work >= 0).length };
});
log(JSON.stringify(await info()));
await at(11);
await view([8, 62, 66], [0, -4, 4]); await wait(2000); await shot('after-overview');
await view([50, 5, 62], [0, -3, 0]); await wait(1500); await shot('after-underside');
// the lowest-slung view of one bridge: the longest span
const br = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1], occ.groundY(v)];
  const l = occ.bridges.map((b) => ({ a: P(b.a), b: P(b.b) })).sort((p, q) => Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]) - Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1]));
  return l[0];
});
const mid = [(br.a[0] + br.b[0]) / 2, (br.a[2] + br.b[2]) / 2 - 0.3, (br.a[1] + br.b[1]) / 2], L = Math.hypot(br.b[0] - br.a[0], br.b[1] - br.a[1]);
const ux = (br.b[0] - br.a[0]) / L, uz = (br.b[1] - br.a[1]) / L;
await view([mid[0] - uz * L * 0.75 - ux * 2, mid[1] + 3.2, mid[2] + ux * L * 0.75 - uz * 2], mid); await wait(2000); await shot('after-bridge');
await view([br.a[0] - ux * 2.2 - uz * 1.1, br.a[2] + 1.3, br.a[1] - uz * 2.2 + ux * 1.1], [br.a[0] + ux * 2.4, br.a[2], br.a[1] + uz * 2.4]); await wait(1500); await shot('after-bridge-end');
// residents crossing: run the morning commute until somebody is over a gap
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(6.8); clock.hour = 6.9; clock.speed = 3; });
let cross = null;
for (let i = 0; i < 80 && !cross; i++) {
  await wait(1200);
  cross = await page.evaluate(async () => {
    const { WATERLINE } = await import('/src/grid/seabed.ts'); const { grid, peds, clock } = window.porchlight;
    const over = [...peds.walkers.values()].filter((w) => w.state === 'walk' && grid.seabed.dist(w.x, w.y) - WATERLINE > 1);
    if (!over.length) return null;
    clock.speed = 0;
    const w = over[0];
    return { x: w.x, y: w.z, z: -w.y, dx: w.dx, dz: -w.dy, n: over.length, hour: clock.hour };
  });
}
log('crossing', JSON.stringify(cross));
if (cross) { await view([cross.x - cross.dz * 1.9 - cross.dx * 0.9, cross.y + 1.0, cross.z + cross.dx * 1.9 - cross.dz * 0.9], [cross.x, cross.y + 0.1, cross.z]); await wait(1500); await shot('after-crossing'); }
// build, break, connect through the real tools
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await at(11);
const project = (p) => page.evaluate(([x, y, z]) => { const { view } = window.porchlight; const v = view.camera.position.clone().set(x, y, z).project(view.camera); return [(v.x + 1) * 700, (1 - v.y) * 440]; }, p);
const click = async (p) => { const [x, y] = await project(p); await page.mouse.move(x, y); await wait(150); await page.mouse.down(); await page.mouse.up(); await wait(700); };
const key = async (k) => { await page.keyboard.press(k); await wait(200); };
// a spot of open sky between the main island and the edge of the map
const spot = await page.evaluate(async () => {
  const { grid, occ } = window.porchlight; let best = null;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v]) continue;
    const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], d = grid.seabed.dist(x, y);
    if (d > 4.5 && d < 7 && y < -12 && (!best || d > best.d)) best = { x, z: -y, y: occ.groundY(v), d };
  }
  return best;
});
log('spot', JSON.stringify(spot));
const near = [[spot.x * 1.1 + 6, 26, spot.z + 22], [spot.x * 0.75, -1, spot.z * 0.75]];
await view(...near); await wait(1800); await shot('tool-0-before');
await key('7');
await click([spot.x, spot.y, spot.z]); await click([spot.x + 2.6, spot.y, spot.z]); await click([spot.x - 2.4, spot.y, spot.z + 0.6]);
log('built'); await wait(1500); await shot('tool-1-built');
// connect the new island to the nearest old one with the Bridge tool
await key('0');
const ends = await page.evaluate(async ([sx, sz]) => {
  const { islandsOf, canBridge, landingOk } = await import('/src/town/bridges.ts'); const { grid, occ } = window.porchlight, isle = islandsOf(grid), P = (v) => [grid.positions[v * 2], occ.groundY(v), -grid.positions[v * 2 + 1]];
  let mine = -1, md = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (isle[v] >= 0) { const d = Math.hypot(P(v)[0] - sx, P(v)[2] - sz); if (d < md) { md = d; mine = isle[v]; } }
  let best = null;
  for (let a = 0; a < grid.vertexCount; a++) if (isle[a] === mine && landingOk(grid, occ, a)) for (let b = 0; b < grid.vertexCount; b++) if (isle[b] >= 0 && isle[b] !== mine) {
    const d = Math.hypot(P(a)[0] - P(b)[0], P(a)[2] - P(b)[2]);
    if (d > 4 && (!best || d < best.d) && d < 19 && canBridge(grid, occ, isle, a, b)) best = { a: P(a), b: P(b), d };
  }
  return best;
}, [spot.x, spot.z]);
log('ends', JSON.stringify(ends));
const n0 = (await info()).bridges;
if (ends) { await click(ends.a); await click(ends.b); }
log('bridges', n0, '->', (await info()).bridges);
await key('1'); await click([spot.x, spot.y, spot.z]); await click([spot.x + 2, spot.y, spot.z]); await click([spot.x + 2, spot.y, spot.z]);
await wait(2500); await shot('tool-2-connected');
// break the new island in two
await key('8');
await click([spot.x + 0.9, spot.y, spot.z]); await click([spot.x + 0.9, spot.y, spot.z + 1.9]); await click([spot.x + 0.9, spot.y, spot.z - 1.9]);
await wait(2000); await shot('tool-3-broken');
const islands = await page.evaluate(async () => { const { islandsOf } = await import('/src/town/bridges.ts'); return new Set(islandsOf(window.porchlight.grid)).size - 1; });
log('islands', islands, JSON.stringify(await info()));
// the save code carries land, heights and bridges
const trip = await page.evaluate(async () => {
  const { encodeIsland, unpack, applyLand, applyIsland } = await import('/src/town/islandcode.ts');
  const { makeWorldGrid, levelsFor } = await import('/src/grid/worldgrid.ts');
  const { Occupancy } = await import('/src/grid/occupancy.ts');
  const p = window.porchlight;
  const s = { seed: p.seed, gen: p.genSeed, treeSeed: p.treeSeed, grid: p.grid, occ: p.occ, planted: p.planted, names: p.names, signs: p.town.signs };
  const code = await encodeIsland(s), u = await unpack(code), grid = makeWorldGrid(u.seed, !u.arch);
  applyLand(u, grid);
  const t = { seed: u.seed, gen: -1, treeSeed: u.seed, grid, occ: new Occupancy(grid, 10, levelsFor(grid, u.seed)), planted: new Map(), names: new Map(), signs: new Map() };
  applyIsland(u, t);
  let diff = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] !== p.grid.terrain[v] || t.occ.floors(v) !== p.occ.floors(v) || t.occ.hasRoad(v) !== p.occ.hasRoad(v) || Math.abs(t.occ.groundY(v) - p.occ.groundY(v)) > 1e-4) diff++;
  return { chars: code.length, diff, bridges: [t.occ.bridges.length, p.occ.bridges.length] };
});
log('code', JSON.stringify(trip));
await at(23); await view([8, 50, 56], [0, -4, 4]); await wait(2000); await shot('after-night');
await view([mid[0] - uz * L * 0.6 - ux * 2, mid[1] + 2.4, mid[2] + ux * L * 0.6 - uz * 2], mid); await wait(1500); await shot('after-night-bridge');
log('errors', errors.slice(0, 8).join(' | ') || 'none');
await f.close();

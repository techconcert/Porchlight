// R7 occasions QA (#71 market, #72 window boxes and gardeners, #86 festivals). Run: node e2e/r7-events.mjs <71|72|86> -> docs/qa/r7-<issue>-*.png (software GL, 1 to 3 minutes).
import { launch, riverTown, villageTown } from './fixtures.mjs';
const issue = process.argv[2] ?? '71';
const f = await launch({ port: 5321, dsf: 1, frozen: true });
const { page, wait } = f;
await page.evaluate(() => { const { sky } = window.porchlight; if (sky) sky.picks.weather = 'clear'; });
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
/** A town round a square: a ring of roads about `size` open vertices on level ground, homes and shops outside it. Returns the square's middle (world). */
const squareTown = (size = 7) => page.evaluate((size) => {
  const { grid, occ, town } = window.porchlight, V = grid.vertexCount, P = grid.positions;
  for (let v = 0; v < V; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: V }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const grow = (set) => new Set([...set].flatMap((v) => [...adj[v]]).filter((v) => !set.has(v)));
  const order = [...Array(V).keys()].sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
  for (const c of order) {
    const sq = new Set([c]);
    while (sq.size < size) { const next = [...grow(sq)].sort((a, b) => Math.hypot(P[a * 2] - P[c * 2], P[a * 2 + 1] - P[c * 2 + 1]) - Math.hypot(P[b * 2] - P[c * 2], P[b * 2 + 1] - P[c * 2 + 1]))[0]; sq.add(next); }
    const ring = new Set([...sq].flatMap((v) => grid.vertexQuads[v].flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]))).filter((v) => !sq.has(v))), outer = grow(new Set([...sq, ...ring])), all = [...sq, ...ring, ...outer];
    if (all.some((v) => grid.boundary[v] || grid.terrain[v] !== 0 || occ.level(v) !== occ.level(c))) continue;
    for (const v of ring) occ.addRoad(v);
    let i = 0;
    for (const v of [...outer].sort((a, b) => a - b)) { if (i++ % 6 === 5) continue; const shop = i % 5 === 0; for (let n = 0; n < 1 + (i % 2); n++) occ.addHouse(v, shop); }
    town.rebuildAll();
    window.__square = [...sq];
    const x = [...sq].reduce((a, v) => a + P[v * 2], 0) / sq.size, y = [...sq].reduce((a, v) => a + P[v * 2 + 1], 0) / sq.size;
    return { x, y: occ.groundY(c), z: -y };
  }
  return null;
}, size);
const clock = (h, speed = 0) => page.evaluate(([h, s]) => { const { clock, peds } = window.porchlight; peds.reset(h); clock.hour = h; clock.speed = s; }, [h, speed]);
/** Camera at distance d, azimuth az, elevation el (radians) round a point. */
const orbit = async (c, d, az, el) => {
  await f.view([c.x + Math.cos(az) * d * Math.cos(el), c.y + d * Math.sin(el), c.z + Math.sin(az) * d * Math.cos(el)], [c.x, c.y + 0.15, c.z]);
  await page.evaluate((y) => { const { view } = window.porchlight; view.follow.surface = () => y; view.follow.on = true; }, c.y + 0.15); // (hold the target at this height: the game's camera eases it down to the surface)
};
const shot = async (name) => { await wait(2500); await page.screenshot({ path: `docs/qa/r7-${issue}-${name}.png`, timeout: 180000 }); console.log('shot', name); };

if (issue === '71') {
  const c = await squareTown(6);
  await wait(2500);
  await clock(14);
  await orbit(c, 10, 1.2, 0.95); await shot('square-no-market');
  await clock(8.5, 3);
  await page.waitForFunction(() => window.porchlight.events.guests.length > 6, null, { timeout: 120000 });
  await wait(9000);
  await clock(9);
  await page.evaluate(() => window.porchlight.events.settle());
  await orbit(c, 10, 1.2, 0.95); await shot('market-mid');
  await orbit(c, 4.5, 1.9, 0.62); await shot('market-near');
  await clock(9, 3); await wait(6000); await clock(9);
  await orbit(c, 6, 0.4, 0.75); await shot('market-browsing');
}
if (issue === '72') {
  await villageTown(page);
  await wait(3000);
  await clock(10);
  // The box with the most neighbours on the same side of the street, seen from across it.
  const box = await page.evaluate(() => { const bs = window.porchlight.events.boxes; const score = (b) => bs.filter((o) => Math.hypot(o.x - b.x, o.y - b.y) < 3 && o.nx * b.nx + o.ny * b.ny > 0.8).length; return [...bs].sort((a, c) => score(c) - score(a))[0]; });
  const at = { x: box.x, y: (box.z ?? 0), z: -box.y }, az = Math.atan2(-box.ny, box.nx);
  console.log('boxes', await page.evaluate(() => window.porchlight.events.boxes.length));
  await orbit(at, 2.1, az + 0.35, 0.5); await shot('boxes-day0');
  await page.evaluate(() => { window.porchlight.events.day += 1; }); await orbit(at, 2.1, az + 0.35, 0.5); await shot('boxes-day1');
  await page.evaluate(() => { window.porchlight.events.day += 3; }); await orbit(at, 2.1, az + 0.35, 0.5); await shot('boxes-bloom');
  // Gardening hour in the evening: wait for somebody watering or tending, and look at them from the street.
  await clock(18.35, 3);
  // A resident standing at their window box (outings at a box spot face the wall they stand 0.2 from).
  const atBox = () => { const pl = window.porchlight; return pl.peds.outdoors.outings.find((o) => o.t > o.walkT + 2 && o.t < o.dur - o.walkT - 5 && pl.events.boxes.some((b) => Math.hypot(b.x + b.nx * 0.14 - o.x, b.y + b.ny * 0.14 - o.y) < 0.03)); };
  for (let i = 0; i < 6 && !(await page.waitForFunction(atBox, null, { timeout: 25000 }).then(() => true, () => false)); i++) await clock(18.35, 3);
  const o = await page.evaluate(`(() => { window.porchlight.clock.speed = 0; return (${atBox})(); })()`);
  console.log('gardener', o.kind, !!o.pts);
  await orbit({ x: o.x, y: o.z, z: -o.y }, 1.7, Math.atan2(o.dy, -o.dx) + 0.55, 0.6); await shot('gardener');
}
if (issue === '86') {
  /** Stage a festival at `hour`: forced kind, everybody in place; returns its middle (world). */
  const stage = async (kind, hour) => {
    await clock(hour);
    await page.evaluate((k) => { window.porchlight.events.force.festival = k; }, kind);
    await wait(2500);
    return page.evaluate(() => { const pl = window.porchlight, e = pl.events; e.settle(); const f = e.festival; if (!f) return null; console.log(f.kind); const z = f.kind === 'lantern' ? f.floats[0].z : f.spots[0].z + 0.06; return { x: f.x, y: z, z: -f.y, guests: e.guests.length, floats: f.floats.length, strings: f.strings.length }; });
  };
  await riverTown(page);
  await wait(3000);
  let c = await stage('lantern', 20.5);
  console.log('lantern', c);
  await orbit(c, 11, 1.1, 0.8); await shot('lantern-mid');
  await orbit(c, 5, 2.3, 0.55); await shot('lantern-near');
  await page.evaluate(() => { window.porchlight.events.force.festival = null; });
  await squareTown(6);
  await wait(3000);
  c = await stage('bunting', 19);
  console.log('bunting', c);
  await orbit(c, 8, 1.2, 0.7); await shot('bunting-dusk');
  c = await stage('bunting', 21);
  await orbit(c, 5, 0.5, 0.45); await shot('bunting-night');
  // What a generated town holds on its own on a festival evening.
  await page.evaluate(() => { const pl = window.porchlight; delete pl.events.force.festival; pl.generate(11); });
  await wait(6000);
  await clock(19);
  await page.evaluate(() => { window.porchlight.events.day = 2; });
  await wait(3000);
  console.log('generated, day 2:', await page.evaluate(() => window.porchlight.events.festival?.kind));
  await page.evaluate(() => { window.porchlight.events.day = 6; });
  await wait(3000);
  console.log('generated, day 6:', await page.evaluate(() => window.porchlight.events.festival?.kind));
}
console.log('errors', f.errors);
await f.close();

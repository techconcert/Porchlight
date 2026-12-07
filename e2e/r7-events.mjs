// R7 occasions QA (#71 market, #72 window boxes and gardeners, #86 festivals). Run: node e2e/r7-events.mjs <71|72|86> -> docs/qa/r7-<issue>-*.png (software GL, 1 to 3 minutes).
import { launch } from './fixtures.mjs';
const issue = process.argv[2] ?? '71';
const f = await launch({ port: 5321, dsf: 1, frozen: true });
const { page, wait } = f;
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
const orbit = (c, d, az, el) => f.view([c.x + Math.cos(az) * d * Math.cos(el), c.y + d * Math.sin(el), c.z + Math.sin(az) * d * Math.cos(el)], [c.x, c.y + 0.15, c.z]);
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
console.log('errors', f.errors);
await f.close();

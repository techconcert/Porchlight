// R4.4 terrain rendering shots (day, DSF 1): whole island, mid view over a hill, street view on a 1-level road ramp.
// Run: node e2e/r4-4-shots.mjs [seed] -> docs/qa/r4-4-island.png, r4-4-mid-hill.png, r4-4-street-ramp.png. About 1 to 2 minutes.
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1);
const f = await launch({ port: 5254, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1200);
await page.evaluate((s) => window.porchlight.generate(s + 10), seed);
await wait(1500); await at(12);
const spots = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
  // Hill: the quad whose corners span the most levels, nearest the middle among the top few.
  let hill = null, ramp = null;
  for (let q = 0; q < grid.quadCount; q++) {
    const L = [0, 1, 2, 3].map((k) => occ.level(grid.quads[q * 4 + k])), span = Math.max(...L) - Math.min(...L);
    const c = [0, 1, 2, 3].reduce((s, k) => [s[0] + P(grid.quads[q * 4 + k])[0] / 4, s[1] + P(grid.quads[q * 4 + k])[1] / 4], [0, 0]);
    const score = span * 100 - Math.hypot(...c);
    if (span >= 2 && (!hill || score > hill.score)) hill = { score, c, y: Math.max(...L.map((l) => occ.groundY(grid.quads[q * 4] ) )) };
  }
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) {
    const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4];
    if (occ.hasRoad(a) && occ.hasRoad(b) && occ.level(a) !== occ.level(b)) { const pa = P(a), pb = P(b), d = Math.hypot(...pa); if (!ramp || d < ramp.d) ramp = { d, a: pa, b: pb, ya: occ.groundY(a), yb: occ.groundY(b) }; }
  }
  return { hill, ramp };
});
console.log(JSON.stringify(spots));
const R = await page.evaluate(() => { const { grid } = window.porchlight; let R = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0) R = Math.max(R, Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1])); return R; });
await view([R * 0.55, R * 0.62, R * 0.95], [0, 0, 0]); await wait(2500);
await page.screenshot({ path: 'docs/qa/r4-4-island.png' });
if (spots.hill) { const [x, z] = spots.hill.c; await view([x + 7, 5, z + 9], [x, 0.5, z]); await wait(2500); await page.screenshot({ path: 'docs/qa/r4-4-mid-hill.png' }); }
if (spots.ramp) {
  const mx = (spots.ramp.a[0] + spots.ramp.b[0]) / 2, mz = (spots.ramp.a[1] + spots.ramp.b[1]) / 2, dx = spots.ramp.b[0] - spots.ramp.a[0], dz = spots.ramp.b[1] - spots.ramp.a[1], l = Math.hypot(dx, dz);
  const y = (spots.ramp.ya + spots.ramp.yb) / 2;
  await view([mx - 3, y + 3, mz - 6], [mx, y, mz]); await wait(2500);
  await page.screenshot({ path: 'docs/qa/r4-4-street-ramp.png' });
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

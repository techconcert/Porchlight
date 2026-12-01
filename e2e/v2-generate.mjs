// #31: Generate around the player's builds: two seeds around the same player build, the button flow, frame times. Run: node e2e/v2-generate.mjs -> docs/screenshots/v2-generate-{a,b}.png
import { launch, frameTime } from './fixtures.mjs';
const f = await launch({ port: 5198 });
const { page, wait, view, S } = f;
await page.evaluate(() => window.porchlight.clock && (window.porchlight.clock.speed = 0));
// The player's build: a short street with three houses and a shop beside it, near the middle.
const mine = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const ring = [], c = (() => { let best = 0, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] + 3, grid.positions[v * 2 + 1] + 2); if (e < d) { d = e; best = v; } } return best; })();
  const nb = (v) => { const o = new Set(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]); o.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...o]; };
  const n = nb(c);
  for (const v of [c, n[0], n[1]]) occ.addRoad(v);
  for (const [v, k, shop] of [[n[2], 2, false], [n[3], 3, false], [nb(n[0]).find((u) => u !== c && !occ.ground(u)), 2, true]]) for (let i = 0; i < k; i++) occ.addHouse(v, shop && i === 0);
  town.rebuildAll();
  return [c, ...n];
});
await wait(1000);
const state = () => page.evaluate(() => { const { grid, occ } = window.porchlight; let gen = 0, houses = 0, roads = 0, water = 0, mine = 0; for (let v = 0; v < grid.vertexCount; v++) { if (occ.isGenerated(v)) { gen++; if (occ.floors(v)) houses++; if (occ.hasRoad(v)) roads++; if (occ.hasRiver(v)) water++; } else if (occ.ground(v)) mine++; } return { gen, houses, roads, water, mine }; });
await view([2.2 * S, 15 * S, 2.6 * S], [0, 0, 0]);
for (const [tag, seed] of [['a', 11], ['b', 23]]) {
  await page.evaluate((s) => window.porchlight.generate(s), seed);
  await wait(2500);
  await page.evaluate(() => window.porchlight.town.flush());
  await wait(500);
  console.log(tag, JSON.stringify(await state()));
  await page.screenshot({ path: `docs/screenshots/v2-generate-${tag}.png` });
}
// The button: two taps (the first only arms it), then it re-rolls with a random seed; the player's cells stay.
const before = await state();
await page.click('#generate'); await wait(200);
console.log('armed', await page.evaluate(() => document.querySelector('#generate').textContent), JSON.stringify(await state()) === JSON.stringify(before));
await page.click('#generate'); await wait(1500);
const after = await state();
console.log('button re-roll', JSON.stringify(after), 'player cells kept', after.mine === before.mine);
// Frame times of the generated town (software GL; median of 5 runs of 60 frames).
const out = {};
for (const [name, pos, target] of [['far', [17 * S, 11 * S, 22 * S], [0, 0, 0]], ['mid', [5 * S, 2.6, 6 * S], [0, 0.3, 0]], ['street', [4 * S, 1.2, 8 * S], [0, 0.3, 0]]]) {
  await view(pos, target); await wait(1500);
  await page.evaluate(() => window.porchlight.town.flush());
  const runs = [];
  for (let i = 0; i < 5; i++) runs.push(await frameTime(page, 60));
  runs.sort((a, b) => a.frameMs - b.frameMs);
  out[name] = { medianMs: runs[2].frameMs, calls: runs[2].calls, triangles: runs[2].triangles };
}
console.log('frames', JSON.stringify(out));
console.log('errors', f.errors);
await f.close(); process.exit(0);

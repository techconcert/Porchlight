// #34 gate: the coastline island. Shots (far, mid, street at the shore, lowest horizon) on three seeds at day, dusk and night, plus frame cost. Run: node e2e/v3-coast.mjs [shots|perf|all]
// -> docs/qa/v3-coast-<seed>-<view>-<time>.png (DSF 1) and a JSON line of perf numbers. About 3 to 6 minutes in software GL.
import { launch, denseTown, frameTime } from './fixtures.mjs';
const mode = process.argv[2] ?? 'all';
const f = await launch({ port: 5198, dsf: 1 });
const { page, wait, view, at } = f;
const seeds = [1, 2, 3];
const times = [['day', 12], ['dusk', 19], ['night', 23]];

/** Scene facts per grid: extent, the shore vertex nearest a bearing, a spot just off the beach. */
const info = () => page.evaluate(() => {
  const { grid } = window.porchlight;
  let landR = 0, reach = 0, land = 0, shallow = 0, deep = 0;
  for (let v = 0; v < grid.vertexCount; v++) { const r = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]); if (grid.terrain[v] === 0) { landR = Math.max(landR, r); land++; } else if (grid.terrain[v] === 1) shallow++; else deep++; if (grid.terrain[v] !== 2) reach = Math.max(reach, r); }
  // Land vertex of the largest radius: a point on the coast to look at.
  let best = 0, br = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0) { const r = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]); if (r > br) { br = r; best = v; } }
  return { quads: grid.quadCount, landR, reach, land, shallow, deep, coast: [grid.positions[best * 2], -grid.positions[best * 2 + 1]] };
});
/** A small town in the middle plus a few houses and a road near the coast, so the shore is seen with buildings beside it. */
const populate = () => page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const adj = Array.from({ length: grid.vertexCount }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  // Houses on every third land vertex that has a land road neighbour, along a few straight-ish roads from the centre to the shore.
  const P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
  let centre = 0, cd = 1e9; for (let v = 0; v < grid.vertexCount; v++) { const d = Math.hypot(...P(v)); if (d < cd) { cd = d; centre = v; } }
  for (const ang of [0.4, 2.2, 4.1]) {
    let v = centre; const road = [];
    for (let i = 0; i < 40; i++) {
      const want = [Math.cos(ang), Math.sin(ang)];
      const next = adj[v].filter((n) => grid.terrain[n] === 0 && !road.includes(n)).sort((a, b) => { const sc = (n) => (P(n)[0] - P(v)[0]) * want[0] + (P(n)[1] - P(v)[1]) * want[1]; return sc(b) - sc(a); })[0];
      if (next === undefined) break; road.push(v); v = next;
    }
    road.push(v);
    for (const r of road) occ.addRoad(r);
    for (const r of road) for (const n of adj[r]) if (!road.includes(n) && n % 2 === 0) { occ.addHouse(n, n % 6 === 0); if (n % 4 === 0) occ.addHouse(n); }
  }
  town.rebuildAll();
});

const results = [];
for (const seed of seeds) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1200);
  await populate();
  await wait(1500);
  const i = await info();
  results.push({ seed, ...i });
  const [cx, cz] = i.coast, R = i.landR, B = Math.hypot(cx, cz) || 1, dir = [cx / B, cz / B];
  const cams = {
    far: [[R * 0.9, R * 1.05, R * 1.55], [0, 0, 0]],
    mid: [[cx + dir[0] * 9 + dir[1] * 5, 4.2, cz + dir[1] * 9 - dir[0] * 5], [cx - dir[0] * 4, 0, cz - dir[1] * 4]],
    street: [[cx - dir[0] * 4 - dir[1] * 3, 0.9, cz - dir[1] * 4 + dir[0] * 3], [cx + dir[0] * 6, 0, cz + dir[1] * 6]],
    horizon: [[dir[0] * (R + 8), 0.55, dir[1] * (R + 8)], [dir[0] * (R + 80), 0.3, dir[1] * (R + 80)]],
    horizonIn: [[0, 1.2, 0], [dir[0] * 80, 0.6, dir[1] * 80]],
  };
  for (const [tn, hour] of times) {
    if (mode === 'perf') break;
    await at(hour);
    await wait(500);
    for (const [vn, [pos, tgt]] of Object.entries(cams)) {
      if (tn !== 'day' && (vn === 'street' || vn === 'horizonIn')) continue;
      await view(pos, tgt);
      await wait(900);
      await page.screenshot({ path: `docs/qa/v3-coast-${seed}-${vn}-${tn}.png` });
    }
  }
}
console.log(JSON.stringify(results));

if (mode !== 'shots') {
  // Perf: the dense town on seed 1, as rollout-perf.mjs (without the 120 walkers and 40 cars, which take minutes to spawn; the sea cost is independent of them), far and street cameras.
  await page.evaluate(() => window.porchlight.resetMap(1));
  await wait(1200);
  await denseTown(page, 'three');
  await wait(1500);
  await at(12);
  const out = {};
  for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) {
    await view(pos, target); await wait(1500);
    await page.evaluate(() => window.porchlight.town.flush?.());
    const runs = [];
    for (let i = 0; i < 5; i++) runs.push(await frameTime(page, 60));
    runs.sort((a, b) => a.frameMs - b.frameMs);
    out[name] = { medianMs: runs[2].frameMs, calls: runs[2].calls, triangles: runs[2].triangles, gl: runs[2].gl };
  }
  console.log('PERF', JSON.stringify(out));
}
console.error('errors', f.errors);
await f.close();
process.exit(0);

// #35 gate: houses on stilts in the shallows. Shots of a 1x1 stilt house, a 2x2 group (with a taller stack) and a mixed land and water stretch (road, land houses, a stilt house at a door),
// at street, mid and far cameras, day and night. Run: node e2e/v3-stilts-sea.mjs [seed] [shots|perf|all]
// -> docs/qa/v3-stilts-sea-<scene>-<view>-<time>.png (DSF 1) and a JSON line with the frame cost. About 3 to 6 minutes in software GL.
import { launch, denseTown, frameTime } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1), mode = process.argv[3] ?? 'all';
const f = await launch({ port: 5199, dsf: 1, frozen: true });
const { page, wait, view, at } = f;

await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1500);

/** Build the three scenes and return their centres (world x, z) plus the island radius. */
const scenes = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const V = grid.vertexCount, P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
  const adj = Array.from({ length: V }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  const inner = (v) => !grid.boundary[v] && adj[v].every((n) => !grid.boundary[n]);
  const bearing = (v) => Math.atan2(P(v)[1], P(v)[0]);
  const dAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  let landR = 0; for (let v = 0; v < V; v++) if (grid.terrain[v] === 0) landR = Math.max(landR, Math.hypot(...P(v)));
  const out = {};
  const used = new Set();
  const centre = (vs) => [vs.reduce((a, v) => a + P(v)[0], 0) / vs.length, -vs.reduce((a, v) => a + P(v)[1], 0) / vs.length];
  const shallow = (v) => occ.shallow(v) && inner(v) && !used.has(v), wet = (v) => shallow(v) && grid.bed[v] < -0.45; // wet: the sea floor is well under the surface (the inner shallows are dry beach)
  // 2x2: an all-shallow quad near the coast at a bearing; its four corners get a house, one corner is taller.
  const quadAt = (ang) => {
    let best = -1, br = 1e9;
    for (let q = 0; q < grid.quadCount; q++) {
      const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]);
      if (!vs.every(wet) || vs.some((v) => adj[v].some((n) => used.has(n)))) continue;
      const c = [vs.reduce((a, v) => a + P(v)[0], 0) / 4, vs.reduce((a, v) => a + P(v)[1], 0) / 4], r = Math.hypot(...c);
      if (dAng(Math.atan2(c[1], c[0]), ang) < 0.35 && r < br) { br = r; best = q; }
    }
    return best < 0 ? [] : [0, 1, 2, 3].map((k) => grid.quads[best * 4 + k]);
  };
  const g22 = quadAt(0.6);
  g22.forEach((v, i) => { used.add(v); for (let n = 0; n < (i === 0 ? 3 : 2); n++) occ.addHouse(v, n === 1 && i === 1); });
  out.pair = centre(g22);
  // 1x1: the innermost lone shallow vertex at another bearing.
  let lone = -1, lr = 1e9;
  for (let v = 0; v < V; v++) if (wet(v) && adj[v].every((n) => !used.has(n)) && dAng(bearing(v), 3.0) < 0.4 && Math.hypot(...P(v)) < lr) { lr = Math.hypot(...P(v)); lone = v; }
  used.add(lone); occ.addHouse(lone); occ.addHouse(lone);
  out.single = centre([lone]);
  // Mixed: a land vertex with a shallow neighbour, a road through it, land houses beside, a stilt house at the road end and one more behind it.
  let L = -1, S = -1, mr = 1e9;
  for (let v = 0; v < V; v++) if (occ.buildable(v) && dAng(bearing(v), 4.6) < 0.8 && adj[v].every((n) => !used.has(n))) for (const n of adj[v]) if (shallow(n) && Math.hypot(...P(v)) > landR * 0.7 && Math.hypot(...P(v)) < mr) { mr = Math.hypot(...P(v)); L = v; S = n; }
  if (L < 0) throw new Error(`no land vertex with a shallow neighbour (g22 ${g22.length}, lone ${lone})`);
  const road = [L]; { let v = L; for (let i = 0; i < 4; i++) { const next = adj[v].filter((n) => occ.buildable(n) && !road.includes(n)).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (next === undefined) break; road.push(next); v = next; } }
  for (const r of road) occ.addRoad(r);
  for (const r of road) for (const n of adj[r]) if (!road.includes(n) && occ.buildable(n) && !occ.canAdd(n, 'road') === false) { occ.addHouse(n, n % 3 === 0); if (n % 2 === 0) occ.addHouse(n); }
  occ.addHouse(S); occ.addHouse(S); occ.addHouse(S);
  // A chain of stilt houses out to sea from the one at the door: each step takes the deepest free shallow neighbour.
  for (let cur = S, i = 0; i < 3; i++) {
    const T = adj[cur].filter((n) => shallow(n) && n !== S && !used.has(n)).sort((a, b) => grid.bed[a] - grid.bed[b])[0];
    if (T === undefined) break;
    used.add(T); occ.addHouse(T); if (i < 2) occ.addHouse(T); cur = T;
  }
  out.mixed = centre([L, S]);
  out.landR = landR;
  town.rebuildAll();
  return out;
});
console.log(JSON.stringify(scenes));
await wait(2500);

const R = scenes.landR;
const views = (c) => {
  const [cx, cz] = c, B = Math.hypot(cx, cz) || 1, d = [cx / B, cz / B], n = [-d[1], d[0]];
  return {
    street: [[cx - d[0] * 4.2 + n[0] * 1.6, 0.8, cz - d[1] * 4.2 + n[1] * 1.6], [cx + d[0] * 0.5, 0.35, cz + d[1] * 0.5]],
    streetSea: [[cx + d[0] * 4.6 + n[0] * 1.4, 0.55, cz + d[1] * 4.6 + n[1] * 1.4], [cx, 0.35, cz]],
    mid: [[cx - d[0] * 8 + n[0] * 5, 4.2, cz - d[1] * 8 + n[1] * 5], [cx + d[0] * 1, 0.2, cz + d[1] * 1]],
    far: [[R * 0.9, R * 1.05, R * 1.55], [cx * 0.6, 0, cz * 0.6]],
  };
};
if (mode !== 'perf') for (const [tn, hour] of [['day', 12], ['night', 23]]) {
  await at(hour);
  await wait(600);
  for (const [name, c] of [['single', scenes.single], ['pair', scenes.pair], ['mixed', scenes.mixed]]) {
    for (const [vn, [pos, tgt]] of Object.entries(views(c))) {
      if (tn === 'night' && vn === 'streetSea') continue;
      if (vn === 'far' && name !== 'pair') continue; // one far shot per time: the island with all three
      await view(pos, tgt);
      await wait(1000);
      await page.screenshot({ path: `docs/qa/v3-stilts-sea-${name}-${vn}-${tn}.png` });
    }
  }
}

if (mode !== 'shots') {
  // Perf: the stilt houses on the dense-town baseline of v3-coast.mjs (dense town on every land vertex, plus the stilt scenes), far and street cameras.
  await page.evaluate((s) => window.porchlight.resetMap(s), 1);
  await wait(1200);
  await denseTown(page, 'three');
  await wait(1500);
  await at(12);
  const out = {};
  for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) {
    await view(pos, target); await wait(1500);
    out[name] = await frameTime(page, 40);
  }
  console.log('perf-dense (no stilts)', JSON.stringify(out));
  // Fill every inner shallow vertex with a 2-floor stilt house, then measure again.
  await page.evaluate(() => {
    const { grid, occ, town } = window.porchlight;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.shallow(v)) { occ.addHouse(v); occ.addHouse(v, v % 2 === 0); }
    town.rebuildAll();
  });
  await wait(2500);
  const out2 = {};
  for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) {
    await view(pos, target); await wait(1500);
    out2[name] = await frameTime(page, 40);
  }
  console.log('perf-dense (every shallow vertex a stilt house)', JSON.stringify(out2));
}
console.log('errors', JSON.stringify(f.errors));
await f.close();

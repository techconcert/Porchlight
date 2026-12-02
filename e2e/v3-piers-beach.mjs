// #36 follow-up shots: a boardwalk along the beach (adjacent shore joints join), and the user's layout: stilt houses beside pier pieces along the coast, every stair landing on a deck.
// Run: node e2e/v3-piers-beach.mjs [seed] -> docs/qa/v3-piers-beach-*.png and v3-piers-cluster-*.png (DSF 1, day; the stairs also at night). About 3 minutes in software GL.
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1);
const f = await launch({ port: 5204, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1500);
const scenes = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const V = grid.vertexCount, P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
  const adj = Array.from({ length: V }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  const inner = (v) => !grid.boundary[v] && adj[v].every((n) => !grid.boundary[n]);
  const world = (v) => [P(v)[0], -P(v)[1]];
  const out = {};
  // Beach boardwalk: the longest chain of adjacent shore joints (dry sandy vertices beside the water), walked greedily along the coast.
  const joint = (v) => occ.shallow(v) && !occ.wet(v) && occ.canAdd(v, 'pier') && inner(v);
  let best = [];
  for (let s = 0; s < V; s++) if (joint(s)) { const chain = [s], seen = new Set(chain); for (;;) { const cur = chain[chain.length - 1], next = adj[cur].filter((n) => joint(n) && !seen.has(n)).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (next === undefined) break; chain.push(next); seen.add(next); } if (chain.length > best.length) best = chain; }
  best.forEach((v) => occ.addPier(v));
  const used = new Set(best); best.forEach((v) => adj[v].forEach((n) => used.add(n)));
  const c = best.map(world), mid = [c.reduce((a, p) => a + p[0], 0) / c.length, c.reduce((a, p) => a + p[1], 0) / c.length];
  out.beach = { c: mid, n: best.length, a: c[0], b: c[c.length - 1] };
  // Cluster: pier pieces and stilt houses scattered along another stretch of coast (the user's layout), over a region of about 7 m.
  const h = (v) => ((v * 2654435761 + 40503) >>> 0) % 100;
  let hub = -1, hr = 0; for (let v = 0; v < V; v++) if (occ.wet(v) && !used.has(v) && inner(v) && Math.hypot(...P(v)) > hr && adj[v].some(joint)) { const [x, y] = P(v); if (Math.hypot(x - mid[0], y + mid[1]) > 14) { hr = Math.hypot(...P(v)); hub = v; } }
  const near = []; for (let v = 0; v < V; v++) if (!used.has(v) && inner(v) && Math.hypot(P(v)[0] - P(hub)[0], P(v)[1] - P(hub)[1]) < 7) near.push(v);
  for (const v of near) if (occ.canAdd(v, 'pier') && h(v) < 55) occ.addPier(v);
  for (const v of near) if (occ.canAdd(v, 'house') && occ.shallow(v) && h(v + 7) < 45) { occ.addHouse(v); occ.addHouse(v); }
  town.rebuildAll();
  const doors = town.buildings.filter((b) => b.door?.level === 1).map((b) => ({ at: [b.door.x, -b.door.y], to: [P(b.door.n)[0], -P(b.door.n)[1]] }));
  out.cluster = { c: world(hub), doors };
  return out;
});
console.log(JSON.stringify({ beach: scenes.beach.n, doors: scenes.cluster.doors.length }));
await wait(3000);
const shoot = async (name, pos, tgt, hours = [['day', 12]]) => { for (const [tn, h] of hours) { await at(h); await wait(400); await view(pos, tgt); await wait(900); await page.screenshot({ path: `docs/qa/v3-piers-${name}-${tn}.png` }); } };
{
  const { a, b, c } = scenes.beach, d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, e = [d[0] / l, d[1] / l], n = [-e[1], e[0]];
  const sg = (n[0] * c[0] + n[1] * c[1]) >= 0 ? 1 : -1; // seaward
  await shoot('beach-mid', [c[0] + sg * n[0] * 6 - e[0] * 3, 4.5, c[1] + sg * n[1] * 6 - e[1] * 3], [c[0], 0, c[1]]);
  await shoot('beach-street', [a[0] - e[0] * 2.5 + sg * n[0] * 1.8, 0.75, a[1] - e[1] * 2.5 + sg * n[1] * 1.8], [c[0], 0.2, c[1]]);
}
{
  const [cx, cz] = scenes.cluster.c, r = Math.hypot(cx, cz), o = [cx / r, cz / r], n = [-o[1], o[0]];
  await shoot('cluster-mid', [cx + o[0] * 7 + n[0] * 2, 4.8, cz + o[1] * 7 + n[1] * 2], [cx, 0, cz]);
  await shoot('cluster-street', [cx + o[0] * 5.5 + n[0] * 1.5, 1.0, cz + o[1] * 5.5 + n[1] * 1.5], [cx, 0.3, cz]);
  // Each stair, seen from the deck side: the first four doors, day and night.
  let i = 0;
  for (const { at: [dx, dz], to: [px, pz] } of scenes.cluster.doors.slice(0, 4)) {
    const l = Math.hypot(px - dx, pz - dz), e = [(px - dx) / l, (pz - dz) / l], n2 = [-e[1], e[0]];
    await shoot(`stair${i++}`, [dx + e[0] * 2.6 + n2[0] * 1.2, 1.9, dz + e[1] * 2.6 + n2[1] * 1.2], [dx + e[0] * 0.5, 0.2, dz + e[1] * 0.5], [['day', 12], ['night', 23]]);
  }
}
console.log('errors', JSON.stringify(f.errors));
await f.close();

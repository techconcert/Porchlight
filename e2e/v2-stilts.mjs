// #30 and the terrace bleed fix: a stilted house, a bridge between two houses, the terrace edge. Run: node e2e/v2-stilts.mjs [tag] -> docs/qa/v2-stilts-{house,bridge,terrace}[-tag].png (DSF 1)
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ? `-${process.argv[2]}` : '';
const f = await launch({ port: 5199, dsf: 1 });
const { page, wait, view, at } = f;
await at(12);
// Scene: rows along x near the origin. Row A: a 2x2 block on stilts (middle storeys demolished). Row B: three in a line, the middle one open at level 1 (a bridge). Row C: a terrace (tall next to low).
const info = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const build = (v, n, shopAt = -1) => { for (let i = 0; i < n; i++) occ.addHouse(v, i === shopAt); };
  const S = 1.9;
  // A: 2x2 block around a quad near (-8, 0)
  const q0 = (() => { let best = 0, d = 1e9; for (let q = 0; q < grid.quadCount; q++) { let cx = 0, cy = 0; for (let k = 0; k < 4; k++) { cx += grid.positions[grid.quads[q * 4 + k] * 2] / 4; cy += grid.positions[grid.quads[q * 4 + k] * 2 + 1] / 4; } const e = Math.hypot(cx + 6, cy); if (e < d) { d = e; best = q; } } return best; })();
  const A = [0, 1, 2, 3].map((k) => grid.quads[q0 * 4 + k]);
  for (const v of A) build(v, 5);
  // B: a vertex b with two neighbours a, c that are not adjacent to each other, near (4, 0)
  const b = near(4 * S / 1.9 * 1.0, 0);
  const nb = [...adj[b]];
  let pair = null;
  for (const a of nb) for (const c of nb) if (a < c && !adj[a].has(c) && Math.hypot(grid.positions[a * 2] - grid.positions[c * 2], grid.positions[a * 2 + 1] - grid.positions[c * 2 + 1]) > 2.6) pair = pair ?? [a, c];
  build(pair[0], 5); build(pair[1], 5); build(b, 5);
  for (const v of A) occ.removeAt(v, 2), occ.removeAt(v, 1);
  occ.removeAt(b, 1); occ.removeAt(b, 2);
  // C: terrace: tall vertex t and a low neighbour u, near (4, -9)
  const t = near(4, -9), u = [...adj[t]][0];
  build(t, 5); build(u, 2);
  // D: a block whose ground floor is gone (open ground under it) beside a low house, near (8, 6): posts on the meadow and one beside a lower wall.
  const qd = (() => { let best = 0, d = 1e9; for (let q = 0; q < grid.quadCount; q++) { let cx = 0, cy = 0; for (let k = 0; k < 4; k++) { cx += grid.positions[grid.quads[q * 4 + k] * 2] / 4; cy += grid.positions[grid.quads[q * 4 + k] * 2 + 1] / 4; } const e = Math.hypot(cx - 9, cy - 5); if (e < d) { d = e; best = q; } } return best; })();
  const D = [0, 1, 2, 3].map((k) => grid.quads[qd * 4 + k]);
  for (const v of D) build(v, 4);
  const side = [...adj[D[0]]].filter((u) => !D.includes(u) && !adj[D[2]].has(u))[0];
  build(side, 2);
  for (const v of D) occ.removeAt(v, 0);
  town.rebuildAll();
  const P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
  return { D: D.map(P), A: A.map(P), b: P(b), a: P(pair[0]), c: P(pair[1]), t: P(t), u: P(u) };
});
await wait(1500);
const cam = async (name, c, off, h = 0.9) => { await view([c[0] + off[0], off[1], c[1] + off[2]], [c[0], h, c[1]]); await wait(800); await page.evaluate(() => { const { props, town } = window.porchlight; props.set({ trees: [], gardens: [], lamps: [], paths: [], features: [], courtyards: [] }); town.flush(); }); await wait(300); await page.screenshot({ path: `docs/qa/v2-stilts-${name}${tag}.png` }); };
const mean = (ps) => [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];
await cam('house', mean(info.A), [0, 2.2, 6.5]);
await cam('house-low', mean(info.A), [-4, 0.5, 4.5], 0.9);
await cam('house-wide', mean(info.A), [0, 6, 13], 0.5);
await cam('house-far', mean(info.A), [0, 12, 30], 0.5);
for (const [i, az] of [0, 2.1, 4.2].entries()) await cam(`street-${i}`, mean(info.A), [Math.sin(az) * 5.5, 0.55, Math.cos(az) * 5.5], 0.4);
for (const [i, az] of [0.6, 3.0].entries()) await cam(`ground-${i}`, mean(info.D), [Math.sin(az) * 5, 0.55, Math.cos(az) * 5], 0.4);
await cam('bridge', info.b, [0, 1.2, 7], 1.1);
// The terrace: camera on the deck side, above it, looking down at the foot of the tall wall.
const tc = [(info.t[0] + info.u[0]) / 2, (info.t[1] + info.u[1]) / 2], dx = info.u[0] - info.t[0], dz = info.u[1] - info.t[1], dl = Math.hypot(dx, dz);
await cam('terrace', tc, [(dx / dl) * 3.4 + (dz / dl) * 1.5, 3.4, (dz / dl) * 3.4 - (dx / dl) * 1.5], 0);
await cam('terrace-edge', tc, [(dx / dl) * 1.8 + (dz / dl) * 0.8, 2.3, (dz / dl) * 1.8 - (dx / dl) * 0.8], 0);
console.log(JSON.stringify(info), 'errors', f.errors);
await f.close(); process.exit(0);

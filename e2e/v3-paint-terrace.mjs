// #42: Paint-tool hover glow on a terrace deck at several zoom distances. Run: node e2e/v3-paint-terrace.mjs [tag] -> docs/qa/v3-paint-terrace-{near,mid,far,...}[-tag].png (DSF 1)
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ? `-${process.argv[2]}` : '';
const f = await launch({ port: 5199, dsf: 1 });
const { page, wait, view, at } = f;
await at(12);
const info = await page.evaluate(() => {
  const { grid, occ, town, config, view } = window.porchlight;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(grid.positions[v * 2] - x, grid.positions[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  // A 2x2 block of low houses (2 floors): its roof is one wide terrace deck, with one tall neighbour behind it.
  let q0 = 0, d0 = 1e9;
  for (let q = 0; q < grid.quadCount; q++) { let cx = 0, cy = 0; for (let k = 0; k < 4; k++) { cx += grid.positions[grid.quads[q * 4 + k] * 2] / 4; cy += grid.positions[grid.quads[q * 4 + k] * 2 + 1] / 4; } const e = Math.hypot(cx, cy); if (e < d0) { d0 = e; q0 = q; } }
  const A = [0, 1, 2, 3].map((k) => grid.quads[q0 * 4 + k]);
  for (const v of A) for (let i = 0; i < 2; i++) occ.addHouse(v);
  const ax = A.reduce((s, v) => s + grid.positions[v * 2] / 4, 0), ay = A.reduce((s, v) => s + grid.positions[v * 2 + 1] / 4, 0);
  const tall = [...new Set(A.flatMap((v) => [...adj[v]]))].filter((n) => !A.includes(n) && !grid.boundary[n] && grid.positions[n * 2 + 1] > ay + 1).slice(0, 3);
  for (const t of tall) for (let i = 0; i < 5; i++) occ.addHouse(t);
  const u = A[0];
  town.rebuildAll();
  return { u, p: [ax, -ay], f: 2, fh: config.FLOOR_HEIGHT };
});
await wait(1500);
for (const [name, dist] of [['near', 3], ['mid', 6], ['mid2', 9], ['far', 16], ['far2', 26]]) {
  await view([info.p[0] + dist * 0.3, dist * 0.7 + 1, info.p[1] + dist * 0.9], [info.p[0], 1.6, info.p[1]]);
  await page.evaluate(({ u, f, fh }) => { const { view } = window.porchlight; view.setHoverColor(false); view.setHover(u, 0, f * fh); }, info);
  await wait(700);
  await page.screenshot({ path: `docs/qa/v3-paint-terrace-${name}${tag}.png` });
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

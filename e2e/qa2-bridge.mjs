// QA2 fix shots: bridge edge layouts (as rollout-bridge) with camera offsets from CAMS (name: [dx,y,dz]) around the lake centre. Was: Bridge edge layouts: a wide all-bridge blob (road over a 2-ring lake) with houses on the bank. Run: node e2e/rollout-bridge.mjs <prefix> [layout]
import { launch } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'bridge';
const layout = process.argv[3] ?? 'blob', f = await launch({ port: 5201 });
await f.page.evaluate((l) => { window.__layout = l; }, layout);
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const info = await page.evaluate(() => {
  const { grid, occ, town, edit } = window.porchlight;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  let c = 0, bd = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v]) { const d = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]); if (d < bd) { bd = d; c = v; } }
  const ring1 = [...adj[c]], ring2 = new Set(); for (const n of ring1) for (const m of adj[n]) if (m !== c && !adj[c].has(m)) ring2.add(m);
  const ring3 = new Set(); for (const n of ring2) for (const m of adj[n]) if (m !== c && !adj[c].has(m) && !ring2.has(m)) ring3.add(m);
  const lake = [c, ...ring1];
  for (const v of lake) edit(v, 'add', () => occ.addRiver(v));
  // Layout from the argument: 'blob' = every lake vertex a bridge; 'line' = a one wide bridge over the lake, houses on the banks right at its ends.
  const layout = window.__layout ?? 'blob';
  const P = grid.positions, a0 = ring1[0], opp = ring1.reduce((best, n) => (Math.hypot(P[n * 2] + P[a0 * 2], P[n * 2 + 1] + P[a0 * 2 + 1]) < Math.hypot(P[best * 2] + P[a0 * 2], P[best * 2 + 1] + P[a0 * 2 + 1]) ? n : best), ring1[1]);
  const deck = layout === 'blob' ? lake : [a0, c, opp];
  for (const v of deck) edit(v, 'add', () => occ.addRoad(v));
  const houses = layout === 'blob' ? ring3 : ring2;
  let n = 0; for (const v of houses) { edit(v, 'add', () => occ.addHouse(v, false)); edit(v, 'add', () => occ.addHouse(v, false)); n++; }
  return { x: grid.positions[c * 2], z: -grid.positions[c * 2 + 1], n };
});
await wait(2500); await at(11);
await page.evaluate(() => window.porchlight.town.flush?.());
const cams = JSON.parse(process.env.CAMS ?? '{"a":[2.5,3.2,5.5],"b":[-5,4.5,3]}');
for (const [name, [dx, y, dz]] of Object.entries(cams)) {
  await view([info.x + dx, y, info.z + dz], [info.x, 0, info.z]); await wait(1200);
  await page.evaluate(() => window.porchlight.town.flush?.());
  await page.screenshot({ path: `${process.env.OUT ?? 'docs/screenshots'}/${prefix}-${name}.png` });
}
console.log(info, f.errors);
await f.close(); process.exit(0);

// QA2 probe: one house standing in a lake (all neighbours river). Run: node e2e/qa2-lone.mjs <prefix> [floors]
import { launch } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'lone', floors = +(process.argv[3] ?? 1), f = await launch({ port: 5212 });
const { page } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const info = await page.evaluate((floors) => {
  const { grid, occ, town, edit } = window.porchlight;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  let c = 0, bd = 1e9; for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v]) { const d = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]); if (d < bd) { bd = d; c = v; } }
  const ring = new Set([c]); for (const n of adj[c]) { ring.add(n); for (const m of adj[n]) ring.add(m); }
  for (const v of ring) if (v !== c) edit(v, 'add', () => occ.addRiver(v));
  for (let i = 0; i < floors; i++) edit(c, 'add', () => occ.addHouse(c, false));
  town.rebuildAll();
  return { x: grid.positions[c * 2], z: -grid.positions[c * 2 + 1] };
}, floors);
await f.wait(2000); await f.at(11);
await page.evaluate(() => window.porchlight.town.flush?.());
const cams = JSON.parse(process.env.CAMS ?? '{"top":[0.01,6,0.02],"side":[2.2,2.2,3]}');
for (const [name, [dx, y, dz]] of Object.entries(cams)) {
  await f.view([info.x + dx, y, info.z + dz], [info.x, 0, info.z]); await f.wait(1200);
  await page.evaluate(() => window.porchlight.town.flush?.());
  await page.screenshot({ path: `${process.env.OUT ?? 'docs/screenshots'}/${prefix}-${name}.png` });
}
console.log(f.errors);
await f.close(); process.exit(0);

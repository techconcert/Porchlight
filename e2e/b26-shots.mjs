// #26: hub roof variants. Run: node e2e/b26-shots.mjs -> docs/screenshots/b26-hubs.png (a cluster of hubs seen from above) and prints the variant of each.
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5201 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const hubs = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const nb = (v) => { const r = new Set(); for (const q of grid.vertexQuads[v]) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k]; if (a !== v && [(1), (3)].some((d) => grid.quads[q * 4 + ((grid.quads[q * 4 + 0] === v ? 0 : [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)) + d) % 4] === a)) r.add(a); } return [...r]; };
  const cands = []; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const n = nb(v); if (n.length >= 4 && n.every((x) => !grid.boundary[x])) cands.push(v); }
  cands.sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
  const chosen = [];
  for (const v of cands) if (chosen.length < 40 && chosen.every((u) => Math.hypot(P[u * 2] - P[v * 2], P[u * 2 + 1] - P[v * 2 + 1]) > 7.5)) chosen.push(v);
  // Pass 1 builds every candidate to read its variant; pass 2 keeps the two nearest hubs of each variant, so the shot shows them all.
  for (const v of chosen) for (const u of [v, ...nb(v)]) occ.addHouse(u);
  town.rebuildAll();
  const all = chosen.map((v) => ({ v, k: town.roofPlan.hub(v) })), keep = [];
  for (let k = 0; k < 5; k++) keep.push(...all.filter((h) => h.k === k).slice(0, 2).map((h) => h.v));
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  chosen.length = 0; chosen.push(...keep);
  for (const v of chosen) for (const u of [v, ...nb(v)]) occ.addHouse(u);
  town.rebuildAll();
  return chosen.map((v) => ({ v, x: P[v * 2], z: -P[v * 2 + 1], variant: town.roofPlan.hub(v), deg: nb(v).length }));
});
console.log(JSON.stringify(hubs));
await at(15); await wait(1500);
const cx = hubs.reduce((s, h) => s + h.x, 0) / hubs.length, cz = hubs.reduce((s, h) => s + h.z, 0) / hubs.length;
const R = Math.max(...hubs.map((h) => Math.hypot(h.x - cx, h.z - cz)));
await view([cx + R * 0.5, R * 1.6 + 3, cz + R * 1.3], [cx, 0, cz]); await wait(2500);
await page.evaluate(() => window.porchlight.town.flush());
await page.screenshot({ path: 'docs/screenshots/b26-hubs.png' });
// One mid-distance shot per variant (tier 0), and the same hub from the tier 1 and tier 2 distances for the bell, lantern and courtyard.
const names = ['star', 'bell', 'lantern', 'deck', 'cross'];
for (let k = 0; k < 5; k++) {
  const h = hubs.find((x) => x.variant === k); if (!h) continue;
  await view([h.x + 4.2, 3.3, h.z + 4.8], [h.x, 0.4, h.z]); await wait(1800);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `docs/screenshots/b26-${names[k]}.png` });
  if (k >= 1 && k <= 3) for (const [tag, d] of [['t1', 18], ['t2', 34]]) {
    await view([h.x + d * 0.5, d * 0.62, h.z + d * 0.8], [h.x, 0.4, h.z]); await wait(1800);
    await page.screenshot({ path: `docs/screenshots/b26-${names[k]}-${tag}.png`, clip: { x: 300, y: 150, width: 800, height: 580 } });
  }
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

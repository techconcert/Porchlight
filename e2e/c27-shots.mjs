// #27: bell hub dome and closed roof valleys. Run: node e2e/c27-shots.mjs -> docs/screenshots/c27-{bell,bell-t1,bell-t2,roofs-valleys}.png
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5213 });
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
const h = hubs.find((x) => x.variant === 1);
for (const [name, d, hgt, clip] of [['bell', 4.6, 3.4], ['bell-t1', 18, 11, 1], ['bell-t2', 34, 21, 1]]) {
  await view([h.x + d * 0.55, hgt, h.z + d * 0.85], [h.x, 0.5, h.z]); await wait(1800);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `docs/screenshots/c27-${name}.png`, ...(clip ? { clip: { x: 300, y: 150, width: 800, height: 580 } } : {}) });
}
// Every hub variant close up at tier 0 and from the tier 1 distance (Opus review: no loose caps, no crumpled slopes).
for (const [k, name] of ['star', 'bell', 'lantern', 'deck', 'cross'].entries()) {
  const hv = hubs.find((x) => x.variant === k); if (!hv) continue;
  for (const [tag, d, hgt, clip] of [['t0', 4.4, 3.2], ['t1', 16, 9.5, 1]]) {
    await view([hv.x + d * 0.55, hgt, hv.z + d * 0.85], [hv.x, 0.5, hv.z]); await wait(1800);
    await page.evaluate(() => window.porchlight.town.flush());
    await page.screenshot({ path: `docs/screenshots/c27-hub-${name}-${tag}.png`, ...(clip ? { clip: { x: 300, y: 150, width: 800, height: 580 } } : {}) });
  }
}
// The b23 courtyard scene (the shot the issue was raised on), from the same angle.
await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const nb = (v) => { const r = new Set(); for (const q of grid.vertexQuads[v]) { const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v); r.add(grid.quads[q * 4 + (k + 1) % 4]); r.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...r]; };
  const cands = []; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const n = nb(v); if (n.length >= 4 && n.every((x) => !grid.boundary[x] && nb(x).every((y) => !grid.boundary[y]))) cands.push(v); }
  cands.sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
  const centres = [];
  for (const v of cands) if (centres.length < 6 && centres.every((u) => Math.hypot(P[u * 2] - P[v * 2], P[u * 2 + 1] - P[v * 2 + 1]) > 9)) centres.push(v);
  const keep = new Set(centres);
  for (const c of centres) { const ring = new Set(nb(c)); for (const n of [...ring]) for (const m of nb(n)) ring.add(m); ring.delete(c); for (const u of ring) if (!keep.has(u) && !grid.boundary[u] && occ.floors(u) === 0) occ.addHouse(u); }
  town.rebuildAll();
});
await wait(2500);
const big = await page.evaluate(() => { const { grid, props } = window.porchlight, s = props.items, P = grid.positions, b = s.courtyards.slice().sort((a, b) => b.length - a.length)[0]; return { x: b.reduce((a, v) => a + P[v * 2], 0) / b.length, z: -b.reduce((a, v) => a + P[v * 2 + 1], 0) / b.length }; });
await view([big.x + 5.5, 6.5, big.z + 6], [big.x, 0, big.z]); await wait(2000);
await page.evaluate(() => window.porchlight.town.flush());
await page.screenshot({ path: 'docs/screenshots/c27-roofs-valleys.png' });
console.log('errors', f.errors);
await f.close(); process.exit(0);

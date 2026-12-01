// #23: enclosed courtyards. Run: node e2e/b23-shots.mjs -> docs/screenshots/b23-{courtyard,courtyard-close,pond}.png
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5203 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const info = await page.evaluate(() => {
  const { grid, occ, town, props } = window.porchlight, P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const nb = (v) => { const r = new Set(); for (const q of grid.vertexQuads[v]) { const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v); r.add(grid.quads[q * 4 + (k + 1) % 4]); r.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...r]; };
  const cands = []; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const n = nb(v); if (n.length >= 4 && n.every((x) => !grid.boundary[x] && nb(x).every((y) => !grid.boundary[y]))) cands.push(v); }
  cands.sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
  const centres = [];
  for (const v of cands) if (centres.length < 6 && centres.every((u) => Math.hypot(P[u * 2] - P[v * 2], P[u * 2 + 1] - P[v * 2 + 1]) > 9)) centres.push(v);
  // Each centre is left empty and ringed by one floor of houses (neighbours and their neighbours except the centre), so the garden sits inside.
  const keep = new Set(centres);
  for (const c of centres) { const ring = new Set(nb(c)); for (const n of [...ring]) for (const m of nb(n)) ring.add(m); ring.delete(c); for (const u of ring) if (!keep.has(u) && !grid.boundary[u] && occ.floors(u) === 0) { occ.addHouse(u); } }
  town.rebuildAll();
  return { centres: centres.map((v) => ({ v, x: P[v * 2], z: -P[v * 2 + 1] })) };
});
await at(14.5); await wait(2500);
const state = await page.evaluate(() => { const { props } = window.porchlight; const s = props.items; return { courtyards: s.courtyards.length, sizes: s.courtyards.map((c) => c.length), features: s.features.map((x) => x.kind), paths: s.paths.length }; });
console.log(JSON.stringify(info.centres.length), JSON.stringify(state));
const { feat, big } = await page.evaluate(() => { const { grid, props } = window.porchlight, s = props.items, P = grid.positions, big = s.courtyards.slice().sort((a, b) => b.length - a.length)[0]; return { feat: s.features.map((x) => ({ x: x.x, z: -x.y, kind: x.kind })), big: { x: big.reduce((a, v) => a + P[v * 2], 0) / big.length, z: -big.reduce((a, v) => a + P[v * 2 + 1], 0) / big.length } }; });
const c0 = big;
await view([c0.x + 5.5, 6.5, c0.z + 6], [c0.x, 0, c0.z]); await wait(2000);
await page.evaluate(() => window.porchlight.town.flush());
await page.screenshot({ path: 'docs/screenshots/b23-courtyard.png' });
const f0 = feat[0] ?? { x: c0.x, z: c0.z };
// Free camera above the roofs (the orbit controls keep their target on the ground and would push the camera into the walls).
const free = async (pos, tgt, name) => {
  await page.evaluate(([p, t]) => { const { view } = window.porchlight; view.controls.update = () => false; view.camera.position.set(...p); view.camera.lookAt(...t); view.camera.updateMatrixWorld(); }, [pos, tgt]);
  await wait(2000);
  await page.screenshot({ path: `docs/screenshots/b23-${name}.png` });
};
await free([c0.x + 2.4, 3.2, c0.z + 2.9], [c0.x, 0.2, c0.z], 'courtyard-close');
await free([f0.x + 0.5, 1.9, f0.z + 0.95], [f0.x, 0.1, f0.z], 'pond');
console.log('errors', f.errors);
await f.close(); process.exit(0);

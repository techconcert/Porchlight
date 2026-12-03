// R5 #88/#89 roofs and terraces QA: dense town fixture and generated island s11, near/mid/far/plan at noon.
// Run: node e2e/r5-roofs.mjs <tag>  -> docs/qa/r5-roofs-<tag>-<scene>-<subject>-<zoom>.png (about 24 shots, 2 to 3 minutes in software GL).
import { launch, denseTown } from './fixtures.mjs';
const tag = process.argv[2] ?? 'before';
const f = await launch({ port: 5305, dsf: 1, frozen: true });
const { page, wait, at } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; });
const subjects = () => page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions, N = grid.vertexCount;
  const X = (v) => P[v * 2], Z = (v) => -P[v * 2 + 1];
  const houses = [], roads = [];
  for (let v = 0; v < N; v++) { if (grid.boundary[v]) continue; if (occ.floors(v) > 0) houses.push(v); if (occ.hasRoad(v) && grid.terrain[v] === 0 && !occ.hasRiver(v)) roads.push(v); }
  let cx = 0, cz = 0; for (const v of houses) { cx += X(v); cz += Z(v); } cx /= houses.length; cz /= houses.length;
  const nearest = (set) => set.reduce((b, v) => (Math.hypot(X(v) - cx, Z(v) - cz) < Math.hypot(X(b) - cx, Z(b) - cz) ? v : b), set[0]);
  const c = nearest(roads.length ? roads : houses);
  const out = [{ name: 'centre', x: X(c), z: Z(c), y: occ.groundY(c) }];
  // hillside: house with the biggest drop to a neighbour level
  const adj = Array.from({ length: N }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  let best = -1, bs = 0; for (const v of houses) { let d = 0; for (const n of adj[v]) d = Math.max(d, occ.level(v) - occ.level(n)); if (d > bs) { bs = d; best = v; } }
  if (best >= 0) out.push({ name: 'hill', x: X(best), z: Z(best), y: occ.groundY(best) });
  // a tall block: the house with most floors near the centre
  const tall = houses.reduce((b, v) => (occ.floors(v) > occ.floors(b) || (occ.floors(v) === occ.floors(b) && Math.hypot(X(v) - cx, Z(v) - cz) < Math.hypot(X(b) - cx, Z(b) - cz)) ? v : b), houses[0]);
  out.push({ name: 'tall', x: X(tall), z: Z(tall), y: occ.groundY(tall) });
  return out;
});
const Z = { near: [5, 3.5, 0.8], mid: [11, 7, 0.3], far: [26, 16, 0] };
const shot = async (name, pos, tgt) => {
  await page.evaluate(([p, t]) => { const { view } = window.porchlight; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, tgt]);
  await wait(2000);
  await page.screenshot({ path: `docs/qa/r5-roofs-${tag}-${name}.png` });
};
await at(12);
const scenes = [['dense', async () => { await denseTown(page); await wait(2500); }], ['s11', async () => { await page.evaluate(() => window.porchlight.generate(11)); await wait(2500); }]];
for (const [scene, build] of scenes) {
  await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1200);
  await build();
  for (const s of await subjects()) {
    for (const [zn, [d, h, t]] of Object.entries(Z)) await shot(`${scene}-${s.name}-${zn}`, [s.x + d * 0.6, s.y + h, s.z + d * 0.8], [s.x, s.y + t, s.z]);
    await shot(`${scene}-${s.name}-plan`, [s.x + 0.05, s.y + 14, s.z + 0.05], [s.x, s.y, s.z]);
  }
}
console.log('errors', JSON.stringify(f.errors.slice(0, 5)));
await f.close();

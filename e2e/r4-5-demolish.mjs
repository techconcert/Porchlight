// R4.6 QA: Demolish on a hill (level 3+) through real mouse input: house storey, road, river, tree (and a pier on the shore); checks the glow and the result.
// Run: node e2e/r4-5-demolish.mjs  -> docs/qa/r4-5-demolish-*.png. About 1 minute.
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5259, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1200); await at(12);
const span = () => page.evaluate(() => { const g = window.porchlight.view.scene.children.map((c) => c.geometry).find((x) => x && x.drawRange && x.attributes.color && x.attributes.color.count === 8 * 18); if (!g || !g.drawRange.count) return null; const a = g.attributes.position; let lo = 1e9, hi = -1e9; for (let i = 0; i < g.drawRange.count; i++) { lo = Math.min(lo, a.getY(i)); hi = Math.max(hi, a.getY(i)); } return [+lo.toFixed(3), +hi.toFixed(3)]; });
const glow = () => page.evaluate(() => { const g = window.porchlight.view.scene.children.map((c) => c.geometry).find((x) => x && x.drawRange && x.attributes.color && x.attributes.color.count === 8 * 18); return g ? g.drawRange.count : -1; });
const state = (v) => page.evaluate((v) => { const { occ, planted } = window.porchlight; return { floors: occ.floors(v), road: occ.hasRoad(v), ground: occ.ground(v), pier: occ.hasPier(v), tree: planted.has(v), level: occ.level(v) }; }, v);
const sites = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, out = {}, used = new Set();
  const ring = (v) => { const s = new Set([v]); for (const q of grid.vertexQuads[v]) for (let k = 0; k < 4; k++) s.add(grid.quads[q * 4 + k]); return [...s]; };
  const order = [...Array(grid.vertexCount).keys()].filter((v) => occ.buildable(v) && occ.level(v) >= 3 && !occ.ground(v) && !occ.floors(v)).sort((a, b) => occ.level(b) - occ.level(a));
  const take = (name, ok) => { for (const v of order) { if (used.has(v) || !ring(v).every((n) => !used.has(n))) continue; if (ok(v)) { out[name] = v; ring(v).forEach((n) => used.add(n)); return; } } };
  take('house', (v) => occ.canAdd(v, 'house') && ring(v).every((n) => occ.level(n) === occ.level(v) && occ.buildable(n)));
  take('road', (v) => occ.canAdd(v, 'road'));
  take('river', (v) => occ.canAdd(v, 'river'));
  take('tree', (v) => true);
  for (let v = 0; v < grid.vertexCount; v++) if (occ.canAdd(v, 'pier') && !grid.boundary[v]) { out.pier = v; break; }
  return out;
});
console.log(JSON.stringify(sites));
await page.evaluate((s) => {
  const { occ, edit, planted } = window.porchlight;
  for (let i = 0; i < 3; i++) edit(s.house, 'add', () => occ.addHouse(s.house));
  edit(s.road, 'add', () => occ.addRoad(s.road)); edit(s.river, 'add', () => occ.addRiver(s.river));
  if (s.pier !== undefined) edit(s.pier, 'add', () => occ.addPier(s.pier));
}, sites);
await wait(800);
const pos = (v) => page.evaluate((v) => { const { grid, occ } = window.porchlight; return [grid.positions[v * 2], -grid.positions[v * 2 + 1], occ.groundY(v)]; }, v);
const aim = async (v, dy) => { const [x, z, g] = await pos(v); await view([x + 5, g + 5, z + 10], [x, g + 0.8, z]); await wait(1200); const [sx, sy] = await page.evaluate(([v, y]) => window.porchlight.project(v, y), [v, g + dy]); await page.mouse.move(sx, sy); await wait(400); return [sx, sy]; };
const check = async (name, v, dy, shot, expect) => {
  await page.keyboard.press('x');
  const [sx, sy] = await aim(v, dy);
  const picked = await page.evaluate(([x, y]) => window.porchlight.pick(x, y), [sx, sy]);
  const g = await glow();
  if (shot) await page.screenshot({ path: `docs/qa/r4-5-demolish-${name}.png` });
  await page.mouse.click(sx, sy); await wait(500);
  const after = await state(v);
  console.log(name, 'level', after.level, 'picked', picked, 'want', v, 'glow verts', g, 'after', JSON.stringify(after), expect(after) ? 'OK' : 'FAIL');
};
// Sweep the cursor up the house wall: the glow must always sit on the storey under the cursor (heights above the house's ground).
{
  const v = sites.house, g = (await pos(v))[2]; await page.keyboard.press('x'); await aim(v, 0.3);
  const [x0] = await page.evaluate(([v, y]) => window.porchlight.project(v, y), [v, g]);
  const rows = new Map();
  for (let sy = 0; sy < 880; sy += 6) {
    await page.mouse.move(x0, sy); await wait(60);
    const hit = await page.evaluate(([x, y]) => { const P = window.porchlight, r = P.renderer.domElement.getBoundingClientRect(); P.ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, P.view.camera); const h = P.ray.intersectObjects([P.view.ground, P.town.group], true)[0]; return h && h.object !== P.view.ground ? h.point.y : null; }, [x0, sy]);
    const sp = await span();
    if (hit === null || !sp) continue;
    const rel = hit - g, st = Math.min(2, Math.max(0, Math.floor(rel / 0.65)));
    const gl = sp.map((y) => +(y - g).toFixed(2));
    if (rel > 0 && rel < 1.95) rows.set(st, (rows.get(st) ?? []).concat([[+rel.toFixed(2), gl]]));
  }
  for (const [st, list] of [...rows].sort()) console.log('cursor storey', st, 'samples', list.length, 'glow spans (above ground)', JSON.stringify([...new Set(list.map((l) => l[1].join('..')))]), 'expect', st * 0.65, '..', (st + 1) * 0.65);
}
await check('house-top', sites.house, 2.5 * 0.65, true, (s) => s.floors === 2);
await check('road', sites.road, 0.05, true, (s) => !s.road);
await check('river', sites.river, 0.05, true, (s) => s.ground === 0);
if (sites.pier !== undefined) await check('pier', sites.pier, 0.05, false, (s) => !s.pier);
// Tree: plant with the Tree tool, then Demolish it.
{
  const v = sites.tree; await page.keyboard.press('6'); const [sx, sy] = await aim(v, 0);
  await page.mouse.click(sx, sy); await wait(400); console.log('planted', (await state(v)).tree);
  await check('tree', v, 0.05, true, (s) => !s.tree);
}
// Lower storey of a 3-floor house leaves a gap.
await page.evaluate((v) => { const { occ, edit } = window.porchlight; edit(v, 'add', () => occ.addHouse(v)); }, sites.house);
await page.keyboard.press('x'); { const [sx, sy] = await aim(sites.house, 0.5 * 0.65 + 0.0); await page.mouse.click(sx, sy); await wait(400);
  console.log('lower storey gap', await page.evaluate((v) => { const { occ } = window.porchlight; return { floors: occ.floors(v), solid0: occ.solid(v, 0) }; }, sites.house)); }
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

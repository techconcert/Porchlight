// R4.5 / R4.6 QA: new toolbar (desktop, 375 px), raising a meadow vertex three times, lifting a house block, through real mouse and key input.
// Run: node e2e/r4-5-shots.mjs toolbar  (dsf 2) or node e2e/r4-5-shots.mjs edits  (dsf 1). About 1 minute each.
import { launch } from './fixtures.mjs';
const mode = process.argv[2] ?? 'edits';
const f = await launch({ port: mode === 'toolbar' ? 5256 : 5257, dsf: mode === 'toolbar' ? 2 : 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => window.porchlight.resetMap(1));
await wait(1200);
await at(12);
if (mode === 'toolbar') {
  await page.keyboard.press('7'); await wait(300);
  await page.screenshot({ path: 'docs/qa/r4-5-toolbar-desktop.png', clip: { x: 300, y: 770, width: 800, height: 110 } });
  await page.setViewportSize({ width: 375, height: 700 }); await wait(500);
  await page.screenshot({ path: 'docs/qa/r4-5-toolbar-375.png', clip: { x: 0, y: 480, width: 375, height: 220 } });
  console.log(await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.dataset.tool + ':' + b.getAttribute('aria-keyshortcuts') + ':' + Math.round(b.getBoundingClientRect().top)).join(' ')));
} else {
  const px = (v, y) => page.evaluate(([v, y]) => window.porchlight.project(v, y), [v, y]);
  const pick = (v) => page.evaluate((v) => { const { occ } = window.porchlight; return { level: occ.level(v), g: occ.groundY(v) }; }, v);
  // A free meadow vertex on a gentle part of the island, not too far from the middle, that can be raised three times.
  const spot = await page.evaluate(() => {
    const { grid, occ } = window.porchlight; let best = -1, bd = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) {
      if (!occ.buildable(v) || occ.floors(v) || occ.ground(v) || occ.level(v) > 2 || !occ.canRaise(v)) continue;
      const nb = new Set(); for (const q of grid.vertexQuads[v]) for (let k = 0; k < 4; k++) nb.add(grid.quads[q * 4 + k]);
      if ([...nb].some((n) => occ.level(n) !== occ.level(v) || !occ.buildable(n))) continue;
      const d = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]); if (d < bd) { bd = d; best = v; }
    }
    return best;
  });
  const [gx, gz] = await page.evaluate((v) => { const { grid } = window.porchlight; return [grid.positions[v * 2], -grid.positions[v * 2 + 1]]; }, spot);
  const g0 = (await pick(spot)).g;
  await view([gx + 4, g0 + 4.5, gz + 7], [gx, g0, gz]); await wait(1500);
  await page.keyboard.press('7');
  let [sx, sy] = await px(spot, g0);
  await page.mouse.move(sx, sy); await wait(600);
  await page.screenshot({ path: 'docs/qa/r4-5-raise-before.png' });
  for (let i = 0; i < 3; i++) {
    [sx, sy] = await px(spot, (await pick(spot)).g);
    await page.mouse.move(sx, sy); await wait(200);
    console.log('picked', await page.evaluate(([x, y]) => window.porchlight.pick(x, y), [sx, sy]), 'want', spot);
    await page.mouse.click(sx, sy); await wait(400);
    console.log(' level', (await pick(spot)).level);
  }
  console.log('raise x3', JSON.stringify(await pick(spot)), 'from level', Math.round(g0 / 0.325) + 1, '(max 5)');
  [sx, sy] = await px(spot, (await pick(spot)).g);
  await page.mouse.move(sx, sy); await wait(1000);
  await page.screenshot({ path: 'docs/qa/r4-5-raise-after.png' });
  // Right-click with Raise lowers it again.
  await page.mouse.click(sx, sy, { button: 'right' }); await wait(300);
  console.log('right click', JSON.stringify(await pick(spot)));
  // Refused: a pinned coastal vertex shows no glow.
  const coast = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (!occ.canRaise(v) && occ.buildable(v) && !occ.floors(v) && occ.level(v) === 1) return v; return -1; });
  if (coast >= 0) { const [cx, cy] = await px(coast, 0); await page.mouse.move(cx, cy); await wait(300); console.log('refused glow draw range', await page.evaluate(() => { const g = window.porchlight.view.scene.children.map((c) => c.geometry).find((x) => x && x.drawRange && x.attributes.color && x.attributes.color.count === 8 * 18); return g ? g.drawRange.count : 'n/a'; })); }
  // Lift a house block: two joined 2-storey houses on a flat patch.
  const blk = await page.evaluate(() => {
    const { grid, occ, edit } = window.porchlight;
    const nbrs = (v) => { const s = new Set(); for (const q of grid.vertexQuads[v]) for (let k = 0; k < 4; k++) { const n = grid.quads[q * 4 + k]; if (n !== v) s.add(n); } return [...s]; };
    for (let v = 0; v < grid.vertexCount; v++) {
      if (!occ.buildable(v) || occ.floors(v) || occ.ground(v) || Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) > 20) continue;
      const ring = [v, ...nbrs(v)];
      if (ring.some((n) => !occ.buildable(n) || occ.level(n) !== occ.level(v) || occ.ground(n))) continue;
      const w = nbrs(v).find((n) => grid.vertexQuads[n].some((q) => grid.vertexQuads[v].includes(q)) && [...nbrs(n)].every((m) => occ.buildable(m)));
      for (const u of [v, w]) for (let i = 0; i < 2; i++) edit(u, 'add', () => occ.addHouse(u));
      if (occ.canRaise(v)) return { v, w, level: occ.level(v) };
      for (const u of [v, w]) for (let i = 0; i < 2; i++) edit(u, 'remove', () => occ.removeTop(u));
    }
    return null;
  });
  console.log('block', JSON.stringify(blk));
  const [bx, bz] = await page.evaluate((v) => { const { grid } = window.porchlight; return [grid.positions[v * 2], -grid.positions[v * 2 + 1]]; }, blk.v);
  const bg = (await pick(blk.v)).g;
  await view([bx + 3, bg + 3.5, bz + 6], [bx, bg + 0.6, bz]); await wait(2500);
  const [hx, hy] = await px(blk.v, bg + 0.6);
  await page.mouse.move(hx, hy); await wait(500);
  console.log('hover picks', await page.evaluate(([x, y]) => window.porchlight.pick(x, y), [hx, hy]), 'expected', blk.v);
  await page.screenshot({ path: 'docs/qa/r4-5-block-before.png' });
  await page.mouse.click(hx, hy); await wait(2500);
  console.log('after lift', JSON.stringify([await pick(blk.v), await pick(blk.w)]));
  await page.screenshot({ path: 'docs/qa/r4-5-block-after.png' });
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

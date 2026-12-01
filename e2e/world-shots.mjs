// Wildlife and tree-tool shots (village): world-tree-tool, world-birds, world-ducks, world-fish, world-night.
// Run: node e2e/world-shots.mjs [tree|all]  ->  docs/screenshots/world-*.png
import { launch, villageTown, riverTown } from './fixtures.mjs';
const only = process.argv[2] ?? 'all';
const f = await launch();
const { page, wait, S, view, at } = f;
const OUT = 'docs/screenshots/';
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.id !== 'tools') el.style.display = 'none'; });
const shot = async (name, pos, target, hour = 11) => {
  await at(hour); await view(pos, target); await wait(900);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `${OUT}world-${name}.png` });
};

if (only === 'tree' || only === 'all') {
  await villageTown(page); await wait(1200);
  // Free meadow spots (no tree or garden within 0.5) near the crossroads, away from the roads.
  const spots = await page.evaluate(() => {
    const { grid, occ, props } = window.porchlight, P = grid.positions, it = props.items, out = [];
    for (let v = 0; v < grid.vertexCount; v++) {
      if (grid.boundary[v] || occ.ground(v) !== 0) continue;
      const x = P[v * 2], y = P[v * 2 + 1];
      if ([...it.trees, ...it.gardens].some((t) => Math.hypot(t.x - x, t.y - y) < 0.45)) continue;
      let near = false;
      for (let u = 0; u < grid.vertexCount && !near; u++) near = occ.ground(u) !== 0 && Math.hypot(P[u * 2] - x, P[u * 2 + 1] - y) < 2.6;
      if (near) continue;
      out.push({ v, x, y, d: Math.hypot(x - 4, y + 9) });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 8);
  });
  console.log('free spots', spots.length);
  await page.evaluate(() => window.porchlight.toolbar.select('tree'));
  await at(12);
  const sel = spots.slice(0, 5), cx = sel.reduce((s, p) => s + p.x, 0) / 5, cy = sel.reduce((s, p) => s + p.y, 0) / 5;
  await view([cx - 4, 6.5, -cy + 9], [cx, 0, -cy]); await wait(900);
  await page.evaluate(() => window.porchlight.town.flush());
  const chosen = spots.slice(0, 5);
  for (const p of chosen.slice(0, 4)) {
    const [x, y] = await page.evaluate((v) => window.porchlight.project(v, 0), p.v);
    console.log('click', p.v, Math.round(x), Math.round(y), 'pick', await page.evaluate(([x, y]) => window.porchlight.pick(x, y), [x, y]));
    await page.mouse.move(x - 4, y - 4); await page.mouse.move(x, y); await wait(150); await page.mouse.click(x, y); await wait(150);
  }
  const last = chosen[4], [hx, hy] = await page.evaluate((v) => window.porchlight.project(v, 0), last.v);
  await page.mouse.move(hx - 4, hy - 4); await page.mouse.move(hx, hy); await wait(600);
  await page.screenshot({ path: `${OUT}world-tree-tool.png` });
  console.log("planted", await page.evaluate(() => window.porchlight.planted.size));
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

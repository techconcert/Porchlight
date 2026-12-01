// #41 gate: tree clusters. Shots (far, mid) on two seeds with a generated town, plus calls and triangles at the far and street cameras.
// Run: node e2e/v3-trees.mjs [shots|perf|all] [shotPrefix]. Writes docs/qa/v3-trees-<seed>-<view>.png (DSF 1) and prints a JSON line. About 2 to 3 minutes in software GL.
import { launch, frameTime } from './fixtures.mjs';
const mode = process.argv[2] ?? 'all', prefix = process.argv[3] ?? 'v3-trees';
const f = await launch({ port: 5199, dsf: 1 });
const { page, wait, view, at } = f;
const out = [];
for (const seed of [1, 2]) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1200);
  await page.evaluate((s) => window.porchlight.generate(s), seed + 10);
  await wait(1500);
  await at(12);
  const R = await page.evaluate(() => { const { grid } = window.porchlight; let r = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1])); return r; });
  // Mid: low over the densest stand of trees (most neighbours within 4 units), looking at it.
  const dense = await page.evaluate(() => { const t = window.porchlight.props.items.trees; let best = t[0], bn = -1; for (const a of t) { const n = t.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 4).length; if (n > bn) { bn = n; best = a; } } return [best.x, -best.y]; });
  const cams = { far: [[R * 0.9, R * 1.05, R * 1.55], [0, 0, 0]], mid: [[dense[0] + 7, 5, dense[1] + 9], [dense[0], 0.5, dense[1]]], street: [[4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]] };
  for (const [name, [pos, tgt]] of Object.entries(cams)) {
    if (mode === 'shots' && name === 'street') continue;
    await view(pos, tgt); await wait(1200);
    if (mode !== 'perf' && name !== 'street') await page.screenshot({ path: `docs/qa/${prefix}-${seed}-${name}.png` });
    if (mode !== 'shots' && seed === 1 && name !== 'mid') out.push({ name, ...(await frameTime(page, 20)), trees: await page.evaluate(() => window.porchlight.props.items.trees.length) });
  }
}
console.log(JSON.stringify({ errors: f.errors, out }));
await f.close();

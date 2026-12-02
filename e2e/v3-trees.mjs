// #41 gate: tree clusters. Shots (far, mid) on two seeds with a generated town, plus calls and triangles at the far and street cameras.
// Run: node e2e/v3-trees.mjs [shots|perf|all] [shotPrefix]. Writes docs/qa/v3-trees-<seed>-<view>.png (DSF 1) and prints a JSON line. About 2 to 3 minutes in software GL.
import { launch, frameTime } from './fixtures.mjs';
const mode = process.argv[2] ?? 'all', prefix = process.argv[3] ?? 'v3-trees';
const f = await launch({ port: 5199, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const out = [];
// Tree tool close shot: three clicks on open ground of a fresh map (no town), each one a clump inside its own cell.
if (mode !== 'perf') {
  await page.evaluate(() => window.porchlight.resetMap(1));
  await wait(1200); await at(12);
  const spots = await page.evaluate(() => {
    const { grid, occ, props } = window.porchlight, P = grid.positions, taken = new Set(props.items.trees.map((t) => t.v)), nb = Array.from({ length: grid.vertexCount }, () => []);
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!nb[a].includes(b)) nb[a].push(b); if (!nb[b].includes(a)) nb[b].push(a); }
    const ok = (v) => grid.terrain[v] === 0 && occ.ground(v) === 0 && nb[v].every((n) => grid.terrain[n] === 0 && occ.floors(n) === 0 && occ.ground(n) === 0 && !taken.has(n)) && !taken.has(v);
    const c = Array.from({ length: grid.vertexCount }, (_, v) => v).filter(ok).sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
    const first = c[0], pick = [first]; for (const v of c) if (pick.length < 3 && pick.every((u) => Math.hypot(P[u * 2] - P[v * 2], P[u * 2 + 1] - P[v * 2 + 1]) > 3.5)) pick.push(v);
    return pick.map((v) => ({ v, x: P[v * 2], y: P[v * 2 + 1] }));
  });
  const cx = spots.reduce((a, p) => a + p.x, 0) / spots.length, cy = spots.reduce((a, p) => a + p.y, 0) / spots.length;
  await view([cx + 3, 5.5, -cy + 7], [cx, 0.3, -cy]); await wait(800);
  await page.evaluate(() => window.porchlight.toolbar.select('tree'));
  for (const sp of spots) { const [px, py] = await page.evaluate((v) => window.porchlight.project(v, 0), sp.v); await page.mouse.click(px, py); await wait(300); }
  await page.mouse.move(5, 5); await wait(900);
  await page.screenshot({ path: `docs/qa/${prefix}-tool-close.png` });
  out.push({ toolClicks: spots.length, planted: await page.evaluate(() => window.porchlight.planted.size), trees: await page.evaluate(() => window.porchlight.props.items.trees.length) });
  await page.evaluate(() => window.porchlight.toolbar.select('house'));
}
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

// #28 part 2: blobbier outlines. Run: node e2e/c28b-shots.mjs [tag] [perf] -> docs/screenshots/c28b-{default,street,junction,building-close,terrace,dormer,river}[-tag].png; with 'perf' also frame times and triangles.
import { launch, denseTown, riverTown, frameTime } from './fixtures.mjs';
const tag = process.argv[2] ? `-${process.argv[2]}` : '', perf = process.argv[3] === 'perf';
const f = await launch({ port: 5218 });
const { page, wait, view, at, S } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const shot = async (name) => { await wait(2200); await page.evaluate(() => window.porchlight.town.flush()); await page.screenshot({ path: `docs/screenshots/c28b-${name}${tag}.png` }); };
const nbOf = `const nb = (v) => { const r = []; for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) r.push(grid.quads[q * 4 + (k + 1) % 4], grid.quads[q * 4 + (k + 3) % 4]); return [...new Set(r)]; };`;
// River town: default camera, the river and lake banks, a junction.
await riverTown(page); await wait(1800); await at(15);
const spots = await page.evaluate(new Function(`const { grid, occ } = window.porchlight, P = grid.positions; ${nbOf}
  let lake = -1, jn = -1, bj = 1e9, bl = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v]) continue;
    const d = Math.hypot(P[v * 2], P[v * 2 + 1]);
    if (occ.hasRiver(v) && !occ.isBridge(v) && nb(v).filter((u) => occ.hasRiver(u)).length >= 4 && d < bl && Math.hypot(P[v * 2] + 10, P[v * 2 + 1] + 10) < 6) { bl = d; lake = v; }
    if (occ.hasRoad(v) && !occ.hasRiver(v) && nb(v).filter((u) => occ.hasRoad(u)).length >= 3 && d < bj) { bj = d; jn = v; }
  }
  if (lake < 0) for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && !occ.isBridge(v) && !grid.boundary[v]) { lake = v; break; }
  return { lake: [P[lake * 2], -P[lake * 2 + 1]], jn: [P[jn * 2], -P[jn * 2 + 1]] };`));
console.log(JSON.stringify(spots));
const lone = await page.evaluate(new Function(`const { grid, occ } = window.porchlight, P = grid.positions; ${nbOf}
  let best = -1, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && !grid.boundary[v] && nb(v).every((u) => occ.floors(u) === 0) && nb(v).some((u) => occ.hasRoad(u))) { const d = Math.hypot(P[v * 2], P[v * 2 + 1]); if (d < bd) { bd = d; best = v; } }
  return { x: P[best * 2], z: -P[best * 2 + 1] };`));
await view([lone.x + 2.4, 2.2, lone.z + 3], [lone.x, 0.7, lone.z]); await shot('building-close');
await view([13 * S, 8 * S, 17 * S], [0, 0.5, 0]); await shot('default');
await view([spots.lake[0] + 3.6, 3.4, spots.lake[1] + 4.6], [spots.lake[0], 0, spots.lake[1]]); await shot('river');
await view([spots.jn[0] + 2.6, 2.6, spots.jn[1] + 3.2], [spots.jn[0], 0, spots.jn[1]]); await shot('junction');
// Dense town: building close-up, terrace, dormer roofs, street camera.
const results = {};
for (const mode of perf ? ['three', 'tall'] : ['three']) {
  await denseTown(page, mode); await wait(2200); await at(15.5);
  const st = await page.evaluate(new Function(`const { grid, occ } = window.porchlight, P = grid.positions; ${nbOf}
    let best = -1, bd = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRoad(v) && !grid.boundary[v]) { const roads = nb(v).filter((u) => occ.hasRoad(u)); const d = Math.hypot(P[v * 2] + 4, P[v * 2 + 1]); if (roads.length === 2 && d < bd) { bd = d; best = v; } }
    const u = nb(best).find((x) => occ.hasRoad(x)), dx = P[u * 2] - P[best * 2], dz = -(P[u * 2 + 1] - P[best * 2 + 1]), l = Math.hypot(dx, dz);
    return { x: P[best * 2], z: -P[best * 2 + 1], dx: dx / l, dz: dz / l };`));
  for (const [name, pos, target] of [['skyline', [15 * S, 7 * S, 20 * S], [0, 1.5, 0]], ['street', [st.x - st.dx * 3.6, 1.2, st.z - st.dz * 3.6], [st.x + st.dx * 4, 2.2, st.z + st.dz * 4]]]) {
    await view(pos, target); await wait(2000); await page.evaluate(() => window.porchlight.town.flush());
    if (mode === 'three' && name === 'street') await page.screenshot({ path: `docs/screenshots/c28b-street${tag}.png` });
    if (perf) { const runs = []; for (let i = 0; i < 3; i++) runs.push(await frameTime(page, 60)); runs.sort((a, b) => a.frameMs - b.frameMs); results[`${mode} ${name}`] = { ms: runs[1].frameMs, tris: runs[1].triangles, calls: runs[1].calls }; }
  }
  if (mode !== 'three') continue;
  const b = await page.evaluate(new Function(`const { grid, occ } = window.porchlight, P = grid.positions; ${nbOf}
    let best = -1, bd = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && !grid.boundary[v] && nb(v).some((u) => occ.hasRoad(u))) { const d = Math.hypot(P[v * 2] - 2, P[v * 2 + 1] - 3); if (d < bd) { bd = d; best = v; } }
    return { x: P[best * 2], z: -P[best * 2 + 1] };`));
  await view([b.x + 1.5, 3.3, b.z + 3.6], [b.x, 1.9, b.z]); await shot('dormer');
}
// Tall town: a terrace (a flat deck beside a taller wall).
await denseTown(page, 'tall'); await wait(2200);
const tg = await page.evaluate(new Function(`const { grid, occ, town } = window.porchlight, P = grid.positions;
  let best = -1, d = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && town.roofPlan.terrace(v) && Math.hypot(P[v * 2], P[v * 2 + 1]) < d) { d = Math.hypot(P[v * 2], P[v * 2 + 1]); best = v; }
  return { x: P[best * 2], z: -P[best * 2 + 1], h: occ.floors(best) * 0.5 };`));
await view([tg.x + 5, tg.h + 4.5, tg.z + 6.5], [tg.x, tg.h, tg.z]); await shot('terrace');
if (perf) console.log(JSON.stringify(results));
console.log('errors', f.errors);
await f.close(); process.exit(0);

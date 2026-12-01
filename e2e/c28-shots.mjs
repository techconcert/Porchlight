// #28: rounder world. Run: node e2e/c28-shots.mjs [tag] [perf]  -> docs/screenshots/c28-{default,street,river,junction}[-tag].png; with 'perf' also frame times and triangles (software GL, minutes).
import { launch, denseTown, riverTown, frameTime } from './fixtures.mjs';
const tag = process.argv[2] ? `-${process.argv[2]}` : '', perf = process.argv[3] === 'perf';
const f = await launch({ port: 5217 });
const { page, wait, view, at, S } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const shot = async (name) => { await wait(2200); await page.evaluate(() => window.porchlight.town.flush()); await page.screenshot({ path: `docs/screenshots/c28-${name}${tag}.png` }); };
// River town: default camera, the lake and its banks, a road junction.
await riverTown(page); await wait(1800); await at(15);
const spots = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions;
  const nb = (v) => { const r = []; for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) r.push(grid.quads[q * 4 + (k + 1) % 4], grid.quads[q * 4 + (k + 3) % 4]); return [...new Set(r)]; };
  let lake = -1, jn = -1, bj = 1e9, bl = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v]) continue;
    const d = Math.hypot(P[v * 2], P[v * 2 + 1]);
    if (occ.hasRiver(v) && !occ.isBridge(v) && nb(v).filter((u) => occ.hasRiver(u)).length >= 4 && d < bl && Math.hypot(P[v * 2] + 10, P[v * 2 + 1] + 10) < 6) { bl = d; lake = v; }
    if (occ.hasRoad(v) && !occ.hasRiver(v) && nb(v).filter((u) => occ.hasRoad(u)).length >= 3 && d < bj) { bj = d; jn = v; }
  }
  if (lake < 0) for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && !occ.isBridge(v) && !grid.boundary[v]) { lake = v; break; }
  return { lake: [P[lake * 2], -P[lake * 2 + 1]], jn: [P[jn * 2], -P[jn * 2 + 1]] };
});
console.log(JSON.stringify(spots));
await view([13 * S, 8 * S, 17 * S], [0, 0.5, 0]); await shot('default');
await view([spots.lake[0] + 3.6, 3.4, spots.lake[1] + 4.6], [spots.lake[0], 0, spots.lake[1]]); await shot('river');
await view([spots.jn[0] + 2.6, 2.6, spots.jn[1] + 3.2], [spots.jn[0], 0, spots.jn[1]]); await shot('junction');
// Dense town: the street camera (and, with `perf`, frame times for the 3 floor and the tall town, default and street cameras).
const results = {};
for (const mode of perf ? ['three', 'tall'] : ['three']) {
  await denseTown(page, mode); await wait(2200); await at(15.5);
  const st = await page.evaluate(() => {
    const { grid, occ } = window.porchlight, P = grid.positions;
    const nb = (v) => { const r = []; for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) r.push(grid.quads[q * 4 + (k + 1) % 4], grid.quads[q * 4 + (k + 3) % 4]); return [...new Set(r)]; };
    let best = -1, bd = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRoad(v) && !grid.boundary[v]) { const roads = nb(v).filter((u) => occ.hasRoad(u)); const d = Math.hypot(P[v * 2] + 4, P[v * 2 + 1]); if (roads.length === 2 && d < bd) { bd = d; best = v; } }
    const u = nb(best).find((x) => occ.hasRoad(x)), dx = P[u * 2] - P[best * 2], dz = -(P[u * 2 + 1] - P[best * 2 + 1]), l = Math.hypot(dx, dz);
    return { x: P[best * 2], z: -P[best * 2 + 1], dx: dx / l, dz: dz / l };
  });
  for (const [name, pos, target] of [['skyline', [15 * S, 7 * S, 20 * S], [0, 1.5, 0]], ['street', [st.x - st.dx * 3.6, 1.2, st.z - st.dz * 3.6], [st.x + st.dx * 4, 2.2, st.z + st.dz * 4]]]) {
    await view(pos, target); await wait(2000); await page.evaluate(() => window.porchlight.town.flush());
    if (mode === 'three' && name === 'street') await page.screenshot({ path: `docs/screenshots/c28-street${tag}.png` });
    if (perf) { const runs = []; for (let i = 0; i < 3; i++) runs.push(await frameTime(page, 60)); runs.sort((a, b) => a.frameMs - b.frameMs); results[`${mode} ${name}`] = { ms: runs[1].frameMs, tris: runs[1].triangles, calls: runs[1].calls }; }
  }
}
if (perf) console.log(JSON.stringify(results));
console.log('errors', f.errors);
await f.close(); process.exit(0);

// #21: tall towns. Run: node e2e/b21-shots.mjs [tall|max]  -> docs/screenshots/b21-{tall-street,skyline}.png, prints frame times (software GL, minutes).
import { launch, denseTown, frameTime } from './fixtures.mjs';
const mode = process.argv[2] ?? 'tall';
const f = await launch({ port: 5198 });
const { page, wait, view, at, S } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await denseTown(page, mode); await wait(2000);
await at(15.5);
// A street vertex near the middle and the direction of one of its road neighbours: the street-level camera looks down that street.
const st = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions;
  let best = -1, bd = 1e9; const nb = (v) => { const r = []; for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { r.push(grid.quads[q * 4 + (k + 1) % 4], grid.quads[q * 4 + (k + 3) % 4]); } return [...new Set(r)]; };
  for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRoad(v) && !grid.boundary[v]) { const roads = nb(v).filter((u) => occ.hasRoad(u)); const d = Math.hypot(P[v * 2] + 4, P[v * 2 + 1]); if (roads.length === 2 && d < bd) { bd = d; best = v; } }
  const u = nb(best).find((x) => occ.hasRoad(x)); const dx = P[u * 2] - P[best * 2], dz = -(P[u * 2 + 1] - P[best * 2 + 1]), l = Math.hypot(dx, dz);
  return { x: P[best * 2], z: -P[best * 2 + 1], dx: dx / l, dz: dz / l };
});
const out = {};
for (const [name, pos, target] of [['skyline', [15 * S, 7 * S, 20 * S], [0, 1.5, 0]], ['tall-street', [st.x - st.dx * 3.6, 1.2, st.z - st.dz * 3.6], [st.x + st.dx * 4, 2.2, st.z + st.dz * 4]], ['mid', [6 * S, 4, 8 * S], [0, 1, 0]]]) {
  await view(pos, target); await wait(2000);
  await page.evaluate(() => window.porchlight.town.flush?.());
  if (name !== "mid" && mode === "tall") await page.screenshot({ path: `docs/screenshots/b21-${name}.png` });
  const runs = [];
  for (let i = 0; i < 3; i++) runs.push(await frameTime(page, 60));
  runs.sort((a, b) => a.frameMs - b.frameMs);
  out[name] = { medianMs: runs[1].frameMs, calls: runs[1].calls, triangles: runs[1].triangles };
}
console.log(mode, JSON.stringify(out));
console.log('errors', f.errors);
await f.close(); process.exit(0);

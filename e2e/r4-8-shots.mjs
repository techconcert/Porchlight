// R4.8 roads, bridges and sidewalks on slopes (#55): a 1-level street step, a hillside junction and a bridge over rapids (day, DSF 1).
// Run: node e2e/r4-8-shots.mjs [seed] -> docs/qa/r4-8-street-step*.png, r4-8-junction*.png, r4-8-bridge*.png. About 2 minutes.
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1);
const f = await launch({ port: 5197, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1000);
await page.evaluate((s) => window.porchlight.generate(s + 10), seed);
await wait(1500); await at(12);
const spots = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
  const nbrs = (v) => { const o = new Set(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]); o.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...o]; };
  const road = (v) => occ.hasRoad(v) && !occ.isBridge(v), best = { step: null, junction: null, bridge: null };
  const pick = (key, d, val) => { if (!best[key] || d < best[key].d) best[key] = { d, ...val }; };
  // Open sites: the fewest buildings within 4.5 units of the spot, so the camera has a clear view (distance from the middle only breaks ties).
  const crowd = (p) => { let n = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && Math.hypot(grid.positions[v * 2] - p[0], -grid.positions[v * 2 + 1] - p[1]) < 4.5) n++; return n; };
  for (let v = 0; v < grid.vertexCount; v++) {
    const d = Math.hypot(...P(v)), n = nbrs(v).filter(road);
    if (road(v)) {
      for (const u of n) if (u > v && occ.level(u) !== occ.level(v) && nbrs(v).filter(road).length === 2 && nbrs(u).filter(road).length === 2) pick('step', crowd(P(v)) * 100 + d, { a: P(v), b: P(u), ya: occ.groundY(v), yb: occ.groundY(u) });
      if (n.length >= 3 && n.some((u) => occ.level(u) !== occ.level(v))) pick('junction', crowd(P(v)) * 100 + d, { c: P(v), y: occ.groundY(v) });
    }
    if (occ.isBridge(v) && nbrs(v).some((u) => occ.level(u) !== occ.level(v))) pick('bridge', crowd(P(v)) * 100 + d, { c: P(v), y: occ.groundY(v), n: nbrs(v).map((u) => P(u)) });
  }
  return best;
});
console.log(JSON.stringify(spots));
const shot = async (name, pos, target) => { await view(pos, target); await wait(2500); await page.screenshot({ path: `docs/qa/r4-8-${name}.png` }); };
if (spots.step) {
  const { a, b, ya, yb } = spots.step, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, y = (ya + yb) / 2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
  // The camera goes on the side of the street with more room (fewer houses and river vertices within 2.5 units of it).
  const room = (px, pz) => page.evaluate(([x, z]) => { const { grid, occ } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) if ((occ.floors(v) > 0 || occ.hasRiver(v)) && Math.hypot(grid.positions[v * 2] - x, -grid.positions[v * 2 + 1] - z) < 2.5) n++; return n; }, [px, pz]);
  const sg = (await room(mx - uz * 3.4, mz + ux * 3.4)) <= (await room(mx + uz * 3.4, mz - ux * 3.4)) ? 1 : -1;
  await shot('street-step', [mx - uz * 3.4 * sg, Math.max(ya, yb) + 1.5, mz + ux * 3.4 * sg], [mx, y, mz]);
  await shot('street-step-top', [mx - uz * 1.2 * sg, Math.max(ya, yb) + 3.2, mz + ux * 1.2 * sg], [mx, y, mz]);
}
// Camera spot for a site: of eight directions around it, the one with the fewest buildings near the camera and no hill in front of the lens.
const around = (c, y, r, up) => page.evaluate(([c, y, r, up]) => {
  const { grid, occ } = window.porchlight;
  let best = null;
  for (let k = 0; k < 8; k++) {
    const x = c[0] + r * Math.cos((k * Math.PI) / 4), z = c[1] + r * Math.sin((k * Math.PI) / 4);
    let houses = 0, hill = 0, near = -1, nd = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) {
      const d = Math.hypot(grid.positions[v * 2] - x, -grid.positions[v * 2 + 1] - z);
      if (occ.floors(v) > 0 && d < 2.6) houses++;
      if (d < nd) { nd = d; near = v; }
    }
    hill = Math.max(0, occ.groundY(near) - (y + up * 0.5));
    const score = houses * 10 + hill * 20;
    if (!best || score < best.score) best = { score, p: [x, y + up, z] };
  }
  return best.p;
}, [c, y, r, up]);
if (spots.junction) {
  const [x, z] = spots.junction.c, y = spots.junction.y;
  await shot('junction', await around([x, z], y, 4.4, 2.6), [x, y, z]);
}
if (spots.bridge) {
  const [x, z] = spots.bridge.c, y = spots.bridge.y;
  // (offsets tuned on seed 1, where the bridge stands in the open: from the downstream side over the bank)
  await shot('bridge', [x + 3.2, y + 2.1, z - 3.2], [x, y, z]);
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

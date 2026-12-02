// R4.9 buildings on levels (#56): a hillside row at street height, the downhill foundation, the uphill side and a door with a taller stoop (day, DSF 1).
// Run: node e2e/r4-9-shots.mjs [seed] -> docs/qa/r4-9-*.png. About 2 minutes.
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1);
const f = await launch({ port: 5196, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1000);
await page.evaluate((s) => window.porchlight.generate(s + 10), seed);
await wait(1500); await at(12);
// Spots are chosen in the page: small buildings (up to 4 vertices, up to 3 floors) with the fewest neighbours; the camera takes the clearest of 24 directions (no house within 1.7 of it, on the right side of the hill for the case).
const spots = await page.evaluate(() => {
  const { grid, occ, data, town } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]], G = (x, z) => town.groundAt(x, -z);
  const nbrs = (v) => { const o = new Set(); for (const q of grid.vertexQuads[v]) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]); o.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...o]; };
  const free = (v) => occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && grid.terrain[v] === 0;
  const near = (x, z, r) => { let n = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && Math.hypot(grid.positions[v * 2] - x, -grid.positions[v * 2 + 1] - z) < r) n++; return n; };
  // Camera: radius r around (cx, cz), 24 directions; `side` +1 wants ground above the base (uphill), -1 below, 0 either. Height above the ground under the camera.
  const cam = (cx, cz, base, r, up, side) => {
    let best = null;
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12, x = cx + r * Math.cos(a), z = cz + r * Math.sin(a), g = G(x, z);
      if (side > 0 && g < base + 0.15) continue;
      if (side < 0 && g > base - 0.12) continue;
      const score = near(x, z, 1.7) * 100 + near(cx + (x - cx) * 0.5, cz + (z - cz) * 0.5, 1.2) * 40;
      if (!best || score < best.score) best = { score, p: [x, g + up, z] };
    }
    return best;
  };
  const out = { row: null, down: null, up: null, stoop: null }, put = (k, score, val) => { if (!out[k] || score < out[k].score) out[k] = { score, ...val }; };
  for (const b of data.buildings) {
    const d = b.door, v = b.vertices[0];
    if (b.vertices.length > 4 || b.floors > 3) continue;
    const L = occ.level(v), [x, z] = P(v), crowd = near(x, z, 4.5), dist = Math.hypot(x, z), base = occ.groundY(v);
    for (const u of b.vertices) {
      const Lu = occ.level(u), [ux, uz] = P(u), bu = occ.groundY(u), fr = nbrs(u).filter(free);
      if (L >= 2 && fr.some((n) => occ.level(n) < Lu)) { const c = cam(ux, uz, bu, 2.7, 0.55, -1); if (c) put('down', crowd * 10 + dist * 0.2 + c.score, { target: [ux, bu + 0.15, uz], cam: c.p }); }
      if (L >= 2 && fr.some((n) => occ.level(n) > Lu)) { const c = cam(ux, uz, bu, 2.9, 0.75, 1); if (c) put('up', crowd * 10 + dist * 0.2 + c.score, { target: [ux, bu + 0.3, uz], cam: c.p }); }
    }
    if (d && d.level !== 1 && L >= 2) {
      const dn = occ.level(d.n);
      if (dn === L && b.vertices.length >= 2 && !b.vertices.some((u) => nbrs(u).some((n) => occ.hasRiver(n))) && b.vertices.some((u) => nbrs(u).some((n) => free(n) && occ.level(n) > L))) {
        // Row seen from the street: the camera stands on the road side of the door, 5.2 away and 1.7 over the ground, if nothing stands in between.
        const [nx, nz] = P(d.n), dx = nx - x, dz = nz - z, l = Math.hypot(dx, dz), cx = x + (dx / l) * 7.5, cz = z + (dz / l) * 7.5;
        if (near(cx, cz, 1.7) === 0 && near(x + (dx / l) * 3, z + (dz / l) * 3, 0.9) === 0) put('row', crowd * 3 + dist * 0.2 - b.vertices.length * 40, { target: [x, base + 0.5, z], cam: [cx, G(cx, cz) + 3.4, cz] });
      }
      if (dn < L) { // The camera stands in the street the door faces, 2 away from the door, 0.55 over the road.
        const [nx, nz] = P(d.n), ex = d.x, ez = -d.y, dx = nx - P(d.v)[0], dz = nz - P(d.v)[1], l = Math.hypot(dx, dz), cx = ex + (dx / l) * 2.9, cz = ez + (dz / l) * 2.9;
        if (near(cx, cz, 0.9) === 0) put('stoop', crowd * 10 + dist * 0.2, { target: [ex, base + 0.2, ez], cam: [cx, base + 1.0, cz] }); }
    }
  }
  return out;
});
console.log(JSON.stringify(spots));
for (const k of ['row', 'down', 'up', 'stoop']) if (spots[k]) { await view(spots[k].cam, spots[k].target); await wait(2500); await page.screenshot({ path: `docs/qa/r4-9-${{ row: 'row', down: 'downhill', up: 'uphill', stoop: 'stoop' }[k]}.png` }); }
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

// Scratch probe: river town, top-down and angled shots. Run: node e2e/qa2-probe.mjs <prefix>
import { launch, riverTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'probe';
const f = await launch({ port: 5211 });
await f.page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await riverTown(f.page);
await f.page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  for (let v = 0; v < grid.vertexCount; v++) if (!occ.hasRiver(v) && !occ.hasRoad(v) && [...adj[v]].some((n) => occ.hasRiver(n))) { occ.addHouse(v, false); if (v % 2) occ.addHouse(v, false); }
  town.rebuildAll();
});
await f.wait(2500); await f.at(11);
await f.page.evaluate(() => window.porchlight.town.flush?.());
if (process.env.BRIDGES) console.log(JSON.stringify(await f.page.evaluate(() => { const { grid, occ } = window.porchlight; const o = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.isBridge(v)) o.push([+grid.positions[v * 2].toFixed(1), +(-grid.positions[v * 2 + 1]).toFixed(1)]); return o; })));
if (process.env.ENDS) console.log(JSON.stringify(await f.page.evaluate(() => { const { grid, occ } = window.porchlight; let a = null, b = null; for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && !occ.isBridge(v)) { const x = grid.positions[v * 2], z = -grid.positions[v * 2 + 1]; if (!a || x < a[0]) a = [x, z]; if (!b || x > b[0]) b = [x, z]; } return { west: a, east: b }; })));
const out = process.env.OUT ?? 'docs/screenshots';
const cams = JSON.parse(process.env.CAMS ?? '{"top":[[0,26,0.1],[0,0,0]]}');
for (const [name, [p, t]] of Object.entries(cams)) {
  await f.view(p, t); await f.wait(1500);
  await f.page.evaluate(() => window.porchlight.town.flush?.());
  await f.page.screenshot({ path: `${out}/${prefix}-${name}.png` });
}
if (process.env.RAY) {
  const [px, py] = JSON.parse(process.env.RAY);
  console.log(JSON.stringify(await f.page.evaluate(([px, py]) => {
    const { view, grid, occ } = window.porchlight;
    const cam = view.camera, nx = (px / innerWidth) * 2 - 1, ny = -(py / innerHeight) * 2 + 1;
    const o = cam.position.clone(), d = o.clone().set(nx, ny, 0.5).unproject(cam).sub(o).normalize();
    const t = -o.y / d.y, X = o.x + d.x * t, Z = o.z + d.z * t;
    const out = [];
    for (let q = 0; q < grid.quadCount; q++) {
      const v = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]);
      const pts = v.map((i) => [grid.positions[i * 2], -grid.positions[i * 2 + 1]]);
      let inside = false;
      for (let i = 0, j = 3; i < 4; j = i++) if ((pts[i][1] > Z) !== (pts[j][1] > Z) && X < ((pts[j][0] - pts[i][0]) * (Z - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) inside = !inside;
      if (inside) out.push({ q, s: v.map((i) => occ.ground(i)), floors: v.map((i) => occ.floors(i)), pts });
    }
    return { X, Z, out };
  }, [px, py])));
}
console.log(f.errors);
await f.close(); process.exit(0);

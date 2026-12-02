// #45: roof cracks between neighbouring roofs. Run: node e2e/v3-roofgap.mjs before|after -> docs/qa/v3-roofgap-{mansard,hub}-{near,far}-{tag}.png (DSF 1)
// Mansard: courtyard ring on grid seed 2 (a hip with a mansard profile beside a gable). Hub: a bell hub with half-gable arms on grid seed 1.
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'after';
const f = await launch({ port: 5198, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await at(12);

const scene = (kind, seed, focus) => page.evaluate(({ kind, seed, focus }) => {
  window.porchlight.resetMap(seed);
  const { grid, occ, town } = window.porchlight, P = grid.positions;
  const nb = (v) => { const out = new Set(); for (const q of grid.vertexQuads[v]) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { out.add(grid.quads[q * 4 + (k + 1) % 4]); out.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...out]; };
  const land = (v) => grid.terrain[v] === 0;
  if (kind === 'courtyards') {
    const cands = [];
    for (let v = 0; v < grid.vertexCount; v++) { if (!land(v)) continue; const n = nb(v); if (n.length >= 4 && n.every((x) => land(x) && nb(x).every(land))) cands.push(v); }
    cands.sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
    const centres = [];
    for (const v of cands) if (centres.length < 6 && centres.every((u) => Math.hypot(P[u * 2] - P[v * 2], P[u * 2 + 1] - P[v * 2 + 1]) > 9)) centres.push(v);
    const keep = new Set(centres);
    for (const c of centres) { const ring = new Set(nb(c)); for (const n of [...ring]) for (const m of nb(n)) ring.add(m); ring.delete(c); for (const u of ring) if (!keep.has(u) && land(u) && occ.floors(u) === 0) occ.addHouse(u); }
  } else {
    for (let v = 0, n = 0; v < grid.vertexCount && n < 12; v++) {
      const arms = nb(v);
      if (!land(v) || arms.length < 4 || arms.some((a) => !land(a))) continue;
      for (const u of [v, ...arms]) occ.addHouse(u);
      n++; v += 12;
    }
  }
  town.rebuildAll();
  return { x: P[focus * 2], z: -P[focus * 2 + 1] };
}, { kind, seed, focus });

for (const [name, kind, seed, focus] of [['mansard', 'courtyards', 2, 1087], ['hub', 'hubs', 1, 158]]) {
  const c = await scene(kind, seed, focus);
  await wait(1500);
  for (const [dist, label] of [[5, 'near'], [11, 'far']]) {
    await view([c.x + dist * 0.5, dist * 0.6 + 0.4, c.z + dist * 0.85], [c.x, 0.8, c.z]);
    await wait(700);
    await page.screenshot({ path: `docs/qa/v3-roofgap-${name}-${label}-${tag}.png` });
  }
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

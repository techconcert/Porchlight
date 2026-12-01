// Rollout screenshot set (docs/specs/art-rollout.md): old versus STYLE_V2 in the real game.
// Run: node e2e/rollout-shots.mjs <old|v2> [prefix] [only]   ->  docs/screenshots/<prefix>-<old|v2>-<scene>.png (default prefix ro-s1)
import { launch, villageTown, riverTown } from './fixtures.mjs';

const mode = process.argv[2] ?? 'v2', prefix = process.argv[3] ?? 'ro-s1', only = process.argv[4] ?? '';
const f = await launch({ v2: mode === 'v2' });
const { page, wait, S, view, at, stats } = f;
const OUT = 'docs/screenshots/';
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const shot = async (name, pos, target, hour = 11) => {
  if (only && !name.includes(only)) return;
  await at(hour); await view(pos, target); await wait(900);
  await page.evaluate(() => window.porchlight.town.flush?.()); // S6: settle the distance tiers
  await page.screenshot({ path: OUT + `${prefix}-${mode}-${name}.png` });
  console.log(name, await stats());
};

await villageTown(page);
await wait(1500);
// Default camera: whatever the game opens with.
const def = await page.evaluate(() => { const { view } = window.porchlight; return { p: view.camera.position.toArray(), t: view.controls.target.toArray() }; });
await shot('default', def.p, def.t, 10);
await shot('default-dusk', def.p, def.t, 18);
await shot('default-night', def.p, def.t, 22.5);
if (process.argv[5] === 'phases') for (const h of [5.5, 7, 9, 12, 16.5, 17.8, 18.8, 19.6, 20.6, 23]) await shot(`phase-${h}`, def.p, def.t, h);
// Street camera: down the main road from the east side of the crossroads.
// Street camera: on the main road east of the crossroads, looking west along it, at walking-person eye height.
const st = await page.evaluate((S) => {
  const { grid } = window.porchlight, P = grid.positions, road = window.__road;
  const pick = (x, y) => road.reduce((best, v) => (Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y) < Math.hypot(P[best * 2] - x, P[best * 2 + 1] - y) ? v : best), road[0]);
  const a = pick(6 * S, 0), b = pick(P[a * 2] - 3 * S, P[a * 2 + 1]);
  const dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1], l = Math.hypot(dx, dy);
  return { x: P[a * 2], z: -P[a * 2 + 1], dx: dx / l, dz: -dy / l };
}, S);
const sp = [st.x - st.dx * 0.5, 0.42, st.z - st.dz * 0.5], stT = [st.x + st.dx * 3.5, 0.2, st.z + st.dz * 3.5];
await shot('street', sp, stT, 11);
await shot('street-dusk', sp, stT, 17.8);
await shot('street-night', sp, stT, 22.5);
await shot('mid', [5 * S, 2.6, 6 * S], [0, 0.3, 0], 16.5);
// Roofs close: a pitched roof of a two-floor house near the centre, seen from the front at golden hour.
const rf = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions; let best = -1, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) >= 2 && !occ.hasRoad(v)) { const d = Math.hypot(P[v * 2] + 2, P[v * 2 + 1] - 1); if (d < bd) { bd = d; best = v; } }
  return { x: P[best * 2], z: -P[best * 2 + 1], y: occ.floors(best) * window.porchlight.config.FLOOR_HEIGHT };
});
await shot('roofs-close', [rf.x + 1.0, rf.y + 1.5, rf.z + 1.7], [rf.x, rf.y + 0.2, rf.z], 16.5);

// Facade close: a two-floor house beside the main road, seen from the road at eye height (windows, door, plinth, posts).
const fc = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = grid.positions; let best = null, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) >= 2 && !occ.hasRoad(v)) {
    const r = town.vertexNeighbors[v].find((n) => occ.hasRoad(n)); if (r === undefined) continue;
    const d = Math.hypot(P[v * 2] - 3, P[v * 2 + 1] - 1); if (d < bd) { bd = d; best = [v, r]; }
  }
  const [v, r] = best, dx = P[r * 2] - P[v * 2], dy = P[r * 2 + 1] - P[v * 2 + 1], l = Math.hypot(dx, dy);
  return { x: P[v * 2], z: -P[v * 2 + 1], dx: dx / l, dz: -dy / l };
});
await shot('facade-close', [fc.x + fc.dx * 4.2, 1.0, fc.z + fc.dz * 4.2], [fc.x, 0.55, fc.z], 16.5);
await shot('facade-night', [fc.x + fc.dx * 4.2, 1.0, fc.z + fc.dz * 4.2], [fc.x, 0.55, fc.z], 22.5);

// Shop close: a ground-floor shop beside a road, from the road at eye height (shopfront, awning, sign, lanterns).
const sc = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = grid.positions; let best = null, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) >= 1 && !occ.hasRoad(v) && occ.isShopCell(v, 0)) {
    const r = town.vertexNeighbors[v].find((n) => occ.hasRoad(n)); if (r === undefined) continue;
    const d = Math.hypot(P[v * 2] - 3, P[v * 2 + 1] - 1); if (d < bd) { bd = d; best = [v, r]; }
  }
  if (!best) return null;
  const [v, r] = best, dx = P[r * 2] - P[v * 2], dy = P[r * 2 + 1] - P[v * 2 + 1], l = Math.hypot(dx, dy);
  return { x: P[v * 2], z: -P[v * 2 + 1], dx: dx / l, dz: -dy / l };
});
if (sc) { const cp = [sc.x + sc.dx * 2.3 - sc.dz * 0.7, 0.7, sc.z + sc.dz * 2.3 + sc.dx * 0.7]; await shot('shop-close', cp, [sc.x, 0.3, sc.z], 16.5); await shot('shop-night', cp, [sc.x, 0.3, sc.z], 22.5); }

if (!only || only.includes('river')) {
  await riverTown(page);
  await wait(1500);
  await page.evaluate(() => window.porchlight.peds.reset(12));
  await shot('river-overview', [20 * S, 14 * S, 18 * S], [0, 0, 0], 12);
  // Bridge close-ups: the bridge vertex nearest the main street, seen from the water side (along the river) and low; plus a dead-end bridge stub.
  const br = await page.evaluate((S) => {
    const { grid, occ, town } = window.porchlight, P = grid.positions; let tb = -1, td = 1e9;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.isBridge(v)) { const d = Math.hypot(P[v * 2] + 1.5 * S, P[v * 2 + 1]); if (d < td) { td = d; tb = v; } }
    const rn = town.vertexNeighbors[tb].filter((n) => occ.hasRoad(n));
    let dx = 0, dy = 0; for (const n of rn) { dx += Math.abs(P[n * 2] - P[tb * 2]) > 0 ? (P[n * 2] - P[tb * 2]) * Math.sign((P[rn[0] * 2] - P[tb * 2]) * (P[n * 2] - P[tb * 2]) + (P[rn[0] * 2 + 1] - P[tb * 2 + 1]) * (P[n * 2 + 1] - P[tb * 2 + 1])) : 0; dy += (P[n * 2 + 1] - P[tb * 2 + 1]) * Math.sign((P[rn[0] * 2] - P[tb * 2]) * (P[n * 2] - P[tb * 2]) + (P[rn[0] * 2 + 1] - P[tb * 2 + 1]) * (P[n * 2 + 1] - P[tb * 2 + 1])); }
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    // Dead-end stub: a river vertex beside the bank with a land neighbour that is free of buildings.
    let stub = null;
    for (let v = 0; v < grid.vertexCount && !stub; v++) if (occ.ground(v) === 3 && !grid.boundary[v]) {
      const land = town.vertexNeighbors[v].filter((n) => occ.ground(n) === 0 && occ.floors(n) === 0 && !grid.boundary[n]);
      if (land.length && town.vertexNeighbors[v].every((n) => !occ.hasRoad(n)) && Math.hypot(P[v * 2] + 11, P[v * 2 + 1] - 3) < 20 * S / 2) stub = [v, land[0]];
    }
    if (stub) { occ.addRoad(stub[1]); occ.addRoad(stub[0]); town.rebuildAll(); }
    return { x: P[tb * 2], z: -P[tb * 2 + 1], nx: -dy, nz: -dx * 1, stub: stub && { x: P[stub[0] * 2], z: -P[stub[0] * 2 + 1], lx: P[stub[1] * 2] - P[stub[0] * 2], lz: -(P[stub[1] * 2 + 1] - P[stub[0] * 2 + 1]) } };
  }, S);
  await wait(1200);
  const side = (k, h) => [br.x + br.nx * k, h, br.z + br.nz * k];
  await shot('river-bridge', side(3.0, 0.42), [br.x, 0, br.z], 15);
  await shot('river-bridge-low', side(2.0, 0.1), [br.x, 0, br.z], 15);
  await shot('river-bridge-far', side(-3.4, 0.9), [br.x, 0, br.z], 15);
  if (br.stub) {
    const st = br.stub, l = Math.hypot(st.lx, st.lz);
    await shot('river-deadend', [st.x - (st.lx / l) * 2.4 + (st.lz / l) * 1.2, 0.45, st.z - (st.lz / l) * 2.4 - (st.lx / l) * 1.2], [st.x, 0, st.z], 15);
  }
  await shot('river-bank', [br.x + 3.4, 0.7, br.z + 4.4], [br.x + 0.4, -0.05, br.z + 1.3], 15);
  await shot('river-night', side(3.0, 0.42), [br.x, 0, br.z], 22.5);
}
console.log('errors', f.errors);
await f.close();
process.exit(0);

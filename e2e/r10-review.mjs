// R10 design review shot set: a systematic tour of one world (generated island): overview, mid, street, close-ups of buildings, junction, river, bridge, mouth, pier, shore, trees, vehicles, residents, props, open sea.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r10-review.mjs <hearthmoor|frostfjord> [port=5191] [seed=7]  -> /mnt/project-files/r10/review/<prefix>-*.png
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.argv[2] ?? 'hearthmoor', port = Number(process.argv[3] ?? 5191), seed = Number(process.argv[4] ?? 7);
const PFX = world === 'hearthmoor' ? 'hm' : 'ff', OUT = process.env.OUT ?? '/mnt/project-files/r10/review/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port, dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
const { page, errors, wait, view, at } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const shot = async (name) => { if (ONLY && !ONLY.includes(name)) return; await page.evaluate(() => window.porchlight.town.flush()); await wait(700); await page.screenshot({ path: `${OUT}${PFX}-${name}.png` }); console.log('shot', name); if (process.env.STOP === name) { await f.close(); process.exit(0); } };
const season = async (id) => { await page.evaluate((id) => { window.porchlight.sky.picks.season = id; }, id); await wait(1500); await page.evaluate(async (id) => { const m = await import('/src/render/season.ts'); for (let i = 0; i < 6; i++) m.updateSeason(id, 20); }, id); await wait(1000); };
await page.evaluate((s) => window.porchlight.generate(s), seed);
await wait(2000);
if (world === 'frostfjord') await season('winter'); // the frozen clock never eases the snow in, so pump it to full (otherwise the thaw mask shows as holes)
// scan the island for features
const F = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions, nb = new Map();
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; (nb.get(a) ?? nb.set(a, new Set()).get(a)).add(b); (nb.get(b) ?? nb.set(b, new Set()).get(b)).add(a); }
  const pos = (v) => ({ v, x: P[v * 2], z: -P[v * 2 + 1], y: occ.groundY(v), f: occ.floors(v) });
  const out = { houses: [], roads: [], rivers: [], bridges: [], piers: [], junctions: [], shops: [], coast: [], all: [] };
  let cx = 0, cz = 0, n = 0;
  for (let v = 0; v < grid.vertexCount; v++) {
    const p = pos(v), fl = occ.floors(v);
    if (fl > 0) { out.houses.push(p); cx += p.x; cz += p.z; n++; for (let l = 0; l < fl; l++) if (occ.isShopCell(v, l)) { out.shops.push(p); break; } }
    if (occ.hasRoad(v) && !occ.hasRiver(v)) { out.roads.push(p); const rn = [...nb.get(v)].filter((u) => occ.hasRoad(u)).length; if (rn >= 3) out.junctions.push(p); }
    if (occ.hasRiver(v) && !occ.hasRoad(v)) out.rivers.push(p);
    if (occ.isBridge(v)) out.bridges.push(p);
    if (occ.hasPier(v)) out.piers.push(p);
  }
  out.cx = cx / n; out.cz = cz / n;
  // road neighbour direction for each house
  for (const h of out.houses) { const r = [...nb.get(h.v)].find((u) => occ.hasRoad(u) && !occ.hasRiver(u)); if (r !== undefined) { const dx = P[r * 2] - P[h.v * 2], dz = -(P[r * 2 + 1] - P[h.v * 2 + 1]), l = Math.hypot(dx, dz) || 1; h.dx = dx / l; h.dz = dz / l; } }
  // a beach/coast vertex: land vertex next to a non-land vertex
  for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && grid.terrain[v] === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && occ.floors(v) === 0 && [...nb.get(v)].some((u) => grid.terrain[u] !== 0)) out.coast.push(pos(v));
  return out;
});
console.log({ houses: F.houses.length, roads: F.roads.length, rivers: F.rivers.length, bridges: F.bridges.length, piers: F.piers.length, junctions: F.junctions.length, shops: F.shops.length, coast: F.coast.length, centre: [F.cx, F.cz] });
const nearC = (a, b) => Math.hypot(a.x - F.cx, a.z - F.cz) - Math.hypot(b.x - F.cx, b.z - F.cz);
const farC = (a, b) => -nearC(a, b);
// camera helpers: (p, d horizontal distance, h height above ground, azimuth radians, look height)
const cam = (p, d, h, az = 0.7, lh = 0.3) => view([p.x + Math.sin(az) * d, p.y + h, p.z + Math.cos(az) * d], [p.x, p.y + lh, p.z]);
const towards = (p, d, h, lh = 0.5) => p.dx === undefined ? cam(p, d, h, 0.7, lh) : view([p.x + p.dx * d, p.y + h, p.z + p.dz * d], [p.x, p.y + lh, p.z]);
// open sea (the orbit controls clamp the target to the island reach, so patch that out for these shots)
async function seaShots() {
  await page.evaluate(() => { const t = window.porchlight.view.controls.target; t.multiplyScalar = () => t; window.porchlight.view.camera.far = 3000; window.porchlight.view.camera.updateProjectionMatrix(); });
const sea = await page.evaluate(() => { const p = window.porchlight.openSea.plan; return p ? { islets: p.islets.map((i) => ({ x: i.x, z: i.z, r: i.r, rock: i.rock, cottages: i.cottages })), lamp: p.lamp, nb: p.boats.length } : null; });
console.log('sea', JSON.stringify(sea));
if (sea?.lamp) { const l = sea.lamp; await view([l.x + 5, l.y + 1.5, l.z + 7], [l.x, l.y - 1, l.z]); await settle(); await shot('sea-lighthouse'); await at(22.5); await view([l.x + 6, l.y + 1, l.z + 8], [l.x, l.y - 0.5, l.z]); await settle(); await shot('sea-lighthouse-night'); await at(12); }
const vil = sea?.islets.find((i) => i.cottages > 0 && !i.rock);
const isl = vil ?? sea?.islets[1];
if (isl) { await view([isl.x + isl.r * 1.1, 2.4, isl.z + isl.r * 1.3], [isl.x, 0.4, isl.z]); await settle(); await shot('sea-islet'); }
if (sea?.nb) { const b = await page.evaluate(() => { const t = performance.now() / 1000; const out = []; for (let i = 0; i < window.porchlight.openSea.plan.boats.length; i++) out.push({ ...window.porchlight.openSea.boatPose(i, t), i }); return out; }); const bt = b[0]; await view([bt.x + 1.6, 0.9, bt.z + 1.6], [bt.x, 0.15, bt.z]); await settle(); await shot('sea-boat'); const b2 = await page.evaluate(() => { const t = performance.now() / 1000; return window.porchlight.openSea.boatPose(1, t); }); await view([b2.x + 1.6, 0.9, b2.z + 1.6], [b2.x, 0.15, b2.z]); await settle(); await shot('sea-boat2'); }
await view([0, 14, 70], [0, 0, 20]); await settle(); await shot('sea-wide');
}
const ISL = [0, 60, 52], ISLT = [0, 0, 0];
const settle = async () => wait(1200);

if (process.env.SEA_ONLY) { await seaShots(); await f.close(); process.exit(0); }
// --- overview and mid by day, dusk, night
for (const [hr, tag] of [[12, 'day'], [17.2, 'dusk'], [23, 'night']]) {
  await at(hr); await view(ISL, ISLT); await settle(); await shot(`island-${tag}`);
  await cam({ x: F.cx, y: 0, z: F.cz }, 9, 8, 0.8, 0); await settle(); await shot(`mid-${tag}`);
}
await at(12);
// street level in the middle of the village, day and night
const mid = F.roads.sort(nearC)[0] ?? F.houses.sort(nearC)[0];
await cam(mid, 2.8, 0.6, 0.9, 0.35); await settle(); await shot('street-day');
await at(22); await cam(mid, 2.8, 0.6, 0.9, 0.35); await settle(); await shot('street-night');
await at(12);
// buildings
const sorted = F.houses.filter((h) => h.dx !== undefined).sort(nearC);
const one = sorted.find((h) => h.f === 1), two = sorted.find((h) => h.f === 2), three = F.houses.filter((h) => h.f >= 3).sort(nearC)[0];
if (one) { await towards(one, 2.6, 1.0); await settle(); await shot('house1-front'); await cam(one, 2.4, 0.9, 2.6); await settle(); await shot('house1-back'); await cam(one, 2.0, 2.4, 0.4, 0.4); await settle(); await shot('house1-roof'); }
if (two) { await towards(two, 3.2, 1.3, 0.8); await settle(); await shot('house2-front'); }
if (three) { await towards(three, 3.6, 1.6, 1.0); await settle(); await shot('house3-front'); await cam(three, 5, 3.5, 2.2, 1.0); await settle(); await shot('house3-corner'); }
// cluster of 4+ tall cells: build one if the generator made none
const keep = await page.evaluate(() => {
  const { grid, occ, town, config } = window.porchlight, P = grid.positions;
  let best = null;
  for (let q = 0; q < grid.quadCount; q++) { const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]); if (vs.every((v) => occ.floors(v) >= 3)) { best = vs; break; } }
  if (!best) {
    const cands = [];
    for (let q = 0; q < grid.quadCount; q++) { const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]); if (vs.some((v) => grid.boundary[v] || grid.terrain[v] !== 0 || occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasRiver(v)) || vs.some((v) => occ.groundY(v) !== occ.groundY(vs[0]))) continue; cands.push([vs, Math.hypot(vs.reduce((a, v) => a + P[v * 2], 0) / 4, vs.reduce((a, v) => a + P[v * 2 + 1], 0) / 4)]); }
    cands.sort((a, b) => a[1] - b[1]);
    for (const [vs] of cands) { for (let l = 0; l < 3; l++) for (const v of vs) occ.addHouse(v, false); if (vs.every((v) => occ.floors(v) === 3)) { best = vs; town.rebuildAll(); break; } for (const v of vs) while (occ.removeTop(v)); }
  }
  if (!best) return null;
  const x = best.reduce((a, v) => a + P[v * 2], 0) / 4, z = -best.reduce((a, v) => a + P[v * 2 + 1], 0) / 4;
  return { x, z, y: occ.groundY(best[0]), built: true };
});
if (keep) { await wait(2500); await cam(keep, 6, 4.2, 0.7, 1.0); await settle(); await shot('cluster-near'); await cam(keep, 12, 8, 2.2, 0.8); await settle(); await shot('cluster-mid'); await cam(keep, 3.4, 1.4, 0.4, 1.4); await settle(); await shot('cluster-street'); await at(18.3); await cam(keep, 7, 4.5, 0.7, 1.0); await settle(); await shot('cluster-dusk'); await at(12); }
const shop = F.shops.filter((h) => h.dx !== undefined).sort(nearC)[0] ?? F.shops[0];
if (shop) { await towards(shop, 2.4, 0.9, 0.5); await settle(); await shot('shop'); }
const jn = F.junctions.sort(nearC)[0] ?? F.roads[0];
if (jn) { await cam(jn, 3.6, 2.2, 0.8, 0); await settle(); await shot('junction'); await cam(jn, 1.6, 0.5, 2.2, 0.1); await settle(); await shot('junction-low'); }
// water
const riv = F.rivers.sort(nearC)[0];
if (riv) { await cam(riv, 3.5, 2.0, 0.8, 0); await settle(); await shot('river'); }
const br = F.bridges.sort(nearC)[0];
if (br) { await cam(br, 3.0, 1.2, 0.8, 0.1); await settle(); await shot('bridge'); }
const mouthV = F.rivers.filter((r) => F.coast.some((c) => Math.hypot(c.x - r.x, c.z - r.z) < 3)).sort(farC)[0] ?? F.rivers.sort(farC)[0];
if (mouthV) { await cam(mouthV, 5, 3.5, 0.8, 0); await settle(); await shot('river-mouth'); }
const pier = F.piers.sort(farC)[0];
if (pier) { await cam(pier, 3.4, 1.8, 0.8, 0); await settle(); await shot('pier'); await at(22.5); await cam(pier, 3.4, 1.8, 0.8, 0); await settle(); await shot('pier-night'); await at(12); }
const shore = F.coast.sort(farC)[Math.floor(F.coast.length / 3)] ?? F.coast[0];
if (shore) { await cam(shore, 3.5, 1.4, 0.5, 0); await settle(); await shot('shore'); await cam(shore, 8, 6, 0.5, -0.2); await settle(); await shot('shallow-sea'); }
if (world === 'frostfjord' && shore) {
  // frozen shallows and huts (winter), thawing (Thaw), open (Midnight sun), aurora at night
  await at(12); await cam(shore, 10, 7, 0.5, -0.2); await settle(); await shot('ice-shallows');
  await cam(shore, 3.2, 1.2, 0.5, 0); await settle(); await shot('ice-close');
  await view([shore.x * 0.4, 14, shore.z * 0.4 + 22], [shore.x * 1.3, 0, shore.z * 1.3]); await settle(); await shot('ice-wide');
  await season('spring'); await cam(shore, 10, 7, 0.5, -0.2); await settle(); await shot('ice-thaw');
  await season('summer'); await cam(shore, 10, 7, 0.5, -0.2); await settle(); await shot('ice-summer');
  await season('winter'); await at(23);
  await view([0, 2.5, 30], [0, 14, -60]); await settle(); await shot('aurora-night');
  await view([0, 6, 45], [0, 10, -40]); await settle(); await shot('aurora-island');
  await at(12);
}
// trees: clusters away from houses
const tr = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v] || grid.terrain[v] !== 0 || occ.floors(v) > 0) continue; } return null; });
const far = F.coast.sort(nearC)[Math.floor(F.coast.length / 2)] ?? shore;
if (far) { await cam(far, 5, 2.4, 1.8, 0.6); await settle(); await shot('trees'); }
// life: vehicles and residents
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 9; clock.speed = 40; });
let car = null, ped = null;
for (let i = 0; i < 80 && !(car && ped); i++) { await wait(500); const s = await page.evaluate(() => { const { traffic, peds } = window.porchlight; const c = [...traffic.cars.values()].find((c) => c.state === 'drive' && c.sc > 0.9); const a = peds.actors().find((a) => a.act !== 'work-walk' && a.act !== 'home-walk'); return { car: c ? { x: c.x, z: -c.y, kind: c.kind } : null, ped: a ? { x: a.x, z: -a.y, act: a.act } : null }; }); car = s.car ?? car; ped = s.ped ?? ped; if (car && ped) break; }
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
const cp = await page.evaluate(() => { const { traffic, peds } = window.porchlight; const c = [...traffic.cars.values()].find((c) => c.state === 'drive' && c.sc > 0.9); const a = peds.actors()[0]; return { car: c ? { x: c.x, z: -c.y } : null, ped: a ? { x: a.x, z: -a.y, act: a.act } : null }; });
console.log('life', cp);
if (cp.car) { await view([cp.car.x + 0.7, 0.45, cp.car.z + 0.7], [cp.car.x, 0.1, cp.car.z]); await settle(); await shot('vehicle-close'); await view([cp.car.x + 1.8, 1.0, cp.car.z + 1.8], [cp.car.x, 0.1, cp.car.z]); await settle(); await shot('vehicle-mid'); }
if (cp.ped) { await view([cp.ped.x + 0.55, 0.35, cp.ped.z + 0.55], [cp.ped.x, 0.14, cp.ped.z]); await settle(); await shot('resident-close'); await view([cp.ped.x + 1.8, 0.9, cp.ped.z + 1.8], [cp.ped.x, 0.15, cp.ped.z]); await settle(); await shot('resident-mid'); }
// props: dusk beside a road with houses (torches, fences, wells, decor)
const pr = sorted.filter((h) => h.f === 1)[3] ?? sorted[3] ?? one;
if (pr) { await at(17.8); await towards(pr, 2.0, 0.7, 0.35); await settle(); await shot('props-dusk'); await at(12); await cam(pr, 1.8, 0.6, 2.4, 0.3); await settle(); await shot('props-day'); }
const pr2 = F.roads.sort(nearC)[5] ?? mid;
await cam(pr2, 2.2, 0.7, 2.0, 0.3); await settle(); await shot('props-lane');
await seaShots();
if (world === 'frostfjord') {
  await season('summer');
  await view(ISL, ISLT); await settle(); await shot('island-midnightsun');
  await cam({ x: F.cx, y: 0, z: F.cz }, 9, 8, 0.8, 0); await settle(); await shot('mid-midnightsun');
  if (one) { await towards(one, 2.6, 1.0); await settle(); await shot('house1-midnightsun'); }
  if (keep) { await cam(keep, 6, 4.2, 0.7, 1.0); await settle(); await shot('cluster-midnightsun'); }
  await at(1); await cam({ x: F.cx, y: 0, z: F.cz }, 9, 7, 0.8, 0); await settle(); await shot('mid-midnightsun-1am');
  await season('winter'); await at(12);
  await cam({ x: F.cx, y: 0, z: F.cz }, 9, 8, 0.8, 0); await settle(); await shot('mid-winter');
  if (one) { await towards(one, 2.6, 1.0); await settle(); await shot('house1-winter'); await cam(one, 2.0, 2.4, 0.4, 0.4); await settle(); await shot('house1-roof-winter'); }
  await at(22.5); await cam({ x: F.cx, y: 0, z: F.cz }, 5, 3, 0.8, 0.2); await settle(); await shot('night-firelight');
}
console.log('errors', errors.slice(0, 5));
await f.close();

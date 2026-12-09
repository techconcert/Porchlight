// Release 10 Hearthmoor phase 2 (#150): building close-ups. A village fixture (street, mid, island views by day and dusk), a castle keep (four 3-storey cells of one quad) and a stone tower (one 5-storey vertex).
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r10-hm-buildings.mjs [world=hearthmoor] [prefix=p2]  -> /mnt/project-files/r10/<world>/<prefix>-*.png
import { mkdirSync } from 'node:fs';
import { launch, villageTown } from './fixtures.mjs';
const world = process.argv[2] ?? 'hearthmoor', prefix = process.argv[3] ?? 'p2';
const OUT = process.env.OUT ?? `/mnt/project-files/r10/${world}/`;
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: Number(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
const { page, errors, wait, view, at, S } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(50000)); });
const shot = async (name) => { await page.screenshot({ path: `${OUT}${prefix}-${name}.png` }); console.log('shot', name); };
await villageTown(page);
await wait(1500);
// a free quad (all four corners empty, no road next to it) nearest to a target, built up to `floors` storeys; returns its centre and the vertices
const cluster = (tx, tz, floors, taken = []) => page.evaluate(([tx, tz, floors, taken, S]) => {
  const { grid, occ, town } = window.porchlight, P = grid.positions;
  const cands = [];
  for (let q = 0; q < grid.quadCount; q++) {
    const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]);
    if (vs.some((v) => grid.boundary[v] || grid.terrain[v] !== 0 || occ.floors(v) > 0 || occ.hasRoad(v) || taken.includes(v)) || vs.some((v) => occ.groundY(v) !== occ.groundY(vs[0]))) continue;
    const cx = vs.reduce((a, v) => a + P[v * 2], 0) / 4, cy = vs.reduce((a, v) => a + P[v * 2 + 1], 0) / 4;
    cands.push({ vs, cx, cz: -cy, d: Math.hypot(cx - tx * S, -cy - tz * S) });
  }
  cands.sort((a, b) => a.d - b.d);
  for (const c of cands) {
    for (let l = 0; l < floors; l++) for (const v of c.vs) occ.addHouse(v, false);
    if (c.vs.every((v) => occ.floors(v) === floors)) { town.rebuildAll(); return c; }
    for (const v of c.vs) while (occ.removeTop(v)); // (the terrain rules refused a storey: try the next quad)
  }
  throw new Error('no free quad');
}, [tx, tz, floors, taken, S]);
const keep = await cluster(-5, 4.5, 3);
const tower = await cluster(5, 3.5, 5, keep.vs).then(async (c) => { await page.evaluate((vs) => { const { occ, town } = window.porchlight; for (const v of vs.slice(1)) while (occ.removeTop(v)); town.rebuildAll(); }, c.vs); return { ...c, vs: [c.vs[0]] }; });
await wait(2500);
const pos = (v) => page.evaluate((v) => { const { grid, occ } = window.porchlight; return [grid.positions[v * 2], occ.groundY(v), -grid.positions[v * 2 + 1]]; }, v);
const kp = await pos(keep.vs[0]), tp = await pos(tower.vs[0]);
for (const [hour, tag] of [[12, 'day'], [18.6, 'dusk']]) {
  await at(hour);
  await view([0, 60, 52], [0, 0, 0]); await wait(1500); await shot(`island-${tag}`);
  await view([-1, 22, 18], [-1, 0, 2]); await wait(1500); await shot(`mid-${tag}`);
  for (const [name, p, d, h] of [['keep', kp, 5.5, 4.2], ['tower', tp, 4.2, 3.2]]) {
    await view([p[0] + d, p[1] + h, p[2] + d * 1.2], [p[0], p[1] + 0.9, p[2]]); await wait(1300); await shot(`${name}-near-${tag}`);
  }
}
await at(12);
for (const [name, p, d, h] of [['keep', kp, 11, 7], ['tower', tp, 9, 6]]) { await view([p[0] + d, p[1] + h, p[2] + d], [p[0], p[1] + 0.8, p[2]]); await wait(1300); await shot(`${name}-mid`); }
// street level: two-storey houses next to a road, seen from the road, plus a wide mid shot and a roof study
const houses = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions, out = [];
  const nb = (v) => { const r = []; for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { r.push(grid.quads[q * 4 + (k + 1) % 4], grid.quads[q * 4 + (k + 3) % 4]); } return [...new Set(r)]; };
  for (let v = 0; v < grid.vertexCount; v++) {
    if (grid.boundary[v] || occ.floors(v) < 2 || occ.floors(v) > 3) continue;
    const r = nb(v).find((n) => occ.hasRoad(n));
    if (r === undefined) continue;
    const x = P[v * 2], z = -P[v * 2 + 1], rx = P[r * 2], rz = -P[r * 2 + 1], l = Math.hypot(rx - x, rz - z) || 1;
    out.push({ x, z, y: occ.groundY(v), dx: (rx - x) / l, dz: (rz - z) / l, d: Math.hypot(x, z), f: occ.floors(v) });
  }
  return out.sort((a, b) => a.d - b.d);
});
console.log('street houses', houses.length);
let n = 0;
for (const h of houses.filter((_, i) => i % 4 === 1).slice(0, 4)) { n++; await view([h.x + h.dx * 3.1, h.y + 1.0, h.z + h.dz * 3.1], [h.x, h.y + 0.9, h.z]); await wait(1300); await shot(`street-${n}`); }
const h0 = houses[2]; await view([h0.x + h0.dx * 7 + 2, h0.y + 4, h0.z + h0.dz * 7 + 2], [h0.x, h0.y + 0.8, h0.z]); await wait(1300); await shot('street-mid');
await view([h0.x + h0.dx * 2.2, h0.y + 2.6, h0.z + h0.dz * 2.2], [h0.x, h0.y + 1.7, h0.z]); await wait(1300); await shot('roof-close');
await view([kp[0] + 3.2, kp[1] + 1.8, kp[2] + 3.4], [kp[0], kp[1] + 1.4, kp[2]]); await wait(1300); await shot('keep-street');
console.log('errors', errors.slice(0, 5));
await f.close();

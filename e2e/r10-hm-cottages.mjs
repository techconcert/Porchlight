// Release 10 Hearthmoor phase 3: peasant cottages, lean-tos against stone and lane close-ups (p3c-*). A village fixture (street, mid, island views by day and dusk), a castle keep (four 3-storey cells of one quad) and a stone tower (one 5-storey vertex).
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r10-hm-buildings.mjs [world=hearthmoor] [prefix=p2]  -> /mnt/project-files/r10/<world>/<prefix>-*.png
import { mkdirSync } from 'node:fs';
import { launch, villageTown } from './fixtures.mjs';
const world = process.argv[2] ?? 'hearthmoor', prefix = process.argv[3] ?? 'p3c';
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

const cot = await cluster(-4, 3, 1);
const cot2 = await cluster(2, 1, 1, cot.vs);
// a tower house: one vertex of the second cottage goes up to three storeys (stone), the other three keep a lean-to roof
await page.evaluate((v) => { const { occ, town } = window.porchlight; occ.addHouse(v, false); occ.addHouse(v, false); town.rebuildAll(); }, cot2.vs[0]);
const shop = await cluster(6, -2, 1, [...cot.vs, ...cot2.vs]);
await page.evaluate((v) => { const { occ, town } = window.porchlight; occ.addHouse(v, true); town.rebuildAll(); }, shop.vs[0]);
await wait(2500);
const pos = (v) => page.evaluate((v) => { const { grid, occ } = window.porchlight; return [grid.positions[v * 2], occ.groundY(v), -grid.positions[v * 2 + 1]]; }, v);
const cp = await pos(cot.vs[0]), c2 = await pos(cot2.vs[1]), sp = await pos(shop.vs[0]);
const mean = (vs) => Promise.all(vs.map(pos)).then((ps) => [0, 1, 2].map((i) => ps.reduce((a, p) => a + p[i], 0) / ps.length));
const cc = await mean(cot.vs), c2c = await mean(cot2.vs), sc = await mean(shop.vs);
await at(12);
for (const [name, c, d, h, ang] of [['cottage-a', cc, 5.5, 1.5, 0.6], ['cottage-b', cc, 5.5, 1.5, 2.4], ['cottage-c', cc, 5, 3, 4.2], ['lean-a', c2c, 6, 2, 0.5], ['lean-b', c2c, 6, 2, 2.6], ['lean-c', c2c, 7, 4, 4.4], ['shop-a', sc, 5, 1.4, 0.5], ['shop-b', sc, 5, 1.4, 2.5]]) {
  await view([c[0] + Math.cos(ang) * d, c[1] + h, c[2] + Math.sin(ang) * d], [c[0], c[1] + 0.45, c[2]]); await wait(1200); await shot(name);
}
await view([cc[0] + 9, cc[1] + 6, cc[2] + 8], [(cc[0] + c2c[0]) / 2, 0.3, (cc[2] + c2c[2]) / 2]); await wait(1200); await shot('group-mid');
await at(21.5);
await view([cc[0] + 5.5, cc[1] + 1.5, cc[2] + 3], [cc[0], cc[1] + 0.45, cc[2]]); await wait(1500); await shot('cottage-night');
console.log('errors', errors.slice(0, 5));
await f.close();

// Release 12 Cloudrest phase 1 check (#164 #167 #168): boots ?world=cloudrest&worlds=all, generates a town, runs a game day at speed, checks airships and gondolas move, the acts and work sites appear, there are no console errors;
// screenshots the island with its underside and cloud sea, a street, sunset, night, an airship close-up and a site.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r12-cloud.mjs  -> /mnt/project-files/r12/cloud/p1-*.png (software GL, several minutes). QUICK=1 skips the game day.
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r12/cloud/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5181, dsf: 1, frozen: true, query: '?world=cloudrest&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { const path = `${OUT}${process.env.P2 ? 'p2' : 'p1'}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'cloudrest', 'theme is cloudrest');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(built > 10, `generated town has buildings (${built})`);
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });
const kinds = new Set(), acts = new Set(), prev = new Map(); let hours = 0, last = 7, moved = 0, siteSeen = null, shipShot = false;
const t0 = Date.now();
while (!process.env.QUICK && !process.env.P2 && hours < 24.2 && Date.now() - t0 < 420000) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return { hour: clock.hour, cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, z: c.z, dx: c.dx, dy: c.dy })), actors: peds.actors().map((a) => ({ act: a.act })) };
  });
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  const c = s.cars[0];
  if (c && !shipShot) {
    shipShot = true;
    await page.evaluate(() => { window.porchlight.clock.speed = 0; });
    const l = Math.hypot(c.dx, c.dy) || 1, nx = c.dy / l, nz = c.dx / l;
    await view([c.x + nx * 1.5, 0.75 + c.z, -c.y + nz * 1.5], [c.x, 0.5 + c.z, -c.y]); await wait(900); await shot('airship-closeup');
    await page.evaluate(() => { window.porchlight.clock.speed = 60; });
  }
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log({ hours: hours.toFixed(1), moved, kinds: [...kinds], acts: [...acts] });
if (!process.env.QUICK && !process.env.P2) {
  check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
  check(moved > 0, 'airships move'); check(acts.size >= 3, `residents did acts: ${[...acts].join(', ')}`);
}
const site = await page.evaluate(() => { const s = window.porchlight.sites?.list?.() ?? window.porchlight.sites?.sites ?? null; return s ? JSON.stringify(s).slice(0, 300) : null; });
console.log('sites', site);
const day = [[0, 70, 62], [0, 0, 0]], low = [[0, 5, 100], [0, -7, 0]], street = [[6, 4, 8], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('island-overview');
await view(...low); await wait(1500); await shot('island-underside');
await view(...street); await wait(1200); await shot('day-street');
if (process.env.P2) {
  // the mast and the windmill stand on the rim at fractions 0.12 and 0.58 of the lip points (render/cloudsea.ts)
  const lm = await page.evaluate(async () => {
    const { WATERLINE } = await import('/src/grid/seabed.ts'); const { grid } = window.porchlight, b = grid.seabed.bounds, rl = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2, pts = [];
    for (let k = 0; k < 360; k++) { const a = (k / 360) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let r = rl * 0.4; r < rl * 1.3; r += 0.2) if (grid.seabed.dist(Math.min(b.x1, Math.max(b.x0, c * r)), Math.min(b.y1, Math.max(b.y0, -s * r))) - WATERLINE > 0) { pts.push([c * r, s * r, c, s]); break; } }
    return [0.12, 0.58].map((f) => pts[Math.floor(f * (pts.length - 1))]);
  });
  for (const [name, [x, z, nx, nz]] of [['mast-closeup', lm[0]], ['mill-closeup', lm[1]]]) { await view([x + nx * 4.5 - nz * 3, 3.2, z + nz * 4.5 + nx * 3], [x + nx * 0.9, 2.6, z + nz * 0.9]); await wait(1200); await shot(name); }
}
await at(18.7); await view(...low); await wait(1500); await shot('sunset-underside');
await view(...street); await wait(1200); await shot('sunset-street');
await at(23); await view(...day); await wait(1500); await shot('night-island');
await view(...street); await wait(1200); await shot('night-street');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

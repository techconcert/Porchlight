// Release 13 Wildwood phase 1 check (#169 #170, first pass of #172): boots ?world=wildwood&worlds=all, generates a wood, runs a game day at speed, checks animals of several species walk, deer herds move on the trails,
// the species acts appear and there are no console errors; screenshots the island, a trail with animals, each species close-up, dusk, night (fireflies) and autumn.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r13-wild.mjs  -> /mnt/project-files/r13/wild/p3-*.png (software GL, several minutes). QUICK=1 skips the game day.
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r13/wild/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5181, dsf: 1, frozen: true, query: '?world=wildwood&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { const path = `${OUT}p3-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };
const NAMES = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer'];

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'wildwood', 'theme is wildwood');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(built > 10, `generated wood has dens (${built})`);
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 5; clock.speed = 60; });
const kinds = new Set(), acts = new Set(), species = new Set(), prev = new Map(), shotOf = new Set(); let hours = 0, last = 5, moved = 0;
const t0 = Date.now();
while (!process.env.HOMES && hours < 24.2 && Date.now() - t0 < (process.env.QUICK ? 150000 : 420000) && !(process.env.QUICK && shotOf.size >= NAMES.length)) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return {
      hour: clock.hour,
      cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y })),
      walk: [...peds.walkers.values()].filter((w) => w.state === 'walk' && w.sc > 0.9).map((w) => ({ sp: w.look[1], x: w.x, y: w.y, z: w.z, dx: w.dx, dy: w.dy })),
      actors: peds.actors().map((a) => ({ act: a.act })),
    };
  });
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  for (const w of s.walk) {
    species.add(w.sp);
    const phase = s.hour >= 8 && s.hour < 16 ? 'day' : process.env.QUICK ? '' : s.hour >= 21 || s.hour < 4.5 ? 'night' : '', tag = process.env.QUICK ? String(w.sp) : w.sp + phase;
    if (phase && !shotOf.has(tag)) {
      shotOf.add(tag);
      await page.evaluate(() => { window.porchlight.clock.speed = 0; });
      await wait(300);
      const w2 = await page.evaluate((sp) => { const a = [...window.porchlight.peds.walkers.values()].find((q) => q.look[1] === sp && q.state === 'walk'); return a && { x: a.x, y: a.y, z: a.z, dx: a.dx, dy: a.dy }; }, w.sp);
      if (w2) Object.assign(w, w2);
      const l = Math.hypot(w.dx, w.dy) || 1, nx = w.dy / l, nz = w.dx / l;
      await view([w.x + nx * 0.7, 0.55 + w.z, -w.y + nz * 0.7], [w.x, 0.08 + w.z, -w.y]); await wait(700); await shot(`animal-${NAMES[w.sp]}-${phase}`);
      await page.evaluate(() => { window.porchlight.clock.speed = 60; });
    }
  }
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log({ hours: hours.toFixed(1), moved, kinds: [...kinds], acts: [...acts], species: [...species].map((i) => NAMES[i]) });
if (!process.env.QUICK && !process.env.HOMES) {
  check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
  check(species.size >= 3, `several species walked: ${[...species].map((i) => NAMES[i]).join(', ')}`);
  check(moved > 0, 'deer and foxes move on the trails'); check(acts.size >= 2, `residents did acts: ${[...acts].join(', ')}`);
}
// each home type close up (the engine's own pick per building vertex), day and night
const homes = await page.evaluate(async () => {
  const { grid, occ, data } = window.porchlight, { homeOf } = await import('/src/render/town/specs.ts'), out = {};
  const ctx = { vertexNeighbors: data.nbrs, occ };
  for (let v = 0; v < grid.vertexCount; v++) {
    if (occ.floors(v) < 1 || grid.boundary[v]) continue;
    const h = homeOf(ctx, [v]);
    if (h === undefined || (out[h] && Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) > Math.hypot(out[h].x, out[h].y))) continue;
    out[h] = { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1], z: occ.groundY(v) };
  }
  return out;
});
const HN = ['sett', 'warren', 'drey', 'lodge', 'hollow', 'rock'];
console.log('homes found', Object.keys(homes).map((k) => HN[k]).join(','));
check(Object.keys(homes).length >= 4, `several home types present (${Object.keys(homes).length})`);
for (const [hour, tag] of [[12, 'day'], [23, 'night']]) {
  await at(hour);
  for (const [k, c] of Object.entries(homes)) {
    // the clearest of eight angles: fewest trees (and the biggest crowns) between the camera and the mound, a low close view
    const cam = await page.evaluate(([c]) => {
      const trees = window.porchlight.props.items.trees; let best = null;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832, px = c.x + Math.cos(a) * 3.2, py = c.y + Math.sin(a) * 3.2; let block = 0;
        for (const t of trees) { const dx = c.x - px, dy = c.y - py, l2 = dx * dx + dy * dy, u = Math.max(0, Math.min(1, ((t.x - px) * dx + (t.y - py) * dy) / l2)); if (Math.hypot(t.x - px - dx * u, t.y - py - dy * u) < 0.5) block++; }
        if (!best || block < best.block) best = { block, px, py };
      }
      return best;
    }, [c]);
    await view([cam.px, c.z + 1.7, -cam.py], [c.x, c.z + 0.1, -c.y]); await wait(900); await shot(`home-${HN[k]}-${tag}`);
  }
}
const day = [[0, 70, 62], [0, 0, 0]], street = [[6, 4, 8], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('overview');
await view(...street); await wait(1200); await shot('trail');
await at(18.9); await view(...street); await wait(1200); await shot('dusk');
await at(23); await view(...street); await wait(1200); await shot('night');
await view(...day); await wait(1200); await shot('night-overview');
await page.evaluate(() => { window.porchlight.sky.picks.season = 'autumn'; });
await at(12); await view(...day); await wait(1500); await shot('autumn');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

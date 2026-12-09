// R10 phase 1 (#159 #162 #163): boots Frostfjord (?world=frostfjord&worlds=all), generates an island, runs the clock fast for a full game day and checks that sleds drive (both kinds) and the new acts happen,
// there are no console errors and the Bay stays the default; screenshots day, dusk and night plus close-ups of a sled team, a reindeer sledge and residents.
// Phase 2 (#160): `--p2` skips the game-day run and shoots the buildings only (street, mid and island views; Midnight sun and Deep winter) to p2-*.png.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r10-frostfjord.mjs [port] [--p2]  -> /mnt/project-files/r10/frostfjord/*.png (software GL, several minutes).
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r10/frostfjord/';
mkdirSync(OUT, { recursive: true });
const P3 = process.argv.includes('--p3'), P2 = process.argv.includes('--p2') || P3, PFX = P3 ? 'p3' : 'p2', port = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 5182), base = `http://localhost:${port}/`;
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=frostfjord&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { await page.evaluate(() => window.porchlight.town.flush()); await wait(700); const path = `${OUT}${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };
const themeId = () => page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id);

check((await themeId()) === 'frostfjord', 'theme is frostfjord');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return { houses: h, cars: window.porchlight.traffic.cars.size }; });
console.log('built', built);
check(built.houses > 10, 'generated island has buildings');
if (P2) {
  const season = async (id) => { await page.evaluate((id) => { window.porchlight.sky.picks.season = id; }, id); await wait(1500); await page.evaluate(async (id) => { const m = await import('/src/render/season.ts'); for (let i = 0; i < 6; i++) m.updateSeason(id, 20); }, id); await wait(1000); };
  const homes = await page.evaluate(() => {
    const { grid, occ } = window.porchlight, out = [];
    for (let v = 0; v < grid.vertexCount; v++) { const f = occ.floors(v); if (f > 0) out.push({ v, f, x: grid.positions[v * 2], z: -grid.positions[v * 2 + 1], g: occ.groundY(v) }); }
    return out;
  });
  const cx = homes.reduce((a, h) => a + h.x, 0) / homes.length, cz = homes.reduce((a, h) => a + h.z, 0) / homes.length;
  const cg = homes.reduce((a, h) => a + h.g, 0) / homes.length;
  const near = (h) => Math.hypot(h.x - cx, h.z - cz);
  const pick = (f) => homes.filter((h) => h.f === f).sort((a, b) => near(a) - near(b))[0] ?? homes[0];
  const picks = [['low', pick(1)], ['mid', pick(2)], ['tall', homes.filter((h) => h.f >= 3).sort((a, b) => b.f - a.f || near(a) - near(b))[0] ?? pick(2)]];
  console.log('picks', picks.map(([n, h]) => `${n}:${h.f}@${h.x.toFixed(1)},${h.z.toFixed(1)}`).join(' '));
  await at(12);
  await season('winter');
  for (const [n, h] of picks) {
    await view([h.x + 1.7, h.g + 0.7 + h.f * 0.25, h.z + 1.7], [h.x, h.g + 0.25 + h.f * 0.2, h.z]); await wait(1200); await shot(`${PFX}-${n}-street`);
    await view([h.x + 2.4, h.g + 1.2 + h.f * 0.25, h.z + 2.4], [h.x, h.g + 0.3 + h.f * 0.15, h.z]); await wait(1200); await shot(`${PFX}-${n}-mid`);
  }
  await view([cx + 4.5, cg + 4, cz + 5.5], [cx, cg + 0.2, cz]); await wait(1500); await shot(`${PFX}-town-winter`);
  await view([0, 60, 52], [0, 0, 0]); await wait(1800); await shot(`${PFX}-island-winter`);
  const t = picks[2][1];
  await view([t.x + 1.6, t.g + 0.9, t.z + 1.6], [t.x, t.g + 0.5, t.z]); await wait(1200); await shot(`${PFX}-tall-winter-close`);
  await at(10.5); await view([cx + 4.5, cg + 4, cz + 5.5], [cx, cg + 0.2, cz]); await wait(1500); await shot(`${PFX}-town-winter-lowsun`);
  await at(12);
  await season('summer');
  await view([cx + 4.5, cg + 4, cz + 5.5], [cx, cg + 0.2, cz]); await wait(1500); await shot(`${PFX}-town-midnightsun`);
  await view([t.x + 1.6, t.g + 0.9, t.z + 1.6], [t.x, t.g + 0.5, t.z]); await wait(1200); await shot(`${PFX}-tall-midnightsun-close`);
  await view([0, 60, 52], [0, 0, 0]); await wait(1800); await shot(`${PFX}-island-midnightsun`);
  await season('spring');
  await season('winter');
  await at(22.5); await view([cx + 3.2, cg + 1.8, cz + 3.8], [cx, cg + 0.2, cz]); await wait(1500); await shot(`${PFX}-night-firelight`);
  await view([t.x + 1.9, t.g + 1.1, t.z + 1.9], [t.x, t.g + 0.5, t.z]); await wait(1200); await shot(`${PFX}-night-hall`);
  await at(12); await season('spring');
  await view([cx + 4.5, cg + 4, cz + 5.5], [cx, cg + 0.2, cz]); await wait(1500); await shot(`${PFX}-town-thaw`);
  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  await f.close();
  process.exit(fails.length ? 1 : 0);
}
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });

let hours = 0, last = 7, driveSamples = 0, moved = 0;
const kinds = new Set(), acts = new Map(), prev = new Map();
const t0 = Date.now();
while (hours < 24.2 && Date.now() - t0 < 420000) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return { hour: clock.hour, cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.5).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y })), acts: peds.actors().map((a) => a.act) };
  });
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); driveSamples++; const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.acts) acts.set(a, (acts.get(a) ?? 0) + 1);
}
console.log({ hours: hours.toFixed(1), driveSamples, moved, kinds: [...kinds], acts: Object.fromEntries(acts) });
check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
check(driveSamples > 0 && moved > 0, 'sleds drive and move');
check(kinds.has(0), 'dog sleds seen driving');
check(['icefish', 'shovel', 'sauna', 'dry', 'wood', 'reindeer'].filter((a) => acts.has(a)).length >= 3, `new acts happen (${[...acts.keys()].join(', ')})`);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });

const day = [[0, 60, 52], [0, 0, 0]];
await at(12); await view(...day); await wait(1800); await shot('day-island');
await at(16.5); await view(...day); await wait(1500); await shot('dusk-island');
await at(23); await view(...day); await wait(1500); await shot('night-island');

// close-ups: a sled team (a reindeer sledge when one is out), then residents at their acts
const focus = async (pick, d, hgt) => {
  // re-aim a few times: the sled keeps moving, so the camera follows it and looks at it from the side
  let ok = false;
  for (let i = 0; i < 4; i++) {
    const p = await page.evaluate((pick) => {
      const c = [...window.porchlight.traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.5 && c.kind === pick)[0];
      return c ? { x: c.x, z: -c.y, dx: c.dx, dy: c.dy } : null;
    }, pick);
    if (!p) return ok;
    const l = Math.hypot(p.dx, p.dy) || 1, px = p.dy / l, pz = p.dx / l; // sideways of the heading
    await view([p.x + px * d, hgt, p.z + pz * d], [p.x, 0.08, p.z]); await wait(i === 3 ? 500 : 250); ok = true;
  }
  return ok;
};
for (const [name, kind, hour] of [['sled-dogs', 0, 11], ['sled-reindeer', 1, 11]]) {
  await page.evaluate((h) => { const { clock } = window.porchlight; clock.hour = h; clock.speed = 20; }, hour);
  let ok = false;
  for (let i = 0; i < 60 && !ok; i++) { await wait(500); ok = await page.evaluate((k) => [...window.porchlight.traffic.cars.values()].some((c) => c.state === 'drive' && c.sc > 0.5 && c.kind === k), kind); }
  await page.evaluate(() => { window.porchlight.clock.speed = 0; });
  if (ok && (await focus(kind, 0.8, 0.5))) { await shot(`${name}-close`); await focus(kind, 1.9, 1.2); await shot(`${name}-mid`); } else console.log('no', name, 'to shoot');
}
await at(10); await page.evaluate(() => { window.porchlight.clock.speed = 30; });
let spot = null;
for (let i = 0; i < 120 && !spot; i++) { await wait(300); spot = await page.evaluate(() => { const a = window.porchlight.peds.actors().find((a) => ['icefish', 'shovel', 'sauna', 'dry', 'wood', 'reindeer', 'read'].includes(a.act)); return a ? { x: a.x, z: -a.y, act: a.act } : null; }); }
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
if (spot) { console.log('resident act', spot.act); await view([spot.x + 0.5, 0.3, spot.z + 0.5], [spot.x, 0.15, spot.z]); await wait(1200); await shot('residents-close'); await view([spot.x + 1.5, 0.85, spot.z + 1.5], [spot.x, 0.18, spot.z]); await wait(1200); await shot('residents-mid'); }
await at(12); await view([6, 7, 9], [0, 0, 0]); await wait(1500); await shot('day-street');
await at(19); await view([6, 7, 9], [0, 0, 0]); await wait(1500); await shot('night-street');
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.textContent?.trim()));
console.log('toolbar', tools);
check(['House', 'Shop', 'Lane', 'Boathouse', 'Stream', 'Fir'].every((l) => tools.some((t) => t?.includes(l))), 'toolbar is House, Shop, Lane, Boathouse, Stream, Fir');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);

// the Bay stays the default and keeps its own look
await page.evaluate(() => localStorage.clear());
await page.goto(base + '?world=bay'); await page.waitForFunction(() => window.porchlight);
check((await themeId()) === 'bay', '?world=bay boots the Bay');
await page.goto(base + '?world=frostfjord'); await page.waitForSelector('#worlds', { timeout: 15000 });
check(await page.evaluate(() => !window.porchlight && !!document.querySelector('#worlds')), '?world=frostfjord alone (no worlds=all) shows the picker, not the game');
check(errors.length === 0, `no console errors after switching${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

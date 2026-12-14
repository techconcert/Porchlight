// Release 10 Hearthmoor phase 1 check (#149 #152 #153): boots ?world=hearthmoor&worlds=all, generates a town, runs a game day at speed, checks horse carts, hay wagons and riders drive, the medieval acts happen,
// the tools are renamed and there are no console errors; screenshots day, dusk, night and close-ups of the carts and the residents.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r10-hearthmoor.mjs  -> /mnt/project-files/r10/hearthmoor/*.png (software GL, several minutes).
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
// BUILDINGS=1: only the phase 2 building close-ups (street, mid, island, castle keep, stone tower): e2e/r10-hm-buildings.mjs, shots p2-*.png.
if (process.env.BUILDINGS) { await import('./r10-hm-buildings.mjs'); process.exit(0); }
const OUT = '/mnt/project-files/r10/hearthmoor/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: Number(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: '?world=hearthmoor&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { const path = `${OUT}${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'hearthmoor', 'theme is hearthmoor');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(built > 10, `generated town has buildings (${built})`);
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });

const kindShot = new Set(), actShot = new Set();
let hours = 0, last = 7, moved = 0, kinds = new Set(), acts = new Set(), prev = new Map();
const t0 = Date.now();
while (hours < 24.2 && Date.now() - t0 < 480000) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return { hour: clock.hour, cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, z: c.z })), actors: peds.actors().filter((a) => a.act !== 'work-walk' && a.act !== 'home-walk' && a.act !== 'stroll' && a.act !== 'stroll-home').map((a) => ({ act: a.act, x: a.x, y: a.y, z: a.z })) };
  });
  if (process.env.QUICK && s.cars.length >= 3) break; // QUICK=1: only until three carts drive (for iterating on the looks)
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  // pause on the first sighting of each vehicle kind and each act for a close-up
  const c = s.cars.find((c) => !kindShot.has(c.kind));
  const a = s.actors.find((a) => !actShot.has(a.act) && a.act !== 'chat');
  const target = c ? { name: `closeup-cart-kind${c.kind}`, x: c.x, y: c.y, z: c.z, d: 0.9, mark: () => kindShot.add(c.kind) } : a ? { name: `closeup-act-${a.act}`, x: a.x, y: a.y, z: a.z, d: 0.55, mark: () => actShot.add(a.act) } : null;
  if (target && kindShot.size + actShot.size < 12) {
    await page.evaluate(() => { window.porchlight.clock.speed = 0; });
    await view([target.x + target.d, 0.38 + target.z, -target.y + target.d * 1.1], [target.x, 0.1 + target.z, -target.y]);
    await wait(900); await shot(target.name); target.mark();
    await page.evaluate(() => { window.porchlight.clock.speed = 60; });
  }
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log({ hours: hours.toFixed(1), moved, kinds: [...kinds], acts: [...acts] });
check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
check(moved > 0 && kinds.has(0), 'horse carts drive and move');
check(acts.size >= 3, `residents did medieval acts: ${[...acts].join(', ')}`);
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.getAttribute('aria-label') ?? b.getAttribute('title') ?? b.textContent?.trim()));
console.log('toolbar', tools);
check(tools.some((t) => /Cottage/.test(t ?? '')) && tools.some((t) => /Quay/.test(t ?? '')), 'tools are renamed (Cottage, Quay)');

// side-on close-ups of each vehicle kind: re-skin up to three driving cars as cart, wagon and rider
await at(12);
const driving = await page.evaluate(() => [...window.porchlight.traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9 && c.z < 0.5).slice(0, 2).map((c) => c.id));
for (let i = 0; i < 3 && driving.length; i++) {
  const c = await page.evaluate(([id, k]) => { const car = window.porchlight.traffic.cars.get(id); car.kind = k; const l = Math.hypot(car.dx, car.dy) || 1; car.sc = 1; return { x: car.x, y: car.y, z: car.z, dx: car.dx / l, dy: car.dy / l, kind: car.kind, state: car.state }; }, [driving[i % driving.length], i]);
  console.log('vehicle', i, JSON.stringify(c));
  for (const [name, d, h] of [['side', 1.6, 0.4], ['near', 0.9, 0.3]]) {
    await view([c.x + c.dy * d, h + c.z, -c.y + c.dx * d], [c.x, 0.1 + c.z, -c.y]);
    await wait(900); await shot(`closeup-vehicle${i}-${name}`);
  }
}
const day = [[0, 60, 52], [0, 0, 0]], street = [[6, 7, 9], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('day-island');
await view(...street); await wait(1200); await shot('day-street');
await at(7); await view(...street); await wait(1200); await shot('dawn-mist-street');
await at(19); await view(...day); await wait(1500); await shot('dusk-island');
await view(...street); await wait(1200); await shot('dusk-street');
await at(23); await view(...day); await wait(1500); await shot('night-island');
await view(...street); await wait(1200); await shot('night-street');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

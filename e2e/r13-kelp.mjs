import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r13/kelp/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5182, dsf: 1, frozen: true, query: '?world=kelp&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const PFX = process.env.P2 ? 'p2' : 'p1';
const shot = async (name) => { const path = `${OUT}${PFX}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'kelp', 'theme is kelp');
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
  if (process.env.QUICK && s.cars.length >= 2) break;
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  const c = s.cars.find((c) => !kindShot.has(c.kind));
  const a = s.actors.find((a) => !actShot.has(a.act) && a.act !== 'chat');
  const target = c ? { name: `closeup-sub-kind${c.kind}`, x: c.x, y: c.y, z: c.z, d: 0.9, mark: () => kindShot.add(c.kind) } : a ? { name: `closeup-act-${a.act}`, x: a.x, y: a.y, z: a.z, d: 0.55, mark: () => actShot.add(a.act) } : null;
  if (target && kindShot.size + actShot.size < 8) {
    await page.evaluate(() => { window.porchlight.clock.speed = 0; });
    await view([target.x + target.d, 0.38 + target.z + (c ? 0.35 : 0), -target.y + target.d * 1.1], [target.x, 0.1 + target.z + (c ? 0.35 : 0), -target.y]);
    await wait(900); await shot(target.name); target.mark();
    await page.evaluate(() => { window.porchlight.clock.speed = 60; });
  }
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log({ hours: hours.toFixed(1), moved, kinds: [...kinds], acts: [...acts] });
if (!process.env.QUICK) check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
check(moved > 0, 'subs glide and move');
check(acts.size >= 2, `divers did acts: ${[...acts].join(', ')}`);
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.getAttribute('aria-label') ?? b.getAttribute('title') ?? b.textContent?.trim()));
console.log('toolbar', tools);
check(['Habitat', 'Workshop', 'Tube', 'Moon\\s*pool', 'Vent', 'Kelp'].every((n) => tools.some((t) => new RegExp(n).test(t ?? ''))), 'tools are Habitat, Workshop, Tube, Moon pool, Vent, Kelp');

// side-on close-ups of each sub kind: re-skin up to two driving cars as submersible and scooter
await at(8); await page.evaluate(() => { window.porchlight.clock.speed = 30; });
for (let i = 0; i < 30 && !(await page.evaluate(() => [...window.porchlight.traffic.cars.values()].some((c) => c.state === 'drive' && c.sc > 0.9))); i++) await wait(500);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
const driving = await page.evaluate(() => [...window.porchlight.traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).slice(0, 2).map((c) => c.id));
for (let i = 0; i < 2 && driving.length; i++) {
  const c = await page.evaluate(([id, k]) => { const car = window.porchlight.traffic.cars.get(id); car.kind = k; const l = Math.hypot(car.dx, car.dy) || 1; car.sc = 1; return { x: car.x, y: car.y, z: car.z, dx: car.dx / l, dy: car.dy / l, kind: car.kind }; }, [driving[i % driving.length], i]);
  console.log('vehicle', i, JSON.stringify(c));
  for (const [name, d, h] of [['side', 1.3, 0.35], ['near', 0.8, 0.3]]) {
    await view([c.x + c.dy * d, h + c.z + 0.35, -c.y + c.dx * d], [c.x, 0.1 + c.z + 0.35, -c.y]); // (subs glide 0.35 above the road)
    await wait(900); await shot(`closeup-vehicle${i}-${name}`);
  }
}
const day = [[0, 60, 52], [0, 0, 0]], street = [[6, 3, 8], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('island');
await view(...street); await wait(1200); await shot('street');
const b = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = null, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v) < 1 || grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], e = Math.hypot(x, y); if (e < d) { d = e; best = { x, y, f: occ.floors(v) }; } } return best; });
if (b) {
  await view([b.x + 5.5, 3.6, -b.y + 6.0], [b.x, 0.8, -b.y]); await wait(1200); await shot('habitat');
  await view([b.x + 2.9, 1.6, -b.y + 3.4], [b.x, 0.6, -b.y]); await wait(1200); await shot('habitat-close');
}
// looking up at the surface
await page.evaluate(() => { const c = window.porchlight.view.controls; c.maxPolarAngle = Math.PI; c.minPolarAngle = 0; c.enableDamping = false; c.minDistance = 0; });
await view([0, 0.9, 9], [0, 11, 0]); await page.evaluate(() => { const f = window.porchlight.view.follow; f.on = true; f.surface = () => 11; }); // (the follow ease would pull the target back to the ground) await wait(1200);
console.log('surface cam', JSON.stringify(await page.evaluate(() => { const c = window.porchlight.view.camera; return [c.position.toArray(), c.rotation.toArray().slice(0, 3)]; })));
await shot('surface');
// vents
const vent = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v)) return { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }; return null; });
console.log('vent', JSON.stringify(vent));
if (vent) { await view([vent.x + 1.8, 1.1, -vent.y + 2.0], [vent.x, 0.5, -vent.y]); await wait(1200); await shot('vents'); }
const fl = await page.evaluate(() => { const t = window.porchlight.props.items.trees.find((q) => q.kind === 1); return t ? { x: t.x, y: t.y } : null; });
if (fl) { await view([fl.x + 1.6, 0.9, -fl.y + 1.8], [fl.x, 0.5, -fl.y]); await wait(900); await shot('kelp'); }
await page.evaluate(() => { const f = window.porchlight.view.follow; f.on = false; f.surface = null; });
await at(23); await view(...day); await wait(1500); await shot('night-island');
await view(...street); await wait(1200); await shot('night-street');
await page.evaluate(() => { window.porchlight.view.controls.maxPolarAngle = Math.PI / 2 - 0.14; });
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

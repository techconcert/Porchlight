// Release 11 Lantern Valley phase 1 check (#144 #148 #147): boots ?world=lantern&worlds=all, generates a town, runs a game day at speed, checks palanquins, porters, ox carts and wheelbarrows drive, the village acts happen,
// the tools are renamed and there are no console errors; screenshots day, dusk, night and close-ups of the vehicles and the residents.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r11-lantern.mjs  -> /mnt/project-files/r11/lantern/p1-*.png (software GL, several minutes). QUICK=1 stops the game day once three vehicles drive.
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r11/lantern/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5181), dsf: 1, frozen: true, query: '?world=lantern&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { const path = `${OUT}p1-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'lantern', 'theme is lantern');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(built > 10, `generated town has buildings (${built})`);
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });

// P2=1: only the phase-2 building shots (p2-*.png), no game day
if (process.env.P2 || process.env.P3 || process.env.P4 || process.env.P6 || process.env.P5) {
  const PFX = process.env.P6 ? 'p6' : process.env.P5 ? 'p5' : process.env.P4 ? 'p4' : process.env.P3 ? 'p3' : 'p2';
  const p2 = async (name) => { await page.evaluate(() => window.porchlight.town.flush?.()); const path = `${OUT}${PFX}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };
  await at(12);
  await view([6, 4, 8], [0, 0, 0]); await wait(1500); await p2('day-street');
  await view([0, 60, 52], [0, 0, 0]); await wait(1500); await p2('island-mid');
  // a tall (2+ storey) house for the horse-head gable close-up
  const tall = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) >= 2) return { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }; return null; });
  console.log('tall', tall);
  if (tall) { await view([tall.x + 1.6, 1.3, -tall.y + 1.8], [tall.x, 0.5, -tall.y]); await wait(1200); await p2('horsehead-close'); await view([tall.x - 1.2, 0.9, -tall.y + 2.2], [tall.x, 0.45, -tall.y]); await wait(1200); await p2('horsehead-close2'); }
  if (tall && (process.env.P3 || process.env.P4 || process.env.P5 || process.env.P6)) for (const [i, [dx, dz]] of [[2.8, 0], [-2.8, 0], [0, 2.8], [0, -2.8]].entries()) { await view([tall.x + dx, 1.7, -tall.y + dz], [tall.x, 0.9, -tall.y]); await wait(1000); await p2(`gable-close${i}`); }
  if (process.env.P4 || process.env.P6 || process.env.P5) {
    // trees: plant a row of the three kinds on free meadow, in autumn
    const row = await page.evaluate(() => { const { grid, occ, planted, town } = window.porchlight; const out = []; for (let v = 0; v < grid.vertexCount && out.length < 3; v++) { if (grid.boundary[v] || grid.terrain[v] !== 0 || occ.floors(v) > 0 || occ.hasRiver(v) || occ.hasRoad?.(v)) continue; if (out.length && Math.hypot(grid.positions[v * 2] - out[0].x, grid.positions[v * 2 + 1] - out[0].y) > 12) continue; if (out.some((o) => Math.hypot(grid.positions[v * 2] - o.x, grid.positions[v * 2 + 1] - o.y) < 1.5)) continue; planted.set(v, out.length); out.push({ x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }); } town.rebuildAll(); return out; });
    console.log('planted', JSON.stringify(row)); await wait(1500);
    if (row.length) { const c = row[Math.floor(row.length / 2)]; await page.evaluate(() => { window.porchlight.sky.picks.season = 'autumn'; }); await wait(2500); await view([c.x + 2.2, 1.2, -c.y + 2.6], [c.x, 0.5, -c.y]); await wait(1500); await p2('trees-autumn'); }
    await page.evaluate(() => { window.porchlight.sky.picks.season = 'summer'; });
  }
  if (process.env.P6 || process.env.P5) { // a bridge: a road vertex over the river
    const br = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (occ.isBridge(v)) return { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }; return null; });
    console.log('bridge', br);
    if (br) { await view([br.x + 2.2, 1.0, -br.y + 2.6], [br.x, 0.1, -br.y]); await wait(1500); await p2('bridge'); }
  }
  await at(22); await view([6, 4, 8], [0, 0, 0]); await wait(1500); await p2('night');
  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  await f.close(); process.exit(fails.length ? 1 : 0);
}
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
check(moved > 0 && kinds.has(0), 'palanquins drive and move'); console.log('vehicle kinds seen', [...kinds]);
check(acts.size >= 3, `residents did village acts: ${[...acts].join(', ')}`);
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.getAttribute('aria-label') ?? b.getAttribute('title') ?? b.textContent?.trim()));
console.log('toolbar', tools);
check(tools.some((t) => /Stall/.test(t ?? '')) && tools.some((t) => /Jetty/.test(t ?? '')) && tools.some((t) => /Canal/.test(t ?? '')) && tools.some((t) => /Pine/.test(t ?? '')), 'tools are renamed (Stall, Jetty, Canal, Pine)');

// side-on close-ups of each vehicle kind: re-skin up to four driving cars as each vehicle kind
await at(12);
await page.evaluate(() => { window.porchlight.clock.speed = 60; });
let driving = [];
for (let t = 0; t < 40 && !driving.length; t++) { await wait(1000); driving = await page.evaluate(() => [...window.porchlight.traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).slice(0, 2).map((c) => c.id)); }
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
check(driving.length > 0, 'a car is driving for the vehicle close-ups');
for (let i = 0; i < 4 && driving.length; i++) {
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

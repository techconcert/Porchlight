// R9-TS-15 (#118) proof theme check and R9-TS-02 switching: boots the developer-only proof world (?world=proof&worlds=all), generates an island, runs the clock fast for a full game day, and checks
// flying vehicles, the new `sketch` act, no console errors and the no-water surround; then Bay and proof in turn in one page, each with its own town.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r9-proof.mjs  -> /mnt/project-files/r9/r9-proof-*.png (software GL, about 3 to 5 minutes).
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r9/';
mkdirSync(OUT, { recursive: true });
const port = 5450, base = `http://localhost:${port}/`;
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=proof&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const themeId = () => page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id);
const shot = async (name) => { const path = `${OUT}r9-proof-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check((await themeId()) === 'proof', 'theme is proof');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0, r = 0; for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v) > 0) h++; if (occ.hasRoad?.(v)) r++; } return { houses: h, roads: r, cars: window.porchlight.traffic.cars.size }; });
console.log('built', built);
check(built.houses > 10, 'generated island has buildings');
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });

// one full game day at speed 60, sampled twice a second
let hours = 0, last = 7, flying = 0, moved = 0, sketches = 0, kinds = new Set(), prev = new Map();
const t0 = Date.now();
while (hours < 24.2 && Date.now() - t0 < 420000) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return { hour: clock.hour, cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.5).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, z: c.z })), acts: peds.actors().map((a) => a.act) };
  });
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); flying++; const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  sketches += s.acts.filter((a) => a === 'sketch').length;
}
console.log({ hours: hours.toFixed(1), driveSamples: flying, moved, sketches, kinds: [...kinds] });
check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
check(flying > 0 && moved > 0 && [...kinds].every((k) => k === 0), 'drones drive and move (the only vehicle kind)');
check(sketches > 0, 'a resident sketched at least once');
const hidden = await page.evaluate(() => [...window.porchlight.traffic.cars.values()].filter((c) => c.state === 'parked').every((c) => c.sc < 0.01));
check(hidden, 'waiting (parked) drones are out of sight, none hanging mid-air');
await page.evaluate(() => { window.porchlight.clock.speed = 0; });

// screenshots: far island, a street view with a drone, night
const day = [[0, 60, 52], [0, 0, 0]], street = [[6, 7, 9], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('day-island');
await view(...street); await wait(1200); await shot('day-street');
await view([0, 5, 62], [0, 0, 30]); await wait(1200); await shot('day-edge');
await at(23); await view(...day); await wait(1500); await shot('night-island');
await view(...street); await wait(1200); await shot('night-street');
// toolbar: Pier hidden; menu has no beach finds
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.textContent?.trim()));
console.log('toolbar', tools);
check(tools.length >= 8 && !tools.some((t) => /Pier/.test(t ?? '')), 'Pier tool is hidden');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);

// switching (R9-TS-02): Bay, then proof, then Bay again: each boots its own theme and its own saved town
await page.evaluate(() => localStorage.clear());
const load = async (q) => { await page.goto(base + q); await page.waitForFunction(() => window.porchlight); };
await load('?world=bay');
check((await themeId()) === 'bay', '?world=bay boots the Bay');
await page.evaluate(() => window.porchlight.generate(11)); await wait(800);
const bayHouses = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
await load('?world=proof&worlds=all');
check((await themeId()) === 'proof', '?world=proof&worlds=all boots the proof world');
const proofStart = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(proofStart === 0 && bayHouses > 0, `proof starts with its own empty town (bay had ${bayHouses} buildings)`);
await page.goto(base + '?world=proof'); // no worlds=all: not playable, falls back to the picker (R9-TS-02)
await page.waitForSelector('#worlds', { timeout: 15000 });
check(await page.evaluate(() => !window.porchlight && !!document.querySelector('#worlds')), '?world=proof alone shows the world picker (no game boots)');
await load('?world=bay');
const bayAgain = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(bayAgain === bayHouses, 'the Bay town is restored from its own slot');
check(errors.length === 0, `no console errors after switching${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

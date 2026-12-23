// Release 13 Wildwood phase 1 check (#169 #170, first pass of #172): boots ?world=wildwood&worlds=all, generates a wood, runs a game day at speed, checks animals of several species walk, deer herds move on the trails,
// the species acts appear and there are no console errors; screenshots the island, a trail with animals, each species close-up, dusk, night (fireflies) and autumn.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r13-wild.mjs  -> /mnt/project-files/r13/wild/p8-*.png (software GL, several minutes). QUICK=1 skips the game day.
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/mnt/project-files/r14/wild/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: +(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5184), dsf: 1, frozen: true, query: '?world=wildwood&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { const path = `${OUT}${process.env.PFX ?? 'r14'}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };
// Close-up camera: the engine eases the orbit target to the surface height under it (render/scene.ts followSurface), so `view()` (follow off) drifts the target down to y = 0 on a hill and misses the subject. Here the surface is pinned to the target's height.
const aim = (cam, tgt) => page.evaluate(([c, t]) => { const { view } = window.porchlight; view.follow.on = true; view.follow.surface = () => t[1]; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.camera.position.set(...c); view.controls.target.set(...t); view.controls.update(); }, [cam, tgt]);
// Frame a subject (a walker of species `sp`, or the herd vehicle of kind `kind`): read its live position, aim at it from the side it is heading towards, then check where the live subject lands on the screen
// (normalised -1..1, the toolbar covers the bottom) and re-aim until it is inside the middle of the picture. Returns the final screen position (null if the subject is gone).
const subject = (q) => page.evaluate(({ sp, kind }) => {
  const { peds, traffic, view } = window.porchlight;
  const a = sp !== undefined ? [...peds.walkers.values(), ...peds.outdoors.outings].find((e) => e.look[1] === sp && (e.state === 'walk' || e.kind) && e.sc > 0.9) : [...traffic.cars.values()].find((e) => e.kind === kind && e.state === 'drive' && e.sc > 0.9);
  if (!a) return null;
  const y = (sp !== undefined ? 0.07 : 0.02) + a.z, l = Math.hypot(a.dx, a.dy) || 1;
  return { x: a.x, y, z: -a.y, nx: a.dy / l, nz: a.dx / l, id: a.id };
}, q);
const frame = async (q, dist, lift, tries = 8) => {
  let ndc = null, rot = 0;
  for (let i = 0; i < tries; i++) {
    const a = await subject(q); if (!a) return null;
    const ty = a.y + lift;
    const cs = Math.cos(rot), sn = Math.sin(rot), ux = a.nx * cs - a.nz * sn, uz = a.nx * sn + a.nz * cs;
    await aim([a.x + ux * dist, ty + dist * 0.6, a.z + uz * dist], [a.x, ty, a.z]); await wait(500);
    await page.evaluate(([x, y, z]) => { const v = window.porchlight.view; v.controls.target.set(x, y, z); v.controls.update(); }, [a.x, ty, a.z]);
    const b = await subject(q);
    ndc = b && await page.evaluate(([x, y, z]) => { const { view } = window.porchlight, p = view.camera.position.clone().set(x, y, z).project(view.camera); return [p.x, p.y]; }, [b.x, b.y + lift, b.z]);
    // something solid (a hill, a trunk) between the camera and the animal? then look from another side
    const hidden = b && await page.evaluate(async ([x, y, z, tol]) => {
      const T = await import('/node_modules/three/build/three.module.js'), { view } = window.porchlight, from = view.camera.position, to = new T.Vector3(x, y, z), d = to.clone().sub(from), dist = d.length();
      const rc = new T.Raycaster(from, d.normalize(), 0, dist); rc.camera = view.camera; const hits = rc.intersectObjects(view.scene.children, true).filter((h) => h.object.visible && h.distance < dist - tol);
      return hits.length > 0;
    }, [b.x, b.y + lift, b.z, lift + 0.12]);
    if (hidden) { rot += 1.0; ndc = null; continue; }
    if (ndc && Math.abs(ndc[0]) < 0.12 && Math.abs(ndc[1]) < 0.15) break;
  }
  console.log(`framed ${JSON.stringify(q)} at ndc ${ndc ? ndc.map((n) => n.toFixed(2)).join(', ') : 'none'}`);
  return ndc;
};
const NAMES = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer', 'otter', 'owl', 'mole', 'boar', 'bear'];

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'wildwood', 'theme is wildwood');
await page.evaluate((sd) => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(sd); }, +(process.env.SEED ?? 7));
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(built > 10, `generated wood has dens (${built})`);
await page.evaluate(([h, sp]) => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = h; clock.speed = sp; }, [+(process.env.HOUR ?? (process.env.QUICK ? 8 : 5)), +(process.env.SPEED ?? 60)]);
const kinds = new Set(), acts = new Set(), species = new Set(), prev = new Map(), shotOf = new Set(); let hours = 0, last = 5, moved = 0;
const t0 = Date.now();
while (!process.env.HOMES && (process.env.QUICK || process.env.ANIMALS || hours < 24.2) && Date.now() - t0 < (process.env.QUICK ? 330000 : 420000) && !((process.env.QUICK || process.env.ANIMALS) && shotOf.size >= (process.env.ONLY ? process.env.ONLY.split(',').length : NAMES.length + 1))) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return {
      hour: clock.hour,
      cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y })),
      walk: [...peds.walkers.values(), ...peds.outdoors.outings].filter((w) => (w.state === 'walk' || w.kind) && w.sc > 0.9).map((w) => ({ sp: w.look[1], x: w.x, y: w.y, z: w.z, dx: w.dx, dy: w.dy })),
      actors: peds.actors().map((a) => ({ act: a.act })),
    };
  });
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  if (!process.env.ONLY && !(shotOf.has('deer') && shotOf.has('stag')) && s.hour >= 8 && s.hour < 16) { // deer are herd vehicles: aim at the live one
    await page.evaluate(() => { window.porchlight.clock.speed = 0; }); await wait(300);
    for (const [kind, name] of [[0, 'deer'], [2, 'stag']]) {
      if (shotOf.has(name)) continue;
      const ndc = await frame({ kind }, 1.3, 0.2); // (a deer is about 0.35 tall)
      if (ndc) { shotOf.add(name); await shot(`animal-${name}-day`); }
    }
    await page.evaluate((sp) => { window.porchlight.clock.speed = sp; }, +(process.env.SPEED ?? 60));
  }
  for (const w of s.walk) {
    species.add(w.sp);
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(String(w.sp))) continue;
    const phase = process.env.ANIMALS ? 'day' : s.hour >= 8 && s.hour < 16 ? 'day' : process.env.QUICK ? '' : s.hour >= 21 || s.hour < 4.5 ? 'night' : '', tag = process.env.QUICK || process.env.ANIMALS ? String(w.sp) : w.sp + phase;
    if (phase && !shotOf.has(tag)) {
      shotOf.add(tag);
      await page.evaluate(() => { window.porchlight.clock.speed = 0; });
      await wait(300);
      const hr = s.hour, ndc = await frame({ sp: w.sp }, w.sp === 4 ? 0.8 : w.sp === 6 ? 1.2 : w.sp === 11 ? 1.1 : w.sp === 10 ? 0.9 : 0.6, w.sp === 6 ? 0.2 : w.sp === 8 ? 0.1 : 0.06);
      if (ndc) { if (process.env.ANIMALS) { await at(12); await wait(600); } await shot(`animal-${NAMES[w.sp]}${w.sp === 6 ? '-resident' : ''}-${phase}`); if (process.env.ANIMALS) await at(hr); } else shotOf.delete(tag);
      await page.evaluate((sp) => { window.porchlight.clock.speed = sp; }, +(process.env.SPEED ?? 60));
    }
  }
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log({ hours: hours.toFixed(1), moved, kinds: [...kinds], acts: [...acts], species: [...species].map((i) => NAMES[i]) });
if (process.env.ANIMALS) { await f.close(); process.exit(0); } // (ANIMALS=1: only the species close-ups)
if (!process.env.QUICK && !process.env.HOMES) {
  check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
  check(species.size >= 3, `several species walked: ${[...species].map((i) => NAMES[i]).join(', ')}`);
  check(moved > 0, 'deer and foxes move on the trails'); check(acts.size >= 2, `residents did acts: ${[...acts].join(', ')}`);
}
// each home type close up (the engine's own pick per building vertex), day and night
const HN = ['sett', 'warren', 'drey', 'lodge', 'owl', 'bearcave', 'fox', 'otter', 'mole', 'boar', 'hedgehog', 'deerbed', 'berries', 'acorns', 'pool', 'hive', 'mushrooms', 'rock'];
const findHomes = () => page.evaluate(async () => {
  const { grid, occ, data } = window.porchlight, { theme } = await import('/src/theme/index.ts'), sp = theme().residents.species, out = {};
  for (const b of data.buildings) {
    const code = b.kind === 'workplace' ? (b.trade === undefined ? undefined : 12 + b.trade) : sp.den[sp.of(b.id)];
    const v = b.vertices.find((u) => !grid.boundary[u]);
    if (code === undefined || v === undefined) continue;
    if (out[code] && Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) > Math.hypot(out[code].x, out[code].y)) continue;
    out[code] = { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1], z: occ.groundY(v) };
  }
  return out;
});
const homes = await findHomes();
console.log('homes found', Object.keys(homes).map((k) => HN[k]).join(','));
check(Object.keys(homes).length >= 10, `several home types present (${Object.keys(homes).length})`);
const shootHomes = async (homes, list) => {
for (const [hour, tag] of list) {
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
    const R = HN[k] === 'owl' ? 1.5 : 0.95, up = HN[k] === 'owl' ? 2.4 : 2.1, ty = HN[k] === 'owl' ? 0.8 : 0.1; // (a close view from above the nearest trees: neighbouring dens and trunks stand in the way of a low one)
    if (HN[k] === 'sett') { for (const [i, a] of [0, 1.57, 3.14, 4.71].entries()) { await aim([c.x + Math.cos(a) * 1.5, c.z + 0.45, -c.y + Math.sin(a) * 1.5], [c.x, c.z + 0.12, -c.y]); await wait(700); await shot(`home-sett-${tag}-${i}`); } continue; }
    await aim([c.x + (cam.px - c.x) * R, c.z + up, -(c.y + (cam.py - c.y) * R)], [c.x, c.z + ty, -c.y]); await wait(900); await shot(`home-${HN[k]}-${tag}`);
  }
}
};
await shootHomes(homes, process.env.NIGHT ? [[12, 'day'], [23, 'night']] : [[12, 'day']]);
// feeding spots missing from this island (a few trades per seed): other seeds, just those
for (const seed of [3, 12, 21, 30]) {
  const want = [12, 13, 14, 15, 16, 17].filter((c) => !homes[c]); if (!want.length) break;
  await page.evaluate((s) => window.porchlight.generate(s), seed); await wait(1500);
  const more = await findHomes(), pick = Object.fromEntries(Object.entries(more).filter(([k]) => want.includes(+k)));
  Object.assign(homes, pick); if (Object.keys(pick).length) await shootHomes(pick, [[12, 'day']]);
}
check(Object.keys(homes).length >= 16, `den types and feeding spots shot (${Object.keys(homes).length} of 18)`);
await page.evaluate(() => window.porchlight.generate(7)); await wait(1500);
// a fallen-log bridge where a trail crosses a stream (two views)
const br = await page.evaluate(() => { const { grid, occ } = window.porchlight; const out = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.isBridge(v)) out.push({ x: grid.positions[v * 2], y: grid.positions[v * 2 + 1], z: occ.groundY(v) }); return out; });
console.log('bridges', br.length);
if (br.length) { await at(12); const b = br[0]; for (const [i, a] of [[0, 0.8], [1, 3.9]]) { await aim([b.x + Math.cos(a) * 2.2, b.z + 1.0, -b.y + Math.sin(a) * 2.2], [b.x, b.z, -b.y]); await wait(900); await shot(`bridge-${i}`); } }
const day = [[0, 70, 62], [0, 0, 0]], street = [[6, 4, 8], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('overview');
await view(...street); await wait(1200); await shot('trail');
await at(18.9); await view(...street); await wait(1200); await shot('dusk');
await at(23); await view(...street); await wait(1200); await shot('night');
await view(...day); await wait(1200); await shot('night-overview');
await at(12); await view([0, 26, 24], [0, 0, 0]); await wait(1500); await shot('mid');
await page.evaluate(() => { window.porchlight.sky.picks.season = 'autumn'; });
await at(12); await view(...day); await wait(1500); await shot('autumn');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

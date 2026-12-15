import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r12/mars/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5182, dsf: 1, frozen: true, query: '?world=reddust&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const PFX = process.env.P4 ? 'p4' : process.env.P3 ? 'p3' : process.env.P2 ? 'p2' : 'p1';
const shot = async (name) => { const path = `${OUT}${PFX}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'reddust', 'theme is reddust');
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
  if (process.env.QUICK && s.cars.length >= 3) break; // QUICK=1: only until three vehicles drive (for iterating on the looks)
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  // pause on the first sighting of each vehicle kind and each act for a close-up
  const c = s.cars.find((c) => !kindShot.has(c.kind));
  const a = s.actors.find((a) => !actShot.has(a.act) && a.act !== 'chat');
  const target = c ? { name: `closeup-vehicle-kind${c.kind}`, x: c.x, y: c.y, z: c.z, d: 0.9, mark: () => kindShot.add(c.kind) } : a ? { name: `closeup-act-${a.act}`, x: a.x, y: a.y, z: a.z, d: 0.55, mark: () => actShot.add(a.act) } : null;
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
check(moved > 0 && (kinds.has(0) || kinds.has(1) || kinds.has(2)), 'rovers drive and move');
check(acts.size >= 3, `suited crew did outpost acts: ${[...acts].join(', ')}`);
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.getAttribute('aria-label') ?? b.getAttribute('title') ?? b.textContent?.trim()));
console.log('toolbar', tools);
check(tools.some((t) => /Habitat/.test(t ?? '')) && tools.some((t) => /Pipeline/.test(t ?? '')) && tools.some((t) => /Greenhouse/.test(t ?? '')) && tools.some((t) => /Landing\s*pad/.test(t ?? '')), 'tools are renamed (Habitat, Pipeline, Greenhouse) and the Pier tool reads Landing pad');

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
await at(12); await view(...day); await wait(1500); await shot('island');
await view(...street); await wait(1200); await shot('street');
await at(18.2); await view(...day); await wait(1500); await shot('sunset-island');
await view([0, 5, 30], [0, 6, -30]); await wait(1200); await shot('sunset-sun');
await at(23); await view(...day); await wait(1500); await shot('night-island');
await view([0, 3, 25], [0, 22, -25]); await wait(1200); await shot('night-sky');
await view(...street); await wait(1200); await shot('night-street');
// a site close-up
const site = await page.evaluate(() => { const s = window.porchlight.data.sites[0]; return s ? { x: s.x, y: s.y, id: s.kind } : null; });
console.log('site', JSON.stringify(site));
if (site) { await at(9); await view([site.x + 1.6, 1.4, -site.y + 2.2], [site.x, 0.2, -site.y]); await wait(1200); await shot('site'); }
if (process.env.P2 || process.env.P3 || process.env.P4) {
  // #134 habitat close-ups and #135 features: the nearest buildings, the landing pad, the reactor
  const b = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = null, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v) !== 1 || grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], e = Math.hypot(x, y); if (e < d) { d = e; best = { x, y, f: occ.floors(v) }; } } return best; });
  console.log('hab', JSON.stringify(b), await page.evaluate(() => { const v = window.porchlight.view; return JSON.stringify([v.camera.position.toArray(), window.porchlight.config.LATTICE_EDGE]); }));
  if (b) {
    await at(11); await view([b.x + 6.5, 5.2, -b.y + 7.0], [b.x, 0.8, -b.y]); await wait(1200); await shot('habitat');
    await view([b.x + 3.4, 2.4, -b.y + 3.9], [b.x, 0.6, -b.y]); await wait(1200); await shot('habitat-close');
    await view([b.x - 5.5, 3.2, -b.y - 6.0], [b.x, 0.6, -b.y]); await wait(1200); await shot('habitat-back');
  }
  for (const [k, name] of [[5, 'pad'], [6, 'reactor']]) {
    const st = await page.evaluate((k) => { const s = window.porchlight.data.sites.find((q) => q.kind === k); return s ? { x: s.x, y: s.y } : null; }, k);
    console.log(name, JSON.stringify(st));
    if (st) { await at(11); await view([st.x + 0.8, 2.6, -st.y + 4.2], [st.x, 0.1, -st.y]); await wait(1200); await shot(`landing-${name}`); if (name === 'reactor') { await at(23); await wait(900); await shot('reactor-night'); } }
  }
  const feats = await page.evaluate(() => window.porchlight.data.landmarks ?? null);
  console.log('features', JSON.stringify(feats));
}
if (process.env.P4) {
  // R12 p4: the landing pad from the tool, Raise steps, the pipeline close, night greenhouse glow, a rover at sunset
  const pad = await page.evaluate(() => { const { grid, occ, edit } = window.porchlight; const c = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.canAdd(v, 'pier')) c.push(v); if (!c.length) return null; const v0 = c[0]; const chain = [v0]; edit(v0, 'add', () => occ.addPier(v0)); for (let i = 0; i < 4; i++) { const last = chain[chain.length - 1]; const n = new Set(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (a === last) n.add(b); if (b === last) n.add(a); } const nx = [...n].find((q) => occ.canAdd(q, 'pier')); if (nx === undefined) break; edit(nx, 'add', () => occ.addPier(nx)); chain.push(nx); } return { n: c.length, chain, x: grid.positions[v0 * 2], y: grid.positions[v0 * 2 + 1] }; });
  console.log('pad', JSON.stringify(pad));
  if (pad) { await at(11); await view([pad.x + 2.2, 1.8, -pad.y + 2.6], [pad.x, 0.1, -pad.y]); await wait(1200); await shot('pad'); }
  const lift = await page.evaluate(() => { const { grid, occ, view } = window.porchlight; let best = null, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v] || occ.floors(v) || occ.hasRoad(v) || !occ.canRaise(v)) continue; const e = Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]); if (e < d) { d = e; best = v; } } if (best === null) return null; for (let r = 0; r < 3; r++) occ.raise(best); view.setTerrain(); return { x: grid.positions[best * 2], y: grid.positions[best * 2 + 1] }; });
  console.log('lift', JSON.stringify(lift));
  if (lift) { await at(11); await view([lift.x + 2.4, 1.6, -lift.y + 2.8], [lift.x, 0.3, -lift.y]); await wait(1200); await shot('raise'); }
  const pipe = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v)) return { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }; return null; });
  console.log('pipe', JSON.stringify(pipe));
  if (pipe) { await at(11); await view([pipe.x + 1.6, 1.0, -pipe.y + 1.8], [pipe.x, 0.05, -pipe.y]); await wait(1200); await shot('pipeline-close'); }
  const gh = await page.evaluate(() => { const t = window.porchlight.props.items.trees.find((q) => q.kind !== 1); return t ? { x: t.x, y: t.y } : null; });
  console.log('gh', JSON.stringify(gh));
  if (gh) { await at(23); await view([gh.x + 2.2, 1.5, -gh.y + 2.6], [gh.x, 0.2, -gh.y]); await wait(1500); await shot('night-greenhouse'); }
  await at(12); await view([0, 90, 70], [0, 0, 0]); await wait(1500); await shot('overview');
}
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

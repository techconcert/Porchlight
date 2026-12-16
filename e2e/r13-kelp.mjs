import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/mnt/project-files/r14/kelp/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: +(process.env.PORT ?? 5184), dsf: 1, frozen: true, query: '?world=kelp&worlds=all' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const PFX = process.env.PFX ?? 'r14';
// Close-up camera: the engine eases the orbit target to the surface height under it (render/scene.ts followSurface), so `view()` (follow off) drifts the target to the ground. aim() pins the surface to the target's height (as in r13-wild.mjs).
const aim = (cam, tgt) => page.evaluate(([c, t]) => { const { view } = window.porchlight; view.follow.on = true; view.follow.surface = () => t[1]; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.camera.position.set(...c); view.controls.target.set(...t); view.controls.update(); }, [cam, tgt]);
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
while (!process.env.ONLY && hours < 24.2 && Date.now() - t0 < 480000) {
  await wait(500);
  const s = await page.evaluate(() => {
    const { clock, traffic, peds } = window.porchlight;
    return { hour: clock.hour, cars: [...traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, z: c.z })), actors: peds.actors().filter((a) => a.act !== 'work-walk' && a.act !== 'home-walk' && a.act !== 'stroll' && a.act !== 'stroll-home').map((a) => ({ act: a.act, x: a.x, y: a.y, z: a.z })) };
  });
  hours += (s.hour - last + 24) % 24; last = s.hour;
  for (const c of s.cars) { kinds.add(c.kind); const p = prev.get(c.id); if (p && Math.hypot(p.x - c.x, p.y - c.y) > 0.01) moved++; prev.set(c.id, c); }
  for (const a of s.actors) acts.add(a.act);
  if (process.env.QUICK && moved > 0 && acts.size >= 1 && s.cars.length >= 1) break;
  const c = s.cars.find((c) => !kindShot.has(c.kind));
  const a = s.actors.find((a) => !actShot.has(a.act) && a.act !== 'chat');
  const target = c ? { name: `closeup-sub-kind${c.kind}`, x: c.x, y: c.y, z: c.z, d: 0.9, mark: () => kindShot.add(c.kind) } : a ? { name: `closeup-act-${a.act}`, x: a.x, y: a.y, z: a.z, d: 0.55, mark: () => actShot.add(a.act) } : null;
  if (target && kindShot.size + actShot.size < 8) {
    await page.evaluate(() => { window.porchlight.clock.speed = 0; });
    const th = target.name.startsWith('closeup-sub') ? 0.66 : 0; // (a sub or scooter hovers 0.62 to 0.66 over the route height)
    if (c) { const l = await page.evaluate((id) => { const k = window.porchlight.traffic.cars.get(id); return k ? { x: k.x, y: k.y, z: k.z } : null; }, c.id); if (l) Object.assign(target, l); }
    await aim([target.x + target.d, 0.3 + th + target.z, -target.y + target.d * 1.1], [target.x, 0.2 + th + target.z, -target.y]);
    await wait(900); await shot(target.name); target.mark();
    await page.evaluate(() => { window.porchlight.clock.speed = 60; });
  }
}
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log({ hours: hours.toFixed(1), moved, kinds: [...kinds], acts: [...acts] });
if (!process.env.QUICK && !process.env.ONLY) check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
if (!process.env.ONLY) check(moved > 0, 'subs glide and move');
if (!process.env.ONLY) check(acts.size >= 2, `divers did acts: ${[...acts].join(', ')}`);
const tools = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.getAttribute('aria-label') ?? b.getAttribute('title') ?? b.textContent?.trim()));
console.log('toolbar', tools);
check(['Habitat', 'Workshop', 'Tube', 'Moon\\s*pool', 'Vent', 'Kelp'].every((n) => tools.some((t) => new RegExp(n).test(t ?? ''))), 'tools are Habitat, Workshop, Tube, Moon pool, Vent, Kelp');

const day = [[0, 60, 52], [0, 0, 0]], street = [[6, 3, 8], [0, 0, 0]];
if (!process.env.ONLY) { // (ONLY=regex: just the p2 shots whose names match, no day loop)
// side-on close-ups of each sub kind: re-skin up to two driving cars as submersible and scooter
await at(8); await page.evaluate(() => { window.porchlight.clock.speed = 30; });
for (let i = 0; i < 30 && !(await page.evaluate(() => [...window.porchlight.traffic.cars.values()].some((c) => c.state === 'drive' && c.sc > 0.9))); i++) await wait(500);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
const driving = await page.evaluate(() => [...window.porchlight.traffic.cars.values()].filter((c) => c.state === 'drive' && c.sc > 0.9).slice(0, 2).map((c) => c.id));
for (let i = 0; i < 2 && driving.length; i++) {
  const c = await page.evaluate(([id, k]) => { const car = window.porchlight.traffic.cars.get(id); car.kind = k; const l = Math.hypot(car.dx, car.dy) || 1; car.sc = 1; return { x: car.x, y: car.y, z: car.z, dx: car.dx / l, dy: car.dy / l, kind: car.kind }; }, [driving[i % driving.length], i]);
  console.log('vehicle', i, JSON.stringify(c));
  for (const [name, d, h] of [['side', 1.3, 0.3], ['near', 0.8, 0.22]]) {
    await aim([c.x + c.dy * d, h + 0.66 + c.z, -c.y + c.dx * d], [c.x, 0.2 + 0.66 + c.z, -c.y]); // (z is the route height; the sub hovers 0.62 to 0.66 above it)
    await wait(900); await shot(`closeup-vehicle${i}-${name}`);
  }
}
await at(12); await view(...day); await wait(1500); await shot('island');
await view(...street); await wait(1200); await shot('street');
const b = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = null, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v) < 1 || grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], e = Math.hypot(x, y); if (e < d) { d = e; best = { x, y, f: occ.floors(v) }; } } return best; });
if (b) {
  await view([b.x + 5.5, 3.6, -b.y + 6.0], [b.x, 0.8, -b.y]); await wait(1200); await shot('habitat');
  await aim([b.x + 4.0, 3.4, -b.y + 4.6], [b.x, 0.8, -b.y]); await wait(1200); await shot('habitat-close');
}
// an airlock door seen from the sidewalk (the first door node; the camera stands on the sidewalk node linked to it)
const dr = await page.evaluate(() => { const g = window.porchlight.data.walks; for (const [, d] of g.doors) { const n = g.adj[d]?.[0]; const nn = typeof n === 'number' ? n : n?.to ?? n?.[0]; if (nn !== undefined) return { x: g.x[d], y: g.y[d], sx: g.x[nn], sy: g.y[nn] }; } return null; });
console.log('door', JSON.stringify(dr));
if (dr) { const l = Math.hypot(dr.sx - dr.x, dr.sy - dr.y) || 1, ex = (dr.sx - dr.x) / l, ey = (dr.sy - dr.y) / l; await aim([dr.x + ex * 0.8, 0.45, -(dr.y + ey * 0.8)], [dr.x, 0.3, -dr.y]); await wait(1200); await shot('door-close'); await aim([dr.x + ex * 1.6 + ey * 0.7, 0.6, -(dr.y + ey * 1.6 - ex * 0.7)], [dr.x, 0.3, -dr.y]); await wait(1200); await shot('door-wide'); }
// looking up at the surface
await page.evaluate(() => { const c = window.porchlight.view.controls; c.maxPolarAngle = Math.PI; c.minPolarAngle = 0; c.enableDamping = false; c.minDistance = 0; });
await view([0, 0.9, 9], [0, 11, 0]); await page.evaluate(() => { const f = window.porchlight.view.follow; f.on = true; f.surface = () => 11; }); await wait(1200); // (the follow ease would pull the target back to the ground)
console.log('surface cam', JSON.stringify(await page.evaluate(() => { const c = window.porchlight.view.camera; return [c.position.toArray(), c.rotation.toArray().slice(0, 3)]; })));
await shot('surface');
// vents
const vent = await page.evaluate(() => { const { grid, occ } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v)) return { x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }; return null; });
console.log('vent', JSON.stringify(vent));
if (vent) { await view([vent.x + 1.8, 1.1, -vent.y + 2.0], [vent.x, 0.5, -vent.y]); await wait(1200); await shot('vents'); }
const fl = await page.evaluate(() => { const t = window.porchlight.props.items.trees.find((q) => q.kind === 1); return t ? { x: t.x, y: t.y } : null; });
if (fl) { await view([fl.x + 1.6, 0.9, -fl.y + 1.8], [fl.x, 0.5, -fl.y]); await wait(900); await shot('kelp'); }
}
await page.evaluate(() => { const f = window.porchlight.view.follow; f.on = false; f.surface = null; });

// ---- p2: tubes at each level, tall hulls (legs, ladders, mast), moon pool, work sites, day and night
let side = async () => {};
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const ring = async (name, x, y, z, d, h, dy = 0.3, yaw = 0.6) => { if (ONLY && !ONLY.test(name)) return; await view([x + Math.sin(yaw) * d, z + h, -y + Math.cos(yaw) * d], [x, z + dy, -y]); await wait(1100); await shot(name); };
const scene = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const free = (v) => !grid.boundary[v] && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !occ.hasPier(v) && occ.buildable(v);
  const ctr = (v) => Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]);
  const out = { tubes: [], pool: null, tower: null };
  // a tower pair: two adjacent buildable inland vertices, raised to three storeys, joined by tubes at levels 2 and 3
  const cand = [...Array(grid.vertexCount).keys()].filter((v) => !grid.boundary[v] && occ.floors(v) > 0 && ctr(v) < 14).sort((a, b) => ctr(a) - ctr(b));
  let pair = null, mid = -1;
  for (const a of cand) { if (occ.hasRoad(a)) continue; for (const m of adj[a]) { if (!free(m)) continue; for (const b of adj[m]) if (b !== a && !adj[a].has(b) && !grid.boundary[b] && !occ.hasRoad(b) && (occ.floors(b) > 0 || free(b)) && ![...adj[m]].some((o) => o !== a && o !== b && occ.floors(o) > 0 && adj[o].has(a) && adj[o].has(b))) { pair = [a, b]; mid = m; break; } if (pair) break; } if (pair) break; }
  if (pair) {
    for (const v of pair) { let g = 0; while (occ.floors(v) < 3 && g++ < 4) occ.addHouse(v, false); }
    for (const v of [...pair, mid]) for (const sx of [1, 2]) out.tubes.push(town.edit(v, 'add', () => occ.addTube(v, sx, 3), performance.now()));
    // a level-1 (ground) tube on free ground beside them
    for (const f of adj[mid]) if (free(f) && !pair.includes(f)) for (const g2 of adj[f]) if (free(g2) && g2 !== mid && !adj[g2].has(pair[0]) && !adj[g2].has(pair[1])) { for (const v of [f, g2]) out.tubes.push(town.edit(v, 'add', () => occ.addTube(v, 0, 3), performance.now())); break; }
    out.tower = { x: grid.positions[pair[0] * 2], y: grid.positions[pair[0] * 2 + 1], z: occ.groundY(pair[0]), x2: grid.positions[pair[1] * 2], y2: grid.positions[pair[1] * 2 + 1], floors: [occ.floors(pair[0]), occ.floors(pair[1])] };
  }
  // a moon pool: a short pier of two vertices on the shore
  for (let v = 0; v < grid.vertexCount && !out.pool; v++) {
    if (!occ.canAdd(v, 'pier')) continue;
    for (const n of adj[v]) if (occ.canAdd(n, 'pier')) { if (town.edit(v, 'add', () => occ.addPier(v), performance.now()) && town.edit(n, 'add', () => occ.addPier(n), performance.now())) { out.pool = { x: grid.positions[n * 2], y: grid.positions[n * 2 + 1], z: occ.groundY(n), x2: grid.positions[v * 2], y2: grid.positions[v * 2 + 1] }; break; } }
  }
  town.rebuildAll();
  return out;
});
console.log('p2 scene', JSON.stringify(scene));
check(scene.tower && scene.tubes.length > 3 && scene.tubes.every(Boolean), `tubes placed at levels 1 to 3 (${JSON.stringify(scene.tubes)})`);
await wait(2500);
await at(12);
if (scene.tower) {
  const t = scene.tower, mx = (t.x + t.x2) / 2, my = (t.y + t.y2) / 2;
  const dl = Math.hypot(t.x2 - t.x, t.y2 - t.y), px = -(t.y2 - t.y) / dl, py = (t.x2 - t.x) / dl; side = async (name, d, h, dy, sg) => { if (ONLY && !ONLY.test(name)) return; await view([mx + px * d * sg, t.z + h, -(my + py * d * sg)], [mx, t.z + dy, -my]); await wait(1100); await shot(name); };
  await side('tubes-levels', 6.0, 4.6, 1.2, 1);
  await side('tubes-levels-b', 6.0, 4.6, 1.2, -1);
  await side('tubes-close', 3.6, 3.4, 1.3, -1); // (the +1 side is blocked by the hull pair; the -1 side looks into the gap between them)
  await side('tubes-low', 4.5, 1.5, 1.3, -1);
  await ring('hull-tower-top', t.x, t.y, t.z, 5.0, 5.2, 2.2, 0.4);
  await ring('hull-tower-mid', t.x, t.y, t.z, 3.6, 3.2, 1.8, 2.4);
  await ring('hull-tower-legs', t.x, t.y, t.z, 3.2, 0.9, 0.3, 1.1);
  await ring('hull-tower-legs2', t.x, t.y, t.z, 3.2, 0.9, 0.3, 3.6);
  await ring('hull-tower-ladder', t.x, t.y, t.z, 4.2, 1.6, 0.9, 5.2);
}
if (scene.pool) {
  const q = scene.pool;
  await ring('moonpool', q.x, q.y, q.z, 0.9, 0.55, 0.05, 0.5);
  await ring('moonpool-top', q.x, q.y, q.z, 0.35, 0.9, 0.0, 0.15);
  await ring('moonpool-wide', q.x, q.y, q.z, 3.4, 1.9, 0.2, 0.9);
} else console.log('no moon pool placed');
const sites = await page.evaluate(() => (window.porchlight.data.sites ?? []).map((s) => ({ id: s.id, kind: s.kind, x: s.x, y: s.y, z: s.z, a: s.a })));
const kindsSeen = new Set(sites.map((s) => s.kind));
console.log('sites', sites.length, 'kinds', [...kindsSeen]);
check(sites.length > 0, `work sites placed (${sites.length}, kinds ${[...kindsSeen].join(',')})`);
for (const k of kindsSeen) {
  const st = sites.find((s) => s.kind === k);
  await aim([st.x + Math.sin(st.a) * 2.6, st.z + 1.9, -(st.y - Math.cos(st.a) * 2.6)], [st.x, st.z + 0.3, -st.y]); await wait(1100); await shot(`site-${k}`);
}
// a worker at a site: stand a camera next to one
await at(10.5); await page.evaluate(() => { const { clock, peds } = window.porchlight; clock.speed = 60; });
let wk = null;
for (let i = 0; i < 40 && !wk; i++) { await wait(500); wk = await page.evaluate(() => { const a = window.porchlight.peds.actors().find((a) => String(a.act).startsWith('kh-')); return a ? { act: a.act, x: a.x, y: a.y, z: a.z } : null; }); }
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log('site worker', JSON.stringify(wk));
check(!!wk, 'a diver works at a site (kh- act)');
if (wk) { await view([wk.x + 0.7, wk.z + 0.55, -wk.y + 0.8], [wk.x, wk.z + 0.15, -wk.y]); await wait(900); await shot(`site-worker-${wk.act}`); }
// night: tubes, moon pool, a site
await at(23);
if (scene.tower) { const t = scene.tower, mx = (t.x + t.x2) / 2, my = (t.y + t.y2) / 2; await side('night-tubes', 6.0, 4.6, 1.2, 1); await ring('night-tower', t.x, t.y, t.z, 5.0, 4.4, 1.8, 0.4); }
if (scene.pool) await ring('night-moonpool', scene.pool.x, scene.pool.y, scene.pool.z, 0.9, 0.55, 0.05, 0.5);
await at(23); await view(...day); await wait(1500); await shot('night-island');
await view(...street); await wait(1200); await shot('night-street');
// (last: it stops the frame loop to draw the sub by hand)
{ // a sub gliding over a level-2 tube: stop a driving sub, then stand a one-storey-up tube on free ground right beside it (its blend range of 0.75 lifts the sub)
  await at(8); await page.evaluate(() => { window.porchlight.clock.speed = 30; });
  for (let i = 0; i < 40 && !(await page.evaluate(() => [...window.porchlight.traffic.cars.values()].some((c) => c.state === 'drive' && c.sc > 0.9))); i++) await wait(500);
  await page.evaluate(() => { const { clock, traffic } = window.porchlight; clock.speed = 0; for (const c of traffic.cars.values()) if (c.state === 'drive' && c.sc > 0.9) { c.kind = 0; break; } });
  const t = await page.evaluate(() => {
    const { grid, occ, town, traffic } = window.porchlight, c = [...traffic.cars.values()].find((c) => c.state === 'drive' && c.sc > 0.9); if (!c) return null;
    const adj = Array.from({ length: grid.vertexCount }, () => new Set());
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
    const free = (v) => !grid.boundary[v] && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !occ.hasPier(v) && occ.buildable(v) && !occ.tubeMask(v);
    const P = grid.positions, dist = (a, b) => { const ax = P[a * 2], ay = P[a * 2 + 1], dx = P[b * 2] - ax, dy = P[b * 2 + 1] - ay, l2 = dx * dx + dy * dy, u = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.y - ay) * dy) / l2)); return Math.hypot(c.x - ax - dx * u, c.y - ay - dy * u); };
    let best = null;
    for (let a = 0; a < grid.vertexCount; a++) { if (!free(a) || Math.hypot(P[a * 2] - c.x, P[a * 2 + 1] - c.y) > 5) continue; for (const b of adj[a]) if (b > a && free(b)) { const d = dist(a, b); if (!best || d < best.d) best = { a, b, d }; } }
    if (!best) return null;
    const ok = town.edit(best.a, 'add', () => occ.addTube(best.a, 1, 3), performance.now()) && town.edit(best.b, 'add', () => occ.addTube(best.b, 1, 3), performance.now());
    town.rebuildAll();
    const dx = P[best.b * 2] - P[best.a * 2], dy = P[best.b * 2 + 1] - P[best.a * 2 + 1], l = Math.hypot(dx, dy);
    return { ok, d: best.d, x: (P[best.a * 2] + P[best.b * 2]) / 2, y: (P[best.a * 2 + 1] + P[best.b * 2 + 1]) / 2, z: c.z, nx: -dy / l, ny: dx / l, gz: occ.groundY(best.a), cid: c.id };
  });
  console.log('sub over tube', JSON.stringify(t));
  if (t) {
    await wait(1500);
    // (no road runs within the blend range of a free-standing tube, so place the sub by hand: stop the frame loop, draw a copy of the car at the tube's middle with the clearance the game uses, render once)
    await page.evaluate(async (t) => {
      const { createTubeClearance } = await import('/src/render/tubes.ts'), pl = window.porchlight, car = pl.traffic.cars.get(t.cid);
      window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 100));
      const fake = { ...car, x: t.x, y: t.y, z: t.gz, dx: t.ny, dy: -t.nx, sc: 1 };
      window.__redraw = () => { pl.carMeshes.draw([fake], createTubeClearance(pl.grid, pl.occ)); pl.renderer.render(pl.view.scene, pl.view.camera); };
    }, t);
    for (const [name, sg, h, d] of [['sub-over-tube', 1, 1.9, 1.7], ['sub-over-tube-b', -1, 1.9, 1.7], ['sub-over-tube-high', 1, 3.2, 1.0]]) { await aim([t.x + sg * t.nx * d, t.gz + h, -(t.y + sg * t.ny * d)], [t.x, t.gz + 1.25, -t.y]); await page.evaluate(() => window.__redraw()); await wait(300); await page.evaluate(() => window.__redraw()); await shot(name); }
  }
}
await page.evaluate(() => { window.porchlight.view.controls.maxPolarAngle = Math.PI / 2 - 0.14; });
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

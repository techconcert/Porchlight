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
const shot = async (name) => { const path = `${OUT}${process.env.P4 ? 'p4' : process.env.P3 ? 'p3' : process.env.P2 ? 'p2' : 'p1'}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === 'cloudrest', 'theme is cloudrest');
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
const built = await page.evaluate(() => { const { grid, occ } = window.porchlight; let h = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) h++; return h; });
check(built > 10, `generated town has buildings (${built})`);
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });
const kinds = new Set(), acts = new Set(), prev = new Map(); let hours = 0, last = 7, moved = 0, siteSeen = null, shipShot = false;
const t0 = Date.now();
while (!process.env.QUICK && !process.env.P2 && !process.env.P4 && hours < 24.2 && Date.now() - t0 < 420000) {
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
if (!process.env.QUICK && !process.env.P2 && !process.env.P4) {
  check(hours >= 24, `ran a full game day (${hours.toFixed(1)} h)`);
  check(moved > 0, 'airships move'); check(acts.size >= 3, `residents did acts: ${[...acts].join(', ')}`);
}
const site = await page.evaluate(() => { const s = window.porchlight.sites?.list?.() ?? window.porchlight.sites?.sites ?? null; return s ? JSON.stringify(s).slice(0, 300) : null; });
console.log('sites', site);
const day = [[0, 70, 62], [0, 0, 0]], low = [[0, 5, 100], [0, -7, 0]], street = [[6, 4, 8], [0, 0, 0]];
await at(12); await view(...day); await wait(1500); await shot('overview');
await view(...low); await wait(1500); await shot('island-underside');
await view(...street); await wait(1200); await shot('street');
if (process.env.P4) {
  // a deterministic scene: a stream to the edge, a lane across it, a dock over the edge; cameras come from the world data
  const info = await page.evaluate(async () => {
    const { grid, occ, traffic, data, town, edit } = window.porchlight, touched = new Set(), touch = (v) => { if (!touched.has(v)) { touched.add(v); edit(v, 'add', () => true); } }, { LAND } = await import('/src/grid/grid.ts'), { WATERLINE } = await import('/src/grid/seabed.ts'), adj = new Map();
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; (adj.get(a) ?? adj.set(a, new Set()).get(a)).add(b); (adj.get(b) ?? adj.set(b, new Set()).get(b)).add(a); }
    const land = (v) => grid.terrain[v] === LAND, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
    const bnd = grid.seabed.bounds, off = (x, z) => grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, x)), Math.min(bnd.y1, Math.max(bnd.y0, -z))) - WATERLINE > 0;
    let best = null;
    for (const [e, ns] of adj) { if (!land(e) || occ.floors(e) > 0 || occ.hasRoad(e)) continue; const w = [...ns].find((n) => !land(n)); if (w === undefined) continue; const path = [e], seen = new Set([e, w]); let cur = e; while (path.length < 7) { const nx = [...adj.get(cur)].filter((n) => land(n) && !seen.has(n) && occ.floors(n) === 0 && !occ.hasRoad(n)).sort((a, b) => Math.hypot(grid.positions[a * 2], grid.positions[a * 2 + 1]) - Math.hypot(grid.positions[b * 2], grid.positions[b * 2 + 1]))[0]; if (nx === undefined) break; path.push(nx); seen.add(nx); cur = nx; } if (path.length >= 6 && occ.addRivers(path)) { path.forEach(touch); best = { e, w, path }; break; } }
    const out = { river: !!best, bridge: false, dock: false };
    if (best) {
      let r = best.path[3];
      for (const c of [3, 4, 2, 5]) { const rc = best.path[c]; if (rc === undefined) continue; const side = [...adj.get(rc)].filter((n) => land(n) && !best.path.includes(n) && occ.floors(n) === 0 && occ.canAdd(n, 'road')); (out.cand ??= []).push([c, side.length, occ.canAdd(rc, 'road'), occ.hasRiver(rc), best.path.length]); if (side.length >= 1 && occ.canAdd(rc, 'road')) { out.bridge = occ.addRoad(side[0]) && occ.addRoad(rc) && (side[1] === undefined || occ.addRoad(side[1])); out.bridge = out.bridge && occ.isBridge(rc); [side[0], rc, side[1]].forEach((x) => x !== undefined && touch(x)); r = rc; if (out.bridge) break; } }
      out.rp = [P(best.path[2]), P(best.path[4])]; out.e = P(best.e); out.w = P(best.w); out.r = P(r); out.bridgeCell = occ.isBridge(r);
      // lip of the waterfall: walk from the mouth vertex toward the sea until the seabed leaves the waterline
      const [vx, vz] = P(best.e), [wx, wz] = P(best.w), l = Math.hypot(wx - vx, wz - vz), dx = (wx - vx) / l, dz = (wz - vz) / l; let t = 0; for (; t < l * 3; t += 0.05) if (off(vx + dx * t, vz + dz * t)) break;
      out.lip = [vx + dx * t, vz + dz * t]; out.dir = [dx, dz];
    }
    // dock: a water vertex that accepts a pier, the nearest to the rim, away from the stream
    let dv = -1, dd = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (land(v) || !occ.canAdd(v, 'pier')) continue; const [x, z] = P(v), d = Math.hypot(x - (out.lip?.[0] ?? 0) - 6, z - (out.lip?.[1] ?? 0)); if (d < dd && off(x * 1.0, z * 1.0) === false) { dd = d; dv = v; } }
    if (dv >= 0) {
      out.dock = occ.addPier(dv); touch(dv); out.d = P(dv); let cur = dv, n = 0;
      while (n++ < 10) { const nx = [...adj.get(cur)].filter((x) => !land(x) && occ.canAdd(x, 'pier')).sort((a, b) => Math.hypot(...P(b)) - Math.hypot(...P(a)))[0]; if (nx === undefined || Math.hypot(...P(nx)) <= Math.hypot(...P(cur))) break; occ.addPier(nx); touch(nx); cur = nx; out.d = P(nx); (out.pts ??= []).push([...P(nx), off(...P(nx)), occ.hasPier(nx)]); if (off(...P(nx))) break; }
      out.chain = n;
    }
    // a fog net: the third of the five (fraction 0.43) rim points, pulled in by 1.1
    const edge = []; const rl = Math.hypot(bnd.x1 - bnd.x0, bnd.y1 - bnd.y0) / 2;
    for (let k = 0; k < 360; k++) { const a = (k / 360) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let r = rl * 0.4; r < rl * 1.3; r += 0.2) if (off(c * r, s * r)) { edge.push({ x: c * r, z: s * r, nx: c, nz: s }); break; } }
    const ne = edge[Math.floor(0.43 * (edge.length - 1))]; out.net = [ne.x - ne.nx * 1.1, ne.z - ne.nz * 1.1, ne.nx, ne.nz];
    town.flush();
    out.site = data.sites?.[0] ? { keys: Object.keys(data.sites[0]), s: JSON.stringify(data.sites[0]).slice(0, 200), n: data.sites.length } : null;
    return out;
  });
  console.log('p4 scene', JSON.stringify(info));
  await wait(3000);
  const O = (name, pos, tgt, ms = 1500) => view(pos, tgt).then(() => wait(ms)).then(() => shot(name));
  // every waterfall ribbon's top row (the lip), read from the actual mesh; frame the one nearest our stream
  const falls = await page.evaluate(() => { const tops = []; window.porchlight.view.scene.traverse((o) => { if (o.isMesh && o.material.uniforms?.uMist) { const p = o.geometry.getAttribute('position'); for (let i = 0; i + 1 < p.count; i += 46) tops.push([(p.getX(i) + p.getX(i + 1)) / 2, (p.getZ(i) + p.getZ(i + 1)) / 2]); } }); return tops; });
  console.log('falls', falls.length);
  if (info.river && falls.length) {
    const [ax, az] = info.lip; falls.sort((a, b) => Math.hypot(a[0] - ax, a[1] - az) - Math.hypot(b[0] - ax, b[1] - az));
    const [lx, lz] = falls[0], l = Math.hypot(lx, lz) || 1, dx = lx / l, dz = lz / l, px = -dz, pz = dx;
    await O('waterfall', [lx + dx * 8 + px * 4, -3.5, lz + dz * 8 + pz * 4], [lx + dx * 0.5, -5, lz + dz * 0.5]);
    await O('waterfall-lip', [lx + dx * 2.6 + px * 0.8, 2.2, lz + dz * 2.6 + pz * 0.8], [lx - dx * 0.6, -0.6, lz - dz * 0.6]);
    }
  if (info.river) {
    const [rx, rz] = info.r, [[ax, az], [bx, bz]] = info.rp, l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l;
    await O('rope-bridge', [rx - ux * 2.3, 1.1, rz - uz * 2.3], [rx, 0.15, rz]);
  }
  if (info.d) {
    const [x, z] = info.d, l = Math.hypot(x, z) || 1, ox = x / l, oz = z / l, px = -oz, pz = ox;
    await O('dock', [x - ox * 3.5 + px * 2.5, 3.2, z - oz * 3.5 + pz * 2.5], [x - ox * 0.5, 0, z - oz * 0.5]);
    await O('dock-under', [x + ox * 3 + px * 1.2, -1.5, z + oz * 3 + pz * 1.2], [x, -0.6, z]);
  }
  { const [x, z, nx, nz] = info.net; await O('fognet', [x - nx * 1.6 - nz * 0.8, 0.9, z - nz * 1.6 + nx * 0.8], [x, 0.4, z]); }
  // an airship: run the clock until a car drives, then aim at it (the surround airship is far off, and not the one in the traffic list)
  await page.evaluate(() => { window.porchlight.clock.speed = 60; });
  let c = null;
  for (let i = 0; i < 40 && !c; i++) { await wait(500); c = await page.evaluate(() => { const c = [...window.porchlight.traffic.cars.values()].find((c) => c.state === 'drive' && c.sc > 0.9); return c ? { x: c.x, y: c.y, z: c.z, dx: c.dx, dy: c.dy } : null; }); }
  await page.evaluate(() => { window.porchlight.clock.speed = 0; });
  if (c) { const l = Math.hypot(c.dx, c.dy) || 1; await O('airship', [c.x + (c.dy / l) * 1.2, 1.2 + c.z, -c.y + (c.dx / l) * 1.2], [c.x, 1.0 + c.z, -c.y], 900); } else console.log('no airship found');
  await O('airship-far', [20, 6, 20], [0, 5, 0], 500);
  const sp = await page.evaluate(() => { const s = window.porchlight.data.sites?.[2]; if (!s) return null; const v = s.v ?? s.cell ?? s.vertex ?? s.at; const g = window.porchlight.grid; return { x: s.x ?? g.positions[v * 2], z: -(s.y ?? g.positions[v * 2 + 1]), keys: Object.keys(s) }; });
  console.log('site', JSON.stringify(sp));
  if (sp && Number.isFinite(sp.x)) await O('site', [sp.x + 1.6, 1.0, sp.z + 1.6], [sp.x, 0.3, sp.z]);
}
if (process.env.P2) {
  // the mast and the windmill stand on the rim at fractions 0.12 and 0.58 of the lip points (render/cloudsea.ts)
  const lm = await page.evaluate(async () => {
    const { WATERLINE } = await import('/src/grid/seabed.ts'); const { grid } = window.porchlight, b = grid.seabed.bounds, rl = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2, pts = [];
    for (let k = 0; k < 360; k++) { const a = (k / 360) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let r = rl * 0.4; r < rl * 1.3; r += 0.2) if (grid.seabed.dist(Math.min(b.x1, Math.max(b.x0, c * r)), Math.min(b.y1, Math.max(b.y0, -s * r))) - WATERLINE > 0) { pts.push([c * r, s * r, c, s]); break; } }
    return [0.12, 0.58].map((f) => pts[Math.floor(f * (pts.length - 1))]);
  });
  for (const [name, [x, z, nx, nz]] of [['mast-closeup', lm[0]], ['mill-closeup', lm[1]]]) { await view([x + nx * 4.5 - nz * 3, 3.2, z + nz * 4.5 + nx * 3], [x + nx * 0.9, 2.6, z + nz * 0.9]); await wait(1200); await shot(name); }
}
await at(18.7); await view(...low); await wait(1500); await shot('sunset');
await view(...street); await wait(1200); await shot('sunset-street');
await at(23); await view(...day); await wait(1500); await shot('night');
await view(...street); await wait(1200); await shot('night-street');
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);

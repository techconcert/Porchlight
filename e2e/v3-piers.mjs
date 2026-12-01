// #36 gate: piers. Builds straight, bend, T, cross, end and shore-joint piers on the coast, a stilt house with a pier and a door beside a road and a shop, and pedestrians walking on a pier.
// Shots at street, mid and far, day and night. Run: node e2e/v3-piers.mjs [seed] [shots|perf|all] -> docs/qa/v3-piers-<scene>-<view>-<time>.png (DSF 1) and a JSON line of frame costs. About 4 to 8 minutes in software GL.
import { launch, denseTown, frameTime } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1), mode = process.argv[3] ?? 'all';
const f = await launch({ port: 5201, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1500);

const scenes = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const V = grid.vertexCount, P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
  const adj = Array.from({ length: V }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  const inner = (v) => !grid.boundary[v] && adj[v].every((n) => !grid.boundary[n]);
  const used = new Set();
  const ok = (v) => occ.shallow(v) && inner(v) && !used.has(v);
  const bearing = (v) => Math.atan2(P(v)[1], P(v)[0]);
  const dAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const unit = (a, b) => { const d = [P(b)[0] - P(a)[0], P(b)[1] - P(a)[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  const world = (v) => [P(v)[0], -P(v)[1]];
  const claim = (vs) => vs.forEach((v) => { used.add(v); adj[v].forEach((n) => used.add(n)); });
  // The coast vertex of land at a bearing that has a shallow neighbour (the farthest out).
  const shore = (ang) => { let best = -1, br = 0; for (let v = 0; v < V; v++) if (occ.buildable(v) && !used.has(v) && dAng(bearing(v), ang) < 0.45 && adj[v].some(ok) && Math.hypot(...P(v)) > br) { br = Math.hypot(...P(v)); best = v; } return best; };
  const chain = (L, steps, turnAfter = 99, turn = 0) => {
    const out = [L];
    let d = unit(L, adj[L].filter(ok).sort((a, b) => Math.hypot(...P(b)) - Math.hypot(...P(a)))[0]);
    let cur = L;
    for (let i = 0; i < steps; i++) {
      if (i === turnAfter) d = [d[0] * Math.cos(turn) - d[1] * Math.sin(turn), d[0] * Math.sin(turn) + d[1] * Math.cos(turn)];
      const next = adj[cur].filter((n) => ok(n) && !out.includes(n)).sort((a, b) => { const s = (n) => { const u = unit(cur, n); return u[0] * d[0] + u[1] * d[1]; }; return s(b) - s(a); })[0];
      if (next === undefined) break;
      out.push(next); cur = next;
    }
    return out;
  };
  const out = {};
  const info = (name, vs) => { const a = world(vs[0]), b = world(vs[vs.length - 1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out[name] = { start: a, end: b, c, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
  // Straight: a road on the land beside the shore vertex, a pier from the shore vertex five shallow vertices out.
  const road = (L) => { const R = adj[L].filter((n) => occ.buildable(n) && !occ.hasPier(n)).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (R !== undefined) occ.addRoad(R); return R; };
  const L1 = shore(0.3), c1 = chain(L1, 5); claim(c1); c1.forEach((v) => occ.addPier(v)); road(L1); info('straight', c1);
  // Bend: out, then turned by 70 degrees.
  const L2 = shore(1.5), c2 = chain(L2, 6, 3, 1.2); claim(c2); c2.forEach((v) => occ.addPier(v)); road(L2); info('bend', c2);
  // T: a straight pier with a branch off its third vertex.
  const L3 = shore(2.6), c3 = chain(L3, 5); claim(c3); c3.forEach((v) => occ.addPier(v)); road(L3);
  { const hub = c3[3], d = unit(c3[0], c3[5] ?? c3[c3.length - 1]); const side = adj[hub].filter((n) => ok(n) && !c3.includes(n)).sort((a, b) => { const s = (n) => { const u = unit(hub, n); return Math.abs(u[0] * d[0] + u[1] * d[1]); }; return s(a) - s(b); })[0]; if (side !== undefined) { occ.addPier(side); const s2 = adj[side].filter((n) => ok(n) && !c3.includes(n) && n !== side).sort((a, b) => Math.hypot(...P(b)) - Math.hypot(...P(a)))[0]; if (s2 !== undefined) occ.addPier(s2); } }
  info('tee', c3);
  // Cross: a wet vertex with four free shallow neighbours, all piers, reached by a short pier from the shore.
  let hub = -1, hr = 0; for (let v = 0; v < V; v++) if (ok(v) && grid.bed[v] < -0.3 && dAng(bearing(v), 3.7) < 0.5 && adj[v].filter(ok).length >= 4 && Math.hypot(...P(v)) > hr) { hr = Math.hypot(...P(v)); hub = v; }
  const arms = adj[hub].filter(ok).map((n) => ({ n, a: Math.atan2(P(n)[1] - P(hub)[1], P(n)[0] - P(hub)[0]) })).sort((a, b) => a.a - b.a);
  const pick = [arms[0]]; for (const m of arms) if (pick.length < 4 && pick.every((p) => dAng(p.a, m.a) > 0.9)) pick.push(m);
  occ.addPier(hub); pick.forEach((m) => occ.addPier(m.n)); claim([hub, ...pick.map((m) => m.n)]);
  out.cross = { start: world(pick[0].n), end: world(pick[pick.length - 1].n), c: world(hub), d: [1, 0] }; out.cross.d = (() => { const a = world(hub), b = world(pick[0].n), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; })();
  out.cross.start = world(pick[0].n); out.cross.end = world(hub);
  // House: a road along the coast, a shop on land, a pier with stilt houses beside it; the doors face the pier.
  const L5 = shore(4.7), c5 = chain(L5, 4); claim(c5); c5.forEach((v) => occ.addPier(v));
  const R = road(L5);
  const roadV = [R]; for (let i = 0; i < 2; i++) { const nx = adj[roadV[roadV.length - 1]].filter((n) => occ.buildable(n) && !roadV.includes(n) && !occ.hasPier(n) && n !== L5).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (nx === undefined) break; roadV.push(nx); occ.addRoad(nx); }
  const land = new Set(); for (const r of roadV) for (const n of adj[r]) if (occ.buildable(n) && !occ.hasRoad(n) && !occ.hasPier(n)) land.add(n);
  [...land].forEach((n, i) => { for (let j = 0; j < 5; j++) occ.addHouse(n, true); }); // tall shops all round (jobs for the stilt residents)
  const stilt = []; for (const p of c5.slice(1)) for (const n of adj[p]) if (occ.shallow(n) && !occ.hasPier(n) && inner(n) && !stilt.some((s) => s === n || adj[s].includes(n)) && stilt.length < 4) { stilt.push(n); occ.addHouse(n); occ.addHouse(n); if (stilt.length % 2) occ.addHouse(n); }
  info('house', c5);
  out.landR = (() => { let r = 0; for (let v = 0; v < V; v++) if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(...P(v))); return r; })();
  out.pierVerts = []; for (let v = 0; v < V; v++) if (occ.hasPier(v)) out.pierVerts.push(P(v));
  town.rebuildAll();
  return out;
});
console.log(JSON.stringify(Object.fromEntries(Object.entries(scenes).filter(([k]) => k !== 'pierVerts'))));
await wait(3000);

const views = ({ start, end, c, d, side }) => {
  const n = [-d[1], d[0]];
  return {
    street: side ? [[c[0] + n[0] * 3.6, 0.75, c[1] + n[1] * 3.6], [c[0], 0.4, c[1]]] : [[start[0] - d[0] * 3.2 + n[0] * 0.9, 0.62, start[1] - d[1] * 3.2 + n[1] * 0.9], [c[0], 0.3, c[1]]],
    streetSea: [[end[0] + d[0] * 3.4 + n[0] * 1.1, 0.5, end[1] + d[1] * 3.4 + n[1] * 1.1], [c[0], 0.3, c[1]]],
    mid: [[c[0] - d[0] * 5 + n[0] * 5.5, 4.4, c[1] - d[1] * 5 + n[1] * 5.5], [c[0], 0.1, c[1]]],
    far: [[c[0] - d[0] * 12 + n[0] * 9, 11, c[1] - d[1] * 12 + n[1] * 9], [c[0], 0, c[1]]],
    joint: [[start[0] - d[0] * 2.2 + n[0] * 1.4, 0.55, start[1] - d[1] * 2.2 + n[1] * 1.4], [start[0] + d[0] * 0.8, 0.1, start[1] + d[1] * 0.8]],
    end: [[end[0] - d[0] * 2.4 + n[0] * 1.5, 0.5, end[1] - d[1] * 2.4 + n[1] * 1.5], [end[0], 0.15, end[1]]],
  };
};
const shoot = async (name, vns, hours = [['day', 12], ['night', 23]], keep = false) => {
  for (const [tn, hour] of hours) {
    if (!keep) await at(hour); else await page.evaluate((h) => { window.porchlight.clock.hour = h; }, hour);
    await wait(500);
    const vs = views({ ...scenes[name.split('+')[0]], side: name.startsWith('house') });
    for (const vn of vns) {
      if (tn === 'night' && vn === 'streetSea') continue;
      await view(...vs[vn]);
      await wait(900);
      await page.screenshot({ path: `docs/qa/v3-piers-${name.split('+')[1] ?? name}-${vn}-${tn}.png` });
    }
  }
};
if (mode !== 'perf') {
  if (mode !== 'walk') {
  await shoot('straight+straight', ['street', 'streetSea', 'mid', 'far']);
  await shoot('bend+bend', ['street', 'mid', 'far']);
  await shoot('tee+tee', ['street', 'mid', 'far']);
  await shoot('cross+cross', ['street', 'mid', 'far']);
  await shoot('straight+end', ['end']);
  await shoot('straight+joint', ['joint']);
  await shoot('house+house', ['street', 'streetSea', 'mid', 'far']);
  }
  // Pedestrians on the pier: run the day in fast forward until a walker stands on a pier vertex, then freeze.
  // The simulation is stepped by hand (the software renderer is too slow to catch a walker mid-pier in real time).
  const found = await page.evaluate((pv) => {
    const { peds, clock } = window.porchlight;
    peds.reset(7.0); clock.speed = 0;
    let h = 7.0;
    for (let i = 0; i < 60000; i++) {
      h = (h + 0.002) % 24; peds.update(h, 0.02);
      for (const w of peds.walkers.values()) if (w.state === 'walk' && pv.some(([x, y]) => Math.hypot(w.x - x, w.y - y) < 0.3)) { clock.hour = h; return true; }
    }
    return false;
  }, scenes.pierVerts);
  console.log('walker on a pier:', found, JSON.stringify(await page.evaluate(() => ({ stats: window.porchlight.data.stats(), counts: window.porchlight.peds.counts(), homes: window.porchlight.town.buildings.map((b) => [b.kind, !!b.door, b.door?.level ?? -1]) }))));
  await wait(500);
  const where = await page.evaluate((pv) => { const { peds } = window.porchlight; for (const w of peds.walkers.values()) if (w.state === 'walk' && pv.some(([x, y]) => Math.hypot(w.x - x, w.y - y) < 0.45)) return [w.x, -w.y]; return null; }, scenes.pierVerts);
  if (where) {
    const [x, z] = where, rl = Math.hypot(x, z) || 1, d = [-x / rl, -z / rl], n = [-d[1], d[0]]; // d: toward the island centre; the cameras stand out to sea of the walker looking in
    for (const [tn, hour] of [['day', 8.5], ['night', 23]]) {
      await page.evaluate((h) => { window.porchlight.clock.hour = h; }, hour);
      await wait(400);
      for (const [vn, pos, tgt] of [['street', [x - d[0] * 2.4 + n[0] * 0.6, 0.55, z - d[1] * 2.4 + n[1] * 0.6], [x, 0.2, z]], ['mid', [x - d[0] * 3.5 + n[0] * 3, 2.4, z - d[1] * 3.5 + n[1] * 3], [x, 0, z]], ['far', [x - d[0] * 9 + n[0] * 5, 8, z - d[1] * 9 + n[1] * 5], [x, 0, z]]]) {
        await view(pos, tgt); await wait(700);
        await page.screenshot({ path: `docs/qa/v3-piers-walkers-${vn}-${tn}.png` });
      }
    }
  }
}

if (mode !== 'shots' && mode !== 'walk') {
  // Perf: the dense town (as v3-stilts-sea.mjs) without and with every shallow and shore vertex a pier (up to 400) and the stilt houses beside them.
  await page.evaluate((s) => window.porchlight.resetMap(s), 1);
  await wait(1200);
  await denseTown(page, 'three');
  await wait(1500);
  await at(12);
  const run = async () => { const o = {}; for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) { await view(pos, target); await wait(1500); o[name] = await frameTime(page, 40); } return o; };
  console.log('perf-dense (no piers)', JSON.stringify(await run()));
  await page.evaluate(() => {
    const { grid, occ, town } = window.porchlight;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.shallow(v)) while (occ.removeTop(v));
    let n = 0; for (let v = 0; v < grid.vertexCount && n < 400; v++) if (occ.canAdd(v, 'pier')) { occ.addPier(v); n++; }
    town.rebuildAll();
  });
  await wait(2500);
  console.log('perf-dense (every shallow and shore vertex a pier (up to 400))', JSON.stringify(await run()));
}
console.log('errors', JSON.stringify(f.errors));
await f.close();

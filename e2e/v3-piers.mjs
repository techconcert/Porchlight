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
  const free = (v) => occ.canAdd(v, 'pier') && inner(v) && !used.has(v);
  const bearing = (v) => Math.atan2(P(v)[1], P(v)[0]);
  const dAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const unit = (a, b) => { const d = [P(b)[0] - P(a)[0], P(b)[1] - P(a)[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  const rot = (d, a) => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const world = (v) => [P(v)[0], -P(v)[1]];
  const claim = (vs) => vs.forEach((v) => { used.add(v); adj[v].forEach((n) => used.add(n)); });
  // The joint vertex of a bearing: a dry beach vertex of the shallows that takes a pier and has a wet neighbour (the farthest out).
  const joint = (ang) => { let best = -1, bs = 1e9; for (let v = 0; v < V; v++) if (occ.shallow(v) && !occ.wet(v) && free(v) && adj[v].some((n) => free(n) && occ.wet(n))) { const sc = dAng(bearing(v), ang); if (sc < bs) { bs = sc; best = v; } } return best; };
  /** The free neighbour whose direction is closest to `want` (dot at least `min`), or -1. */
  const toward = (cur, want, min, avoid = []) => { let best = -1, bs = min; for (const n of adj[cur]) if (free(n) && !avoid.includes(n)) { const sc = dot(unit(cur, n), want); if (sc > bs) { bs = sc; best = n; } } return best; };
  /** A run that keeps its heading: each step is the neighbour closest to the previous step's direction. */
  const run = (from, dir, steps, avoid = []) => { const out = [from]; let d = dir, cur = from; for (let i = 0; i < steps; i++) { const n = toward(cur, d, 0.45, [...avoid, ...out]); if (n < 0) break; d = unit(cur, n); out.push(n); cur = n; } return out; };
  const out = {};
  const info = (name, vs, extra = []) => { const a = world(vs[0]), b = world(vs[vs.length - 1]), all = [...vs, ...extra].map(world), c = [all.reduce((s, p) => s + p[0], 0) / all.length, all.reduce((s, p) => s + p[1], 0) / all.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out[name] = { start: a, end: b, c, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
  const road = (J) => { const R = adj[J].filter((n) => occ.buildable(n) && !occ.hasPier(n)).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (R !== undefined) occ.addRoad(R); return R; };
  /** A joint vertex nearest the bearing from which a straight run of `steps` wet vertices leads out to sea. */
  const start = (ang, steps) => {
    const cands = []; for (let v = 0; v < V; v++) if (occ.shallow(v) && !occ.wet(v) && free(v) && adj[v].some((n) => occ.buildable(n) && !occ.hasPier(n))) cands.push(v); // (a road can run beside the joint)
    cands.sort((a, b) => dAng(bearing(a), ang) - dAng(bearing(b), ang));
    for (const J of cands) for (const W of adj[J].filter((n) => free(n) && occ.wet(n))) { const dir = unit(J, W), c = run(J, dir, steps); if (c.length > steps) return { J, dir, c }; }
    throw new Error('no run of ' + steps + ' at ' + ang);
  };
  const lay = (vs) => vs.forEach((v) => occ.addPier(v));
  // Straight: the joint, a road beside it, a run of seven.
  { const { J, c } = start(0.3, 4); claim(c); lay(c); road(J); info('straight', c); }
  // Bend: three out, a turn of ninety degrees, three more.
  { const { J, c: a0 } = start(1.5, 2), a = a0; const last = a[a.length - 1], t = toward(last, rot(unit(a[a.length - 2], last), 1.5), 0.45, a); const b = t < 0 ? [] : run(t, unit(last, t), 2, a); const c = [...a, ...(t < 0 ? [] : b)]; claim(c); lay(c); road(J); info('bend', c); }
  // T: a run of six with a branch of two off its fourth vertex, to one side.
  { const { J, c } = start(2.6, 3), h = c[1], d0 = unit(c[0], h), t = toward(h, rot(d0, 1.5), 0.45, c), br = t < 0 ? [] : run(t, unit(h, t), 2, c); claim([...c, ...br]); lay([...c, ...br]); road(J); info('tee', c, br); }
  // Cross: a run of six with a branch of two to each side off its fourth vertex.
  { const { J, c } = start(3.7, 3), h = c[1], d0 = unit(c[0], h), t1 = toward(h, rot(d0, 1.5), 0.45, c), t2 = toward(h, rot(d0, -1.5), 0.45, [...c, t1]), b1 = t1 < 0 ? [] : run(t1, unit(h, t1), 2, c), b2 = t2 < 0 ? [] : run(t2, unit(h, t2), 2, [...c, ...b1]); claim([...c, ...b1, ...b2]); lay([...c, ...b1, ...b2]); road(J); info('cross', c, [...b1, ...b2]); }
  // House: a road along the coast, shops on land, a pier with stilt houses beside it; the doors face the pier.
  { const { J, c } = start(4.7, 2); claim(c); lay(c);
    const R = road(J);
    const roadV = [R]; for (let i = 0; i < 2; i++) { const nx = adj[roadV[roadV.length - 1]].filter((n) => occ.buildable(n) && !roadV.includes(n) && !occ.hasPier(n) && n !== J).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (nx === undefined) break; roadV.push(nx); occ.addRoad(nx); }
    const land = new Set(); for (const r of roadV) for (const n of adj[r]) if (occ.buildable(n) && !occ.hasRoad(n) && !occ.hasPier(n)) land.add(n);
    [...land].forEach((n) => { for (let j = 0; j < 5; j++) occ.addHouse(n, true); });
    const stilt = []; for (const p of c.slice(1)) for (const n of adj[p]) if (occ.shallow(n) && !occ.hasPier(n) && inner(n) && !stilt.some((s) => s === n || adj[s].includes(n)) && stilt.length < 4) { stilt.push(n); occ.addHouse(n); occ.addHouse(n); if (stilt.length % 2) occ.addHouse(n); }
    info('house', c);
  }
  out.landR = (() => { let r = 0; for (let v = 0; v < V; v++) if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(...P(v))); return r; })();
  out.pierVerts = []; for (let v = 0; v < V; v++) if (occ.hasPier(v)) out.pierVerts.push(P(v));
  town.rebuildAll();
  out.stair = (() => { for (const b of town.buildings) if (b.door?.level === 1) return { at: [b.door.x, -b.door.y], to: [P(b.door.n)[0], -P(b.door.n)[1]] }; return null; })();
  return out;
});
console.log(JSON.stringify(Object.fromEntries(Object.entries(scenes).filter(([k]) => k !== 'pierVerts' && k !== 'stair'))));
await wait(3000);

const views = ({ start, end, c, d, side }) => {
  const n = [-d[1], d[0]];
  return {
    street: side ? (() => { const sg = (n[0] * c[0] + n[1] * c[1]) >= 0 ? 1 : -1; return [[c[0] + sg * n[0] * 5.2, 1.0, c[1] + sg * n[1] * 5.2], [c[0], 0.35, c[1]]]; })() : [[start[0] - d[0] * 3.2 + n[0] * 0.9, 0.62, start[1] - d[1] * 3.2 + n[1] * 0.9], [c[0], 0.3, c[1]]],
    streetSea: [[end[0] + d[0] * 3.4 + n[0] * 1.1, 0.5, end[1] + d[1] * 3.4 + n[1] * 1.1], [c[0], 0.3, c[1]]],
    mid: [[c[0] - d[0] * 5 + n[0] * 5.5, 4.4, c[1] - d[1] * 5 + n[1] * 5.5], [c[0], 0.1, c[1]]],
    far: [[c[0] - d[0] * 12 + n[0] * 9, 11, c[1] - d[1] * 12 + n[1] * 9], [c[0], 0, c[1]]],
    plan: [[c[0] + n[0] * 0.02, 12, c[1] + n[1] * 0.02], [c[0], 0, c[1]]],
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
      if (tn === 'night' && (vn === 'streetSea' || vn === 'plan')) continue;
      await view(...vs[vn]);
      await wait(900);
      await page.screenshot({ path: `docs/qa/v3-piers-${name.split('+')[1] ?? name}-${vn}-${tn}.png` });
    }
  }
};
if (mode !== 'perf') {
  if (mode !== 'walk') {
  await shoot('straight+straight', ['plan', 'street', 'streetSea', 'mid', 'far']);
  await shoot('bend+bend', ['plan', 'street', 'mid', 'far']);
  await shoot('tee+tee', ['plan', 'street', 'mid', 'far']);
  await shoot('cross+cross', ['plan', 'street', 'mid', 'far']);
  await shoot('straight+end', ['end']);
  await shoot('straight+joint', ['joint']);
  await shoot('house+house', ['street', 'streetSea', 'mid', 'far']);
  }
  // The stair meeting the deck, close (day and night).
  if (scenes.stair) {
    const [dx, dz] = scenes.stair.at, [px, pz] = scenes.stair.to, l = Math.hypot(px - dx, pz - dz), e = [(px - dx) / l, (pz - dz) / l], n = [-e[1], e[0]];
    for (const [tn, hour] of [['day', 12], ['night', 23]]) {
      await at(hour); await wait(400);
      await view([dx + e[0] * 1.5 + n[0] * 0.4, 0.5, dz + e[1] * 1.5 + n[1] * 0.4], [dx + e[0] * 0.2, 0.3, dz + e[1] * 0.2]); await wait(800);
      await page.screenshot({ path: `docs/qa/v3-piers-stair-close-${tn}.png` });
      if (tn === 'day') { await view([dx + e[0] * 2.2 + n[0] * 1.6, 0.6, dz + e[1] * 2.2 + n[1] * 1.6], [dx + e[0] * 0.4, 0.3, dz + e[1] * 0.4]); await wait(800); await page.screenshot({ path: 'docs/qa/v3-piers-stair-front-day.png' }); }
    }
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

// #37 gate: causeway roads. Builds a straight, a bend, a T, a cross and a joint with a land street (houses beside it) on the shallows, plus a car on the straight one.
// Shots at street, mid and far (and a plan view), day and night, DSF 1. Run: node e2e/v3-causeway.mjs [seed] [shots|perf|all] -> docs/qa/v3-causeway-<scene>-<view>-<time>.png and a JSON line of frame costs.
// About 5 to 8 minutes in software GL.
import { launch, denseTown, frameTime } from './fixtures.mjs';
const seeds = [Number(process.argv[2] ?? 4), 2, 3, 1, 5, 6, 7, 8], mode = process.argv[3] ?? 'all';
const f = await launch({ port: 5203, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
let scenes = null;
for (const seed of seeds) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1500);
  try { scenes = await build(); console.log('seed', seed); break; } catch (e) { console.log('seed', seed, 'no scenes:', String(e).slice(0, 80)); }
}
if (!scenes) throw new Error('no seed fits');
function build() { return page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const V = grid.vertexCount, P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
  const adj = Array.from({ length: V }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  const inner = (v) => !grid.boundary[v] && adj[v].every((n) => !grid.boundary[n]);
  const used = new Set();
  const free = (v) => grid.terrain[v] !== 0 && occ.canAdd(v, 'road') && inner(v) && !used.has(v);
  const bearing = (v) => Math.atan2(P(v)[1], P(v)[0]);
  const dAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const unit = (a, b) => { const d = [P(b)[0] - P(a)[0], P(b)[1] - P(a)[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  const rot = (d, a) => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const world = (v) => [P(v)[0], -P(v)[1]];
  const claim = (vs) => vs.forEach((v) => { used.add(v); adj[v].forEach((n) => used.add(n)); });
  const toward = (cur, want, min, avoid = []) => { let best = -1, bs = min; for (const n of adj[cur]) if (free(n) && !avoid.includes(n)) { const sc = dot(unit(cur, n), want); if (sc > bs) { bs = sc; best = n; } } return best; };
  const run = (from, dir, steps, avoid = []) => { const out = [from]; let d = dir, cur = from; for (let i = 0; i < steps; i++) { const n = toward(cur, d, 0.45, [...avoid, ...out]); if (n < 0) break; d = unit(cur, n); out.push(n); cur = n; } return out; };
  const out = {};
  const info = (name, vs, extra = []) => { const a = world(vs[0]), b = world(vs[vs.length - 1]), all = [...vs, ...extra].map(world), c = [all.reduce((s, p) => s + p[0], 0) / all.length, all.reduce((s, p) => s + p[1], 0) / all.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out[name] = { start: a, end: b, c, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
  /** The land street: the land vertex beside the joint, and up to three more inland, with houses on the free land beside them. */
  const street = (J) => {
    const roads = [adj[J].filter((n) => occ.buildable(n)).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]];
    if (roads[0] === undefined) return;
    for (let i = 0; i < 3; i++) { const nx = adj[roads[roads.length - 1]].filter((n) => occ.buildable(n) && !roads.includes(n) && n !== J && Math.hypot(...P(n)) < Math.hypot(...P(roads[roads.length - 1])) + 0.1).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (nx === undefined) break; roads.push(nx); }
    roads.forEach((r) => occ.addRoad(r));
    const land = new Set(); for (const r of roads) for (const n of adj[r]) if (occ.buildable(n) && !occ.hasRoad(n)) land.add(n);
    [...land].forEach((n, i) => { for (let j = 0; j < 2 + (i % 2); j++) occ.addHouse(n, i % 2 === 0); });
  };
  /** Candidate runs of `steps` eligible vertices out from a vertex beside land, best first: most vertices in the water, then nearest the bearing. */
  const starts = (ang, steps) => {
    const out = [];
    for (let v = 0; v < V; v++) if (free(v) && adj[v].some((n) => occ.buildable(n))) for (const W of adj[v].filter((n) => free(n))) { const c = run(v, unit(v, W), steps); if (c.length > steps) out.push({ J: v, c, score: c.filter((u) => occ.wet(u)).length * 10 - dAng(bearing(v), ang) }); }
    return out.sort((a, b) => b.score - a.score);
  };
  const lay = (vs) => vs.forEach((v) => occ.addRoad(v));
  /** Build a scene from the best run for which `extra(c)` returns the extra vertices (or null). */
  const scene = (name, ang, steps, extra) => {
    for (const { J, c } of starts(ang, steps)) {
      if (c.some((v) => used.has(v))) continue;
      const ex = extra(c); if (!ex) continue;
      claim([...c, ...ex]); lay([...c, ...ex]); street(J); info(name, c, ex); return c;
    }
    throw new Error('no scene ' + name);
  };
  const turnAt = (c, i, a) => { const h = c[i], d0 = unit(c[i - 1], h), t = toward(h, rot(d0, a), 0.45, c); return t < 0 ? null : run(t, unit(h, t), 2, c); };
  const turn = (c, a, both = false) => { for (let i = 1; i < c.length - 1; i++) { const b1 = turnAt(c, i, a), b2 = both && b1 ? turnAt(c, i, -a) : []; if (b1 && b2 && (!both || b2.length)) return [...b1, ...b2]; } return null; };
  scene('cross', 3.9, 4, (c) => turn(c, 1.5, true));
  scene('tee', 2.7, 4, (c) => turn(c, 1.5));
  scene('bend', 1.6, 3, (a) => { const last = a[a.length - 1], t = toward(last, rot(unit(a[a.length - 2], last), 1.5), 0.45, a); return t < 0 ? null : run(t, unit(last, t), 3, a); });
  out.straightV = scene('straight', 0, 6, () => []).map(world);
  out.landR = (() => { let r = 0; for (let v = 0; v < V; v++) if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(...P(v))); return r; })();
  town.rebuildAll();
  out.count = (() => { let n = 0; for (let v = 0; v < V; v++) if (occ.isCauseway(v)) n++; return n; })();
  return out;
}); }
console.log(JSON.stringify(Object.fromEntries(Object.entries(scenes).filter(([k]) => k !== 'straightV'))));
await wait(3000);

const views = ({ start, end, c, d }) => {
  const n = [-d[1], d[0]];
  return {
    street: [[start[0] + d[0] * 0.2 + n[0] * 0.55, 0.5, start[1] + d[1] * 0.2 + n[1] * 0.55], [start[0] + d[0] * 3, 0.15, start[1] + d[1] * 3]],
    streetSea: [[end[0] + d[0] * 3.6 + n[0] * 1.0, 0.6, end[1] + d[1] * 3.6 + n[1] * 1.0], [c[0], 0.0, c[1]]],
    side: [[c[0] + n[0] * 3.2, 0.5, c[1] + n[1] * 3.2], [c[0], -0.1, c[1]]],
    mid: [[c[0] - d[0] * 4 + n[0] * 5, 4.2, c[1] - d[1] * 4 + n[1] * 5], [c[0], 0.0, c[1]]],
    far: [[c[0] - d[0] * 11 + n[0] * 9, 10, c[1] - d[1] * 11 + n[1] * 9], [c[0], 0, c[1]]],
    plan: [[c[0] + n[0] * 0.02, 12, c[1] + n[1] * 0.02], [c[0], 0, c[1]]],
    joint: [[start[0] - d[0] * 2.4 + n[0] * 1.6, 0.6, start[1] - d[1] * 2.4 + n[1] * 1.6], [start[0] + d[0] * 1.0, 0.05, start[1] + d[1] * 1.0]],
  };
};
const shoot = async (name, vns, hours = [['day', 12], ['night', 23]]) => {
  for (const [tn, hour] of hours) {
    await at(hour);
    await wait(500);
    const vs = views(scenes[name.split('+')[0]]);
    for (const vn of vns) {
      if (tn === 'night' && (vn === 'plan' || vn === 'side' || (vn === 'streetSea' && mode !== 'follow'))) continue;
      await view(...vs[vn]);
      await wait(900);
      await page.screenshot({ path: `docs/qa/v3-causeway-${name.split('+')[1] ?? name}-${vn}-${tn}.png` });
    }
  }
};
if (mode !== 'perf') {
  if (mode === 'follow') {
    await shoot('straight+straight', ['streetSea']);
    await shoot('bend+bend', ['street']);
    await shoot('tee+tee', ['mid']);
  } else if (mode !== 'car') {
  await shoot('straight+straight', ['plan', 'street', 'streetSea', 'side', 'mid', 'far']);
  await shoot('bend+bend', ['plan', 'street', 'side', 'mid', 'far']);
  await shoot('tee+tee', ['plan', 'street', 'side', 'mid', 'far']);
  await shoot('cross+cross', ['plan', 'street', 'side', 'mid', 'far']);
  await shoot('straight+joint', ['joint']);
  }
  // A car on the straight causeway: a parked car posed on the lane of a causeway edge (the town has bays only on land).
  const car = await page.evaluate((sv) => {
    const { traffic, data, grid, occ } = window.porchlight;
    let c = [...traffic.cars.values()].find((x) => x.state === 'parked' && x.spot >= 0); // (not one in a garage)
    if (!c) { const spot = [...data.roads.spots].find((s) => !s.garage); if (spot && traffic.spawn(95000, -9, spot.x, spot.y)) c = traffic.cars.get(95000); }
    if (!c) return { why: 'no car (' + traffic.cars.size + ' cars, ' + data.roads.spots.length + ' spots)' };
    const v = (i) => grid.positions[data.roads.vertex[i] * 2 + 0];
    const lanes = data.roads.lanes.filter((l) => occ.isCauseway(data.roads.vertex[l.from]) && occ.isCauseway(data.roads.vertex[l.to]));
    if (!lanes.length) return { why: 'no causeway lane' };
    const l = lanes[Math.floor(lanes.length / 3)];
    const x = (l.pts[0] + l.pts[2]) / 2, y = (l.pts[1] + l.pts[3]) / 2, dl = Math.hypot(l.pts[2] - l.pts[0], l.pts[3] - l.pts[1]);
    Object.assign(c, { x, y, z: 0, dx: (l.pts[2] - l.pts[0]) / dl, dy: (l.pts[3] - l.pts[1]) / dl, sc: 1, fade: 1 });
    return { at: [x, -y], d: [(l.pts[2] - l.pts[0]) / dl, -(l.pts[3] - l.pts[1]) / dl] };
  }, scenes.straightV);
  console.log('car', JSON.stringify(car));
  if (car?.at) {
    const [x, z] = car.at, d = car.d, n = [-d[1], d[0]];
    for (const [tn, hour] of [['day', 12], ['night', 23]]) {
      await at(hour); await wait(500);
      for (const [vn, pos, tgt] of [['street', [x - d[0] * 1.8 + n[0] * 0.5, 0.42, z - d[1] * 1.8 + n[1] * 0.5], [x, 0.12, z]], ['mid', [x - d[0] * 3.4 + n[0] * 3.2, 2.2, z - d[1] * 3.4 + n[1] * 3.2], [x, 0, z]], ['far', [x - d[0] * 9 + n[0] * 6, 8, z - d[1] * 9 + n[1] * 6], [x, 0, z]]]) {
        await view(pos, tgt); await wait(900);
        await page.screenshot({ path: `docs/qa/v3-causeway-car-${vn}-${tn}.png` });
      }
    }
  }
}

if (mode === 'all' || mode === 'perf') {
  // Perf: the dense town (as v3-piers.mjs) without and with a causeway on every eligible shallow vertex (the extreme case), and the foam ring count.
  await page.evaluate((s) => window.porchlight.resetMap(s), 1);
  await wait(1200);
  await denseTown(page, 'three');
  await wait(1500);
  await at(12);
  const run = async () => { const o = {}; for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) { await view(pos, target); await wait(1500); o[name] = await frameTime(page, 40); } return o; };
  console.log('perf-dense (no causeways)', JSON.stringify(await run()));
  await page.evaluate(() => { const { grid, occ, town } = window.porchlight; for (let v = 0; v < grid.vertexCount; v++) if (occ.shallow(v)) while (occ.removeTop(v)); town.rebuildAll(); });
  await wait(2500);
  console.log('perf-dense (shallow houses removed)', JSON.stringify(await run()));
  const n = await page.evaluate(() => {
    const { grid, occ, town } = window.porchlight;
    let n = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] !== 0 && occ.canAdd(v, 'road')) { occ.addRoad(v); n++; }
    town.rebuildAll();
    return { n, rings: town.wetPosts().length };
  });
  console.log('causeways', JSON.stringify(n));
  await wait(2500);
  console.log('perf-dense (a causeway on every eligible shallow vertex)', JSON.stringify(await run()));
}
console.log('errors', JSON.stringify(f.errors));
await f.close();

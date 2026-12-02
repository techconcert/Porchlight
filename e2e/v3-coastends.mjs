// #38 gate: coastline end pieces. Builds a river mouth, a road end with a turning head, a road end with a quay head and a house on the shore, shots at street, sea side, mid and far, day and night, DSF 1.
// Run: node e2e/v3-coastends.mjs [seed] [explore|shots] -> docs/qa/v3-coastends-<scene>-<view>-<time>.png. About 5 to 8 minutes in software GL.
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 4), mode = process.argv[3] ?? 'shots', only = process.argv[4], pickViews = process.argv[5]?.split(',');
const f = await launch({ port: 5205, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1500);
const scenes = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight;
  const V = grid.vertexCount, P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]], world = (v) => [P(v)[0], -P(v)[1]];
  const adj = Array.from({ length: V }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  for (let v = 0; v < V; v++) while (occ.removeTop(v));
  const land = (v) => occ.buildable(v);
  const wetN = (v) => adj[v].some((n) => grid.terrain[n] !== 0);
  const used = new Set();
  const claim = (vs, r = 2) => { let fr = vs; for (const v of vs) used.add(v); for (let i = 0; i < r; i++) { const nx = []; for (const v of fr) for (const n of adj[v]) if (!used.has(n)) { used.add(n); nx.push(n); } fr = nx; } };
  const ang = (v) => Math.atan2(P(v)[1], P(v)[0]);
  const out = {};
  // BFS from a coast vertex inland, along land vertices, a path of `len` steps (straightest by distance from the centre).
  const inland = (c, len) => { const path = [c]; let cur = c; for (let i = 0; i < len; i++) { const nx = adj[cur].filter((n) => land(n) && !path.includes(n) && !used.has(n) && Math.hypot(...P(n)) < Math.hypot(...P(cur)) - 0.3).sort((a, b) => Math.hypot(...P(a)) - Math.hypot(...P(b)))[0]; if (nx === undefined) return path; path.push(nx); cur = nx; } return path; };
  const coast = [];
  for (let v = 0; v < V; v++) if (land(v) && wetN(v) && adj[v].every((n) => !grid.boundary[n])) coast.push(v);
  const info = (name, vs) => { const a = world(vs[0]), b = world(vs[vs.length - 1]), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; out[name] = { start: a, end: b, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: [(a[0] - b[0]) / l, (a[1] - b[1]) / l] }; };
  const pick = (name, len, build, ok = () => true) => {
    for (const c of coast) {
      if (used.has(c) || !ok(c)) continue;
      const p = inland(c, len); if (p.length < len + 1) continue;
      if (!build(c, p)) continue;
      claim(p); info(name, p); return p;
    }
    throw new Error('no scene ' + name);
  };
  const sides = (p, n) => { const s = new Set(); for (const r of p) for (const m of adj[r]) if (land(m) && !p.includes(m)) s.add(m); return [...s].slice(0, n); };
  const houses = (vs, fl = 2) => vs.forEach((v, i) => { for (let j = 0; j < fl + (i % 2); j++) occ.addHouse(v, i % 3 === 0); });
  const kindOf = (c) => { const e = town.endPieces(); return e.quay.some(([, v]) => v === c) ? 'quay' : e.head.includes(c) ? 'head' : 'none'; };
  const undo = (p) => { p.forEach((v) => { while (occ.removeTop(v)); }); town.rebuildAll(); };
  const road = (name, want) => pick(name, 4, (c, p) => { p.forEach((v) => occ.addRoad(v)); town.rebuildAll(); if (kindOf(c) === want) { houses(sides(p, 8)); return true; } undo(p); return false; });
  road('head', 'head');
  road('quay', 'quay');
  pick('house', 2, (c, p) => { houses(p, 2); houses(sides(p, 6), 1); return true; });
  try { pick('river', 6, (c, p) => { [...p].reverse().forEach((v) => occ.addRiver(v)); return p.every((v) => occ.hasRiver(v)); }, (c) => occ.mouthSea(c) >= 0); } catch (e) { out.riverErr = String(e); }
  // An ordinary inland river (not at the coast): a chain of river vertices from near (-10, 0) heading east.
  { let v = -1, bd = 1e9; for (let u = 0; u < V; u++) if (occ.buildable(u) && !used.has(u) && adj[u].every((n) => land(n))) { const e = Math.hypot(P(u)[0] + 10, P(u)[1]); if (e < bd) { bd = e; v = u; } }
    const chain = [v]; for (let i = 0; i < 6; i++) { const cur = chain[chain.length - 1]; const nx = adj[cur].filter((n) => occ.buildable(n) && !chain.includes(n) && P(n)[0] > P(cur)[0] + 0.5).sort((a, b) => Math.abs(P(a)[1] - P(v)[1]) - Math.abs(P(b)[1] - P(v)[1]))[0]; if (nx === undefined) break; chain.push(nx); }
    chain.forEach((u) => occ.addRiver(u)); const rev = [...chain].reverse(); info('inland', rev); }
  town.rebuildAll();
  return out;
});
console.log(JSON.stringify(scenes));
await wait(3000);
const views = ({ start, end, c, d }, name) => {
  const n = [-d[1], d[0]], P = (k, h, m = 0) => [start[0] + d[0] * k + n[0] * m, h, start[1] + d[1] * k + n[1] * m];
  const seaSide = name === 'house' || name === 'river';
  return {
    street: seaSide ? [P(6.5, 0.7, 1.2), P(0, 0.3)] : [P(-4.2, 0.55, 0.1), P(2.0, 0.1)],
    sea: [P(8.5, 1.1, 1.0), P(-1.5, 0.0)],
    mid: [P(5, 3.5, 3.5), P(-0.5, 0.0)],
    far: [P(13, 9, 5), P(0, 0)],
    plan: [P(0, 10, 0.02), P(0, 0)],
    bankL: [P(3.4, 0.9, 3.0), P(0.9, 0.0, 1.1)],
    bankR: [P(3.4, 0.9, -3.0), P(0.9, 0.0, -1.1)],
    tipL: [P(2.0, 0.8, 2.6), P(0.0, 0.0, 1.3)], // the two bank ends where the river's wall ends and the beach starts
    tipR: [P(2.0, 0.8, -2.6), P(0.0, 0.0, -1.3)],
    tipTop: [P(0.2, 3.2, -1.2), P(0.2, 0.0, -1.19)],
  };
};
const names = Object.keys(scenes).filter((k) => !k.endsWith('Err') && (!only || only === k));
const times = only === 'river' || only === 'inland' ? [['day', 12], ['dusk', 18.5], ['night', 23]] : [['day', 12], ['night', 23]];
for (const [tn, hour] of times) {
  await at(hour); await wait(500);
  for (const name of names) for (const vn of (pickViews ?? (mode === 'explore' ? ['mid', 'plan'] : ['plan', 'street', 'sea', 'mid', 'far']))) {
    if (tn !== 'day' && (vn === 'plan' || vn === 'sea') && !pickViews) continue;
    await view(...views(scenes[name], name)[vn]); await wait(900);
    await page.screenshot({ path: `docs/qa/v3-coastends-${mode === 'explore' ? 'x-' : ''}${name}-${vn}-${tn}.png` });
  }
  if (mode === 'explore') break;
}
console.log('errors', JSON.stringify(f.errors));
await f.close();

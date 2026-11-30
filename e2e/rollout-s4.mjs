// Rollout S4 shots (accents, archetypes, roof types) in a purpose-built show town. Run: node e2e/rollout-s4.mjs [prefix]  ->  docs/screenshots/<prefix>-v2-*.png
import { launch, villageTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'ro-s4', only = process.argv[3] ?? '';
const f = await launch({ v2: true, port: 5206 });
const { page, wait, view, at, S } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const OUT = 'docs/screenshots/';
const shot = async (name, pos, target, hour = 16.5) => { if (only && !name.includes(only)) return; await at(hour); await view(pos, target); await wait(900); await page.screenshot({ path: OUT + `${prefix}-v2-${name}.png` }); };

// Show town: a field of lone houses (spaced out), annexes against tall houses, and 2 x 3 ladders; then list what the roof plan made of them.
const info = await page.evaluate(() => {
  const { grid, occ, town, edit, config } = window.porchlight, P = grid.positions, S = config.LATTICE_EDGE / 2;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const add = (v, n) => { for (let i = 0; i < n; i++) edit(v, 'add', () => occ.addHouse(v, false)); };
  const taken = new Set(), block = (v) => { taken.add(v); for (const n of adj[v]) { taken.add(n); for (const m of adj[n]) taken.add(m); } };
  const free = (v) => !taken.has(v) && !grid.boundary[v] && [...adj[v]].every((n) => !grid.boundary[n]);
  const order = [...Array(grid.vertexCount).keys()].filter((v) => Math.hypot(P[v * 2], P[v * 2 + 1]) < 17 * S / 2).sort((a, b) => Math.hypot(P[a * 2], P[a * 2 + 1]) - Math.hypot(P[b * 2], P[b * 2 + 1]));
  const lone = [], pairs = [], ladders = [];
  // ladders: a cell and the cell across one of its edges (6 vertices)
  const cellAcross = (q, i) => { const a = grid.quads[q * 4 + i], b = grid.quads[q * 4 + (i + 1) % 4]; return grid.vertexQuads[a].find((x) => x !== q && grid.vertexQuads[b].includes(x)); };
  let nl = 0;
  const isHall = (l) => { town.rebuildAll(); const R = town.roofPlan; return l.every((w) => R.roof(w).kind === 'hall'); };
  for (const v of order) {
    if (nl < 4 && Math.abs(P[v * 2 + 1]) < 6 * S / 2 && P[v * 2] > 3 * S / 2) {
      const q = grid.vertexQuads[v][0]; const vs = new Set([...grid.quads.slice(q * 4, q * 4 + 4)]); const q2 = cellAcross(q, 0); if (q2 === undefined) continue;
      for (const w of grid.quads.slice(q2 * 4, q2 * 4 + 4)) vs.add(w);
      if (vs.size === 6 && [...vs].every(free)) { for (const w of vs) add(w, 1); if (!isHall([...vs])) { for (const w of vs) occ.removeTop(w); continue; } for (const w of vs) block(w); ladders.push([...vs]); nl++; }
    }
  }
  for (const v of order) {
    if (!free(v)) continue;
    if (P[v * 2] > 3 * S / 2 && Math.abs(P[v * 2 + 1]) < 5 * S / 2) continue;
    const ns = [...adj[v]].filter((n) => free(n) && [...adj[n]].every((m) => m === v || !taken.has(m)));
    if (pairs.length < 14 && ns.length && Math.hypot(P[v * 2], P[v * 2 + 1]) > 6 * S / 2 && v % 3 === 0) { const u = ns[0]; block(v); block(u); add(v, 3); add(u, 1); pairs.push([v, u]); continue; }
    block(v); add(v, 2 + (v % 2)); lone.push(v);
  }
  town.rebuildAll();
  const R = town.roofPlan;
  const desc = (v) => { const r = R.roof(v); return { v, x: +P[v * 2].toFixed(2), y: +P[v * 2 + 1].toFixed(2), floors: occ.floors(v), kind: R.terrace(v) ? 'deck' : r.kind, arch: r.arch, prof: r.prof, half: r.half, wide: r.wide, cupola: r.cupola, porch: r.porch, rise: +r.rise.toFixed(2) }; };
  return { lone: lone.map(desc), pairs: pairs.map(([v, u]) => [desc(v), desc(u)]), ladders: ladders.map((l) => l.map(desc)), S };
});
console.log('lone', info.lone.length, 'pairs', info.pairs.length, 'ladders', info.ladders.length);
const cnt = {}; for (const d of info.lone) { const k = `${d.arch}:${d.kind}${d.prof ? ':prof' : ''}${d.half ? ':half' : ''}${d.cupola ? ':cupola' : ''}`; cnt[k] = (cnt[k] ?? 0) + 1; }
console.log(JSON.stringify(cnt));
console.log('ladders', JSON.stringify(info.ladders.map((l) => l.map((d) => d.kind + ':' + d.wide))));
console.log('lean', info.pairs.filter(([, u]) => u.kind === 'lean').length, 'hall', info.ladders.flat().filter((d) => d.kind === 'hall').length);
globalThis.__info = info;
if (process.argv[4] === 'list') console.log(JSON.stringify(info));
const cam = async (name, x, y, floors, dist = 5.0, hour) => { const top = 0.65 * floors; await shot(name, [x + dist * 0.6, top + 1.5, -y + dist * 0.8], [x, top + 0.5, -y], hour); };
// close-ups: first example of each form
const first = (pred) => info.lone.find(pred);
const targets = { 'cone': first((d) => d.kind === 'cone'), 'half': first((d) => d.half && d.kind === 'gable'), 'gambrel': first((d) => d.prof && d.kind === 'gable'), 'mansard': first((d) => d.prof && d.kind === 'hip'), 'cupola': first((d) => d.cupola), 'B': first((d) => d.arch === 'B' && !d.prof && d.kind === 'gable'), 'A': first((d) => d.arch === 'A' && d.kind === 'gable' && !d.half && !d.prof), 'D': first((d) => d.arch === 'D' && !d.cupola) };
for (const [k, d] of Object.entries(targets)) if (d) await cam('t-' + k, d.x, d.y, d.floors);
// gable close-ups (S5 carry-over): four angles round the first A gable and the first D
for (const [nm, d] of [['A', targets.A], ['D', targets.D]]) if (d) for (const [i, [ax, az]] of [[1, 0], [-1, 0], [0, 1], [0, -1]].entries()) { const top = 0.65 * d.floors + 0.9; await shot(`gable-${nm}${i}`, [d.x + ax * 3.4, top + 0.5, -d.y + az * 3.4], [d.x, top, -d.y]); }
const lean = info.pairs.find(([, u]) => u.kind === 'lean'); if (lean) await cam('t-lean', (lean[0].x + lean[1].x) / 2, (lean[0].y + lean[1].y) / 2, 2.2, 4.2);
const hall = info.ladders.find((l) => l.some((d) => d.kind === 'hall')); if (hall) { const cx = hall.reduce((a, d) => a + d.x, 0) / hall.length, cy = hall.reduce((a, d) => a + d.y, 0) / hall.length; await cam('t-hall', cx, cy, 1.6, 5.2); }
await shot('field', [info.S * 5, info.S * 5, info.S * 5], [0, 0, 0], 16.5);
// Mixed street: a straight road with lone houses of 1 to 3 floors on both sides (every other side vertex), seen along the street and from the road.
const st = await page.evaluate(() => {
  const { grid, occ, town, edit, config } = window.porchlight, P = grid.positions, S = config.LATTICE_EDGE / 2;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v]) continue; const e = Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const path = (from, to) => { const prev = new Map([[from, -1]]); const queue = [from]; while (queue.length) { const v = queue.shift(); if (v === to) break; for (const n of adj[v]) if (!prev.has(n) && !grid.boundary[n]) { prev.set(n, v); queue.push(n); } } const out = []; for (let v = to; v !== -1; v = prev.get(v)) out.push(v); return out; };
  const road = new Set(path(near(-11 * S, 0), near(11 * S, 0)));
  for (const v of road) edit(v, 'add', () => occ.addRoad(v));
  const side = [...new Set([...road].flatMap((r) => [...adj[r]]))].filter((n) => !road.has(n) && !grid.boundary[n] && [...adj[n]].every((m) => !grid.boundary[m])).sort((a, b) => P[a * 2] - P[b * 2]);
  const chosen = [], banned = new Set();
  for (const v of side) { if (banned.has(v)) continue; chosen.push(v); banned.add(v); for (const n of adj[v]) { banned.add(n); for (const m of adj[n]) banned.add(m); } }
  let i = 0;
  for (const v of chosen) { const fl = 1 + (i++ * 7 + (v % 3)) % 3; for (let f = 0; f < fl; f++) edit(v, 'add', () => occ.addHouse(v, fl === 1 && i % 4 === 0)); }
  town.rebuildAll();
  const R = town.roofPlan;
  const houses = chosen.map((v) => { const r = R.roof(v), rd = [...adj[v]].find((n) => road.has(n)); return { v, x: P[v * 2], y: P[v * 2 + 1], rx: rd === undefined ? 0 : P[rd * 2], ry: rd === undefined ? 0 : P[rd * 2 + 1], floors: occ.floors(v), kind: R.terrace(v) ? 'deck' : r.kind, arch: r.arch, prof: r.prof, half: r.half, cupola: r.cupola, rise: +r.rise.toFixed(2) }; });
  return { houses, x0: P[near(-11 * S, 0) * 2], z0: -P[near(-11 * S, 0) * 2 + 1], S };
});
const sig = (d) => `${d.kind}${d.arch}${d.prof ? 'p' : ''}${d.half ? 'h' : ''}${d.cupola ? 'c' : ''}${Math.round(d.rise * 4)}${d.floors}`;
const hs = st.houses.sort((a, b) => a.x - b.x);
const wins = []; for (let i = 0; i + 10 <= hs.length; i += 2) wins.push(new Set(hs.slice(i, i + 10).map(sig)).size);
console.log('street houses', hs.length, 'distinct per 10:', wins.join(','), JSON.stringify(hs.map(sig)));
const along = [st.x0 + 2.2, 1.5, st.z0 + 0.35], tgt = [st.x0 + 11, 0.5, st.z0 + 0.2];
await shot('street', along, tgt, 11);
await shot('street-night', along, tgt, 22.5);
await shot('street-high', [st.x0 + 5, 4.2, st.z0 + 7], [st.x0 + 11, 0.6, st.z0], 16.5);
if (process.argv[4]) { const d = hs[+process.argv[4]]; console.log('inspect', JSON.stringify(d)); const top = 0.65 * d.floors; for (const [nm, ang] of [['i0', 0.3], ['i1', 2.0], ['i2', 3.6]]) await shot(nm, [d.x + Math.cos(ang) * 3.2, top + 1.8, -d.y + Math.sin(ang) * 3.2], [d.x, top, -d.y], 16.5); }
const pickH = { half: (d) => d.half && d.kind === 'gable', gambrel: (d) => d.prof && d.kind === 'gable', mansard: (d) => d.prof && d.kind === 'hip', cupola: (d) => d.cupola, cone: (d) => d.kind === 'cone' };
for (const [k, pr] of Object.entries(pickH)) { const d = hs.find(pr); if (d) await cam('s-' + k, d.x, d.y, d.floors, 5.0); }
{ const d = hs.find(pickH.half); if (d) for (const [i, a] of [2.5, 4.0, 5.4].entries()) { const top = 0.65 * d.floors; await shot('s-half' + i, [d.x + Math.cos(a) * 4.4, top + 1.6, -d.y + Math.sin(a) * 4.4], [d.x, top + 0.45, -d.y], 16.5); } }
const arch = {};
for (const d of hs) { if (d.kind === 'gable' || d.kind === 'hip') (arch[d.arch] ??= []).push(d); }
for (const [a, list] of Object.entries(arch)) {
  const d = list.find((x) => x.floors >= 2) ?? list[0], dx = d.rx - d.x, dy = d.ry - d.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uz = -dy / l, top = 0.65 * d.floors;
  await shot('a-' + a, [d.x + ux * 3.0 - uz * 1.0, top * 0.8 + 0.9, -d.y + uz * 3.0 + ux * 1.0], [d.x, top * 0.75, -d.y], 16.5);
}
console.log('errors', f.errors);
await f.close();
process.exit(0);

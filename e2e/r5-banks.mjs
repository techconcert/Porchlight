// R5 #62 river banks: bends, junction, waterfall, mouth and a house beside a river, on generated islands, street/mid/far, noon and night, DSF 1.
// Run: node e2e/r5-banks.mjs [tag] [seeds comma list] -> docs/qa/r5-62-<tag>-s<seed>-<feature>-<zoom>-<noon|night>.png. About 6 to 10 minutes for 3 seeds (software GL, ~2.5 s per shot).
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'after', seeds = (process.argv[3] ?? '11,12,13').split(',').filter((x) => x !== 'none').map(Number);
const f = await launch({ port: 5302, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const ZOOMS = [['street', 2.6, 1.1], ['mid', 6, 3.8], ['far', 15, 9], ['close', 1.5, 0.9], ['top', 0.3, 4.2]].filter(([n]) => !process.env.ZOOMS || process.env.ZOOMS.split(',').includes(n)), ONLY = process.env.FEATS?.split(','), BUILT = process.env.BUILT !== '0'; // (FEATS, ZOOMS: comma lists; BUILT=0 skips the built scene)
/** Camera at distance `dist` from the feature, `h` above its ground, from the side (of 8) with the clearest view of it over the terrain (hilly islands hide a river behind a rise). */
async function look(ft, dist, h, file) {
  const [x, z] = ft.p, base = Math.atan2(ft.dir[1], ft.dir[0]);
  const best = await page.evaluate(([x, z, y, base, dist, h]) => {
    const g = (a, b) => window.porchlight.town.groundAt(a, -b);
    let pick = null;
    for (let k = 0; k < 8; k++) {
      const th = base + 0.9 + (k * Math.PI) / 4, cx = x + Math.cos(th) * dist, cz = z + Math.sin(th) * dist, cy = Math.max(y + h, g(cx, cz) + 0.35 + h * 0.5);
      let clear = 9; for (let i = 0; i <= 10; i++) { const t = i / 10; clear = Math.min(clear, cy + (y - cy) * t - g(cx + (x - cx) * t, cz + (z - cz) * t)); }
      if (!pick || clear > pick.clear) pick = { clear, p: [cx, cy, cz] };
    }
    return pick.p;
  }, [x, z, ft.y, base, dist, h]);
  await view(best, [x, ft.y, z]);
  await wait(1800);
  await page.screenshot({ path: file });
}
for (const seed of seeds) {
  await page.evaluate((s) => window.porchlight.generate(s), seed);
  await wait(2500);
  const feats = await page.evaluate(() => {
    const { grid, occ } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
    const nb = Array.from({ length: grid.vertexCount }, () => new Set());
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; nb[a].add(b); nb[b].add(a); }
    // Plain river vertices only (ground state 3: no bridge); each feature takes the one with the cleanest surroundings (fewest roads and houses within two steps).
    const out = {}, best = {}, rv = (v) => occ.ground(v) === 3, F = (v, dir) => ({ p: P(v), y: occ.groundY(v), dir });
    const mess = (v) => { let n = 0; const seen = new Set([v]); let fr = [v]; for (let r = 0; r < 2; r++) { const nx = []; for (const a of fr) for (const b of nb[a]) if (!seen.has(b)) { seen.add(b); nx.push(b); if (occ.floors(b) > 0 || occ.hasRoad(b)) n++; } fr = nx; } return n; };
    const put = (k, v, dir, bonus = 0) => { const sc = mess(v) + bonus; if (best[k] === undefined || sc < best[k]) { best[k] = sc; out[k] = F(v, dir); } };
    for (let v = 0; v < grid.vertexCount; v++) {
      const d = (u) => { const a = P(v), b = P(u), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      if (occ.hasRiver(v) && occ.mouthSea(v) >= 0) put('mouth', v, d(occ.mouthSea(v)));
      if (!rv(v)) continue;
      const rn = [...nb[v]].filter(rv);
      if (rn.length >= 3) put('junction', v, d(rn[0]));
      if (rn.length === 2) { const a = d(rn[0]), b = d(rn[1]), c = a[0] * b[0] + a[1] * b[1]; if (c > -0.3 && c < 0.6) put('bend', v, a); }
      for (const u of rn) if (Math.abs(occ.level(u) - occ.level(v)) >= 3) put('fall', v, d(u));
      for (const u of nb[v]) if (occ.floors(u) > 0 && rn.length === 2) put('house', v, d(u), 4);
    }
    return out;
  });
  console.log(JSON.stringify({ seed, feats: Object.fromEntries(Object.entries(feats).map(([k, v]) => [k, v.p.map((x) => +x.toFixed(1))])) }));
  for (const [hour, hn] of [[12, 'noon'], [22, 'night']]) {
    await at(hour);
    for (const [name, ft] of Object.entries(feats).filter(([n]) => !ONLY || ONLY.includes(n))) for (const [zn, dist, h] of ZOOMS) {
      await look(ft, dist, h, `docs/qa/r5-62-${tag}-s${seed}-${name}-${zn}-${hn}.png`);
    }
  }
}
if (!BUILT) { await f.close(); process.exit(0); }
// Built scene: a waterfall (upstream raised 3 levels) and a junction (a side river joining the low reach).
await page.evaluate(() => window.porchlight.resetMap(1));
await wait(1500);
const built = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
  const nbrs = (v) => { const o = new Set(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]); o.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...o]; };
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const chain = (start, ang, n, avoid = []) => {
    const out = [start], d = [Math.cos(ang), Math.sin(ang)];
    for (let i = 1; i < n; i++) {
      const v = out[out.length - 1]; let best = -1, bs = -9;
      for (const u of nbrs(v)) { if (out.includes(u) || avoid.includes(u)) continue; const dx = grid.positions[u * 2] - grid.positions[v * 2], dy = grid.positions[u * 2 + 1] - grid.positions[v * 2 + 1], sc = (dx * d[0] + dy * d[1]) / Math.hypot(dx, dy); if (sc > bs) { bs = sc; best = u; } }
      out.push(best);
    }
    return out;
  };
  const free = (v) => occ.level(v) <= 2 && occ.buildable(v) && nbrs(v).every((u) => occ.buildable(u) && nbrs(u).every((w) => occ.buildable(w)));
  const raiseTo = (set, target) => { for (let r = 0; r < 12; r++) { let any = false; for (const v of set) if (occ.level(v) < target(v)) any = occ.raise(v) || any; if (!any) break; } };
  const out = {}, centre = [-6, 0], levels = [3, 3, 3, 0, 0, 0, 0];
  const cands = Array.from({ length: grid.vertexCount }, (_, v) => v).filter(free).sort((a, b) => Math.hypot(P(a)[0] - centre[0], P(a)[1] - centre[1]) - Math.hypot(P(b)[0] - centre[0], P(b)[1] - centre[1]));
  for (const s of cands.slice(0, 60)) {
    const c = chain(s, 0.2, levels.length);
    if (c.includes(-1) || !c.every(free)) continue;
    let ok = true; const added = [];
    for (const v of c) { if (occ.canAdd(v, 'river')) { occ.addRiver(v); added.push(v); } else { ok = false; break; } }
    if (!ok) { for (const v of added.reverse()) occ.removeTop(v); continue; }
    const base = Math.min(...c.map((v) => occ.level(v))), want = new Map();
    c.forEach((v, i) => { want.set(v, base + levels[i]); for (const u of nbrs(v)) if (!c.includes(u)) want.set(u, Math.max(want.get(u) ?? 0, Math.min(5, base + levels[i] - 1))); });
    raiseTo([...want.keys()], (v) => want.get(v));
    const dir = (a, b) => { const A = P(a), B = P(b), l = Math.hypot(B[0] - A[0], B[1] - A[1]); return [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; };
    const i = c.findIndex((v, k) => k > 0 && Math.abs(occ.level(v) - occ.level(c[k - 1])) >= 3);
    if (i > 0) { const m = [(P(c[i])[0] + P(c[i - 1])[0]) / 2, (P(c[i])[1] + P(c[i - 1])[1]) / 2]; out.fall = { p: m, y: (occ.groundY(c[i]) + occ.groundY(c[i - 1])) / 2, dir: dir(c[i - 1], c[i]) }; }
    // junction: a side river from a neighbour of c[5] pointing away from the main river
    const j = c[5], d0 = dir(c[4], c[6]), cand = nbrs(j).filter((u) => !c.includes(u) && !nbrs(u).some((w) => c.includes(w) && w !== j)).sort((a, b) => { const A = dir(j, a), B = dir(j, b); return Math.abs(B[0] * d0[1] - B[1] * d0[0]) - Math.abs(A[0] * d0[1] - A[1] * d0[0]); });
    for (const u of cand.slice(0, 3)) {
      const side = chain(u, Math.atan2(dir(j, u)[1], dir(j, u)[0]), 3, c).filter((v) => v >= 0), add2 = [];
      let ok2 = true;
      for (const v of side) { if (occ.canAdd(v, 'river')) { occ.addRiver(v); add2.push(v); } else { ok2 = false; break; } }
      if (ok2 && add2.length >= 2) { out.junction = { p: P(j), y: occ.groundY(j), dir: d0 }; break; }
      for (const v of add2.reverse()) occ.removeTop(v);
    }
    break;
  }
  town.rebuildAll();
  return out;
});
console.log(JSON.stringify({ built: Object.fromEntries(Object.entries(built).map(([k, v]) => [k, v.p.map((x) => +x.toFixed(1))])) }));
for (const [hour, hn] of [[12, 'noon'], [22, 'night']]) {
  await at(hour);
  for (const [name, ft] of Object.entries(built)) for (const [zn, dist, h] of ZOOMS) {
    await look(ft, dist, h, `docs/qa/r5-62-${tag}-built-${name}-${zn}-${hn}.png`);
  }
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

// R4.10 rivers on levels (#57): waterfall (street, mid, top), rapids, river mouth (day, DSF 1).
// Run: node e2e/r4-10-shots.mjs [seed] [tag] -> docs/qa/r4-10-<tag>-*.png. About 2 minutes.
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 1), tag = process.argv[3] ?? 'after';
const f = await launch({ port: 5197, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(1500); await at(12);
// Build a river of six vertices in an open meadow near the middle and sculpt it: the upstream half raised 3 levels over the downstream half (a fall), plus a second reach raised 1 and 2 (rapids).
const spots = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
  const nbrs = (v) => { const o = new Set(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]); o.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...o]; };
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const chain = (start, ang, n) => {
    const out = [start], d = [Math.cos(ang), Math.sin(ang)];
    for (let i = 1; i < n; i++) {
      const v = out[out.length - 1]; let best = -1, bs = -9;
      for (const u of nbrs(v)) { if (out.includes(u)) continue; const dx = grid.positions[u * 2] - grid.positions[v * 2], dy = grid.positions[u * 2 + 1] - grid.positions[v * 2 + 1], sc = (dx * d[0] + dy * d[1]) / Math.hypot(dx, dy); if (sc > bs) { bs = sc; best = u; } }
      out.push(best);
    }
    return out;
  };
  const free = (v) => occ.level(v) <= 2 && occ.buildable(v) && nbrs(v).every((u) => occ.buildable(u) && nbrs(u).every((w) => occ.buildable(w)));
  const raiseTo = (set, target) => { for (let r = 0; r < 12; r++) { let any = false; for (const v of set) if (occ.level(v) < target(v)) any = occ.raise(v) || any; if (!any) break; } };
  const out = {};
  const tryBuild = (key, centre, ang, levels) => {
    const cands = Array.from({ length: grid.vertexCount }, (_, v) => v).filter(free).sort((a, b) => Math.hypot(P(a)[0] - centre[0], P(a)[1] - centre[1]) - Math.hypot(P(b)[0] - centre[0], P(b)[1] - centre[1]));
    for (const s of cands.slice(0, 60)) {
      const c = chain(s, ang, levels.length);
      if (c.includes(-1) || !c.every(free)) continue;
      let ok = true; const added = [];
      for (const v of c) { if (occ.canAdd(v, 'river')) { occ.addRiver(v); added.push(v); } else { ok = false; break; } }
      if (!ok) { for (const v of added.reverse()) occ.removeTop(v); continue; }
      // sculpt: each river vertex and its land neighbours to base + levels[i]
      const base = Math.min(...c.map((v) => occ.level(v))), want = new Map();
      c.forEach((v, i) => { want.set(v, base + levels[i]); for (const u of nbrs(v)) if (!c.includes(u)) want.set(u, Math.max(want.get(u) ?? 0, Math.min(5, base + levels[i] - 1))); });
      const set = [...want.keys()];
      raiseTo(set, (v) => want.get(v));
      out[key] = c.map((v) => ({ p: P(v), l: occ.level(v), y: occ.groundY(v) }));
      return true;
    }
    return false;
  };
  tryBuild('fall', [-6, 0], 0.2, [3, 3, 3, 0, 0, 0]);
  tryBuild('rapid', [6, 6], 0.2, [3, 3, 1, 1, 0, 0]);
  town.rebuildAll();
  return out;
});
console.log(JSON.stringify(spots));
const shot = async (name, pos, target) => { await view(pos, target); await wait(3000); await page.screenshot({ path: `docs/qa/r4-10-${tag}-${name}.png` }); };
const look = async (name, a, b, dist, up, ang, low = false) => {
  const mx = (a.p[0] + b.p[0]) / 2, mz = (a.p[1] + b.p[1]) / 2, y = (a.y + b.y) / 2;
  const dx = b.p[0] - a.p[0], dz = b.p[1] - a.p[1], th = Math.atan2(dz, dx) + ang;
  await shot(name, [mx + Math.cos(th) * dist, (low ? Math.min(a.y, b.y) : y) + up, mz + Math.sin(th) * dist], [mx, y, mz]);
};
if (spots.fall) { const c = spots.fall, i = c.findIndex((v, k) => k > 0 && Math.abs(v.l - c[k - 1].l) >= 3); if (i > 0) { await look('fall-street', c[i - 1], c[i], 2.8, 0.5, 0.5, true); await look('fall-mid', c[i - 1], c[i], 4.5, 2.2, 0.6); await look('fall-top', c[i - 1], c[i], 3.2, 3, 2.3); await look('fall-pool', c[i - 1], c[i], 4.2, 1.3, 0.05, true); } }
if (spots.rapid) { const c = spots.rapid, i = c.findIndex((v, k) => k > 0 && Math.abs(v.l - c[k - 1].l) >= 2); if (i > 0) await look('rapids', c[i - 1], c[i], 3.5, 1.4, 0.6); }
if (process.env.WIRE && spots.fall) {
  await page.evaluate(() => window.porchlight.view.scene.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.wireframe !== undefined && o.geometry.attributes.position.count > 100) o.material.wireframe = true; }));
  const c = spots.fall, i = c.findIndex((v, k) => k > 0 && Math.abs(v.l - c[k - 1].l) >= 3);
  await look('fall-wire', c[i - 1], c[i], 4.5, 2.2, 0.6);
}
// A river mouth on a generated island (level 1, meeting the sea).
await page.evaluate((s) => window.porchlight.generate(s + 10), seed);
await wait(2000); await at(12);
const mouth = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
  for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && occ.mouthSea(v) >= 0) { const w = occ.mouthSea(v); return { c: P(v), s: P(w), l: occ.level(v) }; }
  return null;
});
console.log(JSON.stringify({ mouth }));
if (mouth) {
  const dx = mouth.s[0] - mouth.c[0], dz = mouth.s[1] - mouth.c[1], l = Math.hypot(dx, dz);
  await shot('mouth', [mouth.c[0] + (dx / l) * 5.5 + (dz / l) * 1.2, 1.7, mouth.c[1] + (dz / l) * 5.5 - (dx / l) * 1.2], [mouth.c[0] - (dx / l) * 0.5, 0, mouth.c[1] - (dz / l) * 0.5]);
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

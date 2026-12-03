// R5 #94: a bridge, and houses beside the river, in the last stretch before the sea (the user's mouth screenshots), on generated islands.
// Run: node e2e/r5-mouth-built.mjs [tag] [seeds] -> docs/qa/r5-94-<tag>-s<seed>-<street|mid|close>-<noon|night>.png
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'after', seeds = (process.argv[3] ?? '11,13,16').split(',').map(Number);
const f = await launch({ port: 5302, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const ZOOMS = [['street', 2.6, 1.1], ['mid', 6, 3.8], ['close', 1.5, 0.9]];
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
  const ft = await page.evaluate(() => {
    const { grid, occ, town } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
    const nb = (v) => { const o = new Set(); for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { o.add(grid.quads[q * 4 + (k + 1) % 4]); o.add(grid.quads[q * 4 + (k + 3) % 4]); } return [...o]; };
    let m = -1; for (let v = 0; v < grid.vertexCount && m < 0; v++) if (occ.hasRiver(v) && occ.mouthSea(v) >= 0) m = v;
    if (m < 0) return null;
    const n = nb(m).find((u) => occ.hasRiver(u) && occ.mouthSea(u) < 0);
    if (n === undefined) return null;
    const land = nb(n).filter((u) => !occ.hasRiver(u) && occ.buildable(u));
    // two land neighbours of n on opposite sides: a bridge across; the others get houses
    let best = null; for (const a of land) for (const b of land) { if (a >= b) continue; const A = P(a), B = P(b), N = P(n), d = Math.hypot(A[0] - B[0], A[1] - B[1]), s = d - 0 * N[0]; if (!best || s > best.s) best = { a, b, s }; }
    const log = [];
    if (best) { for (const v of [best.a, n, best.b]) log.push(occ.canAdd(v, 'road') ? (occ.addRoad(v), 'road') : 'no'); }
    for (const u of nb(m).concat(nb(n))) if (!occ.hasRiver(u) && u !== best?.a && u !== best?.b && occ.canAdd(u, 'house') && log.length < 12) { occ.addHouse(u, false); log.push('house'); }
    town.rebuildAll();
    return { p: P(n), y: occ.groundY(n), dir: (() => { const A = P(n), B = P(m), l = Math.hypot(B[0] - A[0], B[1] - A[1]); return [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; })(), log };
  });
  console.log(JSON.stringify({ seed, ft }));
  if (!ft) continue;
  for (const [hour, hn] of [[12, 'noon'], [22, 'night']]) {
    await at(hour);
    for (const [zn, dist, h] of ZOOMS) await look(ft, dist, h, `docs/qa/r5-94-${tag}-s${seed}-${zn}-${hn}.png`);
  }
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

// R5 #63 QA: stone plinths on flat and hilly ground, close/mid/far, noon and dusk.
// Run: node e2e/r5-plinth.mjs <tag> [seeds=11,23] [shadows=1]  -> docs/qa/r5-63-<tag>-*.png (about 3 minutes in software GL).
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'before';
const seeds = (process.argv[3] ?? '11,23').split(',').map(Number);
const shadows = process.argv[4] !== '0';
const f = await launch({ port: 5303, dsf: 1, frozen: true });
const { page, wait, at } = f;
const view = (pos, tgt) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, tgt]);
const shot = async (name) => { await wait(1800); await page.screenshot({ path: `docs/qa/r5-63-${tag}-${name}.png` }); };
if (!shadows) await page.evaluate(() => { window.porchlight.renderer.shadowMap.enabled = false; });
for (const seed of seeds) {
  await page.evaluate(() => window.porchlight.resetMap(1)); await wait(800);
  await page.evaluate((s) => window.porchlight.generate(s), seed); await wait(2500);
  // houses ranked by ground spread under their four corners; take two cross-slopes, one steep slope and one flat 1 to 3 storey house near the centre
  const picks = await page.evaluate(() => {
    const { grid, occ } = window.porchlight, P = grid.positions, out = [];
    for (let v = 0; v < grid.vertexCount; v++) {
      const fl = occ.floors(v); if (!fl || grid.boundary[v]) continue;
      let lo = 1e9, hi = -1e9; for (let q = 0; q < grid.quadCount; q++) for (let c = 0; c < 4; c++) if (grid.quads[q * 4 + c] === v) for (let k = 0; k < 4; k++) { const h = occ.groundY(grid.quads[q * 4 + k]); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      out.push({ v, x: P[v * 2], y: -P[v * 2 + 1], g: occ.groundY(v), fl, spread: hi - lo });
    }
    out.sort((a, b) => b.spread - a.spread);
    const flat = out.filter((o) => o.spread < 0.01).slice(0, 2);
    return [...out.slice(0, 3), ...flat];
  });
  console.log(seed, JSON.stringify(picks.map((p) => [p.v, +p.spread.toFixed(2), p.fl])));
  let n = 0;
  for (const p of picks) {
    const id = `s${seed}-h${n++}`;
    for (const hour of [12, 18.5]) {
      await at(hour);
      for (const side of [0, 1, 2, 3]) {
        const a = side * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a);
        await view([p.x + dx * 3.3 - dz * 0.8, p.g + 0.35, p.y + dz * 3.3 + dx * 0.8], [p.x + dx * 0.7 + dz * 0.2, p.g + 0.1, p.y + dz * 0.7 - dx * 0.2]);
        await shot(`${id}-close-${hour}-${side}`);
      }
      await view([p.x + 8, p.g + 4, p.y + 8], [p.x, p.g + 0.5, p.y]); await shot(`${id}-mid-${hour}`);
      await view([p.x + 24, p.g + 12, p.y + 24], [p.x, p.g + 0.5, p.y]); await shot(`${id}-far-${hour}`);
    }
  }
}
console.log('errors', JSON.stringify(f.errors));
await f.close();

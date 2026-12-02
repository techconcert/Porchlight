// R4 #59 far-view perf: generated town (seeds 1, 2), far/mid/street. Software GL, so frame ms is CPU/raster bound; use it to compare before/after, not as absolute FPS.
// Run: node e2e/r4-12-perf.mjs perf  -> JSON of frame ms and triangles (DSF 1).   node e2e/r4-12-perf.mjs shots -> docs/qa/r4-12-<seed>-<far|mid>.png (DSF 2).
import { launch, frameTime } from './fixtures.mjs';
const mode = process.argv[2] ?? 'perf', tag = process.argv[3] ?? 'after';
const f = await launch({ port: 5259, dsf: mode === 'shots' ? 2 : 1, frozen: true });
const { page, wait, view, at } = f;
const out = [];
for (const seed of [1, 2]) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1200);
  await page.evaluate((s) => window.porchlight.generate(s), seed + 10);
  await wait(1500); await at(12);
  const cams = { far: [[17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], mid: [[5 * f.S, 2.6, 6 * f.S], [0, 0.3, 0]], street: [[4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]] };
  for (const [name, [pos, tgt]] of Object.entries(cams)) {
    if (mode === 'shots' && name === 'street') continue;
    await view(pos, tgt);
    await wait(2000);
    await page.evaluate(() => window.porchlight.town.flush?.());
    if (mode === 'shots') { await page.screenshot({ path: `docs/qa/r4-12-${tag}-${seed}-${name}.png` }); continue; }
    const ft = await frameTime(page, 30);
    out.push({ seed, view: name, frameMs: ft.frameMs, fps: +(1000 / ft.frameMs).toFixed(1), calls: ft.calls, triangles: ft.triangles });
  }
}
console.log(JSON.stringify({ errors: f.errors, out }, null, 1));
await f.close();
process.exit(0);

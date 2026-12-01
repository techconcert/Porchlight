// Frame time, old versus STYLE_V2, dense town with 120 walkers and 40 cars (as style-shots dense). Run: node e2e/rollout-perf.mjs <old|v2> ...  (about 2-4 minutes per mode)
import { launch, denseWithLife, frameTime } from './fixtures.mjs';

for (const mode of process.argv.slice(2)) {
  const f = await launch({ v2: mode === 'v2', port: mode === 'v2' ? 5195 : 5194 });
  await denseWithLife(f);
  const out = {};
  for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['mid', [5 * f.S, 2.6, 6 * f.S], [0, 0.3, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) {
    await f.view(pos, target); await f.wait(1500);
    await f.page.evaluate(() => window.porchlight.town.flush?.()); // S6: build the near tiers before measuring
    const runs = [];
    for (let i = 0; i < 5; i++) runs.push(await frameTime(f.page, 90));
    runs.sort((a, b) => a.frameMs - b.frameMs);
    out[name] = { medianMs: runs[2].frameMs, minMs: runs[0].frameMs, maxMs: runs[4].frameMs, calls: runs[2].calls, triangles: runs[2].triangles, walkers: runs[2].walkers, cars: runs[2].cars };
  }
  console.log(mode, JSON.stringify(out));
  console.error('errors', f.errors);
  await f.close();
}
process.exit(0);

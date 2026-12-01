// #34 gate: what the sea itself costs. Dense town (as v3-coast.mjs perf), far and street cameras, sea and seabed on and off. Run: node e2e/v3-coast-seacost.mjs (about 2 minutes)
import { launch, denseTown, frameTime } from './fixtures.mjs';
const f = await launch({ port: 5192, dsf: 1 });
const { page, wait, view, at } = f;
await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1200); await denseTown(page, 'three'); await wait(1500); await at(12);
const out = {};
for (const [name, pos, target] of [['far', [17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], ['street', [4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]]]) {
  await view(pos, target); await wait(1500); await page.evaluate(() => window.porchlight.town.flush?.());
  for (const on of [true, false]) {
    await page.evaluate((on) => { const s = window.porchlight.view.sea; s.sea.visible = on; s.bed.visible = on; }, on);
    const runs = []; for (let i = 0; i < 5; i++) runs.push(await frameTime(page, 60)); runs.sort((a, b) => a.frameMs - b.frameMs);
    out[`${name}-${on ? 'sea' : 'nosea'}`] = { medianMs: runs[2].frameMs, calls: runs[2].calls, triangles: runs[2].triangles };
  }
}
console.log('SEACOST', JSON.stringify(out));
await f.close(); process.exit(0);

// #34: the first build after Reset map must equal a full rebuild. Reset, shoot, rebuildAll, shoot, compare. Run: node e2e/v3-reset-repro.mjs [seed]
import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 2);
const f = await launch({ port: 5196, dsf: 1 });
const { page, wait, view, at } = f;
await at(12);
await page.evaluate((s) => window.porchlight.resetMap(s), seed);
await wait(2500);
const hash = () => page.evaluate(() => {
  let h = 0, tris = 0, meshes = 0;
  window.porchlight.town.group.traverse((o) => { const p = o.geometry?.getAttribute?.('position'); if (!p || !o.visible) return; meshes++; const n = Math.min(p.count, o.geometry.drawRange.count); tris += n / 3; for (let i = 0; i < n * 3; i += 7) h = (h * 31 + Math.round(p.array[i] * 1000)) | 0; });
  return { h, tris, meshes };
});
const R = [[40, 50, 70], [0, 0, 0]];
await view(...R); await wait(1500);
const a = await hash();
await page.screenshot({ path: 'docs/qa/v3-coast-reset-first.png' });
await page.evaluate(() => window.porchlight.town.rebuildAll());
await wait(2500);
const b = await hash();
await page.screenshot({ path: 'docs/qa/v3-coast-reset-rebuilt.png' });
console.log(JSON.stringify({ afterReset: a, afterRebuild: b }));
console.error('errors', f.errors);
await f.close();
process.exit(0);

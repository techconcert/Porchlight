// R4 #60 river mouths: stone banks blend into the sandy coast. Two mouths on generated islands, mid and street distance, day, DSF 1.
// Run: node e2e/r4-60-shots.mjs [tag] [seedA] [seedB] -> docs/qa/r4-60-<tag>-m<i>-<mid|street|plan>.png
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'after', seeds = [Number(process.argv[3] ?? 11), Number(process.argv[4] ?? 12)];
const f = await launch({ port: 5198, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await at(12);
let i = 0;
for (const seed of seeds) {
  i++;
  await page.evaluate((s) => window.porchlight.generate(s), seed);
  await wait(2500); await at(12);
  const mouth = await page.evaluate(() => {
    const { grid, occ } = window.porchlight, P = (v) => [grid.positions[v * 2], -grid.positions[v * 2 + 1]];
    for (let v = 0; v < grid.vertexCount; v++) if (occ.hasRiver(v) && occ.mouthSea(v) >= 0) { const w = occ.mouthSea(v); return { c: P(v), s: P(w), l: occ.level(v) }; }
    return null;
  });
  console.log(JSON.stringify({ seed, mouth }));
  if (!mouth) continue;
  const dx = mouth.s[0] - mouth.c[0], dz = mouth.s[1] - mouth.c[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
  const shot = async (name, d, side, h) => { await view([mouth.c[0] + ux * d - uz * side, h, mouth.c[1] + uz * d + ux * side], [mouth.c[0] - ux * 0.5, 0, mouth.c[1] - uz * 0.5]); await wait(2500); await page.screenshot({ path: `docs/qa/r4-60-${tag}-m${i}-${name}.png` }); };
  await shot('mid', 7, 1.5, 4.5);
  await shot('street', 3.2, 1.0, 1.0);
  await shot('plan', 0.1, 0.1, 9);
}
console.log(JSON.stringify({ errors: f.errors }));
await f.close();

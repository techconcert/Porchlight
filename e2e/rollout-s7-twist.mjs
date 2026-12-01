// S7 polish: shopfronts on strongly twisted quads (dense town). Run: node e2e/rollout-s7-twist.mjs <prefix>  ->  docs/screenshots/<prefix>-twist-{0,1,2}.png
import { launch, denseTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'ro-s7';
const f = await launch({ v2: true, port: 5198 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await denseTown(page); await wait(1500); await at(14);
const list = await page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions, out = [];
  for (let q = 0; q < grid.quadCount; q++) {
    const vs = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]), gx = vs.map((v) => P[v * 2]), gy = vs.map((v) => P[v * 2 + 1]);
    const m = [0, 1, 2, 3].reduce((a, k) => a + Math.hypot(gx[(k + 1) % 4] - gx[k], gy[(k + 1) % 4] - gy[k]), 0) / 4;
    const tw = Math.hypot(gx[0] - gx[1] + gx[2] - gx[3], gy[0] - gy[1] + gy[2] - gy[3]) / m;
    const road = vs.find((v) => occ.hasRoad(v));
    if (tw > 0.65 && vs.some((v) => occ.floors(v) > 0 && !occ.hasRoad(v) && occ.isShopCell(v, 0)) && road !== undefined) {
      const cx = gx.reduce((a, b) => a + b) / 4, cy = gy.reduce((a, b) => a + b) / 4, dx = P[road * 2] - cx, dy = P[road * 2 + 1] - cy, l = Math.hypot(dx, dy);
      out.push({ tw, x: cx, z: -cy, dx: dx / l, dz: -dy / l });
    }
  }
  return out.sort((a, b) => b.tw - a.tw).slice(0, 3);
});
for (const [i, t] of list.entries()) {
  await view([t.x + t.dx * 2.6, 0.8, t.z + t.dz * 2.6], [t.x, 0.35, t.z]); await wait(700);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `docs/screenshots/${prefix}-twist-${i}.png` });
}
console.log('errors', f.errors);
await f.close(); process.exit(0);

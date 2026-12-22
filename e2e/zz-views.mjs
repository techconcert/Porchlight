import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/tmp/cloud/v/';
const f = await launch({ port: 5182, dsf: 1, frozen: true, query: `?world=cloudrest&worlds=all` });
const { page, view, wait, at } = f; page.setDefaultTimeout(500000);
const only = process.env.ONLY?.split(',');
await page.evaluate(() => { const p = window.porchlight; p.view.controls.maxDistance = 1000; p.generate(7); p.clock.speed = 0; });
const info = await page.evaluate(() => {
  const { grid, occ } = window.porchlight;
  const P = (v) => [grid.positions[v * 2], occ.groundY(v), -grid.positions[v * 2 + 1]];
  const br = occ.bridges.map((b) => ({ a: P(b.a), b: P(b.b) })).sort((p, q) => Math.hypot(q.a[0] - q.b[0], q.a[2] - q.b[2]) - Math.hypot(p.a[0] - p.b[0], p.a[2] - p.b[2]));
  return { br, lifts: [...new Set([...grid.lift].map((h) => +h.toFixed(2)))] };
});
console.log(JSON.stringify(info.lifts), info.br.length);
const br = info.br[Number(process.env.BR ?? 0)];
const mid = [0, 1, 2].map((i) => (br.a[i] + br.b[i]) / 2), L = Math.hypot(br.b[0] - br.a[0], br.b[2] - br.a[2]), ux = (br.b[0] - br.a[0]) / L, uz = (br.b[2] - br.a[2]) / L;
const orbit = (t, d, yaw, el) => [[t[0] + Math.sin(yaw) * Math.cos(el) * d, t[1] + Math.sin(el) * d, t[2] + Math.cos(yaw) * Math.cos(el) * d], t];
const views = {
  far: [orbit([0, -1, 4], 78, 0.15, 0.75), 11], play: [orbit([0, 0, 6], 34, 0.7, 0.62), 11], play2: [orbit([br.a[0], br.a[1], br.a[2]], 34, -0.5, 0.55), 11],
  under: [orbit([0, -3, 0], 66, 0.6, -0.06), 11], under2: [[[br.a[0] - uz * 17 + ux * 6, br.a[1] - 6.5, br.a[2] + ux * 17 + uz * 6], [br.a[0] - ux * 2, br.a[1] - 2.5, br.a[2] - uz * 2]], 11], street: [orbit([br.a[0], br.a[1], br.a[2]], 12, 0.5, 0.5), 11],
  bridge: [[[mid[0] - uz * L * 0.62 - ux * 1.5, mid[1] + 2.2, mid[2] + ux * L * 0.62 - uz * 1.5], [mid[0], mid[1] - 0.2, mid[2]]], 11],
  bridgeclose: [orbit([br.a[0] + ux * 3, br.a[1], br.a[2] + uz * 3], 4.5, Math.atan2(-uz, ux) + 0.7, 0.4), 11],
  night: [orbit([0, 0, 6], 34, 0.7, 0.62), 23], nightfar: [orbit([0, -1, 4], 78, 0.15, 0.6), 23], golden: [orbit([0, 0, 6], 40, -1.0, 0.4), 18],
};
for (const [n, [[pos, target], h]] of Object.entries(views)) {
  if (only && !only.includes(n)) continue;
  await at(h); await view(pos, target); await wait(300);
  await page.evaluate(() => window.porchlight.town.flush?.()); await wait(900);
  await page.screenshot({ path: `${OUT}${n}.png` }); console.log('shot', n, JSON.stringify(await f.stats()));
}
console.log('errors', f.errors.slice(0, 5));
await f.close();

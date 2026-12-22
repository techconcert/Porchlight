// R14 Wildwood nature close-ups: trees, undergrowth, feeding spots, dens, mid and far overviews. Run: CHROME_PATH=... PORT=5184 OUT=/tmp/wb/ [ONLY=tree0,feed12] node e2e/r14-wildshot.mjs
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = (process.env.OUT ?? '/tmp/wildshot/').replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const f = await launch({ port: +(process.env.PORT ?? 5184), dsf: 1, frozen: true, query: '?world=wildwood&worlds=all' });
const { page, wait, at } = f;
if (!(await page.evaluate(async () => (await (await fetch('/src/theme/wildwood/props.ts')).text()).includes('flora')))) throw new Error('another checkout is serving this port');
await page.evaluate((sd) => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(sd); }, +(process.env.SEED ?? 7));
await wait(2500); await at(12);
const targets = await page.evaluate(async () => {
  const pl = window.porchlight, { homeOf } = await import('/src/render/town/specs.ts'), out = {}, P = pl.grid.positions;
  const put = (k, x, y, z) => { const e = Math.hypot(x, y); if (!out[k] || e < out[k].e) out[k] = { x, y, z, e }; };
  for (const t of pl.props.items.trees) put(`tree${t.kind}${t.size === 2 ? 'L' : ''}`, t.x, t.y, t.z ?? 0);
  for (const g of pl.props.items.gardens) put(`floor${g.kind}`, g.x, g.y, pl.occ.groundY ? pl.occ.groundY(g.v) : 0);
  for (const b of pl.town.buildings) { const h = homeOf(pl.town.ctx, b.vertices); if (h === undefined) continue; const v = Math.min(...b.vertices); put(h >= 12 ? `feed${h}` : `den${h}`, P[v * 2], P[v * 2 + 1], pl.occ.groundY ? pl.occ.groundY(v) : 0); }
  put('mid', 0, 0, 0); put('far', 0, 0, 0);
  return out;
});
const D = { mid: 14, far: 55 }, only = process.env.ONLY?.split(',');
for (const [k, c] of Object.entries(targets)) {
  if (only && !only.includes(k)) continue;
  const d = D[k] ?? (+(process.env.DIST ?? 0) || (k === 'den4' ? 4.6 : k.startsWith('tree') ? 2.4 : k.startsWith('den') ? 1.8 : k === 'feed13' || k === 'feed15' ? 2.6 : 1.5)), elev = D[k] ? (k === 'far' ? 0.8 : 0.6) : +(process.env.ELEV ?? 0.38), yaw = +(process.env.YAW ?? 0.7);
  await page.evaluate(([c, d, yaw, elev]) => { const { view } = window.porchlight; view.follow.on = true; view.follow.surface = () => c.z + 0.3; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.controls.maxDistance = 1000; const r = Math.cos(elev) * d, ty = c.z + (d > 4 && d < 5 ? 0.9 : d < 5 ? 0.25 : 0.1); view.camera.position.set(c.x + Math.sin(yaw) * r, ty + Math.sin(elev) * d, -c.y + Math.cos(yaw) * r); view.controls.target.set(c.x, ty, -c.y); view.controls.update(); }, [c, d, yaw, elev]);
  await wait(1100); await page.screenshot({ path: `${OUT}${k}.png` }); console.log('shot', k, c.e.toFixed(1), JSON.stringify(await f.stats()));
}
await f.close(); process.exit(0);

// Release 13 Lantern Valley look check (old Edo / Qing village): overview, mid, street, close-ups of a house, a shop and a pagoda, night. Also counts pagodas in the generated town.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r13-lantern.mjs [--port=5181]  -> /mnt/project-files/r13/lantern/*.png (override with OUT=). ONLY=a,b limits shot names.
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/mnt/project-files/r13/lantern/';
mkdirSync(OUT, { recursive: true });
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5181);
const ONLY = process.env.ONLY?.split(',');
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=lantern&worlds=all' });
const { page, errors, wait, view, at } = f;
const shot = async (name) => { if (ONLY && !ONLY.includes(name)) return; await page.evaluate(() => window.porchlight.town.flush?.()); await wait(700); await page.screenshot({ path: `${OUT}${name}.png` }); console.log('shot', name); };
await page.evaluate((seed) => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(seed); }, Number(process.env.SEED ?? 7));
await wait(2000);
const info = await page.evaluate(() => {
  const { grid, occ, town, data } = window.porchlight, P = grid.positions, xy = (v) => ({ x: P[v * 2], y: P[v * 2 + 1], g: occ.groundY(v) });
  const pagodas = [], tall = [], houses = [], shops = [];
  for (let v = 0; v < grid.vertexCount; v++) { const f = occ.floors(v); if (f >= 3) { tall.push({ ...xy(v), f }); if (town.roofPlan.roof(v).kind === 'cone') pagodas.push({ ...xy(v), f }); } }
  for (const b of data.buildings) { const v = b.vertices[0]; if (b.kind === 'workplace' && b.door) shops.push({ ...xy(v), f: b.floors }); else if (b.floors === 2 && b.door) houses.push({ ...xy(v), f: 2 }); }
  return { pagodas, tall, houses: houses.slice(0, 20), shops: shops.slice(0, 20) };
});
console.log('pagodas', info.pagodas.length, 'tall(>=3)', info.tall.length, 'houses2', info.houses.length, 'shops', info.shops.length);
const near0 = (a) => a.sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y));
await at(12);
await view([0, 70, 62], [0, 0, 0]); await wait(1500); await shot('overview');
await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('mid');
const close = async (name, c, dx, dy, dz, ty = 0.5) => { if (!c) return; await view([c.x + dx, (c.g ?? 0) + dy, -c.y + dz], [c.x, (c.g ?? 0) + ty, -c.y]); await wait(1500); await shot(name); };
const h = near0(info.houses)[0], s = near0(info.shops)[0], pg = near0(info.pagodas)[0] ?? near0(info.tall)[0];
await close('street', info.houses[3] ?? h, 2.6, 1.3, 3.0);
await close('house', h, 1.8, 0.9, 2.2, 0.35);
await close('house2', h, -2.0, 1.2, -1.8, 0.4);
await close('shop', s, 1.7, 0.7, 2.0, 0.25);
await close('shop2', s, -1.8, 0.8, -1.6, 0.25);
await close('pagoda', pg, 5.0, 2.6, 5.6, 1.0);
await close('pagoda-low', pg, 1.8, 0.5, 2.2, 0.7);
await at(22); await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('night');
await close('night-close', s ?? h, 1.7, 0.7, 2.0, 0.25);
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 5).join(' | ') : 'no console errors');
await f.close();
process.exit(0);

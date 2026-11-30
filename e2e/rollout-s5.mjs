// Rollout S5 shots (trees, gardens, people, cars, lamps). Run: node e2e/rollout-s5.mjs [prefix] [only]  ->  docs/screenshots/<prefix>-v2-*.png
import { launch, villageTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'ro-s5', only = process.argv[3] ?? '';
const f = await launch({ v2: true, port: 5208 });
const { page, wait, S, view, at, stats } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const OUT = 'docs/screenshots/';
const shot = async (name, pos, target, hour = 11) => {
  if (only && !name.includes(only)) return;
  await at(hour); await view(pos, target); await wait(900);
  await page.screenshot({ path: OUT + `${prefix}-v2-${name}.png` });
  console.log(name, JSON.stringify(await stats()));
};
await villageTown(page);
// Life: let walkers and cars appear, then freeze the clock.
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(7.0); clock.hour = 7.0; clock.speed = 6; });
await page.waitForFunction(() => { const { peds, traffic } = window.porchlight; return peds.counts().walking >= 8 && traffic.cars.size >= 3; }, null, { timeout: 120000 }).catch(() => console.log('life: timeout'));
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await wait(1500);
const def = await page.evaluate(() => { const { view } = window.porchlight; return { p: view.camera.position.toArray(), t: view.controls.target.toArray() }; });
await shot('default', def.p, def.t, 10);
await shot('default-night', def.p, def.t, 22.5);
const st = await page.evaluate((S) => {
  const { grid } = window.porchlight, P = grid.positions, road = window.__road;
  const pick = (x, y) => road.reduce((best, v) => (Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y) < Math.hypot(P[best * 2] - x, P[best * 2 + 1] - y) ? v : best), road[0]);
  const a = pick(6 * S, 0), b = pick(P[a * 2] - 3 * S, P[a * 2 + 1]);
  const dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1], l = Math.hypot(dx, dy);
  return { x: P[a * 2], z: -P[a * 2 + 1], dx: dx / l, dz: -dy / l };
}, S);
const sp = [st.x - st.dx * 0.5, 0.42, st.z - st.dz * 0.5], stT = [st.x + st.dx * 3.5, 0.2, st.z + st.dz * 3.5];
await shot('street', sp, stT, 11);
await shot('street-night', sp, stT, 22.5);
await shot('mid', [5 * S, 2.6, 6 * S], [0, 0.3, 0], 16.5);
// Trees: the densest clump (most trees within 3 units), from a low camera.
const tr = await page.evaluate(() => { const T = window.porchlight.props.items.trees; let best = T[0], bn = -1; for (const t of T) { const n = T.filter((u) => Math.hypot(u.x - t.x, u.y - t.y) < 3).length; if (n > bn) { bn = n; best = t; } } return best; });
await shot('trees', [tr.x + 6.5, 1.6, -tr.y + 6.5], [tr.x, 0.7, -tr.y], 16.5);
await shot('trees-far', [tr.x + 9, 4.5, -tr.y + 9], [tr.x, 0.3, -tr.y], 16.5);
// Gardens: a garden of each kind seen from the open side (looking towards its home).
const gs = await page.evaluate(() => { const G = window.porchlight.props.items.gardens; return [0, 1, 2].map((k) => G.find((g) => g.kind === k)).filter(Boolean); });
for (const g of gs) await shot(`gardens-k${g.kind}`, [g.x - g.dx * 1.5 + g.dy * 0.5, 1.15, -(g.y - g.dy * 1.5) - g.dx * 0.5], [g.x + g.dx * 0.1, 0.1, -(g.y + g.dy * 0.1)], 16.5);
if (gs[0]) await shot('gardens', [gs[0].x - gs[0].dx * 3.2, 1.3, -(gs[0].y - gs[0].dy * 3.2)], [gs[0].x, 0.15, -gs[0].y], 16.5);
// People and cars: the nearest car with a walker, from street level at an angle.
const pc = await page.evaluate(() => { const { traffic, peds } = window.porchlight; const cars = [...traffic.cars.values()].filter((c) => c.state === 'parked' || c.state === 'drive'); const w = [...peds.walkers.values()].filter((x) => x.state === 'walk'); const c = cars[0] ?? null; const p = w[0] ?? null; return { car: c && { x: c.x, y: c.y, dx: c.dx, dy: c.dy }, walker: p && { x: p.x, y: p.y, dx: p.dx, dy: p.dy } }; });
if (pc.walker) await shot('people', [pc.walker.x + pc.walker.dy * 0.9 + 0.2, 0.32, -pc.walker.y + pc.walker.dx * 0.9 + 0.6], [pc.walker.x, 0.17, -pc.walker.y], 11);
if (pc.car) await shot('cars', [pc.car.x + 1.1, 0.5, -pc.car.y + 1.4], [pc.car.x, 0.1, -pc.car.y], 11);
if (pc.car) await shot('people-cars', [pc.car.x + 0.9, 0.45, -pc.car.y + 1.5], [pc.car.x - 0.2, 0.15, -pc.car.y - 0.1], 18.5);
if (pc.car) await shot('cars-night', [pc.car.x + 1.1, 0.5, -pc.car.y + 1.4], [pc.car.x, 0.1, -pc.car.y], 22.5);
console.log('errors', f.errors);
await f.close();
process.exit(0);

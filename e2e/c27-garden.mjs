// #27 garden walk: a resident leaves the door, walks to the garden bed and back. Run: node e2e/c27-garden.mjs -> docs/screenshots/c27-garden-walk.png (and -bed, -door)
import { launch, villageTown } from './fixtures.mjs';
const f = await launch({ port: 5216 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await villageTown(page);
await wait(1500);
await page.evaluate(() => { const { clock, peds } = window.porchlight; clock.hour = 11; peds.reset(11); clock.speed = 20; });
const found = await page.waitForFunction(() => { const { peds } = window.porchlight; const o = peds.outdoors.outings.find((o) => o.pts && o.kind !== 'read' && o.t > 0.5 && o.t < o.walkT * 0.6); return o ? { x: o.x, y: o.y, walkT: o.walkT, n: o.pts.length / 2 } : null; }, null, { timeout: 280000, polling: 200 });
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
console.log('outing', JSON.stringify(await found.jsonValue()));
const shot = async (name, pick) => {
  const o = await page.evaluate((pick) => { const { peds } = window.porchlight; const o = peds.outdoors.outings.find((o) => o.pts); if (!o) return null; o.t = pick(o); peds.outdoors.update(11.5, 0, peds.walkers); return { x: o.x, y: o.y, ex: o.pts[0], ey: o.pts[1], bx: o.sx, by: o.sy }; }, null);
  return o;
};
void shot;
const route = await page.evaluate(() => { const o = window.porchlight.peds.outdoors.outings.find((o) => o.pts); return { pts: o.pts, walkT: o.walkT, dur: o.dur }; });
console.log('route', JSON.stringify(route.pts.map((v) => +v.toFixed(2))));
const at_ = async (name, tfrac, dist) => {
  const p = await page.evaluate(([tf]) => { const { peds } = window.porchlight; const o = peds.outdoors.outings.find((o) => o.pts); o.t = tf < 1 ? o.walkT * tf : o.walkT + 2; peds.outdoors.update(11.5, 0, peds.walkers); return { x: o.x, y: o.y, z: o.z }; }, [tfrac]);
  await wait(1200);
  await view([p.x + dist * 0.6, 0.55 + dist * 0.35, -p.y + dist * 0.8], [p.x, 0.15, -p.y]); await wait(1800);
  await page.screenshot({ path: `docs/screenshots/c27-${name}.png` });
  return p;
};
await at_('garden-door', 0.05, 2.2);
await at_('garden-walk', 0.55, 2.8);
await at_('garden-bed', 1, 2.2);
console.log('errors', f.errors);
await f.close(); process.exit(0);

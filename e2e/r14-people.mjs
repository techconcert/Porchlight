// R14 people close-ups: generates a world, lets the residents walk, freezes time and shoots walkers close up, a group, a work pose and a mid view.
// Run: WORLD=bay|hearthmoor|... CHROME_PATH=/opt/pw-browsers/chromium PORT=5181 node e2e/r14-people.mjs  -> $OUT (default /tmp/r14people/<world>-*.png)
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.env.WORLD ?? 'bay', OUT = process.env.OUT ?? '/tmp/r14people/', PFX = process.env.PFX ?? '';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: +(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
const { page, wait, errors } = f;
await page.setViewportSize({ width: 1000, height: 700 });
await page.evaluate((sd) => { const p = window.porchlight; p.view.controls.maxDistance = 1000; p.generate(sd); }, +(process.env.SEED ?? 7));
await wait(2000);
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(9.5); clock.hour = 9.5; clock.speed = 6; });
await page.waitForFunction(() => window.porchlight.peds.counts().walking >= 10, null, { timeout: 240000 }).catch(() => {});
await wait(1500);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await wait(600);
const pick = await page.evaluate(() => {
  const p = window.porchlight, w = [...p.peds.walkers.values()].filter((e) => e.state === 'walk');
  const out = w.map((e) => ({ x: e.x, y: e.y, z: e.z, dx: e.dx, dy: e.dy, l: e.look }));
  const crew = (p.peds.crew?.workers ?? []).map((e) => ({ x: e.x, y: e.y, z: e.z, dx: e.dx, dy: e.dy, l: e.look, kind: e.kind }));
  const outs = (p.peds.outdoors?.outings ?? []).map((e) => ({ x: e.x, y: e.y, z: e.z, dx: e.dx, dy: e.dy, l: e.look, kind: e.kind }));
  return { w: out, crew, outs };
});
console.log('walkers', pick.w.length, 'crew', pick.crew.length, 'outings', pick.outs.length);
const shoot = async (name, c, d, yaw, elev, ty = 0.3) => {
  await page.evaluate(([c, d, yaw, elev, ty]) => { const { view } = window.porchlight; view.follow.on = true; view.follow.surface = () => c.z; view.setHover(-1, 0); view.controls.minDistance = 0.1; view.controls.maxDistance = 1000; const r = Math.cos(elev) * d, tx = c.x, tz = -c.y, tyy = c.z + 0.07 + ty; view.camera.position.set(tx + Math.sin(yaw) * r, tyy + Math.sin(elev) * d, tz + Math.cos(yaw) * r); view.controls.target.set(tx, tyy, tz); view.controls.update(); }, [c, d, yaw, elev, ty]);
  await wait(900); await page.screenshot({ path: `${OUT}${PFX}${world}-${name}.png` }); console.log('shot', name);
};
// face the camera at a walker: the walker heads (dx, -dy) in world; camera in front, a little to the side
const front = (c, side = 0.5) => Math.atan2(c.dx, -c.dy) + side;
const W = pick.w;
for (let i = 0; i < Math.min(3, W.length); i++) await shoot(`close${i}`, W[i], 1.0, front(W[i], 0.5 + i * 0.5), 0.12, 0.17);
if (W[0]) await shoot('side', W[0], 1.0, Math.atan2(W[0].dx, -W[0].dy) + Math.PI / 2, 0.08, 0.17);
if (W[0]) await shoot('back', W[0], 1.2, Math.atan2(W[0].dx, -W[0].dy) + Math.PI, 0.2, 0.17);
if (W.length > 3) { // the densest cluster
  let best = W[0], bn = 0; for (const a of W) { const n = W.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 0.8).length; if (n > bn) { bn = n; best = a; } }
  await shoot('group', best, 2.0, 0.8, 0.45, 0);
  await shoot('mid', best, 6, 0.8, 0.6, 0);
}
const wk = pick.crew[0] ?? pick.outs[0];
if (wk) await shoot('work', wk, 1.2, front(wk, 0.6), 0.15, 0.15);
if (pick.crew[1] ?? pick.outs[1]) await shoot('work2', pick.crew[1] ?? pick.outs[1], 0.9, 1.2, 0.2, 0.15);
console.log('errors', errors.length, errors.slice(0, 3));
await f.close();

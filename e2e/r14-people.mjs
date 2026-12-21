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
await page.evaluate(() => { const { clock, peds } = window.porchlight; peds.reset(9.5); clock.hour = 11.8; clock.speed = 6; });
await page.waitForFunction(() => window.porchlight.peds.counts().walking >= 10, null, { timeout: 240000 }).catch(() => {});
await wait(1500);
await page.evaluate(() => { window.porchlight.clock.speed = 0; window.porchlight.clock.hour = 12; });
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
// face the camera at a walker: the walker heads (dx, -dy) in world; camera in front, a little to the side. Among the walkers pick the one with the clearest view (no building or wall between).
const front = (c, side = 0.5) => Math.atan2(c.dx, -c.dy) + side;
const W = pick.w;
const clearest = await page.evaluate(async ([W, d, ty]) => {
  const { view } = window.porchlight, { Raycaster } = await import('/@id/three');
  const solid = []; view.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.geometry?.boundingSphere !== undefined) solid.push(o); });
  return W.map((c, i) => {
    const yaw = Math.atan2(c.dx, -c.dy) + 0.45, tx = c.x, ty0 = c.z + 0.07 + ty, tz = -c.y;
    // screen-free line of sight: march the segment and test triangles with a ray cast
    const ray = new Raycaster(); let blocked = 0;
    for (const [ox, oy] of [[0, 0], [0.12, 0], [-0.12, 0], [0, -0.12], [0, 0.14]]) {
      const from = view.camera.position.clone().set(tx + ox * Math.cos(yaw), ty0 + oy, tz - ox * Math.sin(yaw));
      const to = view.camera.position.clone().set(tx + Math.sin(yaw) * d, ty0 + d * 0.15, tz + Math.cos(yaw) * d);
      const dir = to.clone().sub(from), len = dir.length(); ray.set(from, dir.normalize()); ray.far = len + 0.1; ray.near = 0.05;
      ray.camera = view.camera;
      if (ray.intersectObjects(solid, false).length) blocked++;
    }
    return { i, blocked };
  }).sort((a, b) => a.blocked - b.blocked);
}, [W, 0.85, 0.17]).catch((e) => { console.log('ray test failed', e.message.slice(0, 200)); return W.map((_, i) => ({ i, blocked: 0 })); });
const best = clearest.slice(0, 3).map((e) => W[e.i]);
for (let i = 0; i < best.length; i++) await shoot(`close${i}`, best[i], 0.85, front(best[i], 0.45), 0.14, 0.17);
if (W.length) { // a mid-distance street shot at the usual game angle
  let dense = best[0], bn = 0; for (const a of W) { const n = W.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 1.2).length; if (n > bn) { bn = n; dense = a; } }
  await shoot('mid', dense, 3.8, front(dense, 0.6), 0.95, 0);
  console.log('stats', JSON.stringify(await f.stats()));
}
console.log('errors', errors.length, errors.slice(0, 3));
await f.close();

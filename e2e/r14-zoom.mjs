// R14 zoom check (#200): one world, six zoom levels from max in to max out, day and night, landscape and portrait (720x1280).
// Run: WORLD=kelp|wildwood CHROME_PATH=/opt/pw-browsers/chromium PORT=5184 node e2e/r14-zoom.mjs  -> /mnt/project-files/r14/<kelp|wild>/z-*.png
// ENV: HOURS=12,23 ORIENT=land,port SEED=7 DIRS=0.9 (camera yaw, radians) EXTRA=hour:dist:yaw:elev list for single shots
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.env.WORLD ?? 'kelp', dir = world === 'kelp' ? 'kelp' : 'wild';
const OUT = process.env.OUT ?? `/mnt/project-files/r14/${dir}/`;
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: +(process.env.PORT ?? 5184), dsf: 1, frozen: true, query: `?world=${world}&worlds=all${process.env.KIT2 ? "&kit2=1" : ""}` });
const { page, errors, wait, at } = f;
await page.evaluate((sd) => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(sd); }, +(process.env.SEED ?? 7));
await wait(2500);
const c = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = null, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v) < 1 || grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1], e = Math.hypot(x, y); if (e < d) { d = e; best = { x, y, z: occ.groundY ? occ.groundY(v) : 0 }; } } return best; });
console.log('centre', JSON.stringify(c));
const ext = await page.evaluate(() => window.porchlight.config.LATTICE_EDGE);
const Z = (process.env.DISTS ?? '1.6,3.5,8,18,40,90').split(',').map(Number);
const orient = (process.env.ORIENT ?? 'land,port').split(',');
const hours = (process.env.HOURS ?? '12,23').split(',').map(Number);
const yaw = +(process.env.YAW ?? 0.7);
for (const o of orient) {
  await page.setViewportSize(o === 'port' ? { width: 720, height: 1280 } : { width: 1400, height: 880 });
  for (const h of hours) {
    await at(h); await wait(800);
    for (const d of Z) {
      const elev = d < 5 ? 0.45 : d < 20 ? 0.6 : 0.75;
      await page.evaluate(([c, d, yaw, elev]) => { const { view } = window.porchlight; view.follow.on = true; view.follow.surface = () => c.z + 0.4; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.controls.maxDistance = 1000; const r = Math.cos(elev) * d; view.camera.position.set(c.x + Math.sin(yaw) * r, c.z + 0.4 + Math.sin(elev) * d, -c.y + Math.cos(yaw) * r); view.controls.target.set(c.x, c.z + 0.4, -c.y); view.controls.update(); }, [c, d, yaw, elev]);
      await wait(1200);
      const path = `${OUT}${process.env.PFX ?? 'z'}-${o}-h${h}-d${d}.png`;
      await page.screenshot({ path }); console.log('shot', path);
    }
  }
}
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 5).join(' | ') : 'no console errors');
await f.close();
process.exit(0);

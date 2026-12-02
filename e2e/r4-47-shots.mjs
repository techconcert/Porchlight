// R4 #47 QA: stone walls on a generated island (seed 11): a facade close-up (plinth + corner), a street view, a row of neighbours (different stone families), a chimney close-up and a plinth close-up,
// all around one house that has a chimney. Run: node e2e/r4-47-shots.mjs <tag>  -> docs/qa/r4-47-<tag>-{facade,street,chimney}.png (about 1.5 minutes in software GL).
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'after';
const prefix = tag.startsWith('r4-') ? tag : `r4-47-${tag}`;
const f = await launch({ port: 5247, dsf: 1, frozen: true });
const { page, wait, at } = f;
// The surface follow stays on (the fixture's `view` switches it off, which eases the target to y = 0 under a hilly island).
const view = (pos, tgt) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [pos, tgt]);
await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1200);
await page.evaluate(() => window.porchlight.generate(11)); await wait(2500); await at(12);
const h = await page.evaluate(() => {
  const { grid, town, occ } = window.porchlight, P = grid.positions;
  let best = null, d = 1e9;
  for (const val of town.chimneys.values()) {
    const v = val >> 2, fl = occ.floors(v), x = P[v * 2], y = -P[v * 2 + 1], r = Math.hypot(x, y);
    // a 2 to 3 storey house with a chimney, nearest to the town centre
    if (fl >= 2 && fl <= 3 && r < d) { d = r; best = { v, x, y, g: occ.groundY(v), fl, r }; }
  }
  return best;
});
console.log(JSON.stringify(h));
// Camera offsets are fixed for this seed and house (the road runs along its +z side).
const shot = async (name, pos, tgt) => { await view(pos, tgt); await wait(2500); await page.screenshot({ path: `docs/qa/${prefix}-${name}.png` }); };
const { x, y, g } = h;
await shot('facade', [x + 1.0, g + 1.6, y + 3.6], [x + 1.0, g + 0.3, y + 1.0]);
await shot('row', [x + 0.2, g + 2.2, y + 4.2], [x + 0.2, g + 0.5, y]);
await shot('street', [x + 0.9, g + 3.5, y + 4.5], [x + 0.5, g + 0.3, y + 0.5]);
// Chimney: the one at the right of the street view (nearest to that pixel); the camera slides 2.2 m short of it along the line of sight.
await view([x + 0.9, g + 3.5, y + 4.5], [x + 0.5, g + 0.3, y + 0.5]);
await wait(1500); // (project uses the camera matrices of the last render)
const ray = await page.evaluate(() => {
  const { grid, town, occ, project, view, V3 } = window.porchlight, P = grid.positions; let best = null, d = 1e9, px = [0, 0];
  for (const val of town.chimneys.values()) { const v = val >> 2, hy = occ.groundY(v) + occ.floors(v) * 0.65 + 0.3, [sx, sy] = project(v, hy), e = Math.hypot(sx - 1190, sy - 215); if (e < d) { d = e; best = new V3(P[v * 2], hy, -P[v * 2 + 1]); px = [sx, sy]; } }
  const cam = view.camera.position, D = best.clone().sub(cam).length(), dir = new V3(1205 / 700 - 1, 1 - 195 / 440, 0.5).unproject(view.camera).sub(cam).normalize(); // the pixel of the chimney itself
  return { cam: cam.toArray(), dir: dir.toArray(), D };
});
const at3 = (k) => ray.cam.map((c, i) => c + ray.dir[i] * k);
const tgt = at3(ray.D); tgt[1] -= 0.6;
await page.evaluate((hy) => { window.porchlight.view.follow.surface = () => hy; }, tgt[1]); // (the camera target eases to the surface height under it)
await shot('chimney', at3(ray.D - 1.9), tgt);
await page.evaluate((hy) => { window.porchlight.view.follow.surface = () => hy; }, g + 0.12);
await view([x + 1.6, g + 0.3, y + 1.9], [x + 1.6, g + 0.12, y + 1.0]);
await wait(2500); await page.screenshot({ path: `docs/qa/${prefix}-closeup-plinth.png` });
console.log('errors', JSON.stringify(f.errors));
await f.close();

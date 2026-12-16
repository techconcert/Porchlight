// R14 focus shots: load a mesh-check finding and shoot it close-up from 4 angles.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r14-focus.mjs FILE.jsonl INDEX[,INDEX...] [--port=5185] [--dist=0.9] [--out=/mnt/project-files/r14/meshcheck/] [--tier=0]
//   FILE/INDEX: a JSONL written by scripts/meshcheck.mjs and the 0-based line numbers of findings in it. Or --json='{...}' with one finding (needs world, params {gridSeed, mode, genSeed, actions, actSeed}, x, y, z).
//   The town is rebuilt in the page from the finding's params (src/qa/session.ts, the same code as the checker), so it is the same town; the game's frame loop and the camera are held by the script.
//   Shots: <out><world>-<check>-<cls>-<index>-<a|b|c|d>.png (four yaw angles, 90 degrees apart, looking at the finding's world position).
import { mkdirSync, readFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const OUT = arg('out', '/mnt/project-files/r14/meshcheck/').replace(/\/?$/, '/');
mkdirSync(OUT, { recursive: true });
let items = [];
if (arg('json')) items = [{ f: JSON.parse(arg('json')), i: 0 }];
else { const lines = readFileSync(pos[0], 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => !r.meta); items = pos[1].split(',').map((i) => ({ f: lines[+i], i: +i })); }
const D = +arg('dist', 0.9);
let cur = null, f = null;
for (const { f: fi, i } of items) {
  if (cur !== fi.world) {
    if (f) await f.close();
    f = await launch({ port: +arg('port', 5185), dsf: 1, frozen: true, query: `?world=${fi.world}&worlds=all` }); cur = fi.world;
  }
  const { page, wait } = f;
  await page.evaluate(async (p) => {
    const P = window.porchlight; P.resetMap(p.gridSeed);
    const { fillTown } = await import('/src/qa/session.ts'), { vertexNeighbors } = await import('/src/grid/grid.ts');
    const w = window.porchlight; fillTown(w.grid, w.occ, vertexNeighbors(w.grid), p);
    w.town.rebuildAll(); w.view.setTerrain?.();
  }, fi.params);
  await wait(1500);
  const names = ['a', 'b', 'c', 'd'];
  for (let k = 0; k < 4; k++) {
    await page.evaluate(([x, y, z, d, yaw, tier]) => {
      const { view, town, clock } = window.porchlight; clock.speed = 0; clock.hour = 12;
      town.pinTier(tier); town.flush?.();
      view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.05; view.controls.maxDistance = 100;
      view.camera.position.set(x + Math.sin(yaw) * d, y + d * 0.7, z + Math.cos(yaw) * d); view.controls.target.set(x, y, z); view.controls.update();
    }, [fi.x, fi.y, fi.z, D, k * Math.PI / 2 + 0.4, +arg('tier', 0)]);
    await wait(900);
    const path = `${OUT}${fi.world}-${fi.check}-${fi.cls.replace(/[^a-z0-9>~-]/gi, '_')}-${i}-${names[k]}.png`;
    await page.screenshot({ path }); console.log('shot', path);
  }
}
if (f) await f.close();
process.exit(0);

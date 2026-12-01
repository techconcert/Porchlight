// S6 edit latency: place and remove a block next to the street camera in the dense town; ms of the click and of each following frame update until the tiers have settled.
import { launch, denseTown } from './fixtures.mjs';
const f = await launch({ v2: true, port: 5199 });
await denseTown(f.page);
await f.view([4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]); await f.wait(1500);
const r = await f.page.evaluate(() => {
  const { town, grid, occ, view } = window.porchlight, P = grid.positions, cam = view.camera.position;
  town.flush();
  // nearest built vertex with 3 floors to the camera that is not a road
  let best = -1, bd = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) === 3 && !grid.boundary[v]) { const d = Math.hypot(P[v * 2] - cam.x, -P[v * 2 + 1] - cam.z); if (d > 3 && d < bd) { bd = d; best = v; } }
  const settled = () => { const t = town.tiers; for (let q = 0; q < t.shown.length; q++) if (t.shown[q] !== t.want[q] || (t.want[q] < 2 && (town.qStale[q] >> t.want[q]) & 1)) return false; return true; };
  const run = (mode) => {
    let now = performance.now();
    const t0 = performance.now();
    town.edit(best, mode, () => (mode === 'remove' ? occ.removeTop(best) : occ.addHouse(best, false)), now);
    const click = performance.now() - t0, frames = [];
    for (let i = 0; i < 200; i++) {
      now += 16.7; const a = performance.now(); town.setCamera(cam.x, cam.y, cam.z); town.update(now); frames.push(+(performance.now() - a).toFixed(1));
      if (i > 3 && settled()) break;
    }
    return { clickMs: +click.toFixed(1), firstFrameMs: frames[0], frames: frames.length, maxFrameMs: Math.max(...frames), totalMs: +frames.reduce((s, x) => s + x, 0).toFixed(0), dist: +bd.toFixed(1), tiers: [...town.tiers.shown].filter((x) => x < 2).length };
  };
  const out = { remove: run('remove'), add: run('add') };
  return out;
});
console.log(JSON.stringify(r, null, 1));
console.error('errors', f.errors);
await f.close(); process.exit(0);

// #19: frame-by-frame capture around a placement. Run: node e2e/b19-capture.mjs <before|after>  ->  docs/screenshots/b19-<tag>-NN.png (+ a grass-pixel count per frame around the placement).
import { launch, villageTown } from './fixtures.mjs';
import { writeFileSync } from 'node:fs';
const tag = process.argv[2] ?? 'after';
const f = await launch({ port: 5193 });
const { page, wait, view } = f;
await page.setViewportSize({ width: 1000, height: 640 });
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await villageTown(page); await wait(1500);
await page.evaluate(() => { window.porchlight.clock.speed = 0; window.porchlight.clock.hour = 12; });
// A free meadow vertex touching a house (so the new house shares walls), not boundary.
const spot = await page.evaluate(() => {
  const { grid, occ, config } = window.porchlight, P = grid.positions, adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const c = [];
  for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && occ.ground(v) === 0 && occ.floors(v) === 0 && [...adj[v]].some((n) => occ.floors(n) > 0) && Math.abs(P[v * 2]) < 14) c.push({ v, x: P[v * 2], y: P[v * 2 + 1], d: Math.hypot(P[v * 2] + 1, P[v * 2 + 1] + 2) });
  return c.sort((a, b) => a.d - b.d)[0];
});
console.log('spot', JSON.stringify(spot));
await view([spot.x + 3.2, 3.0, -spot.y + 4.2], [spot.x, 0, -spot.y]); await wait(1500);
await page.evaluate(() => window.porchlight.town.flush());
await wait(500);
await page.evaluate(() => window.porchlight.toolbar.select('house'));
const [px, py] = await page.evaluate((v) => window.porchlight.project(v, 0), spot.v);
await page.mouse.move(px - 5, py - 5); await page.mouse.move(px, py); await wait(400);
// Drive the frames by hand at a steady 60 fps (software GL is far slower, which would hide a one-frame flash): stop the loop, edit, then update + render + grab each frame.
const frames = await page.evaluate(([px, py, v]) => {
  const { renderer, town, view, occ, edit } = window.porchlight;
  renderer.setAnimationLoop(null);
  const cv = renderer.domElement, c2 = document.createElement('canvas'), g = c2.getContext('2d', { willReadFrequently: true });
  c2.width = 320; c2.height = 240;
  const grab = () => {
    renderer.render(view.scene, view.camera);
    g.drawImage(cv, px * (cv.width / cv.clientWidth) - 160, py * (cv.height / cv.clientHeight) - 140, 320, 240, 0, 0, 320, 240);
    const d = g.getImageData(0, 0, 320, 240).data; let grass = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] + 25 && d[i + 1] > d[i + 2] + 60) grass++;
    return { png: cv.toDataURL('image/png'), grass };
  };
  view.setHover(-1, 0);
  town.update(performance.now()); town.flush();
  const out = [grab()], t0 = performance.now();
  edit(v, 'add', () => occ.addHouse(v, false));
  for (let k = 1; k <= 30; k++) { town.update(t0 + k * 16.67); out.push(grab()); }
  return out;
}, [px, py, spot.v]);
frames.forEach((fr, i) => writeFileSync(`docs/screenshots/b19-${tag}-${String(i).padStart(2, '0')}.png`, Buffer.from(fr.png.split(',')[1], 'base64')));
console.log('grass pixels per frame (before edit, then every 16.7 ms):', frames.map((x) => x.grass).join(' '));
console.log('errors', f.errors);
await f.close(); process.exit(0);

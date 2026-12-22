// The fixed views of docs/visual-guide.md section 13 for one world: play (34 units), street (12), close (4), far (whole island) at noon, golden hour and night at 12 and 34, a phone portrait play view,
// and the play view right after opening, before the near detail has streamed in. Writes JPGs, a contact sheet and the noon play view's saturation and value (mean and 90th percentile).
// Run: WORLD=bay CHROME_PATH=/opt/pw-browsers/chromium PORT=5181 node e2e/views.mjs  -> /mnt/project-files/r14/views/<world>/ (override with OUT=dir/)
// ENV: SEED=7 YAW=0.7 (camera yaw, radians) SHOTS=play,night12 (a subset) KIT2=1
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.env.WORLD ?? 'bay', OUT = process.env.OUT ?? `/mnt/project-files/r14/views/${world}/`;
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: +(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: `?world=${world}&worlds=all${process.env.KIT2 ? '&kit2=1' : ''}` });
const { page, errors, wait, at } = f;
await page.evaluate((sd) => { const { view, generate } = window.porchlight; view.controls.maxDistance = 1000; generate(sd); }, +(process.env.SEED ?? 7));
await wait(2500);
// The house column nearest the island's middle: the centre of every view but the far one.
const c = await page.evaluate(() => { const { grid, occ } = window.porchlight; let best = { x: 0, y: 0, z: 0 }, d = 1e9, r = 0; for (let v = 0; v < grid.vertexCount; v++) { const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1]; if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(x, y)); if (occ.floors(v) < 1 || grid.boundary[v]) continue; const e = Math.hypot(x, y); if (e < d) { d = e; best = { x, y, z: occ.groundY ? occ.groundY(v) : 0 }; } } return { ...best, r }; });
const yaw = +(process.env.YAW ?? 0.7);
const VIEWS = [
  ['fresh', 34, 12], ['play', 34, 12], ['street', 12, 12], ['close', 4, 12], ['far', 0, 12],
  ['golden12', 12, 17.4], ['golden34', 34, 17.4], ['night12', 12, 22], ['night34', 34, 22], ['phone', 34, 12],
];
const only = process.env.SHOTS?.split(','), shots = [];
for (const [name, dist, hour] of VIEWS) {
  if (only && !only.includes(name)) continue;
  await page.setViewportSize(name === 'phone' ? { width: 430, height: 930 } : { width: 1400, height: 880 });
  await at(hour);
  await page.evaluate(([c, dist, yaw]) => {
    const { view } = window.porchlight, d = dist || c.r * 2.6, mid = dist ? c : { x: 0, y: 0, z: 0 };
    const elev = d < 5 ? 0.45 : d < 20 ? 0.6 : 0.75, r = Math.cos(elev) * d, y = mid.z + 0.4;
    view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.controls.maxDistance = 1000;
    view.camera.position.set(mid.x + Math.sin(yaw) * r, y + Math.sin(elev) * d, -mid.y + Math.cos(yaw) * r); view.controls.target.set(mid.x, y, -mid.y); view.controls.update();
  }, [c, dist, yaw]);
  await wait(name === 'fresh' ? 150 : 700);
  if (name !== 'fresh') { await page.evaluate(() => window.porchlight.town.flush()); await wait(500); }
  const path = `${OUT}${name}.jpg`;
  await page.screenshot({ path, type: 'jpeg', quality: 90 });
  shots.push([name, path]); console.log('shot', path);
}

const url = (path) => `data:image/jpeg;base64,${readFileSync(path).toString('base64')}`;
/** Mean and 90th percentile HSV saturation and value of a picture, in percent. */
const stats = (src) => page.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const cv = document.createElement('canvas'); cv.width = 350; cv.height = 220;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0, 350, 220);
  const px = g.getImageData(0, 0, 350, 220).data, S = [], V = [];
  for (let i = 0; i < px.length; i += 4) { const hi = Math.max(px[i], px[i + 1], px[i + 2]), lo = Math.min(px[i], px[i + 1], px[i + 2]); S.push(hi ? ((hi - lo) / hi) * 100 : 0); V.push((hi / 255) * 100); }
  const of = (a) => { a.sort((x, y) => x - y); return { mean: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1), p90: +a[Math.floor(a.length * 0.9)].toFixed(1) }; };
  return { sat: of(S), val: of(V) };
}, src);
for (const [name, path] of shots) if (name === 'play' || name === 'night12') console.log('STATS', world, name, JSON.stringify(await stats(url(path))));
if (shots.length > 3) {
  const sheet = await page.evaluate(async (list) => {
    const W = 700, H = 440, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * Math.ceil(list.length / 2);
    const g = cv.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, cv.width, cv.height); g.font = '20px sans-serif';
    for (let i = 0; i < list.length; i++) {
      const img = new Image(); img.src = list[i][1]; await img.decode();
      const k = Math.min(W / img.width, H / img.height), x = (i % 2) * W, y = Math.floor(i / 2) * H;
      g.drawImage(img, x, y, img.width * k, img.height * k); g.fillStyle = '#fff'; g.fillText(list[i][0], x + 8, y + 24);
    }
    return cv.toDataURL('image/jpeg', 0.85);
  }, shots.map(([name, path]) => [name, url(path)]));
  writeFileSync(`${OUT}sheet.jpg`, Buffer.from(sheet.split(',')[1], 'base64'));
}
console.log(errors.length ? 'ERRORS ' + errors.slice(0, 5).join(' | ') : 'no console errors');
await f.close();
process.exit(0);

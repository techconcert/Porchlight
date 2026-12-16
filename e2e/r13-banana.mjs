// R13 #185/#190: Lantern Valley long roofs seen from above and close; run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r13-banana.mjs <tag> --port=5183 -> /mnt/project-files/r13/bugs/<tag>-*.png
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'x', OUT = '/mnt/project-files/r13/bugs/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5183), dsf: 1, frozen: true, query: '?world=lantern&worlds=all' });
const { page, wait, view, at } = f;
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500); await at(12);
const bs = await page.evaluate(() => { const { grid, occ } = window.porchlight; const o = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && Math.hypot(grid.positions[v*2], grid.positions[v*2+1]) < 30) o.push([grid.positions[v * 2], grid.positions[v * 2 + 1], occ.floors(v)]); return o; });
console.log('buildings', bs.length);
const shot = async (n) => { await page.evaluate(() => window.porchlight.town.flush?.()); await page.screenshot({ path: `${OUT}${tag}-${n}.png` }); };
await view([0, 45, 12], [0, 0, 0]); await wait(1500); await shot('top');
await view([0, 22, 18], [0, 0, 0]); await wait(1500); await shot('mid');
await view([-6, 9, 14], [-6, 0, 0]); await wait(1500); await shot('low');
await f.close();

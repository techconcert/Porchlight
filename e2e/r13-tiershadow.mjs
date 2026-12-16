// R13 #188: near/far tier shadows. Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r13-tiershadow.mjs <tag> --port=5183 -> /mnt/project-files/r13/bugs/<tag>-<world>-<shot>.png
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const tag = process.argv[2] ?? 'x', OUT = '/mnt/project-files/r13/bugs/';
mkdirSync(OUT, { recursive: true });
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5183);
for (const world of (process.env.WORLDS ?? 'frostfjord,bay').split(',')) {
  const f = await launch({ port, dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait, view, at } = f;
  const shot = async (n) => { await page.evaluate(() => window.porchlight.town.flush?.()); await wait(700); await page.screenshot({ path: `${OUT}${tag}-${world}-${n}.png` }); };
  await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
  await wait(2000);
  const spots = await page.evaluate(() => { const { grid, occ } = window.porchlight; const b = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) b.push({ x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }); b.sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y)); return [b[Math.floor(b.length * 0.1)], b[Math.floor(b.length * 0.8)]]; });
  await at(12);
  await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('mid');
  for (const [i, c] of spots.entries()) if (c) { await view([c.x + 2.4, 1.5, -c.y + 2.8], [c.x, 0.5, -c.y]); await wait(1500); await shot(`street${i + 1}`); await view([c.x + 5, 4, -c.y + 6], [c.x, 0.5, -c.y]); await wait(1500); await shot(`high${i + 1}`); }
  console.log(world, errors.length ? 'ERRORS ' + errors.slice(0, 5).join(' | ') : 'no errors');
  await f.close();
}
process.exit(0);

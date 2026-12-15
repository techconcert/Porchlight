// Release 12 QA sweep: per world (bay hearthmoor frostfjord lantern oasis) boots ?world=<id>&worlds=all, Generates, and takes ~8 shots (overview, mid, two street-level views, dusk, night, winter, a site close-up).
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r12-sweep.mjs [world...] [--port=5183]  -> /mnt/project-files/r12/sweep/<world>-*.png (override with OUT=). ONLY=a,b limits shot names.
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/mnt/project-files/r12/sweep/';
mkdirSync(OUT, { recursive: true });
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5183);
const worlds = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ONLY = process.env.ONLY?.split(',');
for (const world of worlds.length ? worlds : ['bay', 'hearthmoor', 'frostfjord', 'lantern', 'oasis']) {
  const f = await launch({ port, dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait, view, at } = f;
  const shot = async (name) => { if (ONLY && !ONLY.includes(name)) return; await page.evaluate(() => window.porchlight.town.flush?.()); await wait(700); await page.screenshot({ path: `${OUT}${world}-${name}.png` }); console.log('shot', world, name); };
  const season = async (id) => { await page.evaluate((id) => { window.porchlight.sky.picks.season = id; }, id); await wait(1200); await page.evaluate(async (id) => { const m = await import('/src/render/season.ts'); for (let i = 0; i < 6; i++) m.updateSeason(id, 20); }, id); await wait(800); };
  await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
  await wait(2000);
  // two built vertices far apart for the street-level views; the first site (if any) for the close-up
  const spots = await page.evaluate(() => { const { grid, occ } = window.porchlight; const b = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) b.push({ x: grid.positions[v * 2], y: grid.positions[v * 2 + 1] }); b.sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y)); return [b[Math.floor(b.length * 0.1)], b[Math.floor(b.length * 0.8)]]; });
  const site = await page.evaluate(() => { const s = window.porchlight.data.sites?.[0]; return s && { x: s.x, y: s.y }; });
  console.log(world, 'spots', JSON.stringify(spots), 'site', JSON.stringify(site));
  await at(12);
  await view([0, 70, 62], [0, 0, 0]); await wait(1500); await shot('overview');
  await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('mid');
  for (const [i, c] of spots.entries()) if (c) { await view([c.x + 2.4, 1.5, -c.y + 2.8], [c.x, 0.5, -c.y]); await wait(1500); await shot(`street${i + 1}`); }
  if (site) { await view([site.x + 2.2, 1.4, -site.y + 2.6], [site.x, 0.3, -site.y]); await wait(1500); await shot('site'); }
  const c = spots[0];
  await at(18.5); await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('dusk');
  await at(22); await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('night');
  await at(12); await season('winter'); await view([0, 22, 20], [0, 0, 0]); await wait(1500); await shot('winter');
  if (c) { await view([c.x + 2.4, 1.5, -c.y + 2.8], [c.x, 0.5, -c.y]); await wait(1500); await shot('winter-street'); }
  console.log(world, errors.length ? 'ERRORS ' + errors.slice(0, 5).join(' | ') : 'no console errors');
  await f.close();
}
process.exit(0);

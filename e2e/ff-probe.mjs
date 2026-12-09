import { launch } from './fixtures.mjs';
const seed = Number(process.argv[2] ?? 11), OUT = process.env.OUT ?? '/tmp/ff-p/';
import { mkdirSync } from 'node:fs'; mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5182, dsf: 1, frozen: true, query: '?world=frostfjord&worlds=all' });
const { page, wait, view } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate((s) => window.porchlight.generate(s), seed); await wait(2500);
const c = await page.evaluate(() => { const { grid, occ } = window.porchlight, P = grid.positions; let cx = 0, cz = 0, n = 0; for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0) { cx += P[v*2]; cz += -P[v*2+1]; n++; } return [cx/n, cz/n]; });
const snow = await page.evaluate(async () => { const m = await import('/src/render/season.ts'); let r = 0; for (let i = 0; i < 30; i++) r = m.updateSeason('winter', 20); return r; });
console.log('snow', snow);
const pick = process.env.PICK ? JSON.parse(process.env.PICK) : null;
if (pick) { await view([c[0] + Math.sin(0.8) * 9, 8, c[1] + Math.cos(0.8) * 9], [c[0], 0, c[1]]); await wait(1000);
  const g = await page.evaluate(([px, py]) => { const { grid, occ, view } = window.porchlight, P = grid.positions, cam = view.camera; cam.updateMatrixWorld(); let best = null, bd = 1e9; for (let v = 0; v < grid.vertexCount; v++) { const fl = occ.floors(v); if (fl < 1) continue; const p = new cam.position.constructor(P[v * 2], occ.groundY(v) + fl * 0.9, -P[v * 2 + 1]).project(cam); const sx = (p.x + 1) / 2 * 1400, sy = (1 - p.y) / 2 * 880, d = Math.hypot(sx - px, sy - py); if (d < bd) { bd = d; best = [P[v * 2], -P[v * 2 + 1], fl, v, d]; } } return best; }, pick);
  console.log('house', g); c[0] = g[0]; c[1] = g[1]; }
const shots = JSON.parse(process.env.CAMS ?? '[[9,8,0.8,0,0]]');
for (const [i, [d, h, az, r, fw]] of shots.entries()) { const tx = c[0] + 0.697 * r - 0.717 * fw, tz = c[1] - 0.717 * r - 0.697 * fw; await view([tx + Math.sin(az) * d, h, tz + Math.cos(az) * d], [tx, 1.5, tz]); await wait(1500); await page.evaluate(() => window.porchlight.town.flush()); await wait(700); await page.screenshot({ path: `${OUT}s${seed}-${i}.png` }); }
await f.close(); process.exit(0);

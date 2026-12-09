// Frostfjord close-ups on a hand-built scene: a 3-storey hall with lean-to annexes, a 2-storey house, a longhouse row, a stilt boathouse; winter/day. Usage: CHROME_PATH=... OUT=dir node e2e/ff-close.mjs [port]
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const port = Number(process.argv[2] ?? 5182), OUT = process.env.OUT ?? '/tmp/ff-close/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=frostfjord&worlds=all' });
const { page, errors, wait, view, at } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.sky.picks.season = 'winter'; });
await wait(1500);
await page.evaluate(async () => { const m = await import('/src/render/season.ts'); for (let i = 0; i < 6; i++) m.updateSeason('winter', 20); });
const S = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = grid.positions;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const nb = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; nb[a].add(b); nb[b].add(a); }
  const near = (x, y) => { let best = -1, d = 1e9; for (let v = 0; v < grid.vertexCount; v++) { if (grid.boundary[v] || grid.terrain[v] !== 0) continue; const e = Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y); if (e < d) { d = e; best = v; } } return best; };
  const pos = (v) => ({ v, x: P[v * 2], z: -P[v * 2 + 1], y: occ.groundY(v) });
  const out = {};
  const hall = near(-3, 0); for (let i = 0; i < 3; i++) occ.addHouse(hall, false);
  const ns = [...nb[hall]]; ns.forEach((n, i) => { for (let k = 0; k < (i === 0 ? 1 : i === 1 ? 2 : 0); k++) occ.addHouse(n, false); });
  out.hall = pos(hall);
  const two = near(8, 0); occ.addHouse(two); occ.addHouse(two); const tn = [...nb[two]][0]; occ.addHouse(tn);
  out.two = pos(two);
  town.rebuildAll();
  return out;
});
await wait(1500);
await page.evaluate(() => window.porchlight.town.flush());
const cam = async (p, d, h, az, lh, name) => { await view([p.x + Math.sin(az) * d, p.y + h, p.z + Math.cos(az) * d], [p.x, p.y + lh, p.z]); await wait(1200); await page.evaluate(() => window.porchlight.town.flush()); await wait(700); await page.screenshot({ path: `${OUT}${name}.png` }); console.log('shot', name); };
await at(12);
for (const [i, az] of [0.4, 1.9, 3.4, 5.0].entries()) await cam(S.hall, 6, 3.5, az, 0.8, `hall-${i}`);
if (process.env.JOIN) for (const [i, az] of [1.5, 1.9, 2.3].entries()) await cam(S.hall, 3.2, 1.6, az, 0.6, `join-${i}`);
for (const [i, az] of [0.4, 2.4].entries()) await cam(S.two, 4, 2.2, az, 0.5, `two-${i}`);
console.log('errors', errors);
await f.close();

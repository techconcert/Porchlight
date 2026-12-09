// Frostfjord stilt boathouses: a lone stilt house and a pair in the shallows, close and mid, winter day. Usage: CHROME_PATH=... OUT=dir node e2e/ff-boat.mjs [port]
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const port = Number(process.argv[2] ?? 5182), OUT = process.env.OUT ?? '/tmp/ff-boat/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=frostfjord&worlds=all' });
const { page, errors, wait, view, at } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.sky.picks.season = 'winter'; });
await wait(1500);
await page.evaluate(async () => { const m = await import('/src/render/season.ts'); for (let i = 0; i < 6; i++) m.updateSeason('winter', 20); });
const S = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, V = grid.vertexCount, P = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
  const adj = Array.from({ length: V }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  const inner = (v) => !grid.boundary[v] && adj[v].every((n) => !grid.boundary[n]);
  const wet = (v) => occ.shallow(v) && inner(v) && grid.bed[v] < -0.45;
  const c = [], used = new Set();
  for (let v = 0; v < V && c.length < 2; v++) if (wet(v) && adj[v].every((n) => !used.has(n)) && !c.some((u) => Math.hypot(P(u)[0] - P(v)[0], P(u)[1] - P(v)[1]) < 5)) { c.push(v); used.add(v); adj[v].forEach((n) => used.add(n)); }
  c.forEach((v, i) => { occ.addHouse(v); occ.addHouse(v); if (i === 1) occ.addHouse(v); });
  town.rebuildAll();
  return c.map((v) => ({ x: P(v)[0], z: -P(v)[1], y: 0 }));
});
console.log(JSON.stringify(S));
await wait(1500);
await page.evaluate(() => window.porchlight.town.flush());
const cam = async (p, d, h, az, lh, name) => { await view([p.x + Math.sin(az) * d, p.y + h, p.z + Math.cos(az) * d], [p.x, p.y + lh, p.z]); await wait(1200); await page.evaluate(() => window.porchlight.town.flush()); await wait(700); await page.screenshot({ path: `${OUT}${name}.png` }); console.log('shot', name); };
await at(12);
for (const [k, p] of S.entries()) {
  for (const [i, az] of [0.4, 1.9, 3.4, 5.0].entries()) await cam(p, 3.6, 1.4, az, 0.6, `boat${k}-close-${i}`);
  for (const [i, az] of [0.8, 3.9].entries()) await cam(p, 8, 4, az, 0.4, `boat${k}-mid-${i}`);
}
console.log('errors', errors);
await f.close();

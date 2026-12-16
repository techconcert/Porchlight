// Red Dust looks (R13): generated town, then overview, street, habitat, door, lab (shop), greenhouse, astronaut and night close-ups into /mnt/project-files/r13/reddust/ (PFX env names the pass).
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/mnt/project-files/r13/reddust/';
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5183);
mkdirSync(OUT, { recursive: true });
const PFX = process.env.PFX ?? 'a';
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=reddust&worlds=all' });
const { page, errors, wait, view, at } = f;
const shot = async (name) => { const path = `${OUT}${PFX}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size); };
const aim = (cam, tgt) => page.evaluate(([c, t]) => { const { view } = window.porchlight; view.follow.on = true; view.follow.surface = () => t[1]; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.camera.position.set(...c); view.controls.target.set(...t); view.controls.update(); }, [cam, tgt]);
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
await at(12);
await view([0, 60, 52], [0, 0, 0]); await wait(1500); await shot('overview');
await view([0, 22, 24], [0, 0, 0]); await wait(1500); await shot('mid');
await view([6, 3, 8], [0, 0, 0]); await wait(1200); await shot('street');
const info = await page.evaluate(() => {
  const { grid, occ } = window.porchlight; const hs = [];
  for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v) < 1 || grid.boundary[v]) continue; const x = grid.positions[v * 2], y = grid.positions[v * 2 + 1]; hs.push({ x, y, g: occ.groundY(v), f: occ.floors(v), shop: !!occ.isShopCell(v, 0), d: Math.hypot(x, y) }); }
  hs.sort((a, b) => a.d - b.d); return hs;
});
const h = info[0], sh = info.find((q) => q.shop) ?? info[3];
console.log('houses', info.length, 'shops', info.filter((q) => q.shop).length);
await view([h.x + 5.5, h.g + 3.6, -h.y + 6.0], [h.x, h.g + 0.8, -h.y]); await wait(1200); await shot('habitat');
await view([h.x + 2.6, h.g + 1.6, -h.y + 3.0], [h.x, h.g + 0.5, -h.y]); await wait(1200); await shot('habitat-close');
await view([sh.x + 2.4, sh.g + 0.9, -sh.y + 2.7], [sh.x, sh.g + 0.3, -sh.y]); await wait(1200); await shot('lab');
const dr = await page.evaluate(() => { const g = window.porchlight.data.walks; for (const [, d] of g.doors) { const n = g.adj[d]?.[0]; const nn = typeof n === 'number' ? n : n?.to ?? n?.[0]; if (nn !== undefined) return { x: g.x[d], y: g.y[d], sx: g.x[nn], sy: g.y[nn] }; } return null; });
if (dr) { const l = Math.hypot(dr.sx - dr.x, dr.sy - dr.y) || 1, ex = (dr.sx - dr.x) / l, ey = (dr.sy - dr.y) / l; await aim([dr.x + ex * 0.7, 0.4, -(dr.y + ey * 0.7)], [dr.x, 0.25, -dr.y]); await wait(1200); await shot('door'); }
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 8; clock.speed = 30; });
let a = null;
for (let i = 0; i < 40 && !a; i++) { await wait(500); a = await page.evaluate(() => { const q = window.porchlight.peds.actors().find((x) => x.act !== 'chat' && !/walk/.test(x.act)); return q ? { x: q.x, y: q.y, z: q.z, act: q.act } : null; }); }
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
if (a) { a = await page.evaluate((act) => { const q = window.porchlight.peds.actors().find((x) => x.act === act); return q ? { x: q.x, y: q.y, z: q.z, act: q.act, keys: Object.keys(q).join(','), yaw: q.yaw ?? q.heading ?? 0 } : null; }, a.act) ?? a; console.log('actor', a.act, a.keys, a.yaw); for (const [k, yw] of [[0, 0.8], [1, 2.4], [2, 4.0], [3, 5.4]]) { await aim([a.x + Math.sin(yw) * 1.1, 0.4 + a.z, -a.y + Math.cos(yw) * 1.1], [a.x, 0.13 + a.z, -a.y]); await wait(800); await shot('astronaut' + k); } }
// hero: a walking astronaut seen front-on (heading from two samples of its position)
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 9; clock.speed = 30; });
await wait(1500);
const hs = await page.evaluate(async () => { const P = window.porchlight, pick = () => P.peds.actors().filter((x) => /walk/.test(x.act)); const A = pick()[3] ?? pick()[0]; if (!A) return null; const p1 = { x: A.x, y: A.y }; await new Promise((r) => setTimeout(r, 350)); const B = P.peds.actors().reduce((m, q) => (Math.hypot(q.x - p1.x, q.y - p1.y) < Math.hypot(m.x - p1.x, m.y - p1.y) ? q : m)); P.clock.speed = 0; return { x: B.x, y: B.y, z: B.z, dx: B.x - p1.x, dy: B.y - p1.y }; });
if (hs) { const l = Math.hypot(hs.dx, hs.dy) || 1, fx = hs.dx / l, fy = hs.dy / l; await aim([hs.x + fx * 0.75, 0.3 + hs.z, -(hs.y + fy * 0.75)], [hs.x, 0.17 + hs.z, -hs.y]); await wait(900); await shot('hero'); await aim([hs.x + fx * 0.75 - fy * 0.5, 0.3 + hs.z, -(hs.y + fy * 0.75 + fx * 0.5)], [hs.x, 0.17 + hs.z, -hs.y]); await wait(900); await shot('hero-side'); }
await at(12);
const gh = await page.evaluate(() => { const t = window.porchlight.props.items.trees.find((q) => q.kind !== 1 && q.size > 0) ?? window.porchlight.props.items.trees.find((q) => q.kind !== 1); return t ? { x: t.x, y: t.y, z: t.z ?? 0, k: t.kind } : null; });
if (gh) { await view([gh.x + 0.9, gh.z + 0.7, -gh.y + 1.0], [gh.x, gh.z + 0.25, -gh.y]); await wait(1000); await shot('greenhouse'); await at(22); await view([gh.x + 0.9, gh.z + 0.7, -gh.y + 1.0], [gh.x, gh.z + 0.25, -gh.y]); await wait(1000); await shot('greenhouse-night'); await at(12); }
await at(22); await view([h.x + 5.5, h.g + 3.6, -h.y + 6.0], [h.x, h.g + 0.8, -h.y]); await wait(1500); await shot('night');
await view([0, 22, 24], [0, 0, 0]); await wait(1500); await shot('night-mid');
console.log('errors', errors.slice(0, 5));
await f.close();

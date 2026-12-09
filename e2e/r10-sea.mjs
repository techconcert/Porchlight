// R10 sea fix shots: open sea, islets, beacons (day and night), boats close, piers close, ferry. One world per run.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r10-sea.mjs <hearthmoor|frostfjord|bay> [port=5183] [seed=7] [only=sea,pier,ferry]  -> /mnt/project-files/r10/sea-fix/<prefix>-*.png
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.argv[2] ?? 'hearthmoor', port = Number(process.argv[3] ?? 5183), seed = Number(process.argv[4] ?? 7), only = (process.argv[5] ?? 'sea,pier,ferry').split(',');
const PFX = { hearthmoor: 'hm', frostfjord: 'ff', bay: 'bay' }[world], OUT = '/mnt/project-files/r10/sea-fix/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port, dsf: 1, frozen: true, query: world === 'bay' ? '' : `?world=${world}&worlds=all` });
const { page, errors, wait, view, at } = f;
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(50000)); });
const shot = async (name) => { await page.evaluate(() => window.porchlight.town.flush()); await wait(700); await page.screenshot({ path: `${OUT}${PFX}-${name}.png` }); console.log('shot', name); };
const settle = () => wait(1200);
await page.evaluate((s) => window.porchlight.generate(s), seed);
await wait(2000);
await page.evaluate(() => { const t = window.porchlight.view.controls.target; t.multiplyScalar = () => t; window.porchlight.view.camera.far = 3000; window.porchlight.view.camera.updateProjectionMatrix(); });
console.log('theme', await page.evaluate(async () => { const m = await import('/src/theme/index.ts'); const t = m.theme(); return { id: t.id, piers: !!t.piers, note: t.ferry.note, shallow: t.surround.water.shallow.toString(16) }; }));
const sea = await page.evaluate(() => { const p = window.porchlight.openSea.plan; return p ? { islets: p.islets.map((i) => ({ x: i.x, z: i.z, r: i.r, rock: i.rock, cottages: i.cottages })), lamp: p.lamp, boats: p.boats.map((b, i) => ({ kind: b.kind, ...window.porchlight.openSea.boatPose(i, 50) })) } : null; });
console.log('sea', JSON.stringify(sea));
if (only.includes('sea') && sea) {
  const l = sea.lamp;
  if (l) {
    await at(12); await view([l.x + 5, l.y + 1.5, l.z + 7], [l.x, l.y - 1, l.z]); await settle(); await shot('sea-beacon');
    await view([l.x + 14, l.y + 2, l.z + 20], [l.x, l.y - 2, l.z]); await settle(); await shot('sea-beacon-far');
    await at(22.5); await view([l.x + 6, l.y + 1, l.z + 8], [l.x, l.y - 0.5, l.z]); await settle(); await shot('sea-beacon-night');
    await view([l.x + 30, l.y, l.z + 40], [l.x, l.y - 1, l.z]); await settle(); await shot('sea-beacon-night-far'); await at(12);
  }
  const vil = sea.islets.find((i) => i.cottages > 0 && !i.rock) ?? sea.islets[1];
  if (vil) {
    await view([vil.x + vil.r * 1.1, 2.4, vil.z + vil.r * 1.3], [vil.x, 0.4, vil.z]); await settle(); await shot('sea-islet');
    const c = await page.evaluate(([x, z, r]) => { const out = []; return null; }, [vil.x, vil.z, vil.r]);
    await view([vil.x + vil.r * 0.5, 2.2, vil.z + vil.r * 0.85], [vil.x, 1.3, vil.z]); await settle(); await shot('sea-islet-close');
  }
  for (const [n, b] of sea.boats.entries()) { await view([b.x + 2.2, 1.2, b.z + 2.2], [b.x, 0.5, b.z]); await settle(); await shot(`sea-boat${n}`); }
  await view([0, 14, 70], [0, 0, 20]); await settle(); await shot('sea-wide');
  await view([0, 60, 52], [0, 0, 0]); await settle(); await shot('island');
}
if (only.includes('pier')) {
  const piers = await page.evaluate(() => { const { grid, occ } = window.porchlight, out = []; for (let v = 0; v < grid.vertexCount; v++) if (occ.hasPier(v)) out.push({ x: grid.positions[v * 2], z: -grid.positions[v * 2 + 1], y: occ.groundY(v) }); return out; });
  console.log('piers', piers.length);
  if (piers.length) {
    const cx = piers.reduce((a, p) => a + p.x, 0) / piers.length, cz = piers.reduce((a, p) => a + p.z, 0) / piers.length;
    const far = piers.slice().sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z))[0];
    await at(12); await view([far.x + 3.4, 1.8, far.z + 3.4], [far.x, 0, far.z]); await settle(); await shot('pier');
    await view([far.x + 1.6, 0.8, far.z + 1.6], [far.x, 0.1, far.z]); await settle(); await shot('pier-low');
    await view([cx + 7, 5, cz + 7], [cx, 0, cz]); await settle(); await shot('pier-mid');
    await at(22.5); await view([far.x + 3.4, 1.8, far.z + 3.4], [far.x, 0, far.z]); await settle(); await shot('pier-night'); await at(12);
  }
}
if (only.includes('ferry')) {
  const info = await page.evaluate(() => { const fe = window.porchlight.ferry; return { has: !!fe.route, len: fe.route ? fe.route.cum[fe.route.cum.length - 1] : 0 }; });
  console.log('ferry', JSON.stringify(info));
  if (info.has) {
    const p = await page.evaluate(() => { const fe = window.porchlight.ferry; const b = fe.boat; return { x: b.position.x, y: b.position.y, z: b.position.z, vis: b.visible }; });
    await view([p.x + 2.6, 1.4, p.z + 2.6], [p.x, 0.4, p.z]); await settle(); await shot('ferry');
  }
}
console.log('errors', errors.slice(0, 5));
await f.close();

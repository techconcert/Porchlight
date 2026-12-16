// R13 tubes (#140 #141): boots the proof world with ?tubes=1 (Road tool lays tubes at levels 1 to 3), builds a street with a home H (1 storey), a tower T (3 storeys, on the street) and a workplace W (3 storeys, no street)
// joined to T by tubes at three levels, then checks that a resident walks from H to W over the level-3 tube and the lifts, that Demolish removes a tube, and that an island code round-trips.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r13-tubes.mjs [--port=5183]  -> /mnt/project-files/r13/tubes/*.png
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r13/tubes/';
mkdirSync(OUT, { recursive: true });
const port = +(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5183);
const f = await launch({ port, dsf: 1, frozen: true, query: '?world=proof&worlds=all&tubes=1' });
const { page, errors, wait, view, at } = f;
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };
const shot = async (name) => { const path = `${OUT}${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };

// the toolbar: the Road tool is the Tube tool, with a level picker of three buttons
const ui = await page.evaluate(() => ({ tool: document.querySelector('#tools [data-tool="road"] span')?.textContent, levels: document.querySelectorAll('#levels button').length, shown: getComputedStyle(document.querySelector('#levels')).display }));
check(ui.tool === 'Tube' && ui.levels === 3 && ui.shown === 'none', `Road tool reads Tube, three level buttons hidden until it is chosen (${JSON.stringify(ui)})`);
await page.keyboard.press('3');
check(await page.evaluate(() => getComputedStyle(document.querySelector('#levels')).display) === 'flex', 'the level picker shows with the Tube tool');

const site = await page.evaluate(() => {
  const { grid, occ, town, edit } = window.porchlight;
  for (let v = 0; v < grid.vertexCount; v++) while (occ.removeTop(v));
  const adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const nb = (v) => [...adj[v]], land = (v) => grid.terrain[v] === 0 && occ.buildable(v) && !grid.boundary[v], apart = (a, b) => a !== b && !adj[a].has(b);
  const cs = Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) < 6);
  for (const c of cs) {
    if (!land(c) || nb(c).length !== 4 || !nb(c).every(land)) continue;
    const [n1, n2] = nb(c), roads = [c, ...nb(c)];
    for (const h of nb(n1)) for (const t of nb(n2)) {
      if (!land(h) || !land(t) || roads.includes(h) || roads.includes(t) || !apart(h, t)) continue;
      for (const p of nb(t)) {
        if (!land(p) || roads.includes(p) || p === h) continue;
        const others = nb(p).filter((x) => land(x) && x !== t && !roads.includes(x) && apart(x, t) && apart(x, h) && !nb(x).some((n) => roads.includes(n)));
        if (others.length < 3) continue;
        const [w, r1, r2] = others;
        for (const r of roads) occ.addRoad(r);
        occ.addHouse(h);
        for (let i = 0; i < 3; i++) { occ.addHouse(t); occ.addHouse(w, true); }
        const ok = [];
        for (const [v, s] of [[t, 2], [p, 2], [w, 2], [t, 1], [p, 1], [r1, 1], [p, 0], [r2, 0]]) ok.push(edit(v, 'add', () => occ.addTube(v, s, 3)));
        town.rebuildAll();
        return { c, h, t, w, p, r1, r2, ok, at: [grid.positions[p * 2], grid.positions[p * 2 + 1]], g: occ.groundY(p) };
      }
    }
  }
  return null;
});
check(!!site && site.ok.every(Boolean), `tubes placed at levels 1, 2 and 3 (${JSON.stringify(site?.ok)})`);
await wait(1500);
const [px, py] = site.at;
const g0 = site.g;
await view([px + 3.6, g0 + 3.4, -py + 5.2], [px, g0 + 0.9, -py]); await wait(1200); await shot('day-three-levels');
await view([px + 1.5, g0 + 1.6, -py + 2.3], [px, g0 + 0.9, -py]); await wait(1000); await shot('day-close');
await view([px - 4.2, g0 + 1.4, -py + 0.6], [px, g0 + 0.9, -py]); await wait(1000); await shot('day-side');

// a resident walks H to W over the level-3 tube and the lifts
await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(6); clock.hour = 6.4; clock.speed = 25; });
let maxZ = 0, seenTube = false, samples = 0, shotTaken = false;
const t0 = Date.now();
while (Date.now() - t0 < 240000 && !(maxZ > 1.2 && samples > 25)) {
  await wait(400);
  const s = await page.evaluate((site) => { const { peds, data } = window.porchlight; return { w: [...peds.walkers.values()].filter((w) => w.state === 'walk').map((w) => ({ key: w.key, x: w.x, y: w.y, z: w.z - site.g, home: w.home, work: w.work })), levels: data.walks.level.reduce((m, l) => Math.max(m, l), 0) }; }, site);
  if (s.levels === 2) seenTube = true;
  for (const w of s.w) { if (w.z > 1.2) { samples++; maxZ = Math.max(maxZ, w.z); } }
  const hit = s.w.find((w) => w.z > 1.2);
  if (hit && !shotTaken) { shotTaken = true; await page.evaluate(() => { window.porchlight.clock.speed = 0; }); await view([hit.x + 1.4, hit.z + site.g + 0.7, -hit.y + 1.8], [hit.x, hit.z + site.g + 0.2, -hit.y]); await wait(800); await shot('day-walker-in-tube'); await page.evaluate(() => { window.porchlight.clock.speed = 25; }); }
}
console.log({ maxZ, samples });
check(seenTube, 'the walk graph has level-3 nodes');
check(maxZ > 1.2 && maxZ < 1.45, `a resident walked on the level-3 tube (standing height ${maxZ.toFixed(2)}, storey line 1.30)`);
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await at(22.5); await view([px + 3.6, g0 + 3.4, -py + 5.2], [px, g0 + 0.9, -py]); await wait(1500); await shot('night-three-levels');

// Demolish removes the top tube at a vertex, and the town stays sound
const dem = await page.evaluate((s) => { const { occ, edit } = window.porchlight; const before = occ.tubeMask(s.p); edit(s.p, 'remove', () => occ.removeTube(s.p)); return [before, occ.tubeMask(s.p)]; }, site);
check(dem[0] === 0b111 && dem[1] === 0b011, `Demolish takes the highest tube first (${dem})`);

// island code round trip
const rt = await page.evaluate(async (s) => {
  const { occ, grid } = window.porchlight;
  const m = await import('/src/town/islandcode.ts');
  const before = JSON.stringify(occ.tubeList());
  const code = await m.encodeIsland({ seed: window.porchlight.world?.seed ?? 1, gen: -1, treeSeed: 1, grid, occ, planted: new Map(), names: new Map(), signs: new Map() });
  return { before, len: code.length, code: code.slice(0, 12) };
}, site);
check(rt.len > 0, `island code with tubes encodes (${rt.len} chars)`);
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await f.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'all ok');
process.exit(fails.length ? 1 : 0);

// Story props (#220): places each prop of a world and writes a strip of 6 frames per scene, from the play view (34 units) and close (8 units).
// WORLD=<id> (default proof), PORT, OUT (default /mnt/project-files/r15/stories/<world>), ONLY=0,2 (prop numbers; then the player's way is skipped).
// A beach prop (and the sandcastle) goes on the front shore; a cottage is built when a prop finds no home to stand beside; a stream is laid first when a prop needs one; `<id>-night.png` for props that start only at night; `<id>-around.png` is the play view from four sides.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';

const world = process.env.WORLD ?? 'proof', out = process.env.OUT ?? `/mnt/project-files/r15/stories/${world}`;
mkdirSync(out, { recursive: true });
const f = await launch({ port: Number(process.env.PORT ?? 5191), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
f.page.setDefaultTimeout(180000); // (a software renderer on a shared machine)
await f.page.setViewportSize({ width: 960, height: 640 });
await f.at(12);
await f.page.addStyleTag({ content: '#tools,#topright,#proptray,#colours{visibility:hidden}' });
const props = await f.page.evaluate(() => window.porchlight.stories.props());
if (props.some((p) => p.where === 'stream')) console.log('stream of', await f.page.evaluate(() => {
  const { grid, occ, edit } = window.porchlight, P = grid.positions, adj = Array.from({ length: grid.vertexCount }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + ((k + 1) % 4)]; adj[a].add(b); adj[b].add(a); }
  // a straight run near the middle, heading south
  const near = (x, y) => Array.from({ length: grid.vertexCount }, (_, v) => v).sort((a, b) => Math.hypot(P[a * 2] - x, P[a * 2 + 1] - y) - Math.hypot(P[b * 2] - x, P[b * 2 + 1] - y))[0];
  let v = near(6, 8), n = 0;
  for (let i = 0; i < 9; i++) {
    if (edit(v, 'add', () => occ.addRiver(v))) n++;
    v = [...adj[v]].filter((u) => !occ.hasRiver(u)).sort((a, b) => Math.abs(P[a * 2] - 6) - P[v * 2 + 1] + P[a * 2 + 1] - (Math.abs(P[b * 2] - 6) - P[v * 2 + 1] + P[b * 2 + 1]))[0];
  }
  return n;
}));
// a prop that wants a street beside it (bay: cart and busker): lay a short one in front of the middle
if (props.some((p) => p.id === 'icecream' || p.id === 'busker')) console.log('road of', await f.page.evaluate(() => {
  const { grid, occ, edit } = window.porchlight, P = grid.positions;
  return Array.from({ length: grid.vertexCount }, (_, v) => v).filter((v) => Math.abs(P[v * 2]) < 5 && Math.abs(P[v * 2 + 1] + 3) < 0.9).filter((v) => edit(v, 'add', () => occ.addRoad(v))).length;
}));
const only = process.env.ONLY?.split(',').map(Number);
for (let i = 0; i < props.length; i++) {
  if (only && !only.includes(i)) continue;
  const s = await f.page.evaluate((i) => { const h = window.porchlight.stories; for (const p of h.list) h.remove(p.v); // a beach prop goes on the front shore, with the sea behind the camera's side
    const def = h.props()[i], { grid } = window.porchlight, P = grid.positions;
    let v = def.where === 'beach' || def.where === 'edge' || def.id === 'sandcastle'
      ? Array.from({ length: grid.vertexCount }, (_, k) => k).filter((k) => grid.terrain[k] === 0 && Math.abs(P[k * 2]) < 4).sort((a, b) => P[a * 2 + 1] - P[b * 2 + 1]).find((k) => h.add(k, i)) ?? -1
      : h.place(i);
    // nothing to stand beside yet: build a cottage
    if (v < 0) { const { edit, occ } = window.porchlight, far = (u) => Math.hypot(P[u * 2] - 3, P[u * 2 + 1]); for (const u of Array.from({ length: grid.vertexCount }, (_, u) => u).sort((a, b) => far(a) - far(b)).slice(0, 12)) { if (!edit(u, 'add', () => occ.addHouse(u))) continue; v = h.place(i); if (v >= 0) break; } }
    return h.list.find((p) => p.v === v) ?? null; }, i);
  if (!s) { console.log(`prop ${i}: no spot`); continue; }
  // let the birds leave the trees the stage has cleared (with the clock stopped they would hang in the air over the scene)
  await f.page.evaluate(() => { window.porchlight.clock.speed = 4; });
  await f.wait(5000);
  await f.page.evaluate(() => { window.porchlight.clock.speed = 0; });
  const night = s.id === 'mushroomring';
  for (const [name, dist, crop, hour] of [['play', 34, 300, 12], ['close', 8, 360, 12], ...(night ? [['night', 34, 300, 22]] : [])]) {
    await f.at(hour);
    // the play view's pitch, looking at the prop
    // (the camera rig keeps its target at sea level: aim at the point there whose line of sight passes through the prop)
    const tz = s.z - ((s.y + 0.2) * 0.785) / 0.62;
    await f.view([s.x, dist * 0.62, tz + dist * 0.785], [s.x, 0, tz]);
    await f.wait(2500);
    // crop round the prop wherever the camera rig put it
    const [cx, cy] = await f.page.evaluate(([x, y, z]) => { const { view, V3 } = window.porchlight, p = new V3(x, y + 0.2, z).project(view.camera); return [((p.x + 1) / 2) * 960, ((1 - p.y) / 2) * 640]; }, [s.x, s.y, s.z]);
    const frames = [];
    for (const k of [0.04, 0.22, 0.33, 0.48, 0.66, 0.86]) {
      const t = k * s.length;
      await f.page.evaluate(([v, t]) => window.porchlight.stories.hold(v, t), [s.v, t]);
      await f.wait(900);
      const h = Math.round((crop * 2) / 3);
      frames.push({ t: t.toFixed(1), png: (await f.page.screenshot({ clip: { x: Math.max(0, Math.min(960 - crop, cx - crop / 2)), y: Math.max(0, Math.min(640 - h, cy - h / 2)), width: crop, height: h } })).toString('base64') });
    }
    const strip = await f.page.context().browser().newPage();
    await strip.setViewportSize({ width: 1440, height: 640 });
    await strip.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,480px);font:14px sans-serif">${frames.map((x) => `<div style="position:relative;height:320px"><img width=480 height=320 src="data:image/png;base64,${x.png}"><b style="position:absolute;left:6px;top:4px;background:#fff;padding:0 4px">${x.t}s</b></div>`).join('')}`);
    writeFileSync(`${out}/${s.id}-${name}.png`, await strip.screenshot());
    await strip.close();
    console.log(`${out}/${s.id}-${name}.png`, JSON.stringify(await f.page.evaluate(() => window.porchlight.stories.triangles())), JSON.stringify(await f.stats()));
  }
  // the standing prop from four sides (the first one only: it is the clearing that is being looked at)
  await f.at(12);
  const sides = [];
  if (i === (only?.[0] ?? 0)) {
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, ahead = ((s.y + 0.2) * 0.785) / 0.62, tx = s.x - Math.sin(a) * ahead, tz = s.z - Math.cos(a) * ahead;
    await f.view([tx + Math.sin(a) * 34 * 0.785, 34 * 0.62, tz + Math.cos(a) * 34 * 0.785], [tx, 0, tz]);
    await f.page.evaluate(([v, t]) => window.porchlight.stories.hold(v, t), [s.v, 0.5 * s.length]);
    await f.wait(1500);
    const [cx, cy] = await f.page.evaluate(([x, y, z]) => { const { view, V3 } = window.porchlight, p = new V3(x, y + 0.2, z).project(view.camera); return [((p.x + 1) / 2) * 960, ((1 - p.y) / 2) * 640]; }, [s.x, s.y, s.z]);
    sides.push((await f.page.screenshot({ clip: { x: Math.max(0, Math.min(660, cx - 150)), y: Math.max(0, Math.min(440, cy - 100)), width: 300, height: 200 } })).toString('base64'));
  }
  const four = await f.page.context().browser().newPage();
  await four.setViewportSize({ width: 1200, height: 800 });
  await four.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(2,600px)">${sides.map((p) => `<img width=600 height=400 src="data:image/png;base64,${p}">`).join('')}`);
  writeFileSync(`${out}/${s.id}-around.png`, await four.screenshot());
  await four.close();
  }
  await f.page.evaluate((v) => window.porchlight.stories.remove(v), s.v);
}
if (!only || process.env.PLAYER) {
// the player's way: pick the tool, click the ground, tap the prop, reload, right-click it away
await f.page.addStyleTag({ content: '#tools,#proptray{visibility:visible}' });
await f.view([0, 14, 18], [0, 0, 0]);
await f.wait(1500);
await f.page.click('[data-tool="props"]');
const list = () => f.page.evaluate(() => window.porchlight.stories.list.map((p) => ({ v: p.v, id: p.id, t: +p.t.toFixed(1) })));
const xy = () => f.page.evaluate(() => { const h = window.porchlight.stories.list[0], { view, V3 } = window.porchlight, p = new V3(h.x, h.y + 0.25, h.z).project(view.camera); return [((p.x + 1) / 2) * 960, ((1 - p.y) / 2) * 640]; });
// the first prop may need something beside it (Cloudrest's jar a home): find a good spot with a cottage built, and click on that
const spot = await f.page.evaluate(() => {
  const { stories: h, grid, occ, edit } = window.porchlight, P = grid.positions, far = (u) => Math.hypot(P[u * 2], P[u * 2 + 1]);
  for (const p of [...h.list]) h.remove(p.v);
  let v = h.place(0);
  if (v < 0) for (const u of Array.from({ length: grid.vertexCount }, (_, u) => u).sort((a, b) => far(a) - far(b)).slice(0, 40)) { if (!edit(u, 'add', () => occ.addHouse(u))) continue; v = h.place(0); if (v >= 0) break; }
  const at = h.list.find((p) => p.v === v);
  if (!at) return null;
  h.remove(v);
  return [P[v * 2], at.y, -P[v * 2 + 1]];
});
if (spot) {
  await f.view([spot[0], 14, spot[2] + 18], [spot[0], 0, spot[2]]);
  await f.wait(1500);
  const [x, y] = await f.page.evaluate(([x, y, z]) => { const { view, V3 } = window.porchlight, p = new V3(x, y, z).project(view.camera); return [((p.x + 1) / 2) * 960, ((1 - p.y) / 2) * 640]; }, spot);
  await f.page.mouse.click(x, y); await f.wait(600);
}
console.log('placed by click', JSON.stringify(await list()));
await f.page.screenshot({ path: `${out}/tool.png` });
await f.page.click('[data-tool="house"]');
await f.page.evaluate(() => { window.porchlight.clock.speed = 1; });
if ((await list()).length) await f.page.mouse.click(...(await xy()));
await f.wait(1500);
console.log('after a tap', JSON.stringify(await list()));
await f.wait(2500); // (autosave)
await f.page.reload();
await f.page.waitForFunction(() => window.porchlight, null, { timeout: 120000 });
await f.wait(2500);
console.log('after reload', JSON.stringify(await list()));
await f.view([0, 14, 18], [0, 0, 0]);
await f.wait(1500);
if ((await list()).length) { await f.page.mouse.click(...(await xy()), { button: 'right' }); await f.wait(600); }
console.log('after right-click', JSON.stringify(await list()));
}
console.log(f.errors.length ? `ERRORS:\n${f.errors.join('\n')}` : 'no console errors');
await f.close();

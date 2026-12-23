// Story props (#220): places each prop of a world and writes a strip of 6 frames per scene, from the play view (34 units) and close (8 units).
// WORLD=<id> (default proof), PORT, OUT (default /mnt/project-files/r15/stories/<world>).
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';

const world = process.env.WORLD ?? 'proof', out = process.env.OUT ?? `/mnt/project-files/r15/stories/${world}`;
mkdirSync(out, { recursive: true });
const f = await launch({ port: Number(process.env.PORT ?? 5191), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
await f.page.setViewportSize({ width: 960, height: 640 });
await f.at(12);
await f.page.addStyleTag({ content: '#tools,#topright,#proptray,#colours{visibility:hidden}' });
const count = await f.page.evaluate(() => window.porchlight.stories.props().length);
for (let i = 0; i < count; i++) {
  const s = await f.page.evaluate((i) => { const h = window.porchlight.stories; for (const p of h.list) h.remove(p.v); const v = h.place(i); return h.list.find((p) => p.v === v) ?? null; }, i);
  if (!s) { console.log(`prop ${i}: no spot`); continue; }
  for (const [name, dist, crop] of [['play', 34, 300], ['close', 8, 360]]) {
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
  await f.page.evaluate((v) => window.porchlight.stories.remove(v), s.v);
}
// the player's way: pick the tool, click the ground, tap the prop, reload, right-click it away
await f.page.addStyleTag({ content: '#tools,#proptray{visibility:visible}' });
await f.view([0, 14, 18], [0, 0, 0]);
await f.wait(1500);
await f.page.click('[data-tool="props"]');
const list = () => f.page.evaluate(() => window.porchlight.stories.list.map((p) => ({ v: p.v, id: p.id, t: +p.t.toFixed(1) })));
const xy = () => f.page.evaluate(() => { const h = window.porchlight.stories.list[0], { view, V3 } = window.porchlight, p = new V3(h.x, h.y + 0.25, h.z).project(view.camera); return [((p.x + 1) / 2) * 960, ((1 - p.y) / 2) * 640]; });
for (const [x, y] of [[480, 340], [430, 300], [560, 380]]) { await f.page.mouse.click(x, y); await f.wait(600); if ((await list()).length) break; }
console.log('placed by click', JSON.stringify(await list()));
await f.page.screenshot({ path: `${out}/tool.png` });
await f.page.click('[data-tool="house"]');
await f.page.evaluate(() => { window.porchlight.clock.speed = 1; });
await f.page.mouse.click(...(await xy()));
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
console.log(f.errors.length ? `ERRORS:\n${f.errors.join('\n')}` : 'no console errors');
await f.close();

// Story props (#220): places each prop of a world and writes a strip of 6 frames per scene, from the play view (34 units) and close (8 units).
// WORLD=<id> (default proof), PORT, OUT (default /mnt/project-files/r15/stories/<world>).
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';

const world = process.env.WORLD ?? 'proof', out = process.env.OUT ?? `/mnt/project-files/r15/stories/${world}`;
mkdirSync(out, { recursive: true });
const f = await launch({ port: Number(process.env.PORT ?? 5191), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
await f.page.setViewportSize({ width: 960, height: 640 });
await f.at(12);
await f.page.addStyleTag({ content: '#tools,#topright,#proptray{visibility:hidden}' });
const count = await f.page.evaluate(() => window.porchlight.stories.props().length);
for (let i = 0; i < count; i++) {
  const s = await f.page.evaluate((i) => { const h = window.porchlight.stories; for (const p of h.list) h.remove(p.v); const v = h.place(i); return h.list.find((p) => p.v === v) ?? null; }, i);
  if (!s) { console.log(`prop ${i}: no spot`); continue; }
  for (const [name, dist, crop] of [['play', 34, 300], ['close', 8, 640]]) {
    // the play view's pitch, looking at the prop
    await f.view([s.x, s.y + dist * 0.62, s.z + dist * 0.785], [s.x, s.y + 0.2, s.z]);
    await f.wait(2500);
    const frames = [];
    for (const k of [0.04, 0.22, 0.33, 0.48, 0.66, 0.86]) {
      const t = k * s.length;
      await f.page.evaluate(([v, t]) => window.porchlight.stories.hold(v, t), [s.v, t]);
      await f.wait(900);
      const h = Math.round((crop * 2) / 3);
      frames.push({ t: t.toFixed(1), png: (await f.page.screenshot({ clip: { x: 480 - crop / 2, y: 320 - h / 2, width: crop, height: h } })).toString('base64') });
    }
    const strip = await f.page.context().newPage();
    await strip.setViewportSize({ width: 1440, height: 640 });
    await strip.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,480px);font:14px sans-serif">${frames.map((x) => `<div style="position:relative;height:320px"><img width=480 height=320 src="data:image/png;base64,${x.png}"><b style="position:absolute;left:6px;top:4px;background:#fff;padding:0 4px">${x.t}s</b></div>`).join('')}`);
    writeFileSync(`${out}/${s.id}-${name}.png`, await strip.screenshot());
    await strip.close();
    console.log(`${out}/${s.id}-${name}.png`, JSON.stringify(await f.page.evaluate(() => window.porchlight.stories.triangles())), JSON.stringify(await f.stats()));
  }
  await f.page.evaluate((v) => window.porchlight.stories.remove(v), s.v);
}
console.log(f.errors.length ? `ERRORS:\n${f.errors.join('\n')}` : 'no console errors');
await f.close();

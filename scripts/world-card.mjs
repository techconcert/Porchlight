// R13: picker card art for a world, captured from the running game (like scripts/bay-card.mjs, but any world): a generated island, interface hidden, cover-cropped to 16:9, saved as webp at 1x (480x270)
// and 2x (960x540) under public/art/worlds/. Run: CHROME_PATH=/path/to/chromium node scripts/world-card.mjs <world id> [seed] [outDir]
// (env CAM '{"pos":[x,y,z],"target":[x,y,z]}', HOUR, PORT (default 5183) and PREVIEW (a png path for the full-size shot) override)
import fs from 'node:fs';
import { launch } from '../e2e/fixtures.mjs';

const id = process.argv[2], seed = Number(process.argv[3] ?? 4242), out = process.argv[4] ?? 'public/art/worlds';
if (!id) throw new Error('usage: world-card.mjs <world id> [seed] [outDir]');
const cam = process.env.CAM ? JSON.parse(process.env.CAM) : { pos: [-16, 5, 16], target: [0, 1.5, 0] };
fs.mkdirSync(out, { recursive: true });
const f = await launch({ port: Number(process.env.PORT ?? 5183), dsf: 2, frozen: true, query: `?world=${id}&worlds=all` });
const { page, wait } = f;
await page.setViewportSize({ width: 1280, height: 720 });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; });
await page.evaluate((s) => { const p = window.porchlight; p.resetMap(5); p.generate(s); }, seed);
await wait(3000);
await page.evaluate((h) => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = Number(h); }, process.env.HOUR ?? 16.3);
await f.view(cam.pos, cam.target);
await page.evaluate(() => { for (const e of document.body.children) if (!(e instanceof HTMLCanvasElement) && e.tagName !== 'SCRIPT') e.style.display = 'none'; });
await wait(2000);
const png = await page.screenshot();
if (process.env.PREVIEW) fs.writeFileSync(process.env.PREVIEW, png);
const r = await page.evaluate(async (data) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
  const side = (w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.82); };
  return { w: img.width, h: img.height, w2x: side(960), w1x: side(480) };
}, png.toString('base64'));
console.log('photo', r.w, r.h, 'errors', f.errors);
for (const [k, suffix] of [['w1x', ''], ['w2x', '@2x']]) { const buf = Buffer.from(r[k].split(',')[1], 'base64'); fs.writeFileSync(`${out}/${id}${suffix}.webp`, buf); console.log(id + suffix, (buf.length / 1024).toFixed(1), 'kB'); }
await f.close();

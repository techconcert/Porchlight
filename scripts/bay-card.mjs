// R9-WP-06 (#126): the Porchlight Bay card art, captured from the game's photo mode: a generated island at golden hour, the Golden grade, cropped to 16:9 and saved as webp at 1x (480x270) and
// 2x (960x540) under public/art/worlds/. Run: CHROME_PATH=/path/to/chromium node scripts/bay-card.mjs [seed] [outDir]   (vite dev server on port 5441)
import fs from 'node:fs';
import { launch } from '../e2e/fixtures.mjs';

const seed = Number(process.argv[2] ?? 4242), out = process.argv[3] ?? 'public/art/worlds';
const cam = process.env.CAM ? JSON.parse(process.env.CAM) : { pos: [-12, 8, 20], target: [0, 1.5, 0] };
fs.mkdirSync(out, { recursive: true });
const f = await launch({ port: 5441, dsf: 1, frozen: true });
const { page, wait } = f;
await page.setViewportSize({ width: 1280, height: 720 });
await page.evaluate((s) => { const p = window.porchlight; p.resetMap(5); p.generate(s); }, seed);
await wait(2500);
await page.evaluate(() => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = 17.4; });
await page.keyboard.press('p'); await wait(500);
await page.click('#photobar .row:first-child button:nth-child(2)'); // Golden
await f.view(cam.pos, cam.target);
await wait(2500);
const r = await page.evaluate(async () => {
  const b = await window.porchlight.photo.capture(), bmp = await createImageBitmap(b);
  const side = (w) => { // cover-crop to 16:9 from the centre
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    const sh = Math.min(bmp.height, bmp.width * 9 / 16), sw = sh * 16 / 9;
    g.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.8);
  };
  return { w: bmp.width, h: bmp.height, w2x: side(960), w1x: side(480) };
});
console.log('photo', r.w, r.h, 'errors', f.errors);
for (const [k, suffix] of [['w1x', ''], ['w2x', '@2x']]) { const buf = Buffer.from(r[k].split(',')[1], 'base64'); fs.writeFileSync(`${out}/bay${suffix}.webp`, buf); console.log('bay' + suffix, (buf.length / 1024).toFixed(1), 'kB'); }
await f.close();

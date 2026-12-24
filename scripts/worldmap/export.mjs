// The picker's two pictures from the painted PNGs, as WebP under 700 kB: `node scripts/worldmap/export.mjs [dir]`, where dir holds landscape.png and portrait.png.
// Writes public/art/map.webp and map-portrait.webp. New positions go in src/ui/worldmap.ts. CHROME_PATH as in e2e/.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? '/mnt/project-files/r15/map/autumn';
const out = new URL('../../public/art/', import.meta.url).pathname, LIMIT = 700_000;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const page = await browser.newPage();
for (const [png, webp] of [['landscape.png', 'map.webp'], ['portrait.png', 'map-portrait.webp']]) {
  const src = `data:image/png;base64,${readFileSync(join(dir, png)).toString('base64')}`;
  const r = await page.evaluate(async ([src, limit]) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    c.getContext('2d').drawImage(img, 0, 0);
    for (let q = 92; ; q -= 2) {
      const data = c.toDataURL('image/webp', q / 100).split(',')[1];
      if ((data.length * 3) / 4 < limit || q <= 30) return { data, q, w: img.width, h: img.height };
    }
  }, [src, LIMIT]);
  const bytes = Buffer.from(r.data, 'base64');
  writeFileSync(join(out, webp), bytes);
  console.log(`${webp} ${r.w}x${r.h} quality ${r.q}, ${Math.round(bytes.length / 1000)} kB`);
}
await browser.close();

// Porchlight at dusk. usage: node render.mjs out.png [x y w h zoom]
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const dir = dirname(fileURLToPath(import.meta.url));
const [out = 'map.png', cx, cy, cw, ch, zoom = '2'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.error('PAGEERR', e.message, e.stack));
page.on('console', (m) => console.log(m.text()));
await page.setContent('<body style="margin:0"><canvas id="c" width="1920" height="1080" style="display:block"></canvas></body>');
for (const f of readdirSync(dir).filter((f) => /^\d_.*\.js$/.test(f)).sort())
  await page.addScriptTag({ content: readFileSync(join(dir, f), 'utf8') });
if (cx !== undefined) {
  const url = await page.evaluate(([x, y, w, h, z]) => {
    const s = document.getElementById('c'), d = document.createElement('canvas');
    d.width = w * z; d.height = h * z;
    const g = d.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(s, x, y, w, h, 0, 0, w * z, h * z);
    return d.toDataURL();
  }, [cx, cy, cw, ch, zoom].map(Number));
  const { writeFileSync } = await import('fs');
  writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
} else await page.screenshot({ path: out });
await browser.close();

// Porchlight at dusk. usage: node render.mjs out.png (CROPS env for 2x crops)
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const dir = dirname(fileURLToPath(import.meta.url));
const [out = 'map.png'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.error('PAGEERR', e.message, e.stack));
page.on('console', (m) => console.log(m.text()));
await page.setContent('<body style="margin:0"><canvas id="c" width="1920" height="1080" style="display:block"></canvas></body>');
for (const f of readdirSync(dir).filter((f) => /^\d_.*\.js$/.test(f)).sort())
  await page.addScriptTag({ content: readFileSync(join(dir, f), 'utf8') });
await page.screenshot({ path: out });
// extra crops: CROPS="name,x,y,w,h;..." written next to /tmp/07_name.png at 2x
for (const c of (process.env.CROPS || '').split(';').filter(Boolean)) {
  const [name, x, y, w, h] = c.split(',');
  const url = await page.evaluate(([x, y, w, h]) => { const s = document.getElementById('c'), d = document.createElement('canvas'); d.width = w * 2; d.height = h * 2; const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, x, y, w, h, 0, 0, w * 2, h * 2); return d.toDataURL(); }, [x, y, w, h].map(Number));
  writeFileSync(`/tmp/07_${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();

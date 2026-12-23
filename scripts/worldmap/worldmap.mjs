// R15 #219: renders the world map (scripts/worldmap/) to a picture. Run `node scripts/worldmap/capture.mjs` first (buildings from the running game), then
// CHROME_PATH=/path/to/chromium node scripts/worldmap.mjs out.png   (env PORT, default 5192; SS supersampling, default 2)
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const out = process.argv[2] ?? '/tmp/wm/map.png', port = Number(process.env.PORT ?? 5192);
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1344, height: 756 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.route('**/wm/*.bin', (r) => r.fulfill({ body: fs.readFileSync(`/tmp/wm/${r.request().url().split('/').pop()}`) }));
await page.goto(`http://localhost:${port}/scripts/worldmap/index.html?ss=${process.env.SS ?? 2}`);
await page.waitForTimeout(4000);
if (errors.some((e) => e.includes('Outdated Optimize Dep'))) { errors.length = 0; await page.reload(); } // (vite's first run after a new dependency import)
try { await page.waitForFunction(() => document.title === 'done', null, { timeout: 150000 }); } catch { console.log('not done', errors); process.exit(1); }
const data = await page.evaluate(() => {
  const src = document.querySelector('canvas'), c = document.createElement('canvas');
  c.width = 1344; c.height = 756;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, 1344, 756);
  return c.toDataURL('image/png').split(',')[1];
});
fs.writeFileSync(out, Buffer.from(data, 'base64'));
console.log(out, 'errors', errors.slice(0, 5));
await browser.close();
await server.close();

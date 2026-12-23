// Ink-and-watercolour storybook map. Usage: node render.mjs out.png
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
const require = createRequire('/home/user/wt-map/package.json');
const { chromium } = require('playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || path.join(here, 'map.png');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--disable-gpu', '--disable-accelerated-2d-canvas'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => { console.error(e.stack || e.message); process.exitCode = 1; });
page.on('console', (m) => console.log(m.text()));
await page.setContent('<body style="margin:0"><canvas id="c" width="1920" height="1080"></canvas></body>');
for (const f of ['brush.js', 'things.js', 'creatures.js', 'keep.js', 'worlds.js']) await page.addScriptTag({ path: path.join(here, f) });
const url = await page.evaluate(() => { window.renderMap(); return document.getElementById('c').toDataURL('image/png'); });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();

// Mid-century gouache world map. Usage: node render.mjs out.png
import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const out = process.argv[2] || 'map.png';
const src = ['brush.js', 'objects.js', 'houses.js', 'land.js', 'reef.js', 'sky.js', 'wood.js', 'layout.js'].map(f => readFileSync(path.join(here, f), 'utf8')).join('\n');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', e => { console.error('PAGE', e.stack || e.message); process.exitCode = 1; });
await page.setContent('<canvas id="c" width="1920" height="1080"></canvas>');
await page.addScriptTag({ content: src + '\nwindow.__png = document.getElementById("c").toDataURL("image/png");' });
const url = await page.evaluate(() => window.__png);
if (url) writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();

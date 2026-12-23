// Design 04: The Explorer's Atlas. node render.mjs out.png
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || '/mnt/project-files/r15/map/options/04.png';
const src = ['lib.js', 'base.js', 'north.js', 'middle.js', 'south.js', 'deco.js']
  .map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.setContent('<canvas id="c" width="1920" height="1080"></canvas>');
await page.addScriptTag({ content: src });
const url = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
for (const [name, data] of Object.entries(await page.evaluate(() => window.layers))) writeFileSync(join(here, name), Buffer.from(data.split(',')[1], 'base64'));
await browser.close();

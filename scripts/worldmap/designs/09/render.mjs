// Stitched World: a quilted and embroidered world map. Usage: node render.mjs out.png
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const out = process.argv[2] || 'map.png';
const src = ['engine.js', 'objects.js', 'worlds.js'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('console', m => console.log(m.text()));
await page.setContent('<canvas id="c"></canvas>');
const url = await page.evaluate(src + '\n;paint();');
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();

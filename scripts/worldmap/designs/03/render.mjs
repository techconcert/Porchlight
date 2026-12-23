// Layered paper cut world map. node render.mjs out.png
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire('/home/user/wt-map/package.json');
const { chromium } = require('playwright-core');
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const out = process.argv[2] ?? '/mnt/project-files/r15/map/options/03.png';
const src = ['paper.js', 'things.js', 'scene.js', 'lands.js'].map((f) => readFileSync(here(f), 'utf8')).join('\n');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
page.on('console', (m) => console.log(m.text()));
await page.setContent('<canvas id="c"></canvas>');
const url = await page.evaluate(src + '\n;paint()');
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();

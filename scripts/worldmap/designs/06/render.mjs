// Design 06, "The Archipelago": node render.mjs out.png
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const src = ['lib.js', 'worlds.js', 'art2.js', 'forest.js', 'scene.js'].map((f) => readFileSync(new URL(f, here), 'utf8')).join('\n');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.stack || e); process.exitCode = 1; });
await page.setContent('<canvas id="c" width="1920" height="1080"></canvas>');
await page.addScriptTag({ content: src });
const url = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
writeFileSync(process.argv[2] || 'map.png', Buffer.from(url.split(',')[1], 'base64'));
await browser.close();

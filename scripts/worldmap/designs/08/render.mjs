// node render.mjs out.png [x y w h scale]  (optional crop, redrawn as vectors)
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const here = new URL('.', import.meta.url);
const out = process.argv[2] ?? 'map.png';
const crop = process.argv.slice(3).map(Number);
const view = crop.length === 5 ? crop : [0, 0, 1920, 1080, 1];
const src = ['lib.js', 'north.js', 'middle.js', 'south.js', 'reef.js', 'main.js'].map(f => readFileSync(new URL(f, here), 'utf8')).join('\n');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
await p.setContent('<canvas id="c"></canvas>');
await p.addScriptTag({ content: src });
if (errs.length) { console.error(errs.join('\n')); await b.close(); process.exit(1); }
const url = await p.evaluate(v => paint(...v), view);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();

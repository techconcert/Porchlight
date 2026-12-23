// Design 02: the game's own models as small cut-out sprites on a painted 2D land.
// Usage: node render.mjs out.png   (needs /tmp/wm/<world>.bin from ../../capture.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from '../../../../node_modules/rolldown/dist/index.mjs';
import { chromium } from '../../../../node_modules/playwright-core/index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(process.argv[2] ?? 'map.png');
const bundle = await rolldown({ input: path.join(here, 'main.ts'), logLevel: 'silent' });
const code = (await bundle.generate({ format: 'iife' })).output[0].code;
await bundle.close();
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.exposeFunction('readBin', (id) => fs.readFileSync(`/tmp/wm/${id}.bin`).toString('base64'));
await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
await page.addScriptTag({ content: code });
try {
  await page.waitForFunction(() => window.__png || window.__err, null, { timeout: 280000 });
  const err = await page.evaluate(() => window.__err);
  if (err) throw new Error(err);
  fs.writeFileSync(out, Buffer.from((await page.evaluate(() => window.__png)).split(',')[1], 'base64'));
  console.log('wrote', out);
} finally {
  if (errors.length) console.log(errors.slice(0, 8));
  await browser.close();
}

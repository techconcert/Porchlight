// The autumn map for a phone held upright (1080x2160): the drawings of ../02 on a land composed again.
// Usage: node render.mjs out.png 
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from '../../../../node_modules/rolldown/dist/index.mjs';
import { chromium } from '../../../../node_modules/playwright-core/index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(process.argv[2] ?? 'map.png');
// ../02/worlds.ts keeps its drawing helpers private: export the ones used here at bundle time, without editing the file.
const want = ['redDust', 'paddies', 'fern', 'jetty', 'put', 'flush', 'lanternString'];
// In the portrait sea the cove of ../02/kelp.ts has no far shore of its own: it opens into the sea behind it.
const expose = { name: 'expose', transform(code, id) { if (/02[\\/]kelp\.ts$/.test(id)) return code.replace(/open\(-7\);[^\n]*/, '').replace(/open\(-2\);[^\n]*/, '').replace("addColorStop(0, '#96d2c2'); top.addColorStop(0.45, '#5cb0b0')", "addColorStop(0.08, 'rgba(92,176,176,0)'); top.addColorStop(0.62, 'rgba(92,176,176,0.95)')"); return /02[\\/]worlds\.ts$/.test(id) ? `${code}\nexport { ${want.filter((n) => new RegExp(`(function|const) ${n}\\b`).test(code)).join(', ')} };` : null; } };
const bundle = await rolldown({ input: path.join(here, 'main.ts'), logLevel: 'silent', plugins: [expose] });
const code = (await bundle.generate({ format: 'iife' })).output[0].code;
await bundle.close();
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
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

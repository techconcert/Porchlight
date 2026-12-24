// Paints the picker's world map: `node scripts/worldmap/render.mjs <folder>` writes landscape.png and portrait.png there. CHROME_PATH as in e2e/.
// Then `node scripts/worldmap/export.mjs <folder>` puts them in the game. See docs/specs/world_map_creation_spec.md section 5.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { rolldown } from 'rolldown';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/worldmap/render.mjs <folder>');
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const name of ['landscape', 'portrait']) {
    const bundle = await rolldown({ input: new URL(`./${name}/main.ts`, import.meta.url).pathname, logLevel: 'silent' });
    const code = (await bundle.generate({ format: 'iife' })).output[0].code;
    await bundle.close();
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: code });
    await page.waitForFunction(() => window.__png || window.__err, null, { timeout: 280000 });
    const [png, err] = await page.evaluate(() => [window.__png, window.__err]);
    if (errors.length) console.log(errors.slice(0, 8));
    if (err) throw new Error(err);
    writeFileSync(join(dir, `${name}.png`), Buffer.from(png.split(',')[1], 'base64'));
    console.log('wrote', join(dir, `${name}.png`));
    await page.close();
  }
} finally {
  await browser.close();
}

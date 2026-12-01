// #32: toolbar icons, order, colour picker visibility. Run: node e2e/v2-toolbar.mjs -> docs/screenshots/v2-toolbar-{desktop,phone}.png
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5196 });
const { page, wait } = f;
console.log('order', (await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.dataset.tool))).join(','));
const vis = () => page.evaluate(() => getComputedStyle(document.querySelector('#colours')).display !== 'none');
for (const [key, tool] of [['1', 'house'], ['2', 'shop'], ['3', 'road'], ['4', 'river'], ['5', 'tree'], ['6', 'paint'], ['x', 'demolish']]) {
  await page.keyboard.press(key);
  console.log(key, await page.evaluate(() => window.porchlight.toolbar.tool), 'expected', tool, 'colours', await vis());
}
await page.keyboard.press('Backspace'); console.log('Backspace', await page.evaluate(() => window.porchlight.toolbar.tool));
await page.keyboard.press('1'); await wait(500);
await page.screenshot({ path: 'docs/screenshots/v2-toolbar-desktop.png' });
await page.setViewportSize({ width: 375, height: 812 }); await wait(500);
await page.screenshot({ path: 'docs/screenshots/v2-toolbar-phone.png' });
console.log('overflow', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'tools', await page.evaluate(() => { const r = document.querySelector('#tools').getBoundingClientRect(); return [r.left, r.right]; }));
console.log('errors', f.errors);
await f.close(); process.exit(0);

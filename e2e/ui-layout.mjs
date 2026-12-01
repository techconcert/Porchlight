// #18: toolbar order and top-right clock, desktop and phone. Run: node e2e/ui-layout.mjs -> docs/screenshots/ui-{desktop,phone,phone-armed}.png
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5196 });
const { page, wait } = f;
const order = await page.evaluate(() => [...document.querySelectorAll('#tools button')].map((b) => b.dataset.tool));
console.log('order', order.join(','));
const box = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }, sel);
await wait(800);
await page.screenshot({ path: 'docs/screenshots/ui-desktop.png' });
console.log('desktop clock', await box('#clock'), 'reset', await box('#reset'));
await page.setViewportSize({ width: 375, height: 812 }); await wait(500);
await page.screenshot({ path: 'docs/screenshots/ui-phone.png' });
await page.click('#reset'); await wait(300);
await page.screenshot({ path: 'docs/screenshots/ui-phone-armed.png' });
console.log('phone clock', await box('#clock'), 'reset', await box('#reset'), 'tools', await box('#tools'));
console.log('overflow', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
console.log('errors', f.errors);
await f.close(); process.exit(0);

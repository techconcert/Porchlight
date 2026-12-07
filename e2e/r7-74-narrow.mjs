// R7 #74 on a phone width: the swatch bar and its tag button sit above the wrapped toolbar and take a tap.
import { launch } from './fixtures.mjs';

const f = await launch({ port: 5322, dsf: 1, frozen: true });
const { page } = f;
await page.setViewportSize({ width: 390, height: 780 });
await f.at(11);
await f.wait(4000);
await page.click('#tools button[data-tool="paint"]');
await page.click('#tagbtn', { timeout: 5000 });
await f.wait(1500);
await page.screenshot({ path: 'docs/qa/r7-74-narrow.png' });
console.log(await page.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { gap: r('#tools').top - r('#colours').bottom, tagOn: document.querySelector('#tagbtn').getAttribute('aria-pressed') }; }), f.errors);
await f.close();

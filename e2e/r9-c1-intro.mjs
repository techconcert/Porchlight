// R9 phase C1: splash, picker, detail sheet, Continue round trip, Worlds menu entry, keyboard. Port 5442. Run: CHROME_PATH=/path/to/chromium node e2e/r9-c1-intro.mjs [outDir]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const out = process.argv[2] ?? '/mnt/project-files/r9/', port = 5442;
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const open = async (w, h, dsf, query = '?intro=1', ctxOpts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: w < 500, ...ctxOpts });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${port}/${query}`);
  return { ctx, page };
};
const shot = (page, name) => page.screenshot({ path: `${out}r9-wp-${name}.png` });
const log = (...a) => console.log(...a);

// splash (desktop and phones), mid-warm-up and final
for (const [w, h, tag] of [[1400, 880, 'desktop'], [360, 780, 'p360'], [390, 844, 'p390']]) {
  const { ctx, page } = await open(w, h, w < 500 ? 2 : 1);
  await page.waitForSelector('#splash');
  await page.waitForTimeout(450); await shot(page, `splash-${tag}-warming`);
  await page.waitForTimeout(1000); await shot(page, `splash-${tag}`);
  const box = await page.locator('#splash .stage').boundingBox();
  log('splash', tag, 'stage', JSON.stringify(box), 'scrollW', await page.evaluate(() => document.documentElement.scrollWidth));
  await ctx.close();
}
// splash timing and skip
{
  const { ctx, page } = await open(1400, 880, 1);
  await page.waitForSelector('#splash'); const t0 = Date.now();
  await page.waitForSelector('#splash', { state: 'detached' }); log('splash auto ms', Date.now() - t0);
  await ctx.close();
}
{
  const { ctx, page } = await open(1400, 880, 1);
  await page.waitForSelector('#splash'); await page.waitForTimeout(150); const t0 = Date.now();
  await page.keyboard.press('Space'); await page.waitForSelector('#splash', { state: 'detached' }); log('splash key-skip ms', Date.now() - t0, 'picker shown', await page.locator('#worlds').count());
  await ctx.close();
}
{
  const { ctx, page } = await open(1400, 880, 1, '?intro=1', { reducedMotion: 'reduce' });
  await page.waitForSelector('#splash'); await page.waitForTimeout(100);
  log('reduced motion animations', await page.evaluate(() => document.getAnimations().filter((a) => a.animationName?.startsWith('sp-')).length));
  await shot(page, 'splash-reduced');
  await ctx.close();
}
// picker, first-time
for (const [w, h, tag] of [[1920, 1080, '1920'], [1280, 720, '1280'], [1400, 880, 'fit']]) { // all nine cards visible without scrolling at 1400x880 (and 1920x1080)
  const { ctx, page } = await open(w, h, 2);
  await page.waitForSelector('#splash'); await page.waitForTimeout(200); await page.keyboard.press('Space'); await page.waitForTimeout(800);
  const m = await page.evaluate(() => { const main = document.querySelector('#worlds main'), cs = [...document.querySelectorAll('#worlds .card')].map((c) => c.getBoundingClientRect()); return { scroll: main.scrollHeight - main.clientHeight, last: Math.round(cs[8].bottom), footer: Math.round(document.querySelector('#worlds footer').getBoundingClientRect().top) }; });
  log('picker', tag, JSON.stringify(m));
  if (tag !== 'fit') await shot(page, `picker-${tag}`);
  await ctx.close();
}
{
  const { ctx, page } = await open(1400, 880, 2);
  await page.waitForSelector('#splash'); await page.waitForTimeout(200); await page.keyboard.press('Space'); await page.waitForTimeout(800);
  log('cards', await page.locator('#worlds .card').count(), 'go label', await page.locator('#worlds .go').textContent(), 'ribbons', await page.locator('.ribbon').allTextContents());
  await shot(page, 'picker-desktop-first');
  // keyboard: arrows + enter on a coming soon world opens detail
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300);
  log('selected after right,down', await page.evaluate(() => document.activeElement.querySelector('.name').textContent), 'go', await page.locator('#worlds .go').textContent());
  await shot(page, 'picker-desktop-keyboard');
  await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  log('detail open', await page.locator('#wdetail').count(), 'history length', await page.evaluate(() => history.length), 'play buttons in sheet', await page.locator('#wdetail .go').allTextContents());
  await shot(page, 'detail-desktop');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  log('after Escape', await page.locator('#wdetail').count(), 'focus back on', await page.evaluate(() => document.activeElement.querySelector('.name')?.textContent));
  await page.locator('#worlds .card').nth(2).click(); await page.waitForTimeout(300);
  await page.goBack(); await page.waitForTimeout(300);
  log('after back gesture', await page.locator('#wdetail').count(), 'url', page.url());
  await page.locator('#worlds .card').nth(3).click(); await page.waitForTimeout(300);
  await page.mouse.click(10, 10); await page.waitForTimeout(300);
  log('after tap outside', await page.locator('#wdetail').count());
  await page.locator('#worlds .card').nth(4).click(); await page.waitForTimeout(300);
  await page.click('#wclose'); await page.waitForTimeout(300);
  log('after Close', await page.locator('#wdetail').count());
  // scroll to bottom
  await page.evaluate(() => { document.querySelector('#worlds main').scrollTop = 1e5; }); await page.waitForTimeout(300);
  await shot(page, 'picker-desktop-scrolled');
  const small = await page.evaluate(() => [...document.querySelectorAll('#worlds button')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && (r.height < 44 || r.width < 26); }).length);
  log('buttons under 44px tall', small);
  await ctx.close();
}
// phones
for (const [w, h, tag] of [[360, 780, 'p360'], [390, 844, 'p390']]) {
  const { ctx, page } = await open(w, h, 2);
  await page.waitForSelector('#splash'); await page.waitForTimeout(300); await page.screenshot({ path: '/tmp/dbg.png' }); await page.tap('#splash'); await page.waitForTimeout(900);
  log(tag, 'scrollW', await page.evaluate(() => document.documentElement.scrollWidth), 'dots', await page.locator('#worlds .dots i').count(), 'go', JSON.stringify(await page.locator('#worlds .go').boundingBox()));
  await shot(page, `picker-${tag}`);
  await page.evaluate(() => { document.querySelector('#worlds ul').scrollTo({ left: 5 * 330, behavior: 'instant' }); }); await page.waitForTimeout(500);
  log(tag, 'after swipe: name', await page.evaluate(() => document.querySelector('.card[aria-current=true] .name').textContent), 'go', await page.locator('#worlds .go').textContent());
  await shot(page, `picker-${tag}-swiped`);
  await page.locator('#worlds .go').tap(); await page.waitForTimeout(400);
  await shot(page, `detail-${tag}`);
  await ctx.close();
}
log('console errors', errors);
await browser.close(); await server.close();

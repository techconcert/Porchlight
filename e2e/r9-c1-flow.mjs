// R9 phase C1: flow checks. Cold load, Play, Worlds menu entry, Continue round trip, direct links, music preview, detail from an island code. Port 5444.
// Run: CHROME_PATH=/path/to/chromium node e2e/r9-c1-flow.mjs [outDir]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const out = process.argv[2] ?? '/mnt/project-files/r9/', port = 5444;
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const log = (...a) => console.log(...a);
const ctx = await browser.newContext({ viewport: { width: 1400, height: 880 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => {
  window.__plays = [];
  const play = HTMLMediaElement.prototype.play, pause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.play = function () { window.__plays.push(['play', this.currentSrc || this.src, +this.volume.toFixed(3)]); return play.call(this); };
  HTMLMediaElement.prototype.pause = function () { window.__plays.push(['pause']); return pause.call(this); };
});
const page = await ctx.newPage();
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
const url = (q = '') => `http://localhost:${port}/${q}`;
const skipSplash = async () => { await page.waitForSelector('#splash'); await page.waitForTimeout(150); await page.keyboard.press('Space'); await page.waitForSelector('#splash', { state: 'detached' }); };
const sum = () => page.evaluate(() => { const { grid, occ } = window.porchlight; let f = 0, r = 0; for (let v = 0; v < grid.vertexCount; v++) { f += occ.floors(v); if (occ.isRoad?.(v)) r++; } return f; });

// 1. first-time player: splash, picker (Play), play the Bay
await page.goto(url('?intro=1'));
await skipSplash(); await page.waitForTimeout(400);
log('first time button', await page.locator('#worlds .go').textContent());
await page.locator('#worlds .go').click();
await page.waitForFunction(() => window.porchlight, null, { timeout: 120000 });
await page.waitForFunction(() => !document.getElementById('worlds'), null, { timeout: 10000 });
log('game up; url', page.url(), 'saved world', await page.evaluate(() => localStorage.getItem('porchlight.world')), 'title', await page.title());
await page.evaluate(() => { const p = window.porchlight; p.resetMap(5); p.generate(777); let n = 0; for (let v = 0; v < p.grid.vertexCount && n < 6; v++) if (p.occ.floors(v) === 0 && p.occ.canAdd(v, 'house') && v % 7 === 0 && p.edit(v, 'add', () => p.occ.addHouse(v, n % 2 === 0))) n++; });
await page.waitForTimeout(3500);
const floors1 = await sum(), save1 = await page.evaluate(() => localStorage.getItem('porchlight.bay.town'));
log('floors', floors1, 'save length', save1?.length);

// 2. Worlds menu entry
await page.click('#morebtn'); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}r9-wp-menu-worlds.png` });
await page.click('#menu-worlds');
await page.waitForSelector('#worlds', { timeout: 20000 }); await page.waitForTimeout(700);
log('after Worlds: url', page.url(), 'splash', await page.locator('#splash').count(), 'go', await page.locator('#worlds .go').textContent(), 'highlight', await page.locator('.card[aria-current=true] .name').textContent());
log('save unchanged by Worlds', (await page.evaluate(() => localStorage.getItem('porchlight.bay.town'))) === save1);
await page.screenshot({ path: `${out}r9-wp-picker-continue.png` });

// 3. music preview (the picker is up; track plays for Bay only, respects the Music toggle)
await page.evaluate(() => { window.__plays.length = 0; });
await page.locator('.card').nth(1).focus(); await page.waitForTimeout(700);
log('Red Dust selected: plays', JSON.stringify(await page.evaluate(() => window.__plays)));
await page.locator('.card').nth(0).focus(); await page.waitForTimeout(900);
log('Bay selected: plays', JSON.stringify(await page.evaluate(() => window.__plays)));
await page.locator('.card').nth(2).focus(); await page.waitForTimeout(700);
log('moved on: log', JSON.stringify(await page.evaluate(() => window.__plays)));
await page.evaluate(() => { localStorage.setItem('porchlight.music', 'off'); window.__plays.length = 0; });
await page.locator('.card').nth(0).focus(); await page.waitForTimeout(900);
log('Music off, Bay selected: plays', JSON.stringify(await page.evaluate(() => window.__plays)));
await page.evaluate(() => localStorage.removeItem('porchlight.music'));

// 4. Continue restores the town exactly
await page.locator('#worlds .go').click();
await page.waitForFunction(() => window.porchlight && !document.getElementById('worlds'), null, { timeout: 120000 });
await page.waitForTimeout(3000);
const floors2 = await sum(), save2 = await page.evaluate(() => localStorage.getItem('porchlight.bay.town'));
log('Continue: floors', floors2, 'same', floors1 === floors2, 'save same', save1 === save2, 'url', page.url());

// 5. direct links skip the picker; unknown or coming soon world lands on the picker; reload of a clean URL shows the splash again
await page.goto(url('?world=bay')); await page.waitForFunction(() => window.porchlight);
log('?world=bay: picker', await page.locator('#worlds').count(), 'splash', await page.locator('#splash').count());
await page.goto(url()); await page.waitForFunction(() => window.porchlight);
log('webdriver "/" skips: picker', await page.locator('#worlds').count());
await page.goto(url('?world=kelp')); await page.waitForSelector('#worlds'); await page.waitForTimeout(500);
log('?world=kelp: picker', await page.locator('#worlds').count(), 'splash', await page.locator('#splash').count(), 'go', await page.locator('#worlds .go').textContent());
await page.goto(url('?intro=1')); await page.waitForSelector('#splash');
log('?intro=1 again: splash', await page.locator('#splash').count());

// 6. detail from an island code of a world that cannot be entered
await page.goto(url('?world=bay')); await page.waitForFunction(() => window.porchlight);
await page.evaluate(async () => { const m = await import('/src/theme/boot.ts'); m.worldDetail.show('frostfjord'); });
await page.waitForSelector('#wdetail'); await page.waitForTimeout(300);
log('code detail in game: title', await page.locator('#wdetail .name').textContent());
await page.screenshot({ path: `${out}r9-wp-detail-from-code.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
log('closed by Escape', await page.locator('#wdetail').count());
log('console errors', errors);
await browser.close(); await server.close();

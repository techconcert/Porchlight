// The save manager (#241): save, rename, load here and across worlds, delete, a damaged entry, full storage, and the sheet at desktop and phone sizes. `node e2e/saves.mjs [outDir]`; PORT, CHROME_PATH.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const port = Number(process.env.PORT ?? 5207), out = process.argv[2] ?? '/tmp/saves';
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const base = `http://localhost:${port}/`;
let failed = 0;
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };
const errors = [];

async function open(size, more = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, ...more });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.setDefaultTimeout(120000);
  return { context, page };
}
const ready = async (page) => { await page.waitForFunction(() => window.porchlight && !document.querySelector('#splash, #worlds')); await page.waitForTimeout(2500);
  // Software GL takes half a second a frame here: draw only for saving and for the pictures, so the timed confirms are not eaten by the loop.
  await page.evaluate(() => { const r = window.porchlight.view.renderer, render = r.render.bind(r); window.drawing = false; r.render = (sc, c) => (window.drawing ? render(sc, c) : void (sc.updateMatrixWorld(), c.updateMatrixWorld())); });
};
const drawing = (page, on) => page.evaluate((on) => { window.drawing = on; }, on);
const shoot = async (page, name) => { await drawing(page, true); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${name}.png` }); await drawing(page, false); };
const go = async (page, world) => { await page.goto(`${base}?world=${world}&quality=low`); await ready(page); };
const sheet = async (page) => { await page.click('#morebtn'); await page.click('#menu-towns'); await page.waitForSelector('#sheet .towns'); };
const shut = async (page) => { await page.click('#sheet header button'); await page.waitForTimeout(300); }; // (the sheet's history entry goes a moment later)
const code = (page) => page.evaluate(() => window.porchlight.share.code());
const saves = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('porchlight.save.')).map((k) => { try { return { id: k.slice(16), ...JSON.parse(localStorage.getItem(k)) }; } catch { return { id: k.slice(16), broken: true }; } }).sort((a, b) => (b.time ?? 0) - (a.time ?? 0)));
const press = async (page, text) => { await drawing(page, true); await page.click(`#sheet .acts button:has-text("${text}")`); await page.waitForFunction(() => /Saved|Updated|could not/.test(document.querySelector('#sheet [role="status"]')?.textContent ?? '')); await drawing(page, false); };
const rows = (page) => page.locator('#sheet .towns li');
const top = (page) => page.locator('#sheet .acts button').allTextContents();

const { context, page } = await open([1400, 880]);
await go(page, 'bay');
await sheet(page);
check('empty state', (await rows(page).textContent()).includes('No saved towns'));
await shoot(page, `desktop-empty`);
await shut(page);
await page.evaluate(() => window.porchlight.generate(11));
await sheet(page);
await press(page, 'Save this town');
let list = await saves(page);
check('first save', list.length === 1 && list[0].world === 'bay' && list[0].code === (await code(page)) && list[0].name === '');
check('thumbnail', list[0].thumb.startsWith('data:image/jpeg') && list[0].thumb.length < 20000, `${Math.round((list[0].thumb.length * 3) / 4 / 1024)} KB`);
check('name field ready, not focused', await page.evaluate(() => !document.querySelector('#sheet .towns input').hidden && document.activeElement.tagName !== 'INPUT'));
check('Update and Save as new offered', (await top(page)).join() === 'Update,Save as new');
await page.fill('#sheet .towns input', 'Harbour <b>one</b>');
await page.press('#sheet .towns input', 'Enter');
check('rename, text not HTML', (await saves(page))[0].name === 'Harbour <b>one</b>' && (await page.locator('#sheet .towns b b').count()) === 0);
await shut(page);
await page.evaluate(() => window.porchlight.generate(22));
await sheet(page);
check('generate over a town keeps the link', (await top(page)).join() === 'Update,Save as new');
await press(page, 'Save as new');
list = await saves(page);
const [second, first] = list;
check('second town', list.length === 2 && second.code !== first.code);
await shut(page);
await page.reload();
await ready(page);
await sheet(page);
check('kept over a reload, newest first', (await rows(page).count()) === 2 && (await rows(page).nth(1).textContent()).includes('Harbour'));
check('link kept over a reload', (await top(page)).join() === 'Update,Save as new');
check('autosave untouched', (await code(page)) === second.code);

// load here: the town on screen is a save, so no question
await rows(page).nth(1).getByRole('button', { name: /^Load/ }).click();
await page.waitForSelector('#sheet', { state: 'detached' });
check('load here without a question', (await code(page)) === first.code);
// an unsaved change asks first
await page.evaluate(() => window.porchlight.generate(33));
const unsaved = await code(page);
await sheet(page);
const loadBtn = rows(page).nth(0).getByRole('button', { name: /Load:/ });
await loadBtn.click();
await page.waitForSelector('#sheet [role="alert"]:not([hidden])');
const asked = await page.locator('#sheet [role="alert"]:not([hidden])').textContent();
check('asks before losing a town', (await code(page)) === unsaved, asked);
await shoot(page, `desktop-confirm`);
if ((await loadBtn.getAttribute('aria-pressed')) !== 'true') await loadBtn.click(); // (the picture took longer than the question waits)
await loadBtn.click();
await page.waitForSelector('#sheet', { state: 'detached' });
check('second tap loads', (await code(page)) === second.code);

// reset breaks the link
await page.click('#morebtn');
await page.click('#menu-reset');
await page.click('#menu-reset');
await sheet(page);
check('reset breaks the link', (await top(page)).join() === 'Save this town');
await rows(page).nth(1).getByRole('button', { name: /^Load/ }).click(); // (an empty map: no question)
await page.waitForSelector('#sheet', { state: 'detached' });
check('load onto an empty map', (await code(page)) === first.code);

// another world
await go(page, 'kelp');
await page.evaluate(() => window.porchlight.generate(44));
await sheet(page);
await press(page, 'Save this town');
list = await saves(page);
const kelp = list[0];
// a Kelp code whose header reads but whose body is cut short: it fails only once the page is over there
const torn = await page.evaluate(async () => {
  const p = window.porchlight;
  for (let v = 0, n = 0; v < p.grid.vertexCount && n < 12; v++) if (p.occ.buildable(v) && !p.occ.floors(v)) { p.planted.set(v, 1); n++; }
  const c = await p.share.code();
  p.planted.clear();
  return c.replace(/[^A-Z0-9]+$/i, '').slice(0, -6);
});
check('a save in another world', list.length === 3 && kelp.world === 'kelp');
await shut(page);
await go(page, 'bay');
await sheet(page);
await rows(page).nth(0).getByRole('button', { name: /^Load/ }).click(); // (Kelp's autosave is that save: no question)
await page.waitForURL(/world=kelp/);
await ready(page);
check('load across worlds', (await code(page)) === kelp.code && !page.url().includes('#i='));
await sheet(page);
check('linked after crossing', (await top(page)).join() === 'Update,Save as new');
await page.evaluate(() => window.porchlight.generate(55));
await press(page, 'Update');
list = await saves(page);
check('update', list.length === 3 && list[0].id === kelp.id && list[0].code === (await code(page)) && list[0].code !== kelp.code);
await shut(page);
// the other world's autosave is not a save: ask
await page.evaluate(() => window.porchlight.generate(66));
await page.waitForTimeout(2500);
await go(page, 'bay');
await sheet(page);
await rows(page).nth(0).getByRole('button', { name: /^Load/ }).click();
await page.waitForSelector('#sheet [role="alert"]:not([hidden])');
check('asks about the other world\'s town', (await page.locator('#sheet [role="alert"]:not([hidden])').textContent()).includes('Kelp Hollow'));

// a save that cannot be loaded, here and across worlds
await page.evaluate(() => {
  const put = (id, world) => localStorage.setItem(`porchlight.save.${id}`, JSON.stringify({ v: 1, world, code: 'ZZZZ', time: 1, name: `bad ${world}`, thumb: '' }));
  put('badbay', 'bay'); put('junk', 'bay'); localStorage.setItem('porchlight.save.junk', '{oops');
});
await shut(page);
await sheet(page);
check('damaged entry listed last, only Delete', (await rows(page).last().textContent()).includes('cannot be read') && (await rows(page).last().locator('button').allTextContents()).join() === 'Delete' && (await rows(page).count()) === 5);
const before = await code(page);
const bad = page.getByRole('button', { name: 'Load: bad bay' });
await bad.click();
await page.waitForTimeout(500);
if (await bad.count() && (await bad.getAttribute('aria-pressed').catch(() => null)) === 'true') await bad.click();
await page.waitForFunction(() => /could not be loaded/.test(document.querySelector('#sheet [role="status"]')?.textContent ?? ''));
check('a failed load says so, town kept', (await code(page)) === before);
// delete: two taps
const del = rows(page).last().locator('button');
await del.click();
check('delete asks first', (await saves(page)).some((s) => s.id === 'junk'));
await del.click();
check('second tap deletes', !(await saves(page)).some((s) => s.id === 'junk'));
await shoot(page, `desktop-list`);

// across worlds, a torn save: the other world keeps its own town and says so
await page.evaluate((code) => localStorage.setItem('porchlight.save.torn', JSON.stringify({ v: 1, world: 'kelp', code, time: 2, name: 'torn kelp', thumb: '' })), torn);
const kelpTown = await page.evaluate(() => localStorage.getItem('porchlight.kelp.town'));
await shut(page);
await sheet(page);
const tornBtn = page.getByRole('button', { name: 'Load: torn kelp' });
await tornBtn.click();
await page.waitForTimeout(1000);
if ((await tornBtn.getAttribute('aria-pressed').catch(() => null)) === 'true') await tornBtn.click();
await page.waitForURL(/world=kelp/);
await ready(page);
await page.waitForFunction(() => /could not be loaded/.test(document.querySelector('#sheet [role="status"]')?.textContent ?? ''));
await page.waitForTimeout(2500);
check('a torn save across worlds keeps the town there', (await code(page)) === kelpTown && !page.url().includes('#i='));
await page.evaluate(() => localStorage.removeItem('porchlight.save.torn'));
await shut(page);
await go(page, 'bay');

// full storage
await page.evaluate(() => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (k.startsWith('porchlight.save.')) throw new DOMException('full', 'QuotaExceededError'); set.call(this, k, v); };
});
const kept = JSON.stringify(await saves(page));
await sheet(page);
await press(page, 'Save as new');
check('full storage is told', (await page.locator('#sheet [role="status"]').textContent()).includes('could not be saved'));
check('saves intact', JSON.stringify(await saves(page)) === kept);
await shoot(page, `desktop-full`);
await page.evaluate(() => delete Storage.prototype.setItem);
await page.reload();
await ready(page);
await page.evaluate((id) => window.porchlight && localStorage.setItem('porchlight.bay.savelink', id), first.id);
await page.evaluate(() => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (k.startsWith('porchlight.save.')) throw new DOMException('full', 'QuotaExceededError'); set.call(this, k, v); };
});
await sheet(page);
await press(page, 'Update');
check('a failed Update keeps the old save', JSON.stringify(await saves(page)) === kept);

// keyboard: Escape closes; Tab reaches the rows
await page.keyboard.press('Tab');
check('keyboard focus stays in the sheet', await page.evaluate(() => !!document.activeElement.closest('#sheet')));
await page.keyboard.press('Escape');
check('Escape closes', (await page.locator('#sheet').count()) === 0);

// sizes: phone by touch, both ways, and the smallest ones
const state = await context.storageState();
await context.close();
for (const [w, h, shot] of [[390, 844, 'portrait'], [844, 390, 'landscape'], [360, 640, 'small-portrait'], [667, 375, 'small-landscape'], [1400, 880, 'desktop']]) {
  const phone = shot !== 'desktop';
  const c = await open([w, h], { storageState: state, hasTouch: phone, isMobile: phone });
  await go(c.page, 'bay');
  await sheet(c.page);
  if (shot === 'portrait') { await press(c.page, 'Save'); check('no keyboard forced open on a phone', await c.page.evaluate(() => document.activeElement.tagName !== 'INPUT')); }
  await c.page.evaluate(() => (document.querySelector('#sheet').scrollTop = 0));
  await c.page.waitForTimeout(600);
  await shoot(c.page, `${shot}`);
  const m = await c.page.evaluate(() => {
    const s = document.querySelector('#sheet'), r = s.getBoundingClientRect();
    return { inside: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, wide: s.scrollWidth > s.clientWidth + 1, scrolls: s.scrollHeight > s.clientHeight, small: [...s.querySelectorAll('button, input')].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5)).length };
  });
  check(`${w}x${h} sheet`, m.inside && !m.wide && (!phone || !m.small), JSON.stringify(m));
  await c.page.evaluate(() => (document.querySelector('#sheet').scrollTop = 1e5));
  await shoot(c.page, `${shot}-end`);
  await c.context.close();
}
check('no errors', !errors.length, errors.join(' | '));
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);

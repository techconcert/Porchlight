// The world picker (#218, #232) at phone, tablet and desktop sizes: all nine on screen with nothing to scroll, readable names, 44 px targets, one map picture loaded, and the choice kept on turning.
// `node e2e/r15-picker.mjs [outDir]`; PORT, SIZES, CHROME_PATH.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';

const port = Number(process.env.PORT ?? 5193), out = process.argv[2] ?? '/mnt/project-files/r15/layouts';
const sizes = (process.env.SIZES ?? '360x640,390x844,667x375,844x390,932x430,768x1024,1024x768,1400x880,2560x1080').split(',');
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
let failed = 0;
const fail = (name, more) => { console.log(`FAIL ${name} ${more}`); failed++; };

const inspect = (page) => page.evaluate(() => {
  const bad = [], W = innerWidth, H = innerHeight, box = (e) => e.getBoundingClientRect();
  const labels = [...document.querySelectorAll('#worlds .lbl')], fixed = [...document.querySelectorAll('#worlds header, #worlds .panel')];
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  if (labels.length !== 9) bad.push(`${labels.length} names`);
  labels.forEach((a, i) => {
    const t = a.textContent, r = box(a.firstElementChild), q = box(a);
    if (q.width < 44 || q.height < 44) bad.push(`${t} target ${Math.round(q.width)}x${Math.round(q.height)}`);
    if (r.left < 0 || r.right > W || q.top < 0 || q.bottom > H) bad.push(`${t} off screen`);
    if (parseFloat(getComputedStyle(a).fontSize) < 12) bad.push(`${t} under 12 px`);
    for (const f of fixed) if (hit(r, box(f))) bad.push(`${t} under ${f.className || f.tagName}`);
    for (const b of labels.slice(i + 1)) if (hit(q, box(b))) bad.push(`${t} overlaps ${b.textContent}`);
  });
  for (const e of document.querySelectorAll('#worlds h1, #worlds h2, #worlds p, #worlds .go')) if (e.scrollWidth > e.clientWidth + 1) bad.push(`cut "${e.textContent}"`);
  for (const e of [document.documentElement, ...document.querySelectorAll('#worlds *')]) if (/auto|scroll/.test(getComputedStyle(e).overflow) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) bad.push('something scrolls');
  // the painting fills the window at every edge
  const p = box(document.querySelector('#worlds .stage > img'));
  if (p.left > 0.5 || p.top > 0.5 || p.right < W - 0.5 || p.bottom < H - 0.5) bad.push(`painting short of the window [${[p.left, p.top, p.right, p.bottom].map(Math.round)}]`);
  const panel = box(document.querySelector('#worlds .panel'));
  if (W > H && H < 480 && panel.height > 52) bad.push(`panel ${Math.round(panel.height)} px tall`);
  return bad;
});
const chosen = (page) => page.evaluate(() => [document.querySelector('#worlds [aria-pressed="true"]').dataset.world, document.querySelector('#worlds img').src.split('/').pop()]);

for (const size of sizes) {
  const [w, h] = size.split('x').map(Number), touch = w < 1400;
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage(), maps = [];
  page.on('pageerror', (e) => fail(size, String(e)));
  page.on('request', (r) => /art\/map.*\.webp/.test(r.url()) && maps.push(r.url().split('/').pop()));
  await page.goto(`http://localhost:${port}/?picker=1`);
  await page.waitForSelector('#worlds .lbl');
  await page.waitForTimeout(1500);
  let bad = await inspect(page);
  if (bad.length) fail(size, bad.join(' | '));
  if (maps.length !== 1) fail(size, `loaded ${maps.join(' ')}`);
  await page.screenshot({ path: `${out}/picker-${size}.png` });
  if (touch) {
    await page.locator('#worlds .lbl[data-world="kelp"]').tap();
    const [, first] = await chosen(page);
    await page.setViewportSize({ width: h, height: w });
    await page.waitForTimeout(800);
    const [id, second] = await chosen(page);
    bad = await inspect(page);
    if (id !== 'kelp' || first === second || bad.length) fail(`${size} turned`, `${id} ${first} ${second} ${bad.join(' | ')}`);
  }
  await context.close();
  console.log(`done ${size}`);
}
await browser.close();
await server.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);

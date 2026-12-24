// R16 battery (#233): a phone draws at most 60 frames a second on Auto (then a steady 30 when 60 does not hold), 10 when paused and untouched, nothing while hidden, and the sound and music stop with the page.
// `node e2e/r16-battery.mjs`; PORT, CHROME_PATH. Visibility is faked (headless has no app switch), and so is `navigator.webdriver` (the game neither caps nor rests in an automated browser).
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const port = Number(process.env.PORT ?? 5198);
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
await context.addInitScript(() => {
  Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
  window.away = false;
  Object.defineProperty(document, 'hidden', { get: () => window.away });
  Object.defineProperty(document, 'visibilityState', { get: () => (window.away ? 'hidden' : 'visible') });
  const play = HTMLMediaElement.prototype.play;
  window.media = new Set();
  HTMLMediaElement.prototype.play = function () { window.media.add(this); return play.call(this); };
});
const page = await context.newPage();
page.setDefaultTimeout(120_000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/?world=bay`);
await page.waitForFunction(() => window.porchlight);
let failed = 0;
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };
const wait = (ms) => page.waitForTimeout(ms);
await wait(3000);
await page.evaluate(() => { const r = window.porchlight.view.renderer; window.frames_ = 0; r.render = (s, c) => { window.frames_++; s.updateMatrixWorld(); c.updateMatrixWorld(); const end = performance.now() + (window.slow_ ?? 0); while (performance.now() < end); }; });
/** Pictures drawn a second, over 4 s. */
const rate = async () => { const a = await page.evaluate(() => [window.frames_, performance.now()]); await wait(4000); const b = await page.evaluate(() => [window.frames_, performance.now()]); return ((b[0] - a[0]) / (b[1] - a[1])) * 1000; };
const sound = () => page.evaluate(() => ({ ctx: window.porchlight.sound.engine?.ctx.state ?? 'none', playing: [...window.media].filter((m) => !m.paused).length }));

await page.touchscreen.tap(195, 420);
await wait(2000);
const on = await rate(), loud = await sound();
check('playing: at most 62 pictures a second', on > 0 && on <= 62, on.toFixed(1));
check('playing: sound and music run', loud.ctx === 'running' && loud.playing > 0, JSON.stringify(loud));
// The ladder's own way down (render/quality.ts): slow frames for 20 s (3 s skipped, then slow windows of 3 s), then fast ones again. It stays at 30 for the session.
await page.evaluate(() => { window.slow_ = 45; });
await wait(20_000);
await page.evaluate(() => { window.slow_ = 0; });
await wait(1000);
const thirty = await rate();
check('after slow frames: a steady 30, also when frames are fast again', thirty > 0 && thirty <= 33, thirty.toFixed(1));
await page.evaluate(() => { window.porchlight.clock.speed = 0; });
await wait(10_500);
const rest = await rate();
check('paused and untouched for 10 s: at most 10 a second', rest > 0 && rest <= 11, rest.toFixed(1));
await page.evaluate(() => { window.away = true; document.dispatchEvent(new Event('visibilitychange')); });
await wait(2000);
const hidden = await rate(), quiet = await sound();
check('hidden: nothing is drawn', hidden === 0, hidden.toFixed(1));
check('hidden: sound suspended and music paused', quiet.ctx === 'suspended' && quiet.playing === 0, JSON.stringify(quiet));
await page.evaluate(() => { window.porchlight.clock.speed = 1; window.away = false; document.dispatchEvent(new Event('visibilitychange')); });
await wait(2000);
const back = await rate(), again = await sound();
check('back: draws and sounds again', back > rest * 0.9 && again.ctx === 'running', `${back.toFixed(1)} ${JSON.stringify(again)}`);
check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
await server.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);

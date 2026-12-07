// R7 #80: Generate a town, name and paint something, share it through the menu, open the link in a fresh page, compare state and picture.
import { launch } from './fixtures.mjs';

const f = await launch({ port: 5322, dsf: 1, frozen: true });
const { page } = f;
const far = () => f.view([0, 34, 30], [0, 0, 0]);
const dump = (p) => p.evaluate(() => {
  const { occ, grid, planted, town } = window.porchlight;
  return JSON.stringify([Array.from({ length: grid.vertexCount }, (_, v) => [occ.raw(v), Array.from({ length: occ.floors(v) }, (_, l) => occ.paint(v, l))]), [...planted].sort((a, b) => a[0] - b[0]), [...town.signs]]);
});
await f.at(11);
await page.evaluate(() => { window.porchlight.resetMap(4242); window.porchlight.generate(99); window.porchlight.clock.speed = 0; window.porchlight.clock.hour = 11; });
await f.wait(6000);
await far();
await f.wait(5000);
await page.screenshot({ path: 'docs/qa/r7-80-original.png' });
const before = await dump(page);
await page.click('#morebtn');
await page.screenshot({ path: 'docs/qa/r7-80-menu.png' });
await page.click('#sheet button:text-is("Share this island")');
await page.waitForFunction(() => document.querySelector('#sheet textarea')?.value.includes('#i='));
await page.screenshot({ path: 'docs/qa/r7-80-share.png' });
const link = await page.$eval('#sheet textarea', (e) => e.value);

const other = await page.context().browser().newPage({ viewport: { width: 1400, height: 880 } });
other.on('pageerror', (e) => f.errors.push(String(e)));
await other.goto(link);
await other.waitForFunction(() => window.porchlight && window.porchlight.occ && window.porchlight.data.buildings.length > 50, null, { timeout: 60000 });
await other.evaluate(() => { const { view, clock } = window.porchlight; clock.speed = 0; clock.hour = 11; view.follow.on = false; view.camera.position.set(0, 34, 30); view.controls.target.set(0, 0, 0); view.controls.update(); });
await other.waitForTimeout(8000);
await other.screenshot({ path: 'docs/qa/r7-80-loaded.png' });
const after = await dump(other);
// A bad code leaves the town alone.
await other.click('#morebtn');
await other.click('#sheet button:text-is("Load an island")');
await other.fill('#sheet textarea', 'PL1-notarealcode');
await other.click('#sheet button.go');
await other.click('#sheet button.go');
await other.waitForTimeout(1500);
console.log({ linkLength: link.length, same: before === after, hashCleared: !other.url().includes('#i='), note: await other.$eval('#sheet p', (e) => e.textContent), untouched: after === await dump(other), errors: f.errors });
await f.close();

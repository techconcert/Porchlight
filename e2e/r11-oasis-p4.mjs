// Oasis phase 4 looks: shoots street, island, tower close-up, channel with gardens and dusk to /mnt/project-files/r11/oasis/p4-*.png. Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r11-oasis-p4.mjs
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r11/oasis/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5182, dsf: 1, frozen: true, query: '?world=oasis&worlds=all' });
const { page, errors, wait, view, at } = f;
const shot = async (n) => { await page.evaluate(() => window.porchlight.town.flush()); await wait(800); await page.screenshot({ path: `${OUT}p4-${n}.png` }); console.log('shot', n); };
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
await at(12);
const views = { 'street': [[6, 7, 9], [0, 0, 0]], 'island-mid': [[0, 30, 26], [0, 0, 0]], 'tower': [[6, 9, 9], [3, 1.5, 0]], 'channel': [[5, 4, 6], [-2, 0, 4]] };
for (const [n, v] of Object.entries(views)) { await view(...v); await wait(1200); await shot(n); }
await at(19); await view(...views['street']); await wait(1200); await shot('dusk');
console.log('errors', errors.slice(0, 5));
await f.close();

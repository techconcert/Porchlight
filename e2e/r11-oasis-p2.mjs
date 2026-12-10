// Oasis phase 2 looks: generates a town and shoots street, island, roof close-up and dusk to /mnt/project-files/r11/oasis/p2-*.png. Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r11-oasis-p2.mjs
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = '/mnt/project-files/r11/oasis/';
mkdirSync(OUT, { recursive: true });
const f = await launch({ port: 5182, dsf: 1, frozen: true, query: '?world=oasis&worlds=all' });
const { page, errors, wait, view, at } = f;
const shot = async (n) => { await page.evaluate(() => window.porchlight.town.flush()); await wait(800); await page.screenshot({ path: `${OUT}p2-${n}.png` }); console.log('shot', n); };
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
await wait(1500);
await at(12);
const views = { 'day-street': [[6, 7, 9], [0, 0, 0]], 'island': [[0, 60, 52], [0, 0, 0]], 'roof': [[2.5, 3.2, 3.5], [0, 1.2, 0]], 'street-low': [[3, 1.4, 4], [0, 0.8, 0]] };
for (const [n, v] of Object.entries(views)) { await view(...v); await wait(1200); await shot(n); }
await at(19); await view(...views['day-street']); await wait(1200); await shot('dusk');
console.log('errors', errors.slice(0, 5));
await f.close();

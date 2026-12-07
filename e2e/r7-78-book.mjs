// R7 #78: a week of building, then the book. The week is finished by feeding the book game time (a real week is 28 minutes).
import { launch, villageTown } from './fixtures.mjs';

const f = await launch({ port: 5322, dsf: 1, frozen: true });
const { page } = f;
await f.at(11);
await f.wait(1500);
await villageTown(page);
await page.evaluate(() => { const { town, grid, occ, planted } = window.porchlight; for (let v = 0, n = 0; v < grid.vertexCount && n < 7; v += 11) if (occ.buildable(v) && occ.ground(v) === 0) { planted.set(v, n % 3); n++; } town.rebuildAll(); });
await f.view([2, 15, 14], [0, 0, 0]);
await f.wait(6000);
// Finish the week: 7 days of game seconds at once; the next drawn frame takes the picture.
await page.evaluate(() => window.porchlight.book.update(7 * window.porchlight.config.DAY_SECONDS));
await page.waitForFunction(() => window.porchlight.book.pages.length === 1, null, { timeout: 60000 });
await page.click('#morebtn');
await page.click('#sheet button:text-is("Memory book")');
await f.wait(2500);
await page.click('#sheet button:text-is("Older")');
await f.wait(500);
await page.screenshot({ path: 'docs/qa/r7-78-week-page.png' });
await page.click('#sheet button:text-is("Newer")');
await f.wait(500);
await page.screenshot({ path: 'docs/qa/r7-78-this-week.png' });
const pages = await page.evaluate(() => window.porchlight.book.pages.map((p) => ({ ...p, image: p.image.length })));
await page.reload();
await page.waitForFunction(() => window.porchlight);
console.log({ pages: JSON.stringify(pages), keptAfterReload: await page.evaluate(() => window.porchlight.book.pages.length), errors: f.errors });
await f.close();

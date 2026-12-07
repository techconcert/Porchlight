// R7 #74: pick a shop sign and name a house through the real UI; shoot the card, the changed sign and the hover tag.
import { launch } from './fixtures.mjs';
import { aim, screenOf, street } from './r7-street.mjs';

const f = await launch({ port: 5322, dsf: 1, frozen: true });
const { page } = f;
await f.at(11);
const built = await street(page);
await f.wait(3000);
const [home, shop] = [built[2], built[3]];

await aim(f, shop, 'workplace');
await page.click('#tools button[data-tool="paint"]');
await page.click('#tagbtn');
const s = await screenOf(page, shop);
await page.mouse.click(s[0], s[1]);
await page.waitForSelector('#sheet', { timeout: 5000 });
const before = await page.evaluate((v) => window.porchlight.data.buildings.find((b) => b.kind === 'workplace' && b.vertices.includes(v)).trade, shop);
const want = before === 3 ? 'Bakery' : 'Florist';
await page.click(`#sheet button:text-is("${want}")`);
await f.wait(3000);
await page.screenshot({ path: 'docs/qa/r7-74-sign-card.png' });
await page.click('#sheet header button');
await f.wait(1000);
await page.screenshot({ path: 'docs/qa/r7-74-sign-changed.png' });

await aim(f, home, 'home', 4, 2.8);
const h = await screenOf(page, home);
await page.mouse.click(h[0], h[1]);
await page.waitForSelector('#sheet input', { timeout: 5000 });
await page.fill('#sheet input', 'Honeysuckle Cottage');
await page.screenshot({ path: 'docs/qa/r7-74-name-card.png' });
await page.click('#sheet button:text-is("Save")');
await page.click('#tools button[data-tool="road"]');
await page.mouse.move(h[0] + 1, h[1] + 1);
await f.wait(1500);
await page.screenshot({ path: 'docs/qa/r7-74-hover.png' });
console.log({ want, signs: await page.evaluate(() => [...window.porchlight.town.signs]), tip: await page.evaluate(() => document.querySelector('#tagtip').textContent), pick: await page.evaluate(([x, y]) => window.porchlight.pick(x, y), h), home, errors: f.errors });
await f.close();

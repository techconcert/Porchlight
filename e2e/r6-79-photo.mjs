// R6 #79: photo mode check and showcase postcards. Port 5312. Run: node e2e/r6-79-photo.mjs
import fs from 'node:fs';
import { launch, villageTown, frameTime } from './fixtures.mjs';

const f = await launch({ port: 5312, dsf: 1, frozen: true });
const { page, wait } = f;
await page.evaluate(() => window.porchlight.resetMap(5));
await wait(1500);
await villageTown(page);
await wait(1500);
const out = 'docs/qa';
const before = await frameTime(page, 30);
console.log('frame before', before.frameMs);
const hours = () => page.evaluate(() => window.porchlight.clock.hour);

// enter / exit
await page.keyboard.press('p'); await wait(500);
console.log('photo active', await page.evaluate(() => window.porchlight.photo.active), 'ui hidden', await page.evaluate(() => getComputedStyle(document.querySelector('#tools')).display));
await page.screenshot({ path: `${out}/r6-79-ui.png` });
await page.keyboard.press('Escape'); await wait(300);
console.log('after Esc active', await page.evaluate(() => window.porchlight.photo.active), 'tools', await page.evaluate(() => getComputedStyle(document.querySelector('#tools')).display));
const hour0 = await hours();
await page.click('#morebtn'); await page.click('#menu-photo'); await wait(300);
console.log('button enter', await page.evaluate(() => window.porchlight.photo.active));

const save = async (name) => {
  const info = await page.evaluate(async () => {
    const b = await window.porchlight.photo.capture();
    const buf = new Uint8Array(await b.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    // The saved card has transparent corners; flatten the review copy over a paper-grey backdrop so no viewer paints them black.
    const bmp = await createImageBitmap(b), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const x = c.getContext('2d'); x.fillStyle = '#d9cfc0'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0);
    const flat = c.toDataURL('image/png').split(',')[1];
    return { size: b.size, type: b.type, b64: flat };
  });
  fs.writeFileSync(`${out}/${name}.png`, Buffer.from(info.b64, 'base64'));
  console.log(name, info.type, info.size);
};
const pick = (sel, v) => page.evaluate(([s, v]) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]);
const grade = (i) => page.click(`#photobar .row:first-child button:nth-child(${i})`);

// a few views
const cam = (pos, target) => f.view(pos, target);
const S = f.S;
await cam([-30, 26, 40], [0, 0, 0]); await grade(2); await pick('#photobar input[type=range]', 17.5); await wait(900);
await page.click('#photobar .row:first-child button:nth-child(7)'); // postcard
await page.fill('#photobar input[type=text]', 'Evening on the porch');
await save('r6-79-postcard-golden');
await page.screenshot({ path: `${out}/r6-79-bar.png` });
// tap focus near the left of the screen
await page.mouse.click(300, 600); await wait(800);
await page.screenshot({ path: `${out}/r6-79-focus-tap.png` });

await cam([8, 7, 16], [0, 0.5, 0]); await grade(3); await pick('#photobar input[type=range]', 11); await wait(900);
await page.fill('#photobar input[type=text]', 'Soft morning, good coffee');
await save('r6-79-postcard-soft');
await cam([-26, 30, -34], [0, 0, 0]); await grade(4); await pick('#photobar input[type=range]', 19.5); await wait(900);
await page.fill('#photobar input[type=text]', 'The lamps are coming on');
await save('r6-79-postcard-dusk');
await grade(1); await pick('#photobar input[type=range]', 13);
await page.click('#photobar .row:first-child button:nth-child(7)'); // frame off
await wait(600);
await save('r6-79-plain');
await page.click('#photobar .row:first-child button:nth-child(6)'); // orbit on
await wait(1500);
await page.keyboard.press('Escape'); await wait(500);
const after = await frameTime(page, 30);
console.log('frame after', after.frameMs, 'hour now', await hours(), '(entered at', hour0, ')', 'speed', await page.evaluate(() => window.porchlight.clock.speed));
console.log('errors', f.errors);
await f.close();

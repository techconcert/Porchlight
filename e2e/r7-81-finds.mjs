// R7 #81 evidence: node e2e/r7-81-finds.mjs (about 1 minute). Staged: a Generate town; 2 finds washed up early and a driftwood, shell and bottle moved side by side; the heron's first visit brought forward.
import { launch } from './fixtures.mjs';

const { page, errors, wait, view, at, close } = await launch({ port: 5323, dsf: 1, frozen: true });
await page.evaluate(() => window.porchlight.generate(11));
await at(10.5);
await wait(2500);
await page.evaluate(() => {
  const f = window.porchlight.beachFinds.finds;
  for (let i = 0; i < 2; i++) f.update(45);
  const at = f.items[0], row = ['driftwood', 'shell', 'bottle'];
  const seabed = window.porchlight.grid.seabed, s = seabed.dist(at.x, at.y);
  row.forEach((kind, k) => {
    let x = at.x - at.oy * 0.45 * k + at.ox, y = at.y + at.ox * 0.45 * k + at.oy; // (start out at sea and walk in to the same line on the sand)
    while (seabed.dist(x, y) > s) { x -= at.ox * 0.01; y -= at.oy * 0.01; }
    Object.assign(f.items[k], { kind, x, y, ox: at.ox, oy: at.oy, yaw: 0.5 + k });
  });
  for (const it of f.items) it.age = 10;
});
const items = await page.evaluate(() => window.porchlight.beachFinds.finds.items.map((i) => ({ id: i.id, kind: i.kind, x: i.x, y: i.y, ox: i.ox, oy: i.oy })));
console.log(items.map((i) => i.kind));
/** Look at a beach point from over the sea. */
const look = async (p, d, h) => { await view([p.x + p.ox * d, h, -(p.y + p.oy * d)], [p.x, 0.05, -p.y]); await wait(1500); };
const mid = items[1];
await look(mid, 1.1, 1.2);
await page.screenshot({ path: 'docs/qa/r7-81-find-near.png' });
// Tap it: the note and the panel.
const tapped = await page.evaluate(({ x, y }) => { const p = window.porchlight, v = new p.V3(x, 0.004, -y).project(p.view.camera), r = p.renderer.domElement.getBoundingClientRect(); return [((v.x + 1) / 2) * r.width + r.left, ((1 - v.y) / 2) * r.height + r.top]; }, items[0]);
await page.mouse.click(tapped[0], tapped[1]);
await page.mouse.move(5, 5);
await page.evaluate(() => window.porchlight.view.setHover(-1, 0));
await wait(700);
await page.screenshot({ path: 'docs/qa/r7-81-tapped-note.png' });
console.log('kept', await page.evaluate(() => window.porchlight.beachFinds.collection), await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('porchlight.finds'))));
// The heron.
const heron = await page.evaluate(() => { const f = window.porchlight.beachFinds.finds; if (!f.heron()) f.update(1); return f.heron(); });
await look(heron, 1.3, 0.8);
await page.screenshot({ path: 'docs/qa/r7-81-heron.png' });
await page.click('#morebtn'); await page.click('#menu-finds');
await wait(600);
await page.screenshot({ path: 'docs/qa/r7-81-panel.png' });
console.log(errors);
await close();

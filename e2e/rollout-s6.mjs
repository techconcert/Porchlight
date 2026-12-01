// S6 shots: tier colours (ro-s6-tiers: dense town at the mid camera; ro-s6-tiers-street) and a fly-through from the default camera to the street (ro-s6-fly-N), with tier changes counted per step.
import { launch, denseTown } from './fixtures.mjs';
const f = await launch({ v2: true, port: 5197 });
const { page, wait, S, view, at } = f, OUT = 'docs/screenshots/';
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await at(11);
await denseTown(page); await wait(1500);
await page.evaluate(() => window.porchlight.town.tierDebug(true));
for (const [name, pos, tgt] of [['tiers', [3 * S, 5, 9 * S], [0, 0.3, 0]], ['tiers-street', [4 * S, 1.2, 8 * S], [0, 0.3, 0]]]) {
  await view(pos, tgt); await wait(900); await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: OUT + `ro-s6-${name}.png` });
  console.log(name, await page.evaluate(() => { const c = [0, 0, 0]; for (const x of window.porchlight.town.tiers.shown) c[x]++; return c; }));
}
await page.evaluate(() => window.porchlight.town.tierDebug(false));
const def = { p: [17 * S, 11 * S, 22 * S], t: [0, 0, 0] };
const end = { p: [4 * S, 1.2, 8 * S], t: [0, 0.3, 0] }, N = 8; // dense town, far camera to street camera
let prev = null;
for (let i = 0; i <= N; i++) {
  const k = i / N, e = k * k * (3 - 2 * k), mix = (a, b) => a.map((x, j) => x + (b[j] - x) * e);
  await view(mix(def.p, end.p), mix(def.t, end.t)); await wait(500);
  const info = await page.evaluate((prev) => { const t = window.porchlight.town; t.flush(); const sh = [...t.tiers.shown]; return { sh, changed: prev ? sh.filter((x, q) => x !== prev[q]).length : 0, cnt: [0, 1, 2].map((v) => sh.filter((x) => x === v).length) }; }, prev);
  prev = info.sh;
  await page.screenshot({ path: OUT + `ro-s6-fly-${i}.png` });
  console.log('fly', i, 'tiers', info.cnt, 'changed', info.changed);
}
console.error('errors', f.errors);
await f.close(); process.exit(0);

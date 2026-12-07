// R6 #70: shop trades. Street level and near shots of the shop fronts (sign, awning, stand), by day and night. Port 5314.
// Run: node e2e/r6-70-trades.mjs [tag] [scene] [count|shots] [map seed] [only trade id]   (scene: dense, gen (Generate world) or river)
import { launch, denseTown, riverTown } from './fixtures.mjs';

const tag = process.argv[2] ?? 'after', scene = process.argv[3] ?? 'dense';
const f = await launch({ port: 5314, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate((seed) => window.porchlight.resetMap(seed), +(process.argv[5] ?? 5));
await wait(1500);
await (scene === 'gen' ? page.evaluate((s) => window.porchlight.generate(s), +(process.argv[5] ?? 5) + 10) : scene === 'river' ? riverTown(page) : denseTown(page));
await wait(2500);
await page.evaluate(() => { window.porchlight.view.controls._listeners = {}; });
const info = await page.evaluate(() => {
  const { props, data, town } = window.porchlight, ids = window.porchlight.config && null;
  const shops = data.buildings.filter((b) => b.kind === 'workplace');
  const count = (xs) => Object.fromEntries(xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map()));
  return { shops: shops.length, trades: count(shops.map((b) => b.trade)), signs: props.items.trades.filter((t) => t.kind === 'sign').length, stands: props.items.trades.filter((t) => t.kind === 'stand').length };
});
console.log('trades', JSON.stringify(info));
// One shop per trade: the sign nearest the middle of the island, aimed at the middle between its sign and its stand (the door).
const spots = await page.evaluate(() => {
  const all = window.porchlight.props.items.trades, items = all.filter((t) => t.kind === 'sign'), out = {};
  for (const t of items.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))) {
    if (out[t.trade]) continue;
    const st = all.find((s) => s.kind === 'stand' && s.trade === t.trade && Math.hypot(s.x - t.x, s.y - t.y) < 1);
    out[t.trade] = { x: (t.x + st.x) / 2, y: (t.y + st.y) / 2, z: t.z ?? 0, nx: t.nx, ny: t.ny };
  }
  return out;
});
console.log('spots', Object.keys(spots).join(','));
if (process.argv[4] === 'count') { await f.close(); process.exit(0); }
/** Which side of the door the near camera stands on (a corner post or a string of flags hides some doors from the other side). */
const nearSide = { bakery: 1.0, grocer: 1.0 };
const names = ['bakery', 'cafe', 'grocer', 'florist', 'bookshop', 'fishmonger'];
const shot = async (name, hour, pos, target) => { await at(hour); await view(pos, target); await page.evaluate((z) => { const v = window.porchlight.view; v.follow.surface = () => z; v.follow.on = true; }, target[1]); await wait(1500); await page.screenshot({ path: `docs/qa/r6-70-${tag}-${name}.png` }); };
for (const [hour, tod] of [[12, 'noon'], [21, 'night']]) {
  for (const [k, p] of Object.entries(spots)) {
    if (process.argv[6] && process.argv[6] !== names[k]) continue;
    // The shop front straight on from across the sidewalk (street level, a person's eye) and from higher up and further along the street (near).
    const o = (d, side, h) => [p.x + p.nx * d - p.ny * side, p.z + h, -(p.y + p.ny * d + p.nx * side)];
    const aim = [p.x, p.z + 0.3, -p.y];
    await shot(`${names[k]}-street-${tod}`, hour, o(1.35, 0.55, 0.42), aim);
    await shot(`${names[k]}-near-${tod}`, hour, o(2.1, nearSide[names[k]] ?? -1.0, 0.8), aim);
  }
}
console.log('errors', JSON.stringify(f.errors));
await f.close();
